import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { db } from '../db/NudgeDB'
import type { CreatureState, EvolutionStage, User } from '../db/types'
import { getEvolutionStage, checkEvolution } from '../gamification/evolutionEngine'
import { computeStreak } from '../gamification/streakEngine'
import { evaluateBadges } from '../gamification/badgeEngine'
import { creatureStateMachine } from '../features/creature/creatureStateMachine'
import { nanoid } from '../utils/nanoid'

interface GameState {
  userId: string
  user: User | null
  creatureState: CreatureState
  evolutionStage: EvolutionStage
  cumulativeXP: number
  currentStreak: number
  equippedAccessories: string[]
  badgeCount: number
  isEvolving: boolean
  isCelebrating: boolean
  refreshState: () => Promise<void>
}

const GameStateContext = createContext<GameState>({
  userId: '',
  user: null,
  creatureState: 'happy',
  evolutionStage: 'Egg',
  cumulativeXP: 0,
  currentStreak: 0,
  equippedAccessories: [],
  badgeCount: 0,
  isEvolving: false,
  isCelebrating: false,
  refreshState: async () => {},
})

const DEFAULT_USER_ID_KEY = 'nudge_user_id'

async function getOrCreateUser(): Promise<User> {
  let userId = localStorage.getItem(DEFAULT_USER_ID_KEY)
  if (userId) {
    const existing = await db.users.get(userId)
    if (existing) return existing
  }

  // Create new user
  userId = nanoid()
  localStorage.setItem(DEFAULT_USER_ID_KEY, userId)
  const user: User = {
    id: userId,
    name: 'You',
    weightKg: 70,
    city: '',
    sleepTime: '22:00',
    createdAt: Date.now(),
    cumulativeXP: 0,
    currentStreak: 0,
    longestStreak: 0,
    evolutionStage: 'Egg',
    creatureState: 'happy',
    equippedAccessories: [],
    privacyAcknowledged: false,
    cloudSyncEnabled: false,
  }
  await db.users.add(user)
  return user
}

export function GameStateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [creatureState, setCreatureState] = useState<CreatureState>('happy')
  const [evolutionStage, setEvolutionStage] = useState<EvolutionStage>('Egg')
  const [cumulativeXP, setCumulativeXP] = useState(0)
  const [currentStreak, setCurrentStreak] = useState(0)
  const [equippedAccessories, setEquippedAccessories] = useState<string[]>([])
  const [badgeCount, setBadgeCount] = useState(0)
  const [isEvolving, setIsEvolving] = useState(false)
  const [isCelebrating, setIsCelebrating] = useState(false)

  const refreshState = useCallback(async () => {
    const u = await getOrCreateUser()

    // Check for evolution
    const newStage = getEvolutionStage(u.cumulativeXP)
    const evolved = checkEvolution(
      getEvolutionStage(u.cumulativeXP - 1) === newStage ? u.cumulativeXP - 1 : u.cumulativeXP,
      u.cumulativeXP
    )
    if (evolved.evolved) {
      setIsEvolving(true)
      setTimeout(() => setIsEvolving(false), 3000)
    }

    // Compute streak
    const streak = await computeStreak(u.id)

    // Evaluate badges
    const newBadges = await evaluateBadges(u.id)
    if (newBadges.length > 0) {
      setIsCelebrating(true)
      setTimeout(() => setIsCelebrating(false), 2000)
    }

    // Badge count
    const badges = await db.badges.where('userId').equals(u.id).count()

    // Equipped accessories
    const accessories = await db.accessories
      .where('userId').equals(u.id)
      .filter((a) => a.equipped)
      .toArray()

    // Compute creature state
    const hoursSinceLastMeal = (() => {
      // Simplified: use last check-in time
      return 4 // default
    })()

    const state = creatureStateMachine({
      gutScore: 70, // simplified default
      hoursSinceLastMeal,
      isDehydrated: false,
      hasNegativeSymptom: false,
      isEvolving: evolved.evolved,
      isCelebrating: newBadges.length > 0,
      hasAccessories: accessories.length > 0,
      isNightTime: new Date().getHours() >= 22 || new Date().getHours() < 6,
      consecutiveMissedMeals: 0,
    })

    // Persist updated state
    await db.users.update(u.id, {
      evolutionStage: newStage,
      creatureState: state,
      currentStreak: streak,
      longestStreak: Math.max(u.longestStreak, streak),
    })

    setUser({ ...u, evolutionStage: newStage, creatureState: state, currentStreak: streak })
    setCreatureState(state)
    setEvolutionStage(newStage)
    setCumulativeXP(u.cumulativeXP)
    setCurrentStreak(streak)
    setEquippedAccessories(accessories.map((a) => a.accessoryId))
    setBadgeCount(badges)
  }, [])

  useEffect(() => {
    refreshState()
  }, [refreshState])

  const userId = user?.id ?? localStorage.getItem(DEFAULT_USER_ID_KEY) ?? ''

  return (
    <GameStateContext.Provider value={{
      userId,
      user,
      creatureState,
      evolutionStage,
      cumulativeXP,
      currentStreak,
      equippedAccessories,
      badgeCount,
      isEvolving,
      isCelebrating,
      refreshState,
    }}>
      {children}
    </GameStateContext.Provider>
  )
}

export function useGameState(): GameState {
  return useContext(GameStateContext)
}
