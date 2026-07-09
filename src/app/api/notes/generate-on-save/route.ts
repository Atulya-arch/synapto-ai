import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";

/**
 * POST /api/notes/generate-on-save
 * 
 * Called when user explicitly saves a note.
 * Generates flashcards and quiz questions from the saved note content.
 * This intentionally does NOT run on auto-draft saves — only on manual Save clicks.
 */
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const { noteId } = await request.json();
    if (!noteId) {
      return NextResponse.json({ error: "Note ID required" }, { status: 400 });
    }

    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const content = note.content.trim();
    if (!content || content.length < 50) {
      // Not enough content to generate meaningful AI output
      return NextResponse.json({ skipped: true, reason: "Content too short" });
    }

    let generatedFlashcards: any[] = [];
    let generatedQuiz: any[] = [];

    // ── Generate 5 Flashcards ──────────────────────────────────────────────────
    try {
      const cardsPrompt = `Create exactly 5 study flashcards based on the following note content.
Format the output as a JSON array of objects with keys "front" and "back".
Keep each front under 12 words. Keep each back under 30 words.
Do NOT include markdown code block formatting (no \`\`\`json or \`\`\`).

Note Title: "${note.title}"
Note Content:
${content}`;

      const cardsText = await callGrok(cardsPrompt);
      const cleanCardsJson = cardsText.replace(/```json|```/g, "").trim();
      generatedFlashcards = JSON.parse(cleanCardsJson);
    } catch (err) {
      console.warn("Flashcard generation failed on save:", err);
    }

    // ── Generate 3 Quiz MCQs ───────────────────────────────────────────────────
    try {
      const quizPrompt = `Create exactly 3 multiple choice questions based on the following note content.
Format the output as a JSON array of objects with keys:
  - "question" (string)
  - "options"  (array of exactly 4 strings)
  - "answer"   (string — must match one of the options exactly)
Do NOT include markdown code block formatting (no \`\`\`json or \`\`\`).

Note Title: "${note.title}"
Note Content:
${content}`;

      const quizText = await callGrok(quizPrompt);
      const cleanQuizJson = quizText.replace(/```json|```/g, "").trim();
      generatedQuiz = JSON.parse(cleanQuizJson);
    } catch (err) {
      console.warn("Quiz generation failed on save:", err);
    }

    // ── Save to DB atomically ──────────────────────────────────────────────────
    await prisma.$transaction(async (tx) => {
      // Save Flashcards
      for (const card of generatedFlashcards) {
        if (card.front && card.back) {
          await tx.flashcard.create({
            data: {
              front: String(card.front),
              back: String(card.back),
              category: note.title || "Saved Note",
              userId,
              noteId,
            },
          });
        }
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
          if (q.question && Array.isArray(q.options) && q.answer) {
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
      }
    });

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
