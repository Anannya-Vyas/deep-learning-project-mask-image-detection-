/**
 * morningIntentService.ts — Morning Intent Engine
 * Handles daily eating plan creation, storage, and skip tracking.
 */

import { db } from '../../db/NudgeDB'
import type { MorningIntent, PlannedMeal } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'
import { awardXP } from '../../gamification/xpEngine'

const MAX_MEALS_PER_INTENT = 5

/**
 * Get today's morning intent for a user.
 * Returns null if no intent has been set today.
 */
export async function getTodayIntent(userId: string): Promise<MorningIntent | null> {
  const dateStr = today()
  const intent = await db.morningIntents
    .where('[userId+date]')
    .equals([userId, dateStr])
    .first()
  return intent ?? null
}

/**
 * Save a morning intent for today.
 * Enforces max 5 meals per intent.
 * Awards 20 XP on completion.
 */
export async function saveIntent(
  userId: string,
  meals: PlannedMeal[]
): Promise<MorningIntent> {
  if (meals.length > MAX_MEALS_PER_INTENT) {
    throw new Error(
      `Too many meals: maximum is ${MAX_MEALS_PER_INTENT}, got ${meals.length}`
    )
  }

  const dateStr = today()

  // Check if intent already exists for today
  const existing = await getTodayIntent(userId)
  if (existing) {
    // Update existing intent
    await db.morningIntents.update(existing.id, { meals, skipped: false })
    return { ...existing, meals, skipped: false }
  }

  const intent: MorningIntent = {
    id: nanoid(),
    userId,
    date: dateStr,
    meals,
    skipped: false,
    createdAt: Date.now(),
  }

  await db.morningIntents.add(intent)
  await awardXP(userId, 'morning_intent')
  return intent
}

/**
 * Record a skipped morning intent for today.
 * Reduces streak eligibility for the day.
 */
export async function recordSkip(userId: string): Promise<void> {
  const dateStr = today()
  const existing = await getTodayIntent(userId)

  if (existing) {
    await db.morningIntents.update(existing.id, { skipped: true })
  } else {
    const intent: MorningIntent = {
      id: nanoid(),
      userId,
      date: dateStr,
      meals: [],
      skipped: true,
      createdAt: Date.now(),
    }
    await db.morningIntents.add(intent)
  }
}

/**
 * Check if the user needs to set their morning intent.
 * Returns true if it's between 06:00-10:00 and no intent exists for today.
 */
export async function needsMorningIntent(userId: string): Promise<boolean> {
  const hour = new Date().getHours()
  if (hour < 6 || hour >= 10) return false
  const intent = await getTodayIntent(userId)
  return !intent
}
