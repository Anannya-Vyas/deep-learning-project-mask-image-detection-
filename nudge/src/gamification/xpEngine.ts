/**
 * xpEngine.ts — XP award system
 * XP is monotonically non-decreasing (never decremented).
 */

import { db } from '../db/NudgeDB'
import type { XPAction, XPLedgerEntry } from '../db/types'
import { nanoid } from '../utils/nanoid'

// XP values per action (Requirement 14.1)
export const XP_VALUES: Record<XPAction, number> = {
  morning_intent: 20,
  check_in: 15,
  water_target: 25,
  movement: 15,
  night_review: 20,
  takeover_no_snooze: 10,
  water_glass: 5,       // per 250ml, up to daily target
  badge_unlock: 0,      // set per badge definition
  weekly_report_view: 10,
}

/**
 * Award XP for a completed action.
 * Returns the new cumulative XP total.
 * XP total is NEVER decremented.
 */
export async function awardXP(
  userId: string,
  action: XPAction,
  overrideAmount?: number
): Promise<number> {
  const amount = overrideAmount ?? XP_VALUES[action]
  if (amount <= 0) return await getCumulativeXP(userId)

  // Get current cumulative total
  const current = await getCumulativeXP(userId)
  const newTotal = current + amount

  // Append to ledger
  const entry: XPLedgerEntry = {
    id: nanoid(),
    userId,
    action,
    amount,
    cumulativeTotal: newTotal,
    timestamp: Date.now(),
  }
  await db.xpLedger.add(entry)

  // Update user record
  await db.users.update(userId, { cumulativeXP: newTotal })

  return newTotal
}

/**
 * Get the current cumulative XP for a user.
 */
export async function getCumulativeXP(userId: string): Promise<number> {
  const user = await db.users.get(userId)
  return user?.cumulativeXP ?? 0
}

/**
 * Get XP ledger history for a user (most recent first).
 */
export async function getXPHistory(userId: string, limit = 50): Promise<XPLedgerEntry[]> {
  return db.xpLedger
    .where('userId')
    .equals(userId)
    .reverse()
    .limit(limit)
    .toArray()
}
