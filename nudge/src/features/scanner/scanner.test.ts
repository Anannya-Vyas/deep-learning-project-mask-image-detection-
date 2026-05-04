import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { classifyImage } from './foodScanner'

// Property 19: Scanner output invariant
describe('classifyImage (Property 19)', () => {
  it('always returns exactly 3 results', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uint8Array({ minLength: 4, maxLength: 4 }),
        async (bytes) => {
          const imageData = { data: bytes, width: 1, height: 1 } as unknown as ImageData
          const results = await classifyImage(imageData)
          expect(results).toHaveLength(3)
        }
      ),
      { numRuns: 20 }
    )
  })

  it('all confidence scores sum to ≤ 1.0', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uint8Array({ minLength: 4, maxLength: 4 }),
        async (bytes) => {
          const imageData = { data: bytes, width: 1, height: 1 } as unknown as ImageData
          const results = await classifyImage(imageData)
          const total = results.reduce((s, r) => s + r.confidence, 0)
          expect(total).toBeLessThanOrEqual(1.0 + 1e-9) // float tolerance
        }
      ),
      { numRuns: 20 }
    )
  })

  it('all confidence scores are in [0, 1]', async () => {
    const imageData = { data: new Uint8Array([100, 150, 200, 255]), width: 1, height: 1 } as unknown as ImageData
    const results = await classifyImage(imageData)
    for (const r of results) {
      expect(r.confidence).toBeGreaterThanOrEqual(0)
      expect(r.confidence).toBeLessThanOrEqual(1)
    }
  })
})
