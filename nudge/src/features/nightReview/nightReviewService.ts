import { db } from '../../db/NudgeDB'
import type { NightReview } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'
import { computeDailyGutScore } from '../../gamification/gutScoreEngine'
import { awardXP } from '../../gamification/xpEngine'
import { updateStreakInDB } from '../../gamification/streakEngine'

export async function generateNightReview(userId: string, date: string): Promise<NightReview> {
  // Check if already generated (idempotent)
  const existing = await db.nightReviews
    .where('[userId+date]')
    .equals([userId, date])
    .first()
  if (existing) return existing

  const breakdown = await computeDailyGutScore(userId, date)
  const user = await db.users.get(userId)

  // Generate one actionable suggestion based on worst factor
  let suggestion: string | undefined
  if (breakdown.mealScore < 20) {
    suggestion = "Try to log all your meals tomorrow — even a quick note helps!"
  } else if (breakdown.waterScore < 10) {
    suggestion = "You were low on water today. Set a reminder to drink a glass every 2 hours."
  } else if (breakdown.symptomScore < 20) {
    suggestion = "You had some symptoms today. Let's track what you ate to find the trigger."
  } else if (breakdown.movementScore === 0) {
    suggestion = "A 5-minute walk after dinner can make a big difference for digestion."
  }

  const review: NightReview = {
    id: nanoid(),
    userId,
    date,
    gutScore: breakdown.total,
    mealsLogged: breakdown.mealsLogged,
    mealsPlanned: breakdown.mealsPlanned,
    waterMl: breakdown.waterMl,
    waterGoalMl: breakdown.waterGoalMl,
    movementMin: breakdown.movementMin,
    symptomsCount: breakdown.symptomsCount,
    checkInsCompleted: breakdown.checkInsCompleted,
    suggestion,
    completedAt: 0, // not yet completed
  }

  await db.nightReviews.add(review)
  return review
}

export async function completeNightReview(userId: string): Promise<void> {
  const dateStr = today()
  const review = await db.nightReviews
    .where('[userId+date]')
    .equals([userId, dateStr])
    .first()

  if (!review || review.completedAt > 0) return // already completed

  await db.nightReviews.update(review.id, { completedAt: Date.now() })
  await awardXP(userId, 'night_review')
  await updateStreakInDB(userId)
}

export async function getTodayReview(userId: string): Promise<NightReview | null> {
  return (await db.nightReviews
    .where('[userId+date]')
    .equals([userId, today()])
    .first()) ?? null
}
