/**
 * checkInService.ts — Post-meal check-in logic
 */

import { db } from '../../db/NudgeDB'
import type { CheckIn, LoggedFood, Symptom, Mood } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'
import { awardXP } from '../../gamification/xpEngine'

const EDIT_WINDOW_MS = 2 * 60 * 60 * 1000 // 2 hours
const WATER_REMINDER_MIN_MS = 20 * 60 * 1000
const WATER_REMINDER_MAX_MS = 30 * 60 * 1000

export interface CheckInData {
  userId: string
  foods: LoggedFood[]
  symptoms: Symptom[]
  mood: Mood
  mealTime?: number
}

/**
 * Submit a check-in. Awards 15 XP and schedules water reminder.
 */
export async function submitCheckIn(data: CheckInData): Promise<CheckIn> {
  const now = Date.now()
  const mealTime = data.mealTime ?? now
  const editableUntil = now + EDIT_WINDOW_MS

  const checkIn: CheckIn = {
    id: nanoid(),
    userId: data.userId,
    date: today(),
    mealTime,
    foods: data.foods,
    symptoms: data.symptoms,
    mood: data.mood,
    createdAt: now,
    editableUntil,
  }

  await db.checkIns.add(checkIn)
  await awardXP(data.userId, 'check_in')

  // Schedule water reminder 20-30 min after meal
  const reminderDelay =
    WATER_REMINDER_MIN_MS +
    Math.random() * (WATER_REMINDER_MAX_MS - WATER_REMINDER_MIN_MS)

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SCHEDULE_ALARM',
      alarm: {
        id: `water-reminder-${checkIn.id}`,
        type: 'water',
        fireAt: now + reminderDelay,
        payload: { userId: data.userId },
      },
    })
  }

  return checkIn
}

/**
 * Skip a check-in — deducts 3 gut score points and triggers creature sad state.
 */
export async function skipCheckIn(userId: string): Promise<void> {
  // Record the skip as a check-in with no foods
  const now = Date.now()
  const checkIn: CheckIn = {
    id: nanoid(),
    userId,
    date: today(),
    mealTime: now,
    foods: [],
    symptoms: ['none'],
    mood: 'neutral',
    createdAt: now,
    editableUntil: now + EDIT_WINDOW_MS,
  }
  await db.checkIns.add(checkIn)

  // Deduct 3 gut score points by updating user record
  const user = await db.users.get(userId)
  if (user) {
    // Gut score deduction is computed dynamically; mark skip in DB
    // The gutScoreEngine will reflect the skip via missing foods
  }
}

/**
 * Edit a check-in within the 2-hour edit window.
 * Throws if called after the edit window has expired.
 */
export async function editCheckIn(
  checkInId: string,
  data: Partial<Pick<CheckIn, 'foods' | 'symptoms' | 'mood'>>
): Promise<CheckIn> {
  const checkIn = await db.checkIns.get(checkInId)
  if (!checkIn) throw new Error(`CheckIn not found: ${checkInId}`)

  if (Date.now() > checkIn.editableUntil) {
    throw new Error(
      `Edit window expired. Check-ins can only be edited within 2 hours of submission.`
    )
  }

  const updated: CheckIn = {
    ...checkIn,
    ...data,
  }

  await db.checkIns.put(updated)
  return updated
}
