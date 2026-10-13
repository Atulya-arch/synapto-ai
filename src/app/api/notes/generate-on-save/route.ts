import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok, safeParseAiJson, FlashcardsListSchema, QuizQuestionsListSchema } from "@/lib/grok";
import { checkUserRateLimit } from "@/lib/ai-control";

/**
 * POST /api/notes/generate-on-save
 * 
 * Called when user explicitly saves a note.
 * Generates flashcards and quiz questions from the saved note content.
 * Prevents continuous duplicate generation on repeated saves.
 */
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { noteId } = await request.json();
    if (!noteId) {
      return NextResponse.json({ error: "Note ID required" }, { status: 400 });
    }

    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      include: {
        flashcards: { select: { id: true, front: true } },
      },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const content = note.content.trim();
    if (!content || content.length < 50) {
      return NextResponse.json({ skipped: true, reason: "Content too short for AI generation" });
    }

    // Rate Limiting: Prevent quota draining from repeated rapid manual saves
    const rateLimit = checkUserRateLimit(userId, "generate-on-save", { maxRequests: 2, windowMs: 15000 });
    if (!rateLimit.allowed) {
      return NextResponse.json({
        skipped: true,
        reason: "Rate limited. Please wait before re-generating AI materials.",
        retryAfter: rateLimit.retryAfterSec,
      });
    }

    // Deduplication Check: Check existing study materials for this note
    const existingCardsCount = note.flashcards.length;
    const existingQuiz = await prisma.quiz.findFirst({
      where: { userId, title: `Quiz: ${note.title}` },
      select: { id: true },
    });

    // If both flashcards (at least 5) and quiz already exist, skip redundant re-generation
    if (existingCardsCount >= 5 && existingQuiz) {
      return NextResponse.json({
        success: true,
        deduplicated: true,
        message: "Study materials already generated for this note.",
        flashcardsGenerated: 0,
        quizGenerated: 0,
      });
    }

    let generatedFlashcards: Array<{ front: string; back: string }> = [];
    let generatedQuiz: Array<{ question: string; options: string[]; answer: string }> = [];

    // ── Generate Flashcards (Only if not already generated) ───────────────────
    if (existingCardsCount < 5) {
      try {
        const cardsPrompt = `Create exactly 5 study flashcards based on the following note content.
Format the output as a JSON array of objects with keys "front" and "back".
Keep each front under 15 words. Keep each back under 35 words.
Return ONLY valid JSON. Do not include markdown code block formatting (no \`\`\`json).

Note Title: "${note.title}"
Note Content:
${content}`;

        const cardsText = await callGrok(cardsPrompt);
        const parseResult = safeParseAiJson(cardsText, FlashcardsListSchema);

        if (parseResult.success) {
          // Filter out any flashcards whose front matches existing ones
          const existingFronts = new Set(note.flashcards.map((c) => c.front.toLowerCase().trim()));
          generatedFlashcards = parseResult.data.filter(
            (card) => !existingFronts.has(card.front.toLowerCase().trim())
          );
        } else {
          console.warn("[generate-on-save] Flashcards Zod validation failed:", parseResult.error);
        }
      } catch (err) {
        console.warn("[generate-on-save] Flashcard generation error:", err);
      }
    }

    // ── Generate 3 Quiz MCQs (Only if quiz doesn't already exist) ──────────────
    if (!existingQuiz) {
      try {
        const quizPrompt = `Create exactly 3 multiple choice questions based on the following note content.
Format the output as a JSON array of objects with keys:
  - "question" (string)
  - "options"  (array of exactly 4 strings)
  - "answer"   (string — must match one of the options exactly)
Return ONLY valid JSON. Do not include markdown code block formatting.

Note Title: "${note.title}"
Note Content:
${content}`;

        const quizText = await callGrok(quizPrompt);
        const parseResult = safeParseAiJson(quizText, QuizQuestionsListSchema);

        if (parseResult.success) {
          generatedQuiz = parseResult.data;
        } else {
          console.warn("[generate-on-save] Quiz Zod validation failed:", parseResult.error);
        }
      } catch (err) {
        console.warn("[generate-on-save] Quiz generation error:", err);
      }
    }

    // ── Save to DB in an atomic transaction ────────────────────────────────────
    await prisma.$transaction(async (tx) => {
      // Save unique flashcards
      for (const card of generatedFlashcards) {
        await tx.flashcard.create({
          data: {
            front: card.front,
            back: card.back,
            category: note.title || "Saved Note",
            userId,
            noteId,
          },
        });
      }

      // Save Quiz
      if (generatedQuiz.length > 0) {
        const quizRecord = await tx.quiz.create({
          data: {
            title: `Quiz: ${note.title}`,
            difficulty: "medium",
            userId,
          },
        });

        for (const q of generatedQuiz) {
          await tx.quizQuestion.create({
            data: {
              question: q.question,
              options: JSON.stringify(q.options),
              answer: q.answer,
              quizId: quizRecord.id,
            },
          });
        }
      }

      // Mark note as having flashcards generated
      if (generatedFlashcards.length > 0 && !note.flashcardsGenerated) {
        await tx.note.update({
          where: { id: noteId },
          data: { flashcardsGenerated: true },
        });
      }
    });

    // Award XP only on the first generation of flashcards
    if (generatedFlashcards.length > 0 && !note.flashcardsGenerated) {
      const { awardUserXp } = await import("@/lib/xp");
      await awardUserXp(userId, 50);
    }

    return NextResponse.json({
      success: true,
      flashcardsGenerated: generatedFlashcards.length,
      quizGenerated: generatedQuiz.length,
    });
  } catch (error) {
    console.error("Generate-on-save error:", error);
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
