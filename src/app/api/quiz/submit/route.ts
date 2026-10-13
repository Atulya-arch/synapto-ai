import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callGrok } from "@/lib/grok";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { quizId, answers } = await request.json();
    if (!quizId || !answers || typeof answers !== "object") {
      return NextResponse.json({ error: "Missing required parameters: quizId and answers object" }, { status: 400 });
    }

    // Verify ownership and get quiz details with questions
    const quiz = await prisma.quiz.findFirst({
      where: { id: quizId, userId },
      include: { questions: true },
    });

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found or unauthorized" }, { status: 404 });
    }

    // Security & Correctness: Grade server-side against authoritative DB answers
    let serverCalculatedScore = 0;
    const evaluations = quiz.questions.map((q) => {
      const userAnswer = typeof answers[q.id] === "string" ? answers[q.id] : "No answer";
      const isCorrect = userAnswer === q.answer;
      if (isCorrect) {
        serverCalculatedScore += 1;
      }
      return {
        question: q.question,
        correctAnswer: q.answer,
        userAnswer,
        status: isCorrect ? "CORRECT" : "INCORRECT",
      };
    });

    // Check if this is the first submission to prevent XP replay exploitation
    const isFirstAttempt = quiz.score === null;

    // Compile prompt for performance breakdown
    const prompt = `Analyze this user's performance on the quiz "${quiz.title}" (Difficulty: ${quiz.difficulty}).
    
    Overall Score: ${serverCalculatedScore} out of ${quiz.questions.length} questions correct.
    
    Detailed Question Review:
    ${evaluations.map((e, index) => `${index + 1}. Question: ${e.question}\n   User Answer: ${e.userAnswer}\n   Correct Answer: ${e.correctAnswer}\n   Evaluation: ${e.status}`).join("\n\n")}
    
    Please compile a structured performance report (using markdown with clean bullet points) covering:
    - **Performance Summary**: A brief, encouraging 1-2 sentence overview of their score.
    - **Strong Areas**: The concepts or topics they showed strength in based on the correct answers.
    - **Weak Areas**: The concepts they struggled with and need to review.
    - **Actionable Revision Plan**: 3 quick, specific next steps (e.g. study strategies or topics to look up) to improve.
    
    Keep the response concise, encouraging, and highly structured. Do not output any conversational introduction.`;

    const analyticsReport = await callGrok(prompt);

    // Atomic transaction: Save score, analytics report, and update user mastery
    const updatedQuiz = await prisma.$transaction(async (tx) => {
      const qUpdated = await tx.quiz.update({
        where: { id: quizId },
        data: {
          score: serverCalculatedScore,
          analytics: analyticsReport,
        },
        include: {
          questions: true,
        },
      });

      // Recompute mastery: rolling average of all scored quizzes
      const allScoredQuizzes = await tx.quiz.findMany({
        where: { userId, score: { not: null } },
        select: {
          score: true,
          questions: { select: { id: true } },
        },
      });

      if (allScoredQuizzes.length > 0) {
        const totalPercent = allScoredQuizzes.reduce((acc, q) => {
          const total = q.questions.length;
          if (total === 0) return acc;
          return acc + ((q.score! / total) * 100);
        }, 0);
        const masteryScore = Math.round(totalPercent / allScoredQuizzes.length);

        await tx.user.update({
          where: { id: userId },
          data: { mastery: masteryScore },
        });
      }

      return qUpdated;
    });

    // Award XP and update streak ONLY on the first attempt (prevents XP farming/replay)
    if (isFirstAttempt) {
      const { updateUserStreak } = await import("@/lib/streak");
      await updateUserStreak(userId);

      const quizXp = 100 + (serverCalculatedScore * 20);
      const { awardUserXp } = await import("@/lib/xp");
      await awardUserXp(userId, quizXp);
    } else {
      console.info(`[quiz-security] Repeat submission detected for quiz ${quizId}. XP award bypassed.`);
    }

    return NextResponse.json(updatedQuiz);
  } catch (error) {
    console.error("Error submitting quiz results:", error);
    return NextResponse.json({ error: "Failed to submit quiz results." }, { status: 500 });
  }
}
