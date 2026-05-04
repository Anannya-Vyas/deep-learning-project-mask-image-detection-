/**
 * hydrationService.ts — Water Intelligence System
 */

import { db } from '../../db/NudgeDB'
import type { WaterLog } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'
import { awardXP } from '../../gamification/xpEngine'

/**
 * Calculate daily hydration target in ml.
 * Formula: weight_kg × 33, rounded to nearest 50 ml.
 */
export function calculateDailyTarget(weightKg: number): number {
  return Math.round((weightKg * 33) / 50) * 50
}

/**
 * Log water intake. Awards 5 XP per 250ml up to daily target.
 */
export async function logWater(userId: string, ml: number): Promise<WaterLog> {
  const now = Date.now()
  const dateStr = today()

  const log: WaterLog = {
    id: nanoid(),
    userId,
    date: dateStr,
    amountMl: ml,
    loggedAt: now,
  }

  await db.waterLogs.add(log)

  // Award 5 XP per 250ml, up to daily target
  const user = await db.users.get(userId)
  if (user) {
    const dailyTarget = calculateDailyTarget(user.weightKg)
    const existingLogs = await db.waterLogs
      .where('[userId+date]')
      .equals([userId, dateStr])
      .toArray()
    const totalBefore = existingLogs.reduce((sum, l) => sum + l.amountMl, 0) - ml
    const totalAfter = totalBefore + ml

    // Only award XP for ml that brings us up to (not over) the target
    const countableNew = Math.max(0, Math.min(totalAfter, dailyTarget) - Math.min(totalBefore, dailyTarget))
    const xpGlasses = Math.floor(countableNew / 250)
    for (let i = 0; i < xpGlasses; i++) {
      await awardXP(userId, 'water_glass')
    }

    // Check if daily target met — award 25 XP bonus + celebrating state
    if (totalBefore < dailyTarget && totalAfter >= dailyTarget) {
      await awardXP(userId, 'water_target')
      // Update creature state to celebrating
      await db.users.update(userId, { creatureState: 'celebrating' })
    }
  }

  return log
}

/**
 * Get total water logged today for a user.
 */
export async function getTodayWater(userId: string): Promise<number> {
  const logs = await db.waterLogs
    .where('[userId+date]')
    .equals([userId, today()])
    .toArray()
  return logs.reduce((sum, l) => sum + l.amountMl, 0)
}

/**
 * Check if the 14:00 hydration takeover should trigger.
 * Returns true if no water logged by 14:00.
 */
export async function checkHydrationTakeover(userId: string): Promise<boolean> {
  const hour = new Date().getHours()
  if (hour < 14) return false

  const totalMl = await getTodayWater(userId)
  return totalMl === 0
}
