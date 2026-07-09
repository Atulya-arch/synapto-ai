import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import QuizClient from "@/components/QuizClient";

export default async function QuizPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  const quizzes = await prisma.quiz.findMany({
    where: { userId },
    include: {
      questions: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const serializedQuizzes = quizzes.map((q: any) => ({
    id: q.id,
    title: q.title,
    difficulty: q.difficulty,
    score: q.score,
    analytics: q.analytics,
    createdAt: q.createdAt.toISOString(),
    questions: q.questions.map((question: any) => ({
      id: question.id,
      question: question.question,
      options: question.options,
      answer: question.answer,
    })),
  }));

  return <QuizClient initialQuizzes={serializedQuizzes} />;
}
