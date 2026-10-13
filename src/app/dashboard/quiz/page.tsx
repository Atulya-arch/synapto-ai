import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QuizClient from "@/components/QuizClient";

export default async function QuizPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = session.user.id;

  const quizzes = await prisma.quiz.findMany({
    where: { userId },
    include: {
      questions: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const serializedQuizzes = quizzes.map((q) => ({
    id: q.id,
    title: q.title,
    difficulty: q.difficulty,
    score: q.score,
    analytics: q.analytics,
    createdAt: q.createdAt.toISOString(),
    questions: q.questions.map((question) => ({
      id: question.id,
      question: question.question,
      options: question.options,
      ...(q.score !== null ? { answer: question.answer } : {}),
    })),
  }));

  return <QuizClient initialQuizzes={serializedQuizzes} />;
}
