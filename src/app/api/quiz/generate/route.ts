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
    const { topic, noteId, difficulty, limit, adaptiveContext } = await request.json();
    if (!topic && !noteId) {
      return NextResponse.json({ error: "Topic or Note ID is required" }, { status: 400 });
    }

    const quizDifficulty = difficulty || "medium";
    const quizLimit = limit ? Math.max(3, Math.min(20, parseInt(limit))) : 5;
    let quizTitle = topic || "Quiz";
    let contentForQuiz = topic;

    if (noteId) {
      const note = await prisma.note.findFirst({
        where: { id: noteId, userId },
      });
      if (note) {
        quizTitle = `Quiz: ${note.title}`;
        contentForQuiz = `Note Title: ${note.title}\nNote Content: ${note.content}`;
      }
    }

    let adaptivePromptAddition = "";
    if (adaptiveContext) {
      const { previousScore, incorrectTopics, previousDifficulty } = adaptiveContext;
      adaptivePromptAddition = `
        This is an ADAPTIVE quiz generated dynamically based on the user's previous quiz performance to consolidate learning:
        - User's previous score on this topic: ${previousScore}/${quizLimit}
        - Previous difficulty level: ${previousDifficulty}
        - Focus / Weak Areas (questions user got wrong):
          ${incorrectTopics.map((t: string) => `- ${t}`).join("\n")}
        
        Quiz Requirements:
        1. Adapt and design questions that specifically address, reassess, and help reinforce the correct concepts from the user's weak/incorrect areas listed above.
        2. Set the overall difficulty level of this quiz to "${quizDifficulty}".
        3. Keep the quiz engaging and aligned with the core topic structure.
      `;
    }

    const rawAIResponse = await callGrok(
      `Generate exactly ${quizLimit} multiple choice questions about "${contentForQuiz}" at a "${quizDifficulty}" difficulty level. 
       
       Difficulty Guidelines:
       - easy: Basic definitions, simple recall, and straightforward concepts.
       - medium: Application of concepts, understanding relationships, and moderate analysis.
       - hard: Complex problem-solving, advanced edge cases, and deep structural analysis.

       ${adaptivePromptAddition}

       Return ONLY a raw JSON array matching this typescript interface: 
       Array<{question: string, options: Array<string>, answer: string}>.
       Do not wrap in markdown code blocks or add any conversational text. Just return the JSON.`
    );

    let cleanedResponse = rawAIResponse.trim();
    if (cleanedResponse.startsWith("```json")) {
      cleanedResponse = cleanedResponse.substring(7, cleanedResponse.length - 3);
    } else if (cleanedResponse.startsWith("```")) {
      cleanedResponse = cleanedResponse.substring(3, cleanedResponse.length - 3);
    }
    cleanedResponse = cleanedResponse.trim();

    const questionsData = JSON.parse(cleanedResponse);

    const quiz = await prisma.quiz.create({
      data: {
        title: quizTitle,
        difficulty: quizDifficulty,
        userId,
        questions: {
          create: questionsData.map((q: any) => ({
            question: q.question,
            options: JSON.stringify(q.options),
            answer: q.answer,
          })),
        },
      },
      include: {
        questions: true,
      },
    });

    return NextResponse.json(quiz);
  } catch (error) {
    console.error("Error generating quiz:", error);
    return NextResponse.json({ error: "Failed to generate quiz." }, { status: 500 });
  }
}
