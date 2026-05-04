import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { creatureStateMachine } from './creatureStateMachine'
import type { CreatureState } from '../../db/types'

const VALID_STATES: CreatureState[] = [
  'healthy', 'happy', 'hungry', 'bloated', 'tired', 'sad',
  'anxious', 'sick', 'sleeping', 'celebrating', 'evolving', 'accessorized',
]

// Property 10: Creature state totality
describe('creatureStateMachine (Property 10)', () => {
  it('always returns a valid state for any gutScore in [0, 100]', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.float({ min: 0, max: 24, noNaN: true }),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.integer({ min: 0, max: 5 }),
        (gutScore, hoursSinceLastMeal, isDehydrated, hasNegativeSymptom,
         isEvolving, isCelebrating, hasAccessories, isNightTime, consecutiveMissedMeals) => {
          const state = creatureStateMachine({
            gutScore,
            hoursSinceLastMeal,
            isDehydrated,
            hasNegativeSymptom,
            isEvolving,
            isCelebrating,
            hasAccessories,
            isNightTime,
            consecutiveMissedMeals,
          })
          expect(VALID_STATES).toContain(state)
        }
      ),
      { numRuns: 1000 }
    )
  })

  it('returns evolving when isEvolving is true (highest priority)', () => {
    const state = creatureStateMachine({
      gutScore: 0,
      hoursSinceLastMeal: 24,
      isDehydrated: true,
      hasNegativeSymptom: true,
      isEvolving: true,
      isCelebrating: false,
      hasAccessories: false,
      isNightTime: false,
      consecutiveMissedMeals: 5,
    })
    expect(state).toBe('evolving')
  })

  it('returns healthy for high gut score with no issues', () => {
    const state = creatureStateMachine({
      gutScore: 90,
      hoursSinceLastMeal: 2,
      isDehydrated: false,
      hasNegativeSymptom: false,
      isEvolving: false,
      isCelebrating: false,
      hasAccessories: false,
      isNightTime: false,
      consecutiveMissedMeals: 0,
    })
    expect(state).toBe('healthy')
  })

  it('returns sick for low gut score with negative symptoms', () => {
    const state = creatureStateMachine({
      gutScore: 20,
      hoursSinceLastMeal: 2,
      isDehydrated: false,
      hasNegativeSymptom: true,
      isEvolving: false,
      isCelebrating: false,
      hasAccessories: false,
      isNightTime: false,
      consecutiveMissedMeals: 0,
    })
    expect(state).toBe('sick')
  })
})
