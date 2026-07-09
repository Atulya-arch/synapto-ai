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

  // Fetch current user stats
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { xp: true, level: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const currentXp = user.xp;
  const currentLevel = user.level;

  const newXp = Math.max(0, currentXp + amount);
  const newLevel = Math.floor(newXp / 500) + 1;
  const leveledUp = newLevel > currentLevel;

  // Update in database
  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: newXp,
      level: newLevel,
    },
  });

  return {
    xp: newXp,
    level: newLevel,
    leveledUp,
  };
}
