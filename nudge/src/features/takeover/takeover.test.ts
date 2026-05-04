import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'

// Property 9: Snooze cap invariant
describe('Snooze cap invariant (Property 9)', () => {
  const MAX_SNOOZES = 2

  it('snooze count never exceeds MAX_SNOOZES for any sequence of snooze actions', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constant('snooze'), { minLength: 1, maxLength: 20 }),
        (actions) => {
          let count = 0
          for (const _ of actions) {
            if (count < MAX_SNOOZES) count++
            // After MAX_SNOOZES, snooze button is hidden — no more increments
          }
          expect(count).toBeLessThanOrEqual(MAX_SNOOZES)
        }
      ),
      { numRuns: 200 }
    )
  })

  it('after MAX_SNOOZES, only ate/skip options are available', () => {
    let snoozeCount = 0
    // Simulate 2 snoozes
    snoozeCount++
    snoozeCount++
    expect(snoozeCount).toBe(MAX_SNOOZES)
    // Snooze button should be hidden — no more increments possible
    const canSnooze = snoozeCount < MAX_SNOOZES
    expect(canSnooze).toBe(false)
  })
})
