import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { foodSearch, preloadFoodIndex } from './foodSearch'

describe('Food Search (Property 4)', () => {
  beforeAll(async () => {
    // In test env, mock fetch with the actual food-db.json
    global.fetch = async (url: string) => {
      if (String(url).includes('food-db.json')) {
        const fs = await import('fs')
        const path = await import('path')
        const data = fs.readFileSync(
          path.resolve(__dirname, '../../public/food-db.json'),
          'utf-8'
        )
        return { json: async () => JSON.parse(data) } as Response
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }
    await preloadFoodIndex()
  })

  it('returns results within 300ms for any query of length >= 2', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 2, maxLength: 20 }),
        async (query) => {
          const start = performance.now()
          await foodSearch(query)
          const elapsed = performance.now() - start
          expect(elapsed).toBeLessThan(300)
        }
      ),
      { numRuns: 30 }
    )
  })

  it('returns empty array for queries shorter than 2 chars', async () => {
    expect(await foodSearch('')).toEqual([])
    expect(await foodSearch('a')).toEqual([])
  })

  it('finds biryani variants', async () => {
    const results = await foodSearch('biryani')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].item.name.toLowerCase()).toContain('biryani')
  })

  it('finds items by Hindi name', async () => {
    const results = await foodSearch('इडली')
    expect(results.length).toBeGreaterThan(0)
  })

  it('finds items by transliterated Hindi', async () => {
    const results = await foodSearch('idli')
    expect(results.length).toBeGreaterThan(0)
  })

  it('all results have gutImpactScore between 1 and 10', async () => {
    const results = await foodSearch('dal')
    results.forEach((r) => {
      expect(r.item.gutImpactScore).toBeGreaterThanOrEqual(1)
      expect(r.item.gutImpactScore).toBeLessThanOrEqual(10)
    })
  })
})
