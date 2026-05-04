import { db } from '../../db/NudgeDB'
import type { PatternInsight, Symptom } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { toDateString, parseDate } from '../../utils/date'

const MIN_CHECK_INS = 14
const CONFIDENCE_THRESHOLD = 0.7

export async function analyseCorrelations(userId: string): Promise<PatternInsight[]> {
  const checkIns = await db.checkIns.where('userId').equals(userId).toArray()
  if (checkIns.length < MIN_CHECK_INS) return []

  // Build food → symptom frequency maps (same-day and next-day)
  const sameDayMap = new Map<string, { symptom: Symptom; hits: number; total: number }>()
  const nextDayMap = new Map<string, { symptom: Symptom; hits: number; total: number }>()

  const byDate = new Map<string, typeof checkIns>()
  for (const ci of checkIns) {
    const arr = byDate.get(ci.date) ?? []
    arr.push(ci)
    byDate.set(ci.date, arr)
  }

  for (const ci of checkIns) {
    const negSymptoms = ci.symptoms.filter((s) => s !== 'none') as Symptom[]
    for (const food of ci.foods) {
      const key = `${food.foodId}::${food.foodName}`
      // Same-day correlations
      for (const symptom of negSymptoms) {
        const mapKey = `${key}::${symptom}::same`
        const entry = sameDayMap.get(mapKey) ?? { symptom, hits: 0, total: 0 }
        entry.hits++
        entry.total++
        sameDayMap.set(mapKey, entry)
      }
      if (negSymptoms.length === 0) {
        // Count as a "no symptom" occurrence for denominator
        const mapKey = `${key}::none::same`
        const entry = sameDayMap.get(mapKey) ?? { symptom: 'none' as Symptom, hits: 0, total: 0 }
        entry.total++
        sameDayMap.set(mapKey, entry)
      }

      // Next-day correlations
      const nextDate = toDateString(new Date(parseDate(ci.date).getTime() + 86400000))
      const nextDayCIs = byDate.get(nextDate) ?? []
      const nextSymptoms = nextDayCIs.flatMap((c) => c.symptoms.filter((s) => s !== 'none')) as Symptom[]
      for (const symptom of nextSymptoms) {
        const mapKey = `${key}::${symptom}::next`
        const entry = nextDayMap.get(mapKey) ?? { symptom, hits: 0, total: 0 }
        entry.hits++
        entry.total++
        nextDayMap.set(mapKey, entry)
      }
    }
  }

  const insights: PatternInsight[] = []

  const processMap = (map: typeof sameDayMap, sameDay: boolean) => {
    for (const [mapKey, data] of map.entries()) {
      if (data.symptom === 'none') continue
      if (data.total < 3) continue // need at least 3 occurrences
      const confidence = data.hits / data.total
      if (confidence < CONFIDENCE_THRESHOLD) continue

      const [foodId, foodName, symptom] = mapKey.split('::')
      insights.push({
        id: nanoid(),
        userId,
        foodId,
        foodName,
        symptom: symptom as Symptom,
        confidence,
        occurrences: data.hits,
        sameDay,
        generatedAt: Date.now(),
      })
    }
  }

  processMap(sameDayMap, true)
  processMap(nextDayMap, false)

  // Persist insights (replace existing)
  await purgeInsights(userId)
  if (insights.length > 0) {
    await db.patternInsights.bulkAdd(insights)
  }

  return insights
}

export async function purgeInsights(userId: string): Promise<void> {
  await db.patternInsights.where('userId').equals(userId).delete()
}

export function formatInsight(insight: PatternInsight): string {
  const timing = insight.sameDay ? 'after eating' : 'the day after eating'
  const pct = Math.round(insight.confidence * 100)
  const symptomLabel: Record<string, string> = {
    bloated: 'bloating',
    gassy: 'gas',
    crampy: 'cramps',
    tired: 'tiredness',
    heartburn: 'heartburn',
    nauseous: 'nausea',
    constipated: 'constipation',
    loose_stool: 'loose stools',
    brain_fog: 'brain fog',
  }
  const label = symptomLabel[insight.symptom] ?? insight.symptom
  return `You feel ${label} ${pct}% of the time ${timing} ${insight.foodName}.`
}
