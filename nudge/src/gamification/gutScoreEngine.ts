/**
 * gutScoreEngine.ts — Daily gut health score computation
 * Score: 0–100, never negative
 * Weights: meals (40%), symptoms (30%), water (20%), movement (10%)
 */

import { db } from '../db/NudgeDB'

export interface GutScoreBreakdown {
  total: number        // 0–100, clamped
  mealScore: number    // 0–40
  symptomScore: number // 0–30
  waterScore: number   // 0–20
  movementScore: number // 0–10
  mealsLogged: number
  mealsPlanned: number
  waterMl: number
  waterGoalMl: number
  movementMin: number
  symptomsCount: number
  checkInsCompleted: number
}

/**
 * Compute the daily gut health score for a user on a given date.
 * Returns a score in [0, 100] — never negative.
 */
export async function computeDailyGutScore(
  userId: string,
  date: string
): Promise<GutScoreBreakdown> {
  const user = await db.users.get(userId)
  const dailyWaterGoal = user ? Math.round((user.weightKg * 33) / 50) * 50 : 2000

  // ── Meals (40 points) ──────────────────────────────────────────────────────
  const intent = await db.morningIntents
    .where('[userId+date]')
    .equals([userId, date])
    .first()
  const mealsPlanned = intent?.meals?.length ?? 3 // default 3 if no intent
  const checkIns = await db.checkIns
    .where('[userId+date]')
    .equals([userId, date])
    .toArray()
  const mealsLogged = checkIns.length
  const mealRatio = mealsPlanned > 0 ? Math.min(mealsLogged / mealsPlanned, 1) : 0
  const mealScore = Math.round(mealRatio * 40)

  // ── Symptoms (30 points) ───────────────────────────────────────────────────
  // Start at 30, deduct for each negative symptom
  const allSymptoms = checkIns.flatMap((c) => c.symptoms)
  const negativeSymptoms = allSymptoms.filter((s) => s !== 'none')
  const symptomsCount = negativeSymptoms.length
  const symptomDeduction = Math.min(symptomsCount * 5, 30)
  const symptomScore = Math.max(0, 30 - symptomDeduction)

  // ── Water (20 points) ──────────────────────────────────────────────────────
  const waterLogs = await db.waterLogs
    .where('[userId+date]')
    .equals([userId, date])
    .toArray()
  const waterMl = waterLogs.reduce((sum, l) => sum + l.amountMl, 0)
  const waterRatio = Math.min(waterMl / dailyWaterGoal, 1)
  const waterScore = Math.round(waterRatio * 20)

  // ── Movement (10 points) ───────────────────────────────────────────────────
  const movementLogs = await db.movementLogs
    .where('[userId+date]')
    .equals([userId, date])
    .toArray()
  const movementMin = movementLogs.reduce((sum, l) => sum + l.durationMin, 0)
  const movementScore = movementMin >= 10 ? 10 : movementMin >= 5 ? 5 : movementMin > 0 ? 2 : 0

  // ── Total ──────────────────────────────────────────────────────────────────
  const total = Math.max(0, Math.min(100, mealScore + symptomScore + waterScore + movementScore))

  return {
    total,
    mealScore,
    symptomScore,
    waterScore,
    movementScore,
    mealsLogged,
    mealsPlanned,
    waterMl,
    waterGoalMl: dailyWaterGoal,
    movementMin,
    symptomsCount,
    checkInsCompleted: checkIns.length,
  }
}
