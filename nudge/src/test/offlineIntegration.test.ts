import { describe, it, expect, beforeEach, vi } from 'vitest'
import { foodSearchSync, preloadFoodIndex } from '../food/foodSearch'
import { calculateDailyTarget } from '../features/water/hydrationService'
import { getEvolutionStage } from '../gamification/evolutionEngine'
import { creatureStateMachine } from '../features/creature/creatureStateMachine'

// Simulate offline environment
const mockOffline = () => {
  Object.defineProperty(navigator, 'onLine', { value: false, writable: true })
}
const mockOnline = () => {
  Object.defineProperty(navigator, 'onLine', { value: true, writable: true })
}

describe('Offline feature parity (Property 22)', () => {
  beforeEach(() => {
    mockOffline()
  })

  it('food search works offline (sync version)', async () => {
    // Preload index first (simulates app startup)
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => {
        const fs = await import('fs')
        const path = await import('path')
        const data = fs.readFileSync(
          path.resolve(__dirname, '../../public/food-db.json'), 'utf-8'
        )
        return JSON.parse(data)
      },
    } as Response)

    await preloadFoodIndex()
    const results = foodSearchSync('biryani', 5)
    expect(results.length).toBeGreaterThan(0)
    expect(navigator.onLine).toBe(false)
  })

  it('water target calculation works offline', () => {
    expect(navigator.onLine).toBe(false)
    const target = calculateDailyTarget(70)
    expect(target).toBe(2300) // 70 * 33 = 2310, rounded to nearest 50 = 2300
    expect(target % 50).toBe(0)
  })

  it('creature state machine works offline', () => {
    expect(navigator.onLine).toBe(false)
    // gutScore 75 → happy (healthy requires ≥ 80)
    const state = creatureStateMachine({
      gutScore: 75,
      hoursSinceLastMeal: 3,
      isDehydrated: false,
      hasNegativeSymptom: false,
      isEvolving: false,
      isCelebrating: false,
      hasAccessories: false,
      isNightTime: false,
      consecutiveMissedMeals: 0,
    })
    expect(state).toBe('happy')

    // gutScore 85 → healthy
    const healthyState = creatureStateMachine({
      gutScore: 85,
      hoursSinceLastMeal: 2,
      isDehydrated: false,
      hasNegativeSymptom: false,
      isEvolving: false,
      isCelebrating: false,
      hasAccessories: false,
      isNightTime: false,
      consecutiveMissedMeals: 0,
    })
    expect(healthyState).toBe('healthy')
  })

  it('gamification engine works offline', () => {
    expect(navigator.onLine).toBe(false)
    expect(getEvolutionStage(0)).toBe('Egg')
    expect(getEvolutionStage(500)).toBe('Baby')
    expect(getEvolutionStage(2000)).toBe('Teen')
    expect(getEvolutionStage(5000)).toBe('Adult')
  })
})
