import { db } from '../../db/NudgeDB'
import type { WeeklyReport, PatternInsight } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { getWeekStart, getWeekEnd, parseDate, toDateString } from '../../utils/date'
import { computeDailyGutScore } from '../../gamification/gutScoreEngine'
import { computeStreak } from '../../gamification/streakEngine'
import { analyseCorrelations } from '../patterns/patternEngine'

export async function generateWeeklyReport(
  userId: string,
  weekStart: string
): Promise<WeeklyReport> {
  // Check if already generated
  const existing = await db.weeklyReports
    .where('userId').equals(userId)
    .filter((r) => r.weekStart === weekStart)
    .first()
  if (existing) return existing

  const weekEnd = getWeekEnd(parseDate(weekStart))

  // Collect all 7 days
  const days: string[] = []
  const start = parseDate(weekStart)
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push(toDateString(d))
  }

  // Gut scores per day
  const scores = await Promise.all(days.map((d) => computeDailyGutScore(userId, d)))
  const avgGutScore = Math.round(scores.reduce((s, r) => s + r.total, 0) / 7)

  // XP earned this week
  const weekStartMs = parseDate(weekStart).getTime()
  const weekEndMs = parseDate(weekEnd).getTime() + 86400000
  const xpEntries = await db.xpLedger
    .where('userId').equals(userId)
    .filter((e) => e.timestamp >= weekStartMs && e.timestamp < weekEndMs)
    .toArray()
  const totalXP = xpEntries.reduce((s, e) => s + e.amount, 0)

  // Streak
  const streakLength = await computeStreak(userId)

  // Hydration compliance
  const user = await db.users.get(userId)
  const dailyGoal = user ? Math.round((user.weightKg * 33) / 50) * 50 : 2000
  let hydrationDaysHit = 0
  for (const day of days) {
    const logs = await db.waterLogs.where('[userId+date]').equals([userId, day]).toArray()
    const total = logs.reduce((s, l) => s + l.amountMl, 0)
    if (total >= dailyGoal) hydrationDaysHit++
  }
  const hydrationCompliance = hydrationDaysHit / 7

  // Top positive/negative foods
  const checkIns = await db.checkIns
    .where('userId').equals(userId)
    .filter((c) => days.includes(c.date))
    .toArray()

  const foodPositive = new Map<string, number>()
  const foodNegative = new Map<string, number>()

  for (const ci of checkIns) {
    const hasSymptom = ci.symptoms.some((s) => s !== 'none')
    for (const food of ci.foods) {
      if (!hasSymptom) {
        foodPositive.set(food.foodName, (foodPositive.get(food.foodName) ?? 0) + 1)
      } else {
        foodNegative.set(food.foodName, (foodNegative.get(food.foodName) ?? 0) + 1)
      }
    }
  }

  const topPositiveFoods = [...foodPositive.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name)
  const topNegativeFoods = [...foodNegative.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name)

  // Pattern insights
  const allInsights = await analyseCorrelations(userId)
  const insights: PatternInsight[] = allInsights.filter((i) => i.confidence >= 0.7).slice(0, 3)

  const report: WeeklyReport = {
    id: nanoid(),
    userId,
    weekStart,
    weekEnd,
    avgGutScore,
    totalXP,
    streakLength,
    hydrationCompliance,
    topPositiveFoods,
    topNegativeFoods,
    insights,
    generatedAt: Date.now(),
  }

  await db.weeklyReports.add(report)

  // Prune reports older than 12 weeks
  const cutoff = Date.now() - 12 * 7 * 24 * 60 * 60 * 1000
  const old = await db.weeklyReports
    .where('userId').equals(userId)
    .filter((r) => r.generatedAt < cutoff)
    .toArray()
  await Promise.all(old.map((r) => db.weeklyReports.delete(r.id)))

  return report
}
