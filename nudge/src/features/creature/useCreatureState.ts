/**
 * useCreatureState.ts — Hook that reads/persists creature state via Dexie
 * Computes current state using creatureStateMachine based on gut score, etc.
 */

import { useState, useEffect, useCallback } from 'react'
import { db } from '../../db/NudgeDB'
import type { CreatureState, EvolutionStage } from '../../db/types'
import { creatureStateMachine, getCreatureMessage } from './creatureStateMachine'
import { getEvolutionStage } from '../../gamification/evolutionEngine'
import { computeDailyGutScore } from '../../gamification/gutScoreEngine'
import { getEquipped } from './accessorySystem'
import { today } from '../../utils/date'

export interface CreatureStateResult {
  state: CreatureState
  evolutionStage: EvolutionStage
  equippedAccessories: string[]
  message: string
}

/**
 * Hook that reads creature state from Dexie, computes current state,
 * and persists changes back to Dexie on every state change.
 */
export function useCreatureState(userId: string | null): CreatureStateResult {
  const [state, setState] = useState<CreatureState>('happy')
  const [evolutionStage, setEvolutionStage] = useState<EvolutionStage>('Egg')
  const [equippedAccessories, setEquippedAccessories] = useState<string[]>([])
  const [message, setMessage] = useState<string>('')

  const computeAndPersist = useCallback(async () => {
    if (!userId) return

    const user = await db.users.get(userId)
    if (!user) return

    // Get gut score for today
    const breakdown = await computeDailyGutScore(userId, today())
    const gutScore = breakdown.total

    // Get last meal time
    const lastCheckIn = await db.checkIns
      .where('userId')
      .equals(userId)
      .reverse()
      .first()
    const hoursSinceLastMeal = lastCheckIn
      ? (Date.now() - lastCheckIn.mealTime) / (1000 * 60 * 60)
      : 24

    // Check dehydration
    const waterLogs = await db.waterLogs
      .where('[userId+date]')
      .equals([userId, today()])
      .toArray()
    const waterMl = waterLogs.reduce((sum, l) => sum + l.amountMl, 0)
    const dailyWaterGoal = Math.round((user.weightKg * 33) / 50) * 50
    const isDehydrated = waterMl < dailyWaterGoal * 0.3

    // Check negative symptoms from today's check-ins
    const todayCheckIns = await db.checkIns
      .where('[userId+date]')
      .equals([userId, today()])
      .toArray()
    const hasNegativeSymptom = todayCheckIns.some(
      (c) => c.symptoms.some((s) => s !== 'none')
    )

    // Check consecutive missed meals (check-ins in last 2 days)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    const yesterdayCheckIns = await db.checkIns
      .where('[userId+date]')
      .equals([userId, yesterdayStr])
      .count()
    const todayCheckInCount = todayCheckIns.length
    const consecutiveMissedMeals =
      todayCheckInCount === 0 && yesterdayCheckIns === 0 ? 2 : 0

    // Night time check
    const hour = new Date().getHours()
    const isNightTime = hour >= 22 || hour < 6

    // Get equipped accessories
    const equipped = await getEquipped(userId)
    const accessoryIds = equipped.map((a) => a.accessoryId)

    // Compute new state
    const newState = creatureStateMachine({
      gutScore,
      hoursSinceLastMeal,
      isDehydrated,
      hasNegativeSymptom,
      isEvolving: false,
      isCelebrating: false,
      hasAccessories: accessoryIds.length > 0,
      isNightTime,
      consecutiveMissedMeals,
    })

    const newEvolutionStage = getEvolutionStage(user.cumulativeXP)
    const newMessage = getCreatureMessage(newState, user.name)

    // Persist to Dexie if state changed
    if (
      user.creatureState !== newState ||
      user.evolutionStage !== newEvolutionStage ||
      JSON.stringify(user.equippedAccessories) !== JSON.stringify(accessoryIds)
    ) {
      await db.users.update(userId, {
        creatureState: newState,
        evolutionStage: newEvolutionStage,
        equippedAccessories: accessoryIds,
      })
    }

    setState(newState)
    setEvolutionStage(newEvolutionStage)
    setEquippedAccessories(accessoryIds)
    setMessage(newMessage)
  }, [userId])

  // Restore from Dexie on mount
  useEffect(() => {
    if (!userId) return

    db.users.get(userId).then((user) => {
      if (user) {
        setState(user.creatureState)
        setEvolutionStage(user.evolutionStage)
        setEquippedAccessories(user.equippedAccessories)
        setMessage(getCreatureMessage(user.creatureState, user.name))
      }
    })

    // Compute fresh state
    computeAndPersist()
  }, [userId, computeAndPersist])

  return { state, evolutionStage, equippedAccessories, message }
}
