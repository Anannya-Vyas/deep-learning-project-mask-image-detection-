/**
 * checkIn.test.ts — Property tests for check-in service
 *
 * Property 11: editCheckIn always throws when called more than 2 hours
 * after the original submission timestamp.
 * Validates: Requirements 4.9
 */

import { describe, it, expect, beforeEach } from 'vitest'
import fc from 'fast-check'
import { db } from '../../db/NudgeDB'
import { editCheckIn } from './checkInService'
import type { CheckIn } from '../../db/types'
import { nanoid } from '../../utils/nanoid'

beforeEach(async () => {
  await db.checkIns.clear()
})

/**
 * **Validates: Requirements 4.9**
 *
 * Property 11: editCheckIn always throws when called more than 2 hours
 * after the original submission timestamp.
 */
describe('Property 11: Check-in edit window', () => {
  it('editCheckIn throws when called more than 2 hours after submission', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Extra hours beyond the 2-hour window (1 minute to 48 hours extra)
        fc.integer({ min: 1, max: 48 * 60 }),
        async (extraMinutes) => {
          const TWO_HOURS_MS = 2 * 60 * 60 * 1000
          const now = Date.now()
          const createdAt = now - TWO_HOURS_MS - extraMinutes * 60 * 1000

          const checkIn: CheckIn = {
            id: nanoid(),
            userId: 'test-user',
            date: '2024-01-01',
            mealTime: createdAt,
            foods: [],
            symptoms: ['none'],
            mood: 'neutral',
            createdAt,
            editableUntil: createdAt + TWO_HOURS_MS,
          }

          await db.checkIns.add(checkIn)

          await expect(
            editCheckIn(checkIn.id, { mood: 'good' })
          ).rejects.toThrow('Edit window expired')

          await db.checkIns.delete(checkIn.id)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('editCheckIn succeeds when called within 2 hours of submission', async () => {
    const now = Date.now()
    const checkIn: CheckIn = {
      id: nanoid(),
      userId: 'test-user',
      date: '2024-01-01',
      mealTime: now,
      foods: [],
      symptoms: ['none'],
      mood: 'neutral',
      createdAt: now,
      editableUntil: now + 2 * 60 * 60 * 1000,
    }

    await db.checkIns.add(checkIn)
    const updated = await editCheckIn(checkIn.id, { mood: 'good' })
    expect(updated.mood).toBe('good')
  })
})
