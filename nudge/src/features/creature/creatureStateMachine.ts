/**
 * creatureStateMachine.ts — Maps gut score + recent actions to creature state
 * Priority order: evolving > celebrating > sick > anxious > bloated > tired >
 *                 sad > hungry > sleeping > healthy > happy > accessorized
 */

import type { CreatureState } from '../../db/types'

export interface CreatureStateInput {
  gutScore: number          // 0–100
  hoursSinceLastMeal: number
  isDehydrated: boolean
  hasNegativeSymptom: boolean
  isEvolving: boolean
  isCelebrating: boolean
  hasAccessories: boolean
  isNightTime: boolean      // 22:00–06:00
  consecutiveMissedMeals: number
}

/**
 * Pure function: determines creature state from inputs.
 * Always returns a valid CreatureState for any valid input.
 */
export function creatureStateMachine(input: CreatureStateInput): CreatureState {
  const {
    gutScore,
    hoursSinceLastMeal,
    isDehydrated,
    hasNegativeSymptom,
    isEvolving,
    isCelebrating,
    hasAccessories,
    isNightTime,
    consecutiveMissedMeals,
  } = input

  // Priority 1: Evolution animation (temporary)
  if (isEvolving) return 'evolving'

  // Priority 2: Celebration (streak milestone, water goal, etc.)
  if (isCelebrating) return 'celebrating'

  // Priority 3: Sick (negative symptoms)
  if (hasNegativeSymptom && gutScore < 40) return 'sick'

  // Priority 4: Anxious (missed 2+ consecutive meals)
  if (consecutiveMissedMeals >= 2) return 'anxious'

  // Priority 5: Bloated (specific symptom, moderate gut score)
  if (hasNegativeSymptom && gutScore >= 40 && gutScore < 60) return 'bloated'

  // Priority 6: Tired (dehydrated or low gut score)
  if (isDehydrated || gutScore < 30) return 'tired'

  // Priority 7: Sad (low gut score)
  if (gutScore < 40) return 'sad'

  // Priority 8: Hungry (long gap since last meal)
  if (hoursSinceLastMeal >= 8) return 'hungry'

  // Priority 9: Sleeping (night time, good gut score)
  if (isNightTime && gutScore >= 60) return 'sleeping'

  // Priority 10: Healthy (excellent gut score)
  if (gutScore >= 80) return 'healthy'

  // Priority 11: Accessorized (has accessories, good score)
  if (hasAccessories && gutScore >= 60) return 'accessorized'

  // Default: Happy
  return 'happy'
}

/**
 * Get a message for the creature based on its current state.
 */
export function getCreatureMessage(state: CreatureState, userName?: string): string {
  const name = userName ?? 'friend'
  const messages: Record<CreatureState, string[]> = {
    healthy: [
      "We're doing amazing! I feel so good! ✨",
      "Look at us go! Keep it up! 🌟",
    ],
    happy: [
      "Good morning! I'm hungry. What are we eating today?",
      "I'm feeling good! Let's keep this up 😊",
    ],
    hungry: [
      "I'm still waiting for food... 🥺 Did you forget about me?",
      "My stomach is rumbling... please eat something!",
    ],
    bloated: [
      "Ooh, I feel a bit heavy... maybe we should walk a little?",
      "That was a lot of food... I need some time to digest 😮‍💨",
    ],
    tired: [
      "I'm feeling a bit low on energy... drink some water?",
      "We need to take better care of ourselves today 😴",
    ],
    sad: [
      "I know today was tough. Rest now, and we'll start fresh tomorrow ❤️",
      "Not a perfect day, but we tried. Tomorrow we'll do better! 😊",
    ],
    anxious: [
      "I'm worried about you... you haven't eaten in a while 😰",
      "Please eat something! I can't focus when you're not eating!",
    ],
    sick: [
      "Ouch! My stomach is burning... maybe we should avoid that next time? 🔥",
      "I don't feel well... let's be more careful with what we eat",
    ],
    sleeping: [
      "Goodnight! We did well today 🌙",
      "Sweet dreams! Tomorrow we'll do even better 💤",
    ],
    celebrating: [
      "We did it! I'm so proud of us! 🎉",
      "YES! We're on a roll! Keep going! 🔥",
    ],
    evolving: [
      "Something amazing is happening... I can feel it! ✨",
      "I'm growing! This is incredible! 🌟",
    ],
    accessorized: [
      "Look at me! I'm all dressed up! 👑",
      "Feeling fancy today! Thanks for taking care of me! 💅",
    ],
  }

  const options = messages[state]
  return options[Math.floor(Math.random() * options.length)]
}
