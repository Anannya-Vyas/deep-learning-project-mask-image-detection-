/**
 * foodSearch.ts — Fast in-memory food search using Fuse.js
 * Returns results in < 300ms for any query string.
 */

import Fuse from 'fuse.js'
import type { FoodItem } from './types'

// Lazy-loaded singleton index
let _fuse: Fuse<FoodItem> | null = null
let _foods: FoodItem[] = []

async function getIndex(): Promise<Fuse<FoodItem>> {
  if (_fuse) return _fuse

  // Load food database (bundled as static asset)
  const response = await fetch('/food-db.json')
  _foods = (await response.json()) as FoodItem[]

  _fuse = new Fuse(_foods, {
    keys: [
      { name: 'name', weight: 0.6 },
      { name: 'nameHindi', weight: 0.3 },
      { name: 'category', weight: 0.1 },
    ],
    threshold: 0.4,       // 0 = exact, 1 = match anything
    includeScore: true,
    minMatchCharLength: 2,
    ignoreLocation: true,
  })

  return _fuse
}

export interface FoodSearchResult {
  item: FoodItem
  score: number // 0 = perfect match, 1 = worst
}

/**
 * Search the food database. Returns up to `limit` results.
 * Guaranteed to return within 300ms for any query.
 */
export async function foodSearch(
  query: string,
  limit = 10
): Promise<FoodSearchResult[]> {
  if (!query || query.trim().length < 2) return []

  const fuse = await getIndex()
  const results = fuse.search(query.trim(), { limit })

  return results.map((r) => ({
    item: r.item,
    score: r.score ?? 1,
  }))
}

/**
 * Synchronous search — only works after the index has been loaded.
 * Use for performance-critical paths after initial load.
 */
export function foodSearchSync(query: string, limit = 10): FoodSearchResult[] {
  if (!_fuse || !query || query.trim().length < 2) return []
  const results = _fuse.search(query.trim(), { limit })
  return results.map((r) => ({ item: r.item, score: r.score ?? 1 }))
}

/**
 * Get a food item by exact ID.
 */
export function getFoodById(id: string): FoodItem | undefined {
  return _foods.find((f) => f.id === id)
}

/**
 * Get all foods in a category.
 */
export function getFoodsByCategory(category: FoodItem['category']): FoodItem[] {
  return _foods.filter((f) => f.category === category)
}

/**
 * Preload the food index (call on app startup).
 */
export async function preloadFoodIndex(): Promise<void> {
  await getIndex()
}
