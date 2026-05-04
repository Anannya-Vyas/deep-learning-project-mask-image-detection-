/**
 * water.test.ts — Property tests for hydration service
 *
 * Property 12: calculateDailyTarget(w) always returns a multiple of 50
 * for any positive weight.
 * Validates: Requirements 5.1
 */

import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { calculateDailyTarget } from './hydrationService'

/**
 * **Validates: Requirements 5.1**
 *
 * Property 12: calculateDailyTarget always returns a multiple of 50
 * for any positive weight.
 */
describe('Property 12: Hydration target rounding', () => {
  it('calculateDailyTarget always returns a multiple of 50 for any positive weight', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 1, max: 300, noNaN: true }),
        (weightKg) => {
          const target = calculateDailyTarget(weightKg)
          expect(target % 50).toBe(0)
          expect(target).toBeGreaterThan(0)
        }
      ),
      { numRuns: 1000 }
    )
  })

  it('calculateDailyTarget matches formula for known weights', () => {
    // 70kg: 70 * 33 = 2310, round to nearest 50 = 2300
    expect(calculateDailyTarget(70)).toBe(2300)
    // 60kg: 60 * 33 = 1980, round to nearest 50 = 2000
    expect(calculateDailyTarget(60)).toBe(2000)
    // 80kg: 80 * 33 = 2640, round to nearest 50 = 2650
    expect(calculateDailyTarget(80)).toBe(2650)
  })
})
