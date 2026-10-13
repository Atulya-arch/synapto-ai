import { prisma } from "./prisma";

export interface XpResult {
  xp: number;
  level: number;
  leveledUp: boolean;
}

/**
 * Awards XP to a user, handles level calculations, and saves the updates to the database.
 * Level formula: Level = Math.floor(XP / 500) + 1
 * 
 * @param userId - The ID of the user to award XP to
 * @param amount - The amount of XP to add (must be positive)
 */
export async function awardUserXp(userId: string, amount: number): Promise<XpResult> {
  if (amount <= 0) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, level: true },
    });
    if (!user) {
      throw new Error("User not found");
    }
    return {
      xp: user.xp,
      level: user.level,
      leveledUp: false,
    };
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Atomic increment directly in DB to prevent lost updates under concurrency
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        xp: { increment: amount },
      },
      select: { xp: true, level: true },
    });

    // 2. Derive new level: Level = Math.floor(XP / 500) + 1
    const newLevel = Math.floor(updatedUser.xp / 500) + 1;
    const leveledUp = newLevel > updatedUser.level;

    if (leveledUp) {
      await tx.user.update({
        where: { id: userId },
        data: { level: newLevel },
      });
    }

    return {
      xp: updatedUser.xp,
      level: Math.max(updatedUser.level, newLevel),
      leveledUp,
    };
  });
}
