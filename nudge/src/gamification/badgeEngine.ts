/**
 * badgeEngine.ts — Badge definitions and evaluation
 * 20 badges across 4 categories: consistency, nutrition, social, exploration
 */

import { db } from '../db/NudgeDB'
import type { Badge, BadgeCategory } from '../db/types'
import { nanoid } from '../utils/nanoid'
import { awardXP } from './xpEngine'
import { computeStreak } from './streakEngine'
import { today } from '../utils/date'

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  emoji: string
  category: BadgeCategory
  xpBonus: number
  check: (userId: string) => Promise<boolean>
}

// ─── Badge Definitions ────────────────────────────────────────────────────────

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // Consistency badges
  {
    id: 'first-meal',
    name: 'First Meal',
    description: 'Logged your very first meal',
    emoji: '🍽️',
    category: 'consistency',
    xpBonus: 50,
    check: async (userId) => {
      const count = await db.checkIns.where('userId').equals(userId).count()
      return count >= 1
    },
  },
  {
    id: 'week-warrior',
    name: 'Week Warrior',
    description: 'Logged meals for 7 consecutive days',
    emoji: '📅',
    category: 'consistency',
    xpBonus: 100,
    check: async (userId) => {
      const streak = await computeStreak(userId)
      return streak >= 7
    },
  },
  {
    id: 'month-master',
    name: 'Month Master',
    description: 'Logged meals for 30 consecutive days',
    emoji: '🔥',
    category: 'consistency',
    xpBonus: 500,
    check: async (userId) => {
      const streak = await computeStreak(userId)
      return streak >= 30
    },
  },
  {
    id: 'sixty-day-champion',
    name: '60-Day Champion',
    description: 'Maintained a 60-day streak',
    emoji: '🏆',
    category: 'consistency',
    xpBonus: 1000,
    check: async (userId) => {
      const streak = await computeStreak(userId)
      return streak >= 60
    },
  },
  {
    id: 'century-legend',
    name: 'Century Legend',
    description: 'Achieved a 100-day streak',
    emoji: '👑',
    category: 'consistency',
    xpBonus: 2000,
    check: async (userId) => {
      const streak = await computeStreak(userId)
      return streak >= 100
    },
  },
  {
    id: 'night-owl',
    name: 'Night Reviewer',
    description: 'Completed 7 night reviews',
    emoji: '🌙',
    category: 'consistency',
    xpBonus: 75,
    check: async (userId) => {
      const count = await db.nightReviews.where('userId').equals(userId).count()
      return count >= 7
    },
  },
  // Nutrition badges
  {
    id: 'hydration-hero',
    name: 'Hydration Hero',
    description: 'Hit your water goal 7 days in a row',
    emoji: '💧',
    category: 'nutrition',
    xpBonus: 100,
    check: async (userId) => {
      // Check last 7 days for water goal completion
      const user = await db.users.get(userId)
      if (!user) return false
      const dailyGoal = Math.round((user.weightKg * 33) / 50) * 50
      let consecutiveDays = 0
      for (let i = 0; i < 7; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const logs = await db.waterLogs.where('[userId+date]').equals([userId, dateStr]).toArray()
        const total = logs.reduce((sum, l) => sum + l.amountMl, 0)
        if (total >= dailyGoal) consecutiveDays++
        else break
      }
      return consecutiveDays >= 7
    },
  },
  {
    id: 'balanced-eater',
    name: 'Balanced Eater',
    description: 'Logged 5 gut-friendly meals (score ≥ 7) in one week',
    emoji: '🥗',
    category: 'nutrition',
    xpBonus: 100,
    check: async (userId) => {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
      const checkIns = await db.checkIns
        .where('userId')
        .equals(userId)
        .filter((c) => c.createdAt >= weekAgo)
        .toArray()
      const goodMeals = checkIns.filter((c) =>
        c.foods.some((f) => f.gutImpactScore >= 7)
      )
      return goodMeals.length >= 5
    },
  },
  {
    id: 'symptom-free-week',
    name: 'Symptom-Free Week',
    description: '7 days with no negative symptoms logged',
    emoji: '😊',
    category: 'nutrition',
    xpBonus: 150,
    check: async (userId) => {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
      const checkIns = await db.checkIns
        .where('userId')
        .equals(userId)
        .filter((c) => c.createdAt >= weekAgo)
        .toArray()
      if (checkIns.length < 7) return false
      return checkIns.every((c) =>
        c.symptoms.length === 0 || (c.symptoms.length === 1 && c.symptoms[0] === 'none')
      )
    },
  },
  {
    id: 'early-dinner',
    name: 'Early Bird Diner',
    description: 'Ate dinner before 8pm for 10 consecutive days',
    emoji: '🌅',
    category: 'nutrition',
    xpBonus: 150,
    check: async (userId) => {
      let count = 0
      for (let i = 0; i < 10; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const dinners = await db.checkIns
          .where('[userId+date]')
          .equals([userId, dateStr])
          .filter((c) => {
            const hour = new Date(c.mealTime).getHours()
            return hour >= 17 && hour < 20 // 5pm-8pm = dinner before 8pm
          })
          .count()
        if (dinners > 0) count++
        else break
      }
      return count >= 10
    },
  },
  {
    id: 'water-champion',
    name: 'Water Champion',
    description: 'Logged 8+ glasses of water 5 days in a row',
    emoji: '🚰',
    category: 'nutrition',
    xpBonus: 75,
    check: async (userId) => {
      let count = 0
      for (let i = 0; i < 5; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const logs = await db.waterLogs.where('[userId+date]').equals([userId, dateStr]).toArray()
        const glasses = logs.reduce((sum, l) => sum + l.amountMl, 0) / 250
        if (glasses >= 8) count++
        else break
      }
      return count >= 5
    },
  },
  // Social badges
  {
    id: 'accountability-partner',
    name: 'Accountability Partner',
    description: 'Connected with your first buddy',
    emoji: '🤝',
    category: 'social',
    xpBonus: 50,
    check: async (userId) => {
      const count = await db.buddyConnections
        .where('userId')
        .equals(userId)
        .filter((b) => b.active)
        .count()
      return count >= 1
    },
  },
  {
    id: 'challenge-winner',
    name: 'Challenge Winner',
    description: 'Won your first streak challenge against a buddy',
    emoji: '🏅',
    category: 'social',
    xpBonus: 100,
    check: async (_userId) => {
      // Placeholder — requires backend comparison
      return false
    },
  },
  {
    id: 'encourager',
    name: 'Encourager',
    description: 'Sent 10 encouragement messages to your buddy',
    emoji: '💪',
    category: 'social',
    xpBonus: 50,
    check: async (_userId) => {
      // Placeholder — tracked via backend
      return false
    },
  },
  // Exploration badges
  {
    id: 'hatchling',
    name: 'Hatchling',
    description: 'Your creature hatched!',
    emoji: '🥚',
    category: 'exploration',
    xpBonus: 25,
    check: async (userId) => {
      const user = await db.users.get(userId)
      return !!user // creature exists from day 1
    },
  },
  {
    id: 'growing-up',
    name: 'Growing Up',
    description: 'Creature reached Teen stage',
    emoji: '🐣',
    category: 'exploration',
    xpBonus: 200,
    check: async (userId) => {
      const user = await db.users.get(userId)
      return user?.evolutionStage === 'Teen' || user?.evolutionStage === 'Adult'
    },
  },
  {
    id: 'radiant-master',
    name: 'Radiant Master',
    description: 'Creature reached Adult stage',
    emoji: '👑',
    category: 'exploration',
    xpBonus: 500,
    check: async (userId) => {
      const user = await db.users.get(userId)
      return user?.evolutionStage === 'Adult'
    },
  },
  {
    id: 'food-explorer',
    name: 'Food Explorer',
    description: 'Logged 20 different food items',
    emoji: '🍜',
    category: 'exploration',
    xpBonus: 75,
    check: async (userId) => {
      const checkIns = await db.checkIns.where('userId').equals(userId).toArray()
      const uniqueFoods = new Set(checkIns.flatMap((c) => c.foods.map((f) => f.foodId)))
      return uniqueFoods.size >= 20
    },
  },
  {
    id: 'custom-chef',
    name: 'Custom Chef',
    description: 'Added your first custom food to the database',
    emoji: '👨‍🍳',
    category: 'exploration',
    xpBonus: 50,
    check: async (userId) => {
      const count = await db.foodSubmissions.where('userId').equals(userId).count()
      return count >= 1
    },
  },
  {
    id: 'movement-master',
    name: 'Movement Master',
    description: 'Completed 7 consecutive days of movement',
    emoji: '🏃',
    category: 'exploration',
    xpBonus: 100,
    check: async (userId) => {
      let count = 0
      for (let i = 0; i < 7; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const movements = await db.movementLogs
          .where('[userId+date]')
          .equals([userId, dateStr])
          .count()
        if (movements > 0) count++
        else break
      }
      return count >= 7
    },
  },
]

// ─── Badge Evaluation ─────────────────────────────────────────────────────────

/**
 * Evaluate all badge conditions for a user.
 * Writes newly earned badges to Dexie and awards XP bonuses.
 * Returns array of newly unlocked badge IDs.
 */
export async function evaluateBadges(userId: string): Promise<string[]> {
  const existingBadges = await db.badges.where('userId').equals(userId).toArray()
  const existingIds = new Set(existingBadges.map((b) => b.badgeId))
  const newlyUnlocked: string[] = []

  for (const def of BADGE_DEFINITIONS) {
    if (existingIds.has(def.id)) continue // already earned

    const earned = await def.check(userId)
    if (!earned) continue

    const badge: Badge = {
      id: nanoid(),
      userId,
      badgeId: def.id,
      name: def.name,
      category: def.category,
      xpBonus: def.xpBonus,
      unlockedAt: Date.now(),
    }

    await db.badges.add(badge)
    if (def.xpBonus > 0) {
      await awardXP(userId, 'badge_unlock', def.xpBonus)
    }
    newlyUnlocked.push(def.id)
  }

  return newlyUnlocked
}

/**
 * Get all earned badges for a user.
 */
export async function getUserBadges(userId: string): Promise<Badge[]> {
  return db.badges.where('userId').equals(userId).toArray()
}

/**
 * Get badge definition by ID.
 */
export function getBadgeDefinition(badgeId: string): BadgeDefinition | undefined {
  return BADGE_DEFINITIONS.find((b) => b.id === badgeId)
}

/**
 * Get today's date string helper (used in badge checks).
 */
export { today }
