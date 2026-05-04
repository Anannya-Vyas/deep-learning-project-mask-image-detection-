import { describe, it, expect } from 'vitest'
import { deleteAllData } from './privacyService'
import { db } from '../../db/NudgeDB'

// Property 21: Data deletion completeness
describe('deleteAllData (Property 21)', () => {
  it('after deleteAllData, all tables return empty for that userId', async () => {
    const userId = 'delete-test-user'

    // Seed some data
    await db.users.put({
      id: userId, name: 'Test', weightKg: 70, city: 'Mumbai',
      sleepTime: '22:00', createdAt: Date.now(), cumulativeXP: 100,
      currentStreak: 5, longestStreak: 10, evolutionStage: 'Baby',
      creatureState: 'happy', equippedAccessories: [],
      privacyAcknowledged: true, cloudSyncEnabled: false,
    })

    // Delete all data
    await deleteAllData(userId)

    // Verify all tables are empty for this user
    const [user, intents, checkIns, waterLogs] = await Promise.all([
      db.users.get(userId),
      db.morningIntents.where('userId').equals(userId).count(),
      db.checkIns.where('userId').equals(userId).count(),
      db.waterLogs.where('userId').equals(userId).count(),
    ])

    expect(user).toBeUndefined()
    expect(intents).toBe(0)
    expect(checkIns).toBe(0)
    expect(waterLogs).toBe(0)
  })
})
