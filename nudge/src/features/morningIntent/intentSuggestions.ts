/**
 * intentSuggestions.ts — AI-powered meal suggestions for morning intent
 * Uses last 30 days of check-in data to suggest gut-friendly foods.
 */

import { db } from '../../db/NudgeDB'
import type { FoodItem } from '../../food/types'
import { getFoodById } from '../../food/foodSearch'

export interface MealSuggestion {
  foodId: string
  foodName: string
  gutImpactScore: number
  reason: string
  bestTimeToEat: FoodItem['bestTimeToEat']
}

/**
 * Generate meal suggestions for a user based on their history.
 * Returns top 5 foods by positive gut impact from the last 30 days.
 */
export async function generateSuggestions(userId: string): Promise<MealSuggestion[]> {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000

  // Get recent check-ins
  const checkIns = await db.checkIns
    .where('userId')
    .equals(userId)
    .filter((c) => c.createdAt >= thirtyDaysAgo)
    .toArray()

  if (checkIns.length === 0) {
    return getDefaultSuggestions()
  }

  // Build food → symptom map
  const foodSymptomMap = new Map<string, { positive: number; total: number; name: string }>()

  for (const checkIn of checkIns) {
    const hasNegativeSymptom = checkIn.symptoms.some((s) => s !== 'none')
    for (const food of checkIn.foods) {
      const existing = foodSymptomMap.get(food.foodId) ?? {
        positive: 0,
        total: 0,
        name: food.foodName,
      }
      existing.total++
      if (!hasNegativeSymptom) existing.positive++
      foodSymptomMap.set(food.foodId, existing)
    }
  }

  // Score foods by positive rate × gut impact score
  const scored: Array<{ foodId: string; score: number; name: string }> = []
  for (const [foodId, stats] of foodSymptomMap.entries()) {
    if (stats.total < 2) continue // need at least 2 data points
    const positiveRate = stats.positive / stats.total
    const foodItem = getFoodById(foodId)
    const gutScore = foodItem?.gutImpactScore ?? 5
    scored.push({ foodId, score: positiveRate * gutScore, name: stats.name })
  }

  scored.sort((a, b) => b.score - a.score)
  const top5 = scored.slice(0, 5)

  return top5.map(({ foodId, name }) => {
    const item = getFoodById(foodId)
    return {
      foodId,
      foodName: name,
      gutImpactScore: item?.gutImpactScore ?? 5,
      reason: 'You felt great after eating this recently',
      bestTimeToEat: item?.bestTimeToEat ?? 'any',
    }
  })
}

/**
 * Default suggestions for new users with no history.
 */
function getDefaultSuggestions(): MealSuggestion[] {
  const defaults = [
    { id: 'plain-idli', reason: 'Light and easy to digest — great for breakfast' },
    { id: 'moong-dal', reason: 'Gentle on the stomach, high protein' },
    { id: 'khichdi', reason: 'The ultimate gut-friendly comfort food' },
    { id: 'curd-rice', reason: 'Probiotic-rich, cooling, and easy to digest' },
    { id: 'plain-chaas', reason: 'Excellent for digestion and hydration' },
  ]

  return defaults.map(({ id, reason }) => {
    const item = getFoodById(id)
    return {
      foodId: id,
      foodName: item?.name ?? id,
      gutImpactScore: item?.gutImpactScore ?? 8,
      reason,
      bestTimeToEat: item?.bestTimeToEat ?? 'any',
    }
  })
}
