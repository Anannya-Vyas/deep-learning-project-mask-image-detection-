import Dexie, { type Table } from 'dexie'
import type {
  User,
  MorningIntent,
  CheckIn,
  WaterLog,
  MovementLog,
  NightReview,
  Conversation,
  PatternInsight,
  Badge,
  Accessory,
  WeeklyReport,
  BuddyConnection,
  FoodSubmission,
  XPLedgerEntry,
  TakeoverSchedule,
} from './types'

export class NudgeDB extends Dexie {
  users!: Table<User, string>
  morningIntents!: Table<MorningIntent, string>
  checkIns!: Table<CheckIn, string>
  waterLogs!: Table<WaterLog, string>
  movementLogs!: Table<MovementLog, string>
  nightReviews!: Table<NightReview, string>
  conversations!: Table<Conversation, string>
  patternInsights!: Table<PatternInsight, string>
  badges!: Table<Badge, string>
  accessories!: Table<Accessory, string>
  weeklyReports!: Table<WeeklyReport, string>
  buddyConnections!: Table<BuddyConnection, string>
  foodSubmissions!: Table<FoodSubmission, string>
  xpLedger!: Table<XPLedgerEntry, string>
  takeoverSchedule!: Table<TakeoverSchedule, string>

  constructor() {
    super('NudgeDB')

    // Version 1 — initial schema
    this.version(1).stores({
      users: 'id, createdAt',
      morningIntents: 'id, [userId+date], userId, date',
      checkIns: 'id, [userId+date], userId, date, mealTime',
      waterLogs: 'id, [userId+date], userId, date, loggedAt',
      movementLogs: 'id, [userId+date], userId, date, completedAt',
      nightReviews: 'id, [userId+date], userId, date',
      conversations: 'id, userId, updatedAt',
      patternInsights: 'id, [userId+foodId], userId, foodId, confidence',
      badges: 'id, userId, badgeId, unlockedAt',
      accessories: 'id, userId, accessoryId, equipped',
      weeklyReports: 'id, userId, weekStart',
      buddyConnections: 'id, userId, buddyUserId, inviteCode, active',
      foodSubmissions: 'id, userId, flaggedForInclusion, submittedAt',
      xpLedger: 'id, userId, action, timestamp',
      takeoverSchedule: 'id, userId, type, scheduledFor, fired, resolved',
    })

    // Version 2 — add encryptedPayload column to sensitive tables
    this.version(2)
      .stores({
        // same indexes, just adding column (Dexie handles this automatically)
        checkIns: 'id, [userId+date], userId, date, mealTime',
        conversations: 'id, userId, updatedAt',
        patternInsights: 'id, [userId+foodId], userId, foodId, confidence',
      })
      .upgrade((tx) => {
        // No data migration needed — encryptedPayload is optional
        return tx.table('checkIns').toCollection().modify((_record) => {
          // no-op: column is optional, existing rows just won't have it
        })
      })
  }
}

// Singleton instance
export const db = new NudgeDB()
