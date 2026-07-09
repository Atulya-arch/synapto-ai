import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const [tasksCount, notesCount, flashcardsCount, quizzesCount, userRecord, perfectQuizzesCount] = await Promise.all([
      prisma.task.count({ where: { userId, completed: true } }),
      prisma.note.count({ 
        where: { 
          userId, 
          NOT: [
            { summary: null },
            { summary: "__analyzed__" }
          ] 
        } 
      }),
      prisma.flashcard.count({ where: { userId } }),
      prisma.quiz.count({ where: { userId, NOT: { score: null } } }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { xp: true, level: true, streak: true, weekBadgeEarned: true, monthlyBadgeEarned: true, streak60Earned: true, streak90Earned: true, streak180Earned: true, streak365Earned: true }
      }),
      prisma.quiz.count({ where: { userId, score: 5 } })
    ]);

    if (!userRecord) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const achievements = [
      {
        id: "first-milestone",
        name: "Brain Starter",
        description: "Completed your first study goal task.",
        unlocked: tasksCount >= 1,
        targetCount: 1,
        currentCount: tasksCount,
        rewardXp: 100
      },
      {
        id: "synapse-link",
        name: "Note Synthesizer",
        description: "Created your first note workspace with AI concept summaries.",
        unlocked: notesCount >= 1,
        targetCount: 1,
        currentCount: notesCount,
        rewardXp: 100
      },
      {
        id: "cognitive-sparks",
        name: "Flashcard Builder",
        description: "Built at least 5 revision cards in your flashcard deck.",
        unlocked: flashcardsCount >= 5,
        targetCount: 5,
        currentCount: flashcardsCount,
        rewardXp: 100
      },
      {
        id: "knowledge-mastery",
        name: "Quiz Graduate",
        description: "Took your first interactive AI Active Recall Quiz.",
        unlocked: quizzesCount >= 1,
        targetCount: 1,
        currentCount: quizzesCount,
        rewardXp: 100
      },
      {
        id: "neuro-spark",
        name: "Streak Burner",
        description: "Maintained a 3-day active study streak.",
        unlocked: userRecord.streak >= 3,
        targetCount: 3,
        currentCount: userRecord.streak,
        rewardXp: 150
      },
      {
        id: "genius-mode",
        name: "Perfect Recall",
        description: "Scored 100% (5/5 correct answers) on any AI Quiz.",
        unlocked: perfectQuizzesCount >= 1,
        targetCount: 1,
        currentCount: perfectQuizzesCount > 0 ? 1 : 0,
        rewardXp: 200
      },
      {
        id: "neuro-scholar",
        name: "Rank Up",
        description: "Reached level 2 or higher in cognitive progression.",
        unlocked: userRecord.level >= 2,
        targetCount: 2,
        currentCount: userRecord.level,
        rewardXp: 150
      },
      {
        id: "study-beast",
        name: "Pomodoro Master",
        description: "Completed at least 5 tasks using the Pomodoro Focus Timer.",
        unlocked: tasksCount >= 5,
        targetCount: 5,
        currentCount: tasksCount,
        rewardXp: 200
      },
      {
        id: "week-streak",
        name: "Weekly Scholar",
        description: "First-time milestone for a continuous 7-day study streak.",
        unlocked: userRecord.weekBadgeEarned,
        targetCount: 1,
        currentCount: userRecord.weekBadgeEarned ? 1 : 0,
        rewardXp: 200
      },
      {
        id: "month-streak",
        name: "Consistent Thinker",
        description: "Reached a continuous 30-day study streak milestone.",
        unlocked: userRecord.monthlyBadgeEarned,
        targetCount: 1,
        currentCount: userRecord.monthlyBadgeEarned ? 1 : 0,
        rewardXp: 300
      },
      {
        id: "streak-60",
        name: "Bi-Monthly Scholar",
        description: "Reached a continuous 60-day study streak milestone.",
        unlocked: userRecord.streak60Earned,
        targetCount: 1,
        currentCount: userRecord.streak60Earned ? 1 : 0,
        rewardXp: 400
      },
      {
        id: "streak-90",
        name: "Quarterly Master",
        description: "Reached a continuous 90-day study streak milestone.",
        unlocked: userRecord.streak90Earned,
        targetCount: 1,
        currentCount: userRecord.streak90Earned ? 1 : 0,
        rewardXp: 500
      },
      {
        id: "streak-180",
        name: "Semester Champion",
        description: "Reached a continuous 180-day study streak milestone.",
        unlocked: userRecord.streak180Earned,
        targetCount: 1,
        currentCount: userRecord.streak180Earned ? 1 : 0,
        rewardXp: 750
      },
      {
        id: "streak-365",
        name: "Yearly Legend",
        description: "Achieved a massive 365-day (1 year) continuous study streak!",
        unlocked: userRecord.streak365Earned,
        targetCount: 1,
        currentCount: userRecord.streak365Earned ? 1 : 0,
        rewardXp: 1500
      }
    ];

    return NextResponse.json(achievements);
  } catch (error) {
    console.error("Error fetching achievements:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
