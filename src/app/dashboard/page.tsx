import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import DashboardClient from "@/components/DashboardClient";
import { updateUserStreak } from "@/lib/streak";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  // Update streak on dashboard load
  await updateUserStreak(userId);

  const [notesCount, quizzesCount, pendingTasksCount, recentNotes, recentTasks, userRecord] = await Promise.all([
    prisma.note.count({ where: { userId } }),
    prisma.quiz.count({ where: { userId } }),
    prisma.task.count({ where: { userId, completed: false } }),
    prisma.note.findMany({
      where: { userId },
      take: 4,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        summary: true,
        createdAt: true,
      },
    }),
    prisma.task.findMany({
      where: { userId },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        completed: true,
        category: true,
        priority: true,
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { streak: true, mastery: true, xp: true, level: true, streakFreezes: true, prevStreak: true }
    })
  ]);

  return (
    <DashboardClient
      userName={session.user.name || "Student"}
      stats={{
        notesCount,
        quizzesCount,
        pendingTasksCount,
        streak: userRecord?.streak ?? 1,
        mastery: userRecord?.mastery ?? 0,
        xp: userRecord?.xp ?? 0,
        level: userRecord?.level ?? 1,
        streakFreezes: userRecord?.streakFreezes ?? 0,
        prevStreak: userRecord?.prevStreak ?? 0,
      }}
      recentNotes={recentNotes}
      recentTasks={recentTasks}
    />
  );
}
