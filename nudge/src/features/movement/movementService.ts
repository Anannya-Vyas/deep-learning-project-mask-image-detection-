import { db } from '../../db/NudgeDB'
import type { MovementLog, MovementContext } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { today } from '../../utils/date'
import { awardXP } from '../../gamification/xpEngine'

interface Movement {
  id: string
  name: string
  durationMin: number
  context: MovementContext
  instructions: string
  benefit: string
}

let _movements: Movement[] | null = null

async function getMovements(): Promise<Movement[]> {
  if (_movements) return _movements
  const res = await fetch('/movements.json')
  _movements = await res.json()
  return _movements!
}

export async function suggestMovement(context: MovementContext): Promise<Movement | null> {
  const movements = await getMovements()
  const contextual = movements.filter((m) => m.context === context)
  if (contextual.length === 0) return null
  return contextual[Math.floor(Math.random() * contextual.length)]
}

export async function completeMovement(userId: string, movementId: string): Promise<void> {
  const movements = await getMovements()
  const movement = movements.find((m) => m.id === movementId)
  if (!movement) return

  const log: MovementLog = {
    id: nanoid(),
    userId,
    date: today(),
    movementId,
    movementName: movement.name,
    durationMin: movement.durationMin,
    context: movement.context,
    completedAt: Date.now(),
  }
  await db.movementLogs.add(log)
  await awardXP(userId, 'movement')

  // Reset decline counter
  await db.users.update(userId, { consecutiveMovementDeclines: 0 } as never)
}

export async function declineMovement(userId: string): Promise<number> {
  const user = await db.users.get(userId)
  const current = (user as never as { consecutiveMovementDeclines?: number })?.consecutiveMovementDeclines ?? 0
  const newCount = current + 1
  await db.users.update(userId, { consecutiveMovementDeclines: newCount } as never)
  return newCount
}

export async function shouldSuppressMovement(userId: string): Promise<boolean> {
  const user = await db.users.get(userId)
  const declines = (user as never as { consecutiveMovementDeclines?: number })?.consecutiveMovementDeclines ?? 0
  if (declines < 3) return false
  // After 3 declines, only suggest once per day
  const todayLogs = await db.movementLogs
    .where('[userId+date]')
    .equals([userId, today()])
    .count()
  return todayLogs > 0
}

export async function getWeeklyMovementMinutes(userId: string): Promise<number> {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const logs = await db.movementLogs
    .where('userId')
    .equals(userId)
    .filter((l) => l.completedAt >= weekAgo)
    .toArray()
  return logs.reduce((sum, l) => sum + l.durationMin, 0)
}
