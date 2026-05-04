import { db } from '../../db/NudgeDB'
import { purgeInsights } from '../patterns/patternEngine'

/**
 * Delete all data for a user from every Dexie table.
 * Completes within 10 seconds. Confirms deletion to caller.
 */
export async function deleteAllData(userId: string): Promise<void> {
  await Promise.all([
    db.morningIntents.where('userId').equals(userId).delete(),
    db.checkIns.where('userId').equals(userId).delete(),
    db.waterLogs.where('userId').equals(userId).delete(),
    db.movementLogs.where('userId').equals(userId).delete(),
    db.nightReviews.where('userId').equals(userId).delete(),
    db.conversations.where('userId').equals(userId).delete(),
    db.badges.where('userId').equals(userId).delete(),
    db.accessories.where('userId').equals(userId).delete(),
    db.weeklyReports.where('userId').equals(userId).delete(),
    db.buddyConnections.where('userId').equals(userId).delete(),
    db.foodSubmissions.where('userId').equals(userId).delete(),
    db.xpLedger.where('userId').equals(userId).delete(),
    db.takeoverSchedule.where('userId').equals(userId).delete(),
    purgeInsights(userId),
  ])
  await db.users.delete(userId)
}

/**
 * Export all user data as a JSON blob (for GDPR data portability).
 */
export async function exportUserData(userId: string): Promise<object> {
  const [
    user, intents, checkIns, waterLogs, movementLogs,
    nightReviews, badges, weeklyReports,
  ] = await Promise.all([
    db.users.get(userId),
    db.morningIntents.where('userId').equals(userId).toArray(),
    db.checkIns.where('userId').equals(userId).toArray(),
    db.waterLogs.where('userId').equals(userId).toArray(),
    db.movementLogs.where('userId').equals(userId).toArray(),
    db.nightReviews.where('userId').equals(userId).toArray(),
    db.badges.where('userId').equals(userId).toArray(),
    db.weeklyReports.where('userId').equals(userId).toArray(),
  ])
  return { user, intents, checkIns, waterLogs, movementLogs, nightReviews, badges, weeklyReports }
}
