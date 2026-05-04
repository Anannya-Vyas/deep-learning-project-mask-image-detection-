/**
 * patternSurfacing.ts — Surface recurring symptom patterns from check-in history
 */

import { db } from '../../db/NudgeDB'
import type { Symptom } from '../../db/types'
import { toDateString } from '../../utils/date'

const PATTERN_THRESHOLD = 3 // symptom must appear ≥ 3 times in 7 days

/**
 * Query Dexie for symptoms appearing ≥ 3 times in the last 7 days.
 * Returns a pattern alert string to prepend to the first response.
 */
export async function getPatternAlert(userId: string): Promise<string | null> {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const dates: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dates.push(toDateString(d))
  }

  const checkIns = await db.checkIns
    .where('userId')
    .equals(userId)
    .filter((c) => c.createdAt >= sevenDaysAgo)
    .toArray()

  if (checkIns.length === 0) return null

  // Count symptom frequencies
  const counts = new Map<Symptom, number>()
  for (const checkIn of checkIns) {
    for (const symptom of checkIn.symptoms) {
      if (symptom === 'none') continue
      counts.set(symptom, (counts.get(symptom) ?? 0) + 1)
    }
  }

  const recurring = Array.from(counts.entries())
    .filter(([, count]) => count >= PATTERN_THRESHOLD)
    .sort((a, b) => b[1] - a[1])

  if (recurring.length === 0) return null

  const symptomList = recurring
    .map(([symptom, count]) => `${symptom.replace('_', ' ')} (${count}x)`)
    .join(', ')

  return `📊 Pattern detected: You've experienced ${symptomList} in the last 7 days. I'll keep this in mind as we talk.`
}
