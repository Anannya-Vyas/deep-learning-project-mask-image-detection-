/**
 * accessorySystem.ts — Creature accessory management
 * Max 3 accessories equipped simultaneously.
 */

import { db } from '../../db/NudgeDB'
import type { Accessory } from '../../db/types'
import { nanoid } from '../../utils/nanoid'

const MAX_EQUIPPED = 3

export interface AccessoryDefinition {
  id: string
  name: string
  emoji: string
  unlockCondition: string
}

export const ACCESSORY_DEFINITIONS: AccessoryDefinition[] = [
  { id: 'chef-hat', name: 'Chef Hat', emoji: '👨‍🍳', unlockCondition: '5 home-cooked meals in a week' },
  { id: 'crown', name: 'Crown', emoji: '👑', unlockCondition: '7-day perfect streak' },
  { id: 'water-bottle', name: 'Water Bottle', emoji: '💧', unlockCondition: '8+ glasses 5 days in a row' },
  { id: 'sunglasses', name: 'Sunglasses', emoji: '😎', unlockCondition: '30 days logged total' },
  { id: 'scarf', name: 'Cozy Scarf', emoji: '🧣', unlockCondition: 'Ate before 9pm for 10 days' },
  { id: 'golden-aura', name: 'Golden Aura', emoji: '✨', unlockCondition: '30-day perfect streak' },
  { id: 'meditation-pose', name: 'Meditation Pose', emoji: '🧘', unlockCondition: '10 check-ins with Great feeling' },
  { id: 'sweatband', name: 'Sweatband', emoji: '🏃', unlockCondition: '10 movement sessions completed' },
]

/**
 * Equip an accessory on the creature.
 * Enforces max 3 simultaneously equipped.
 */
export async function equipAccessory(userId: string, accessoryId: string): Promise<void> {
  const equipped = await getEquipped(userId)
  if (equipped.length >= MAX_EQUIPPED) {
    throw new Error(`Cannot equip more than ${MAX_EQUIPPED} accessories at once`)
  }

  const existing = await db.accessories
    .where('userId')
    .equals(userId)
    .filter((a) => a.accessoryId === accessoryId)
    .first()

  if (existing) {
    await db.accessories.update(existing.id, { equipped: true })
  }
}

/**
 * Unequip an accessory.
 */
export async function unequipAccessory(userId: string, accessoryId: string): Promise<void> {
  const existing = await db.accessories
    .where('userId')
    .equals(userId)
    .filter((a) => a.accessoryId === accessoryId)
    .first()

  if (existing) {
    await db.accessories.update(existing.id, { equipped: false })
  }
}

/**
 * Get all currently equipped accessories for a user.
 */
export async function getEquipped(userId: string): Promise<Accessory[]> {
  return db.accessories
    .where('userId')
    .equals(userId)
    .filter((a) => a.equipped)
    .toArray()
}

/**
 * Unlock a new accessory for a user (adds to inventory).
 */
export async function unlockAccessory(userId: string, accessoryId: string): Promise<Accessory> {
  const def = ACCESSORY_DEFINITIONS.find((a) => a.id === accessoryId)
  if (!def) throw new Error(`Unknown accessory: ${accessoryId}`)

  // Check if already unlocked
  const existing = await db.accessories
    .where('userId')
    .equals(userId)
    .filter((a) => a.accessoryId === accessoryId)
    .first()

  if (existing) return existing

  const accessory: Accessory = {
    id: nanoid(),
    userId,
    accessoryId,
    name: def.name,
    equipped: false,
    unlockedAt: Date.now(),
  }

  await db.accessories.add(accessory)
  return accessory
}

/**
 * Get all unlocked accessories for a user.
 */
export async function getAllAccessories(userId: string): Promise<Accessory[]> {
  return db.accessories.where('userId').equals(userId).toArray()
}
