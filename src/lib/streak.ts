import { prisma } from "./prisma";

/**
 * Automatically updates the user's study streak based on calendar activity days.
 * - If last active is today, streak remains same.
 * - If last active was yesterday, streak increments by 1.
 * - If last active was more than 1 day ago, checks streak freezes or resets.
 */
export async function updateUserStreak(userId: string) {
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { 
          streak: true, 
          lastActive: true, 
          streakFreezes: true,
          weekBadgeEarned: true,
          monthlyBadgeEarned: true,
          streak60Earned: true,
          streak90Earned: true,
          streak180Earned: true,
          streak365Earned: true
        }
      });

      if (!user) return;

      const now = new Date();
      const lastActive = new Date(user.lastActive);

      // Normalize dates to midnights for pure calendar day differences
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const lastMidnight = new Date(lastActive.getFullYear(), lastActive.getMonth(), lastActive.getDate());

      const diffTime = todayMidnight.getTime() - lastMidnight.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        // Already active today, streak remains the same
        return;
      }

      let newStreak = user.streak;
      let streakFreezesUsed = 0;
      let prevStreakVal = 0;
      let weekBadgeEarned = user.weekBadgeEarned;
      let monthlyBadgeEarned = user.monthlyBadgeEarned;
      let streak60Earned = user.streak60Earned;
      let streak90Earned = user.streak90Earned;
      let streak180Earned = user.streak180Earned;
      let streak365Earned = user.streak365Earned;

      if (diffDays === 1) {
        // Consecutive day! Increment streak
        newStreak += 1;
      } else {
        // Broke streak! Check if we have a Streak Freeze
        if (user.streakFreezes > 0) {
          streakFreezesUsed = 1;
          // Keep current streak intact!
        } else {
          // Broke consecutive streak, save the old streak for repair, reset current streak to 1, and reset weekly badge
          prevStreakVal = user.streak;
          newStreak = 1;
          weekBadgeEarned = false;
        }
      }

      // Week/Month/Year badges checks
      if (newStreak >= 7 && !weekBadgeEarned) {
        weekBadgeEarned = true;
      }
      if (newStreak >= 30 && !monthlyBadgeEarned) {
        monthlyBadgeEarned = true;
      }
      if (newStreak >= 60 && !streak60Earned) {
        streak60Earned = true;
      }
      if (newStreak >= 90 && !streak90Earned) {
        streak90Earned = true;
      }
      if (newStreak >= 180 && !streak180Earned) {
        streak180Earned = true;
      }
      if (newStreak >= 365 && !streak365Earned) {
        streak365Earned = true;
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          streak: newStreak,
          lastActive: now,
          streakFreezes: { decrement: streakFreezesUsed },
          prevStreak: prevStreakVal,
          weekBadgeEarned,
          monthlyBadgeEarned,
          streak60Earned,
          streak90Earned,
          streak180Earned,
          streak365Earned
        }
      });
    });
  } catch (err) {
    console.error("Failed to update user streak atomically:", err);
  }
}
