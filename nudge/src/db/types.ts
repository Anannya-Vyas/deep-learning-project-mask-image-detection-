// ─── Core domain types for NudgeDB ───────────────────────────────────────────

export type EvolutionStage = 'Egg' | 'Baby' | 'Teen' | 'Adult'

export type CreatureState =
  | 'healthy'
  | 'happy'
  | 'hungry'
  | 'bloated'
  | 'tired'
  | 'sad'
  | 'anxious'
  | 'sick'
  | 'sleeping'
  | 'celebrating'
  | 'evolving'
  | 'accessorized'

export type Symptom =
  | 'none'
  | 'bloated'
  | 'gassy'
  | 'crampy'
  | 'tired'
  | 'heartburn'
  | 'nauseous'
  | 'constipated'
  | 'loose_stool'
  | 'brain_fog'

export type Mood = 'great' | 'good' | 'neutral' | 'low' | 'bad'

export type XPAction =
  | 'morning_intent'
  | 'check_in'
  | 'water_target'
  | 'movement'
  | 'night_review'
  | 'takeover_no_snooze'
  | 'water_glass'
  | 'badge_unlock'
  | 'weekly_report_view'

export type BadgeCategory = 'consistency' | 'nutrition' | 'social' | 'exploration'

export type MovementContext = 'post-breakfast' | 'post-lunch' | 'post-dinner' | 'desk'

// ─── DB Table row types ───────────────────────────────────────────────────────

export interface User {
  id: string
  name: string
  weightKg: number
  city: string
  sleepTime: string // HH:MM
  createdAt: number
  cumulativeXP: number
  currentStreak: number
  longestStreak: number
  evolutionStage: EvolutionStage
  creatureState: CreatureState
  equippedAccessories: string[]
  privacyAcknowledged: boolean
  cloudSyncEnabled: boolean
  pushSubscription?: string // JSON serialised PushSubscription
}

export interface MorningIntent {
  id: string
  userId: string
  date: string // YYYY-MM-DD
  meals: PlannedMeal[]
  skipped: boolean
  createdAt: number
}

export interface PlannedMeal {
  foodId: string
  foodName: string
  plannedTime: string // HH:MM
  gutImpactScore: number
}

export interface CheckIn {
  id: string
  userId: string
  date: string // YYYY-MM-DD
  mealTime: number // epoch ms
  foods: LoggedFood[]
  symptoms: Symptom[]
  mood: Mood
  createdAt: number
  editableUntil: number // createdAt + 2h
  encryptedPayload?: string
}

export interface LoggedFood {
  foodId: string
  foodName: string
  gutImpactScore: number
  method?: string // 'scanner' | 'search' | 'free-text'
}

export interface WaterLog {
  id: string
  userId: string
  date: string
  amountMl: number
  loggedAt: number
}

export interface MovementLog {
  id: string
  userId: string
  date: string
  movementId: string
  movementName: string
  durationMin: number
  context: MovementContext
  completedAt: number
}

export interface NightReview {
  id: string
  userId: string
  date: string
  gutScore: number
  mealsLogged: number
  mealsPlanned: number
  waterMl: number
  waterGoalMl: number
  movementMin: number
  symptomsCount: number
  checkInsCompleted: number
  suggestion?: string
  completedAt: number
}

export interface Conversation {
  id: string
  userId: string
  messages: ConversationMessage[]
  createdAt: number
  updatedAt: number
  encryptedPayload?: string
}

export interface ConversationMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  lang?: string
}

export interface PatternInsight {
  id: string
  userId: string
  foodId: string
  foodName: string
  symptom: Symptom
  confidence: number // 0–1
  occurrences: number
  sameDay: boolean // true = same-day, false = next-day
  generatedAt: number
  encryptedPayload?: string
}

export interface Badge {
  id: string
  userId: string
  badgeId: string
  name: string
  category: BadgeCategory
  xpBonus: number
  unlockedAt: number
}

export interface Accessory {
  id: string
  userId: string
  accessoryId: string
  name: string
  equipped: boolean
  unlockedAt: number
}

export interface WeeklyReport {
  id: string
  userId: string
  weekStart: string // YYYY-MM-DD (Monday)
  weekEnd: string   // YYYY-MM-DD (Sunday)
  avgGutScore: number
  totalXP: number
  streakLength: number
  hydrationCompliance: number // 0–1
  topPositiveFoods: string[]
  topNegativeFoods: string[]
  insights: PatternInsight[]
  generatedAt: number
}

export interface BuddyConnection {
  id: string
  userId: string
  buddyUserId: string
  buddyName: string
  inviteCode: string
  connectedAt: number
  active: boolean
}

export interface FoodSubmission {
  id: string
  userId: string
  name: string
  nameHindi?: string
  category: string
  spiceLevel: 'low' | 'medium' | 'high' | 'very_high'
  gutImpactScore: number
  flaggedForInclusion: boolean
  submittedAt: number
}

export interface XPLedgerEntry {
  id: string
  userId: string
  action: XPAction
  amount: number
  cumulativeTotal: number
  timestamp: number
}

export interface TakeoverSchedule {
  id: string
  userId: string
  type: 'meal' | 'water' | 'night-review' | 'morning-intent'
  scheduledFor: number // epoch ms
  fired: boolean
  snoozedCount: number
  resolved: boolean
}
