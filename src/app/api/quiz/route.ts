import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { userId },
      include: { questions: true },
      orderBy: { createdAt: "desc" },
    });

    // Security: Omit correct answers for quizzes that haven't been completed yet
    const sanitizedQuizzes = quizzes.map((quiz) => {
      const isCompleted = quiz.score !== null;
      return {
        ...quiz,
        questions: quiz.questions.map((q) => ({
          id: q.id,
          question: q.question,
          options: q.options,
          quizId: q.quizId,
          ...(isCompleted ? { answer: q.answer } : {}),
        })),
      };
    });

    return NextResponse.json(sanitizedQuizzes);
  } catch (error) {
    console.error("Error fetching quizzes:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Quiz ID is required" }, { status: 400 });
    }

    const quiz = await prisma.quiz.findFirst({
      where: { id, userId }
    });

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found or unauthorized" }, { status: 404 });
    }

    await prisma.quiz.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting quiz:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
