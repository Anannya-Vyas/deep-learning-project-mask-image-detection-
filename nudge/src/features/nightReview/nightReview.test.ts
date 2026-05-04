import { describe, it, expect, beforeAll } from 'vitest'
import { generateNightReview } from './nightReviewService'

// Property 15: Night review idempotency
describe('generateNightReview idempotency (Property 15)', () => {
  beforeAll(async () => {
    // fake-indexeddb is auto-loaded via setup.ts
  })

  it('calling generateNightReview twice for same (userId, date) returns identical results', async () => {
    const userId = 'test-user-idempotent'
    const date = '2025-01-15'

    // First call
    const review1 = await generateNightReview(userId, date)
    // Second call — should return the same stored record
    const review2 = await generateNightReview(userId, date)

    expect(review1.id).toBe(review2.id)
    expect(review1.gutScore).toBe(review2.gutScore)
    expect(review1.date).toBe(review2.date)
    expect(review1.userId).toBe(review2.userId)
  })
})
