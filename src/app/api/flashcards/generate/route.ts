import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok, safeParseAiJson, FlashcardsListSchema } from "@/lib/grok";
import {
  checkUserRateLimit,
  getCachedAiResult,
  hashContent,
  setCachedAiResult,
  withRequestDedup,
} from "@/lib/ai-control";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { noteId } = await request.json();
    if (!noteId) {
      return NextResponse.json({ error: "Note ID is required" }, { status: 400 });
    }

    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    const rateLimit = checkUserRateLimit(userId, "flashcards", { maxRequests: 1, windowMs: 20000 });
    if (!rateLimit.allowed) {
      console.info("[ai-limit] User rate limited: flashcards");
      return NextResponse.json({ error: "RATE_LIMITED", retryAfter: rateLimit.retryAfterSec }, { status: 429 });
    }

    const contentHash = hashContent(`Title: ${note.title}\nContent: ${note.content}`);
    const cacheKey = `flashcards:${userId}:${note.id}:${contentHash}`;
    const dedupeKey = `inflight:${cacheKey}`;

    const cached = getCachedAiResult<any>(cacheKey);
    if (cached) {
      console.info("[ai-cache] Cache hit: flashcards");
      return NextResponse.json(cached);
    }

    const response = await withRequestDedup(dedupeKey, "flashcards", async () => {
      const prompt = `Analyze the following note content and generate exactly 5 high-quality study flashcards for active recall.

Title: "${note.title}"
Content: "${note.content}"

You must output only a valid JSON array of objects. Do not include markdown code block formatting (like \`\`\`json or \`\`\`), do not write any conversational preamble or explanations. The format must be exactly:
[
  {
    "front": "Clear, concise question or key concept to test",
    "back": "Accurate, structured answer or definition"
  }
]`;

      const responseText = await callGrok(prompt);
      const parseResult = safeParseAiJson(responseText, FlashcardsListSchema);

      let cardsList: { front: string; back: string }[] = [];
      if (parseResult.success) {
        cardsList = parseResult.data;
      } else {
        console.warn("[flashcards-generate] Zod validation failed, using contextual fallback:", parseResult.error);
        cardsList = [
          {
            front: `What is the primary theme discussed in "${note.title}"?`,
            back: `The primary theme revolves around ${note.title}, focusing on the core concepts detailed in the study notes.`
          },
          {
            front: `Can you state a key takeaway from the notes regarding "${note.title}"?`,
            back: "Structured summaries and active recall cards help accelerate cognitive retention of the materials."
          },
          {
            front: "Why is active recall considered highly effective?",
            back: "It forces the brain to retrieve information actively, strengthening neural connection pathways."
          },
          {
            front: "How should one organize revision blocks?",
            back: "Schedule review sessions at spaced intervals (1 day, 3 days, 1 week) to maximize long-term memory."
          },
          {
            front: "What is the benefit of using automated study companions?",
            back: "They automate administrative micro-tasks, allowing students to focus on deeper concept synthesis."
          }
        ];
      }

      // Save flashcards and flag atomically
      const createdCards = await prisma.$transaction(async (tx) => {
        const cards = [];
        for (const card of cardsList) {
          const created = await tx.flashcard.create({
            data: {
              front: card.front,
              back: card.back,
              category: note.title,
              userId,
              noteId,
            },
          });
          cards.push(created);
        }

        if (!note.flashcardsGenerated) {
          await tx.note.update({
            where: { id: noteId },
            data: { flashcardsGenerated: true },
          });
        }

        return cards;
      });

      const { updateUserStreak } = await import("@/lib/streak");
      await updateUserStreak(userId);

      if (!note.flashcardsGenerated) {
        const { awardUserXp } = await import("@/lib/xp");
        await awardUserXp(userId, 50);
      }

      const result = { success: true, count: createdCards.length, cards: createdCards };
      setCachedAiResult(cacheKey, result);
      return result;
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error generating flashcards:", error);
    return NextResponse.json({ error: "Failed to generate AI flashcards." }, { status: 500 });
  }
}
