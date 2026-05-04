/**
 * takeoverScheduler.ts — Schedules meal takeovers via Service Worker
 */

import { db } from '../../db/NudgeDB'
import type { TakeoverSchedule, PlannedMeal } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'

const DEFAULT_MEAL_TIMES = ['08:00', '13:00', '19:00']

/**
 * Schedule takeovers based on the morning intent meal plan.
 * Falls back to default times if no meals are planned.
 */
export async function scheduleTakeovers(
  userId: string,
  meals: PlannedMeal[]
): Promise<void> {
  const times = meals.length > 0
    ? meals.map((m) => m.plannedTime)
    : DEFAULT_MEAL_TIMES

  const dateStr = today()

  // Clear existing unresolved takeovers for today
  const existing = await db.takeoverSchedule
    .where('userId')
    .equals(userId)
    .filter((t) => !t.resolved && !t.fired)
    .toArray()
  await Promise.all(existing.map((t) => db.takeoverSchedule.delete(t.id)))

  // Create new takeover schedules
  const schedules: TakeoverSchedule[] = times.map((time) => {
    const [h, m] = time.split(':').map(Number)
    const fireAt = new Date()
    fireAt.setHours(h, m, 0, 0)
    // If time has already passed today, skip
    if (fireAt.getTime() <= Date.now()) return null as unknown as TakeoverSchedule

    return {
      id: nanoid(),
      userId,
      type: 'meal' as const,
      scheduledFor: fireAt.getTime(),
      fired: false,
      snoozedCount: 0,
      resolved: false,
    }
  }).filter(Boolean)

  await db.takeoverSchedule.bulkAdd(schedules)

  // Notify Service Worker
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    schedules.forEach((s) => {
      navigator.serviceWorker.controller!.postMessage({
        type: 'SCHEDULE_ALARM',
        alarm: {
          id: s.id,
          type: 'takeover',
          fireAt: s.scheduledFor,
          payload: { userId, takeoverId: s.id },
        },
      })
    })
  }
}

/**
 * Schedule the morning intent reminder at 10:00 if intent not completed.
 */
export async function scheduleMorningIntentReminder(userId: string): Promise<void> {
  const fireAt = new Date()
  fireAt.setHours(10, 0, 0, 0)
  if (fireAt.getTime() <= Date.now()) return

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SCHEDULE_ALARM',
      alarm: {
        id: `morning-intent-${userId}-${today()}`,
        type: 'morning-intent',
        fireAt: fireAt.getTime(),
        payload: { userId },
      },
    })
  }
}

/**
 * Mark a takeover as resolved.
 */
export async function resolveTakeover(takeoverId: string): Promise<void> {
  await db.takeoverSchedule.update(takeoverId, { resolved: true, fired: true })
}

/**
 * Increment snooze count for a takeover.
 */
export async function snoozeTakeover(takeoverId: string): Promise<number> {
  const takeover = await db.takeoverSchedule.get(takeoverId)
  if (!takeover) return 0
  const newCount = takeover.snoozedCount + 1
  await db.takeoverSchedule.update(takeoverId, { snoozedCount: newCount })
  return newCount
}
