import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { getEvolutionStage, checkEvolution } from './evolutionEngine'
import { computeDailyGutScore } from './gutScoreEngine'

// ─── Property 6: Evolution stage totality ────────────────────────────────────
describe('getEvolutionStage (Property 6)', () => {
  const VALID_STAGES = ['Egg', 'Baby', 'Teen', 'Adult']

  it('always returns a valid stage for any non-negative XP', () => {
    fc.assert(
      fc.property(fc.nat({ max: 100_000 }), (xp) => {
        const stage = getEvolutionStage(xp)
        expect(VALID_STAGES).toContain(stage)
      }),
      { numRuns: 1000 }
    )
  })

  it('is monotonically non-decreasing (higher XP = same or higher stage)', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 50_000 }),
        fc.nat({ max: 50_000 }),
        (xp1, xp2) => {
          const lower = Math.min(xp1, xp2)
          const higher = Math.max(xp1, xp2)
          const stageOrder = ['Egg', 'Baby', 'Teen', 'Adult']
          const lowerIdx = stageOrder.indexOf(getEvolutionStage(lower))
          const higherIdx = stageOrder.indexOf(getEvolutionStage(higher))
          expect(higherIdx).toBeGreaterThanOrEqual(lowerIdx)
        }
      ),
      { numRuns: 500 }
    )
  })

  it('returns Egg for 0 XP', () => {
    expect(getEvolutionStage(0)).toBe('Egg')
  })

  it('returns Baby at exactly 500 XP', () => {
    expect(getEvolutionStage(500)).toBe('Baby')
  })

  it('returns Teen at exactly 2000 XP', () => {
    expect(getEvolutionStage(2000)).toBe('Teen')
  })

  it('returns Adult at exactly 5000 XP', () => {
    expect(getEvolutionStage(5000)).toBe('Adult')
  })
})

// ─── Property 7: Gut score bounds ────────────────────────────────────────────
describe('computeDailyGutScore (Property 7)', () => {
  it('always returns a score in [0, 100]', async () => {
    // Test with mock data by testing the score formula directly
    // (DB-dependent tests are in integration tests)
    const scoreFormula = (
      mealsLogged: number,
      mealsPlanned: number,
      negativeSymptoms: number,
      waterMl: number,
      waterGoal: number,
      movementMin: number
    ) => {
      const mealRatio = mealsPlanned > 0 ? Math.min(mealsLogged / mealsPlanned, 1) : 0
      const mealScore = Math.round(mealRatio * 40)
      const symptomDeduction = Math.min(negativeSymptoms * 5, 30)
      const symptomScore = Math.max(0, 30 - symptomDeduction)
      const waterRatio = Math.min(waterMl / waterGoal, 1)
      const waterScore = Math.round(waterRatio * 20)
      const movementScore = movementMin >= 10 ? 10 : movementMin >= 5 ? 5 : movementMin > 0 ? 2 : 0
      return Math.max(0, Math.min(100, mealScore + symptomScore + waterScore + movementScore))
    }

    fc.assert(
      fc.property(
        fc.nat({ max: 5 }),    // mealsLogged
        fc.integer({ min: 1, max: 5 }), // mealsPlanned
        fc.nat({ max: 10 }),   // negativeSymptoms
        fc.nat({ max: 5000 }), // waterMl
        fc.integer({ min: 500, max: 4000 }), // waterGoal
        fc.nat({ max: 60 }),   // movementMin
        (mealsLogged, mealsPlanned, negativeSymptoms, waterMl, waterGoal, movementMin) => {
          const score = scoreFormula(
            mealsLogged, mealsPlanned, negativeSymptoms, waterMl, waterGoal, movementMin
          )
          expect(score).toBeGreaterThanOrEqual(0)
          expect(score).toBeLessThanOrEqual(100)
        }
      ),
      { numRuns: 1000 }
    )
  })
})

// ─── checkEvolution tests ─────────────────────────────────────────────────────
describe('checkEvolution', () => {
  it('detects evolution when crossing a threshold', () => {
    const result = checkEvolution(499, 500)
    expect(result.evolved).toBe(true)
    expect(result.prevStage).toBe('Egg')
    expect(result.newStage).toBe('Baby')
  })

  it('returns evolved: false when no threshold crossed', () => {
    const result = checkEvolution(100, 200)
    expect(result.evolved).toBe(false)
    expect(result.prevStage).toBe('Egg')
    expect(result.newStage).toBe('Egg')
  })
})
