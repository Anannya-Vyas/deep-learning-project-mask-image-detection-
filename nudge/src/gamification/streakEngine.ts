/**
 * streakEngine.ts — Daily streak computation
 * A streak day requires: morningIntent + at least 1 checkIn + nightReview
 */

import { db } from '../db/NudgeDB'
import { toDateString } from '../utils/date'

/**
 * Compute the current consecutive streak for a user.
 * Counts backwards from today until a day is found that doesn't have
 * all three required completions.
 */
export async function computeStreak(userId: string): Promise<number> {
  let streak = 0
  const today = new Date()

  for (let i = 0; i < 365; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    const dateStr = toDateString(date)

    const hasIntent = await db.morningIntents
      .where('[userId+date]')
      .equals([userId, dateStr])
      .filter((r) => !r.skipped)
      .count()

    const hasCheckIn = await db.checkIns
      .where('[userId+date]')
      .equals([userId, dateStr])
      .count()

    const hasNightReview = await db.nightReviews
      .where('[userId+date]')
      .equals([userId, dateStr])
      .count()

    if (hasIntent > 0 && hasCheckIn > 0 && hasNightReview > 0) {
      streak++
    } else {
      // Allow today to be incomplete (streak not broken yet)
      if (i === 0) continue
      break
    }
  }

  return streak
}

/**
 * Mark a streak as broken for a specific date.
 * Updates the user's currentStreak in the DB.
 */
export async function updateStreakInDB(userId: string): Promise<number> {
  const streak = await computeStreak(userId)
  const user = await db.users.get(userId)
  if (!user) return streak

  const longestStreak = Math.max(user.longestStreak ?? 0, streak)
  await db.users.update(userId, { currentStreak: streak, longestStreak })
  return streak
}

/**
 * Check if a specific date qualifies as a streak day.
 */
export async function isStreakDay(userId: string, date: string): Promise<boolean> {
  const hasIntent = await db.morningIntents
    .where('[userId+date]')
    .equals([userId, date])
    .filter((r) => !r.skipped)
    .count()

  const hasCheckIn = await db.checkIns
    .where('[userId+date]')
    .equals([userId, date])
    .count()

  const hasNightReview = await db.nightReviews
    .where('[userId+date]')
    .equals([userId, date])
    .count()

  return hasIntent > 0 && hasCheckIn > 0 && hasNightReview > 0
}
