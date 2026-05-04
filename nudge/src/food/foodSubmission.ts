import { db } from '../db/NudgeDB'
import type { FoodSubmission } from '../db/types'
import { nanoid } from '../utils/nanoid'

export interface SubmitFoodInput {
  userId: string
  name: string
  nameHindi?: string
  category: string
  spiceLevel: FoodSubmission['spiceLevel']
  gutImpactScore: number
}

/**
 * Submit a user-defined food item not found in the main database.
 * Stored locally with flaggedForInclusion: true for future review.
 */
export async function submitCustomFood(input: SubmitFoodInput): Promise<FoodSubmission> {
  const submission: FoodSubmission = {
    id: nanoid(),
    userId: input.userId,
    name: input.name.trim(),
    nameHindi: input.nameHindi?.trim(),
    category: input.category,
    spiceLevel: input.spiceLevel,
    gutImpactScore: Math.max(1, Math.min(10, input.gutImpactScore)),
    flaggedForInclusion: true,
    submittedAt: Date.now(),
  }

  await db.foodSubmissions.add(submission)
  return submission
}

/**
 * Get all custom foods submitted by a user.
 */
export async function getUserSubmissions(userId: string): Promise<FoodSubmission[]> {
  return db.foodSubmissions.where('userId').equals(userId).toArray()
}
