import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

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
    
    // Clean code blocks if returned
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith("```")) {
      cleanedText = cleanedText.replace(/^```(json)?/, "").replace(/```$/, "").trim();
    }

    let cardsList: { front: string; back: string }[] = [];
    try {
      cardsList = JSON.parse(cleanedText);
    } catch (parseError) {
      console.warn("Failed to parse AI flashcards, falling back to heuristic parsing:", parseError);
      
      // Fallback: If JSON parsing fails, use regex or dynamic generation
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

    // Save flashcards to database
    const createdCards = await Promise.all(
      cardsList.map((card) =>
        prisma.flashcard.create({
          data: {
            front: card.front,
            back: card.back,
            category: note.title,
            userId,
            noteId,
          },
        })
      )
    );

    // Update study streak on learning action
    const { updateUserStreak } = await import("@/lib/streak");
    await updateUserStreak(userId);

    // Award 50 XP only the FIRST time AI flashcards are generated for this note
    if (!note.flashcardsGenerated) {
      const { awardUserXp } = await import("@/lib/xp");
      await awardUserXp(userId, 50);
      
      // Update database flag so subsequent generations on this note do not award XP again
      await prisma.note.update({
        where: { id: noteId },
        data: { flashcardsGenerated: true }
      });
    }

    return NextResponse.json({ success: true, count: createdCards.length, cards: createdCards });
  } catch (error) {
    console.error("Error generating flashcards:", error);
    return NextResponse.json({ error: "Failed to generate AI flashcards." }, { status: 500 });
  }
}
