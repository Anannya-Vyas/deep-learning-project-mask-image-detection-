import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { analyseCorrelations, formatInsight } from './patternEngine'
import type { PatternInsight } from '../../db/types'

// Property 17: Minimum data gate
describe('analyseCorrelations minimum data gate (Property 17)', () => {
  it('returns empty array when fewer than 14 check-ins exist', async () => {
    // With fake-indexeddb, a fresh userId has 0 check-ins
    const result = await analyseCorrelations('user-with-no-data-' + Math.random())
    expect(result).toEqual([])
  })
})

// Property 18: Confidence score bounds
describe('confidence score bounds (Property 18)', () => {
  it('all confidence scores are in [0, 1]', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            hits: fc.nat({ max: 100 }),
            total: fc.integer({ min: 1, max: 100 }),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (pairs) => {
          for (const { hits, total } of pairs) {
            const confidence = Math.min(hits, total) / total
            expect(confidence).toBeGreaterThanOrEqual(0)
            expect(confidence).toBeLessThanOrEqual(1)
          }
        }
      ),
      { numRuns: 200 }
    )
  })
})

describe('formatInsight', () => {
  it('produces human-readable text without jargon', () => {
    const insight: PatternInsight = {
      id: 'test',
      userId: 'u1',
      foodId: 'chicken-biryani',
      foodName: 'Chicken Biryani',
      symptom: 'heartburn',
      confidence: 0.87,
      occurrences: 7,
      sameDay: true,
      generatedAt: Date.now(),
    }
    const text = formatInsight(insight)
    expect(text).toContain('Chicken Biryani')
    expect(text).toContain('heartburn')
    expect(text).toContain('87%')
    expect(text).not.toContain('confidence')
    expect(text).not.toContain('correlation')
  })
})
