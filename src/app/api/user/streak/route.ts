import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id;

  try {
    const { action } = await req.json();
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, level: true, streak: true, streakFreezes: true, prevStreak: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (action === "buy-freeze") {
      const cost = 200;
      if (user.xp < cost) {
        return NextResponse.json({ error: "Insufficient XP" }, { status: 400 });
      }

      const newXp = user.xp - cost;
      const newLevel = Math.floor(newXp / 500) + 1;

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          xp: newXp,
          level: newLevel,
          streakFreezes: { increment: 1 }
        },
        select: { xp: true, level: true, streak: true, streakFreezes: true, prevStreak: true }
      });

      return NextResponse.json(updatedUser);

    } else if (action === "repair-streak") {
      const cost = 150;
      if (user.xp < cost) {
        return NextResponse.json({ error: "Insufficient XP" }, { status: 400 });
      }

      if (user.prevStreak <= 1) {
        return NextResponse.json({ error: "No breakable streak to repair" }, { status: 400 });
      }

      const newXp = user.xp - cost;
      const newLevel = Math.floor(newXp / 500) + 1;
      const restoredStreak = user.prevStreak;
      
      const weekBadgeRestored = restoredStreak >= 7;
      const monthBadgeRestored = restoredStreak >= 30;
      const streak60Restored = restoredStreak >= 60;
      const streak90Restored = restoredStreak >= 90;
      const streak180Restored = restoredStreak >= 180;
      const streak365Restored = restoredStreak >= 365;

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          xp: newXp,
          level: newLevel,
          streak: restoredStreak,
          prevStreak: 0,
          weekBadgeEarned: weekBadgeRestored,
          monthlyBadgeEarned: monthBadgeRestored,
          streak60Earned: streak60Restored,
          streak90Earned: streak90Restored,
          streak180Earned: streak180Restored,
          streak365Earned: streak365Restored
        },
        select: { xp: true, level: true, streak: true, streakFreezes: true, prevStreak: true }
      });

      return NextResponse.json(updatedUser);

    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

  } catch (error) {
    console.error("Error managing streak operations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
