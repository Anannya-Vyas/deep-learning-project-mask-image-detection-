/**
 * evolutionEngine.ts — Creature evolution stage management
 * Stages: Egg (0-499) → Baby (500-1999) → Teen (2000-4999) → Adult (5000+)
 */

import type { EvolutionStage } from '../db/types'

export const EVOLUTION_THRESHOLDS: Record<EvolutionStage, number> = {
  Egg: 0,
  Baby: 500,
  Teen: 2000,
  Adult: 5000,
}

/**
 * Pure function: returns the evolution stage for a given XP total.
 * Total function — always returns a valid stage for any non-negative XP.
 */
export function getEvolutionStage(cumulativeXP: number): EvolutionStage {
  if (cumulativeXP >= EVOLUTION_THRESHOLDS.Adult) return 'Adult'
  if (cumulativeXP >= EVOLUTION_THRESHOLDS.Teen) return 'Teen'
  if (cumulativeXP >= EVOLUTION_THRESHOLDS.Baby) return 'Baby'
  return 'Egg'
}

export interface EvolutionCheckResult {
  evolved: boolean
  prevStage: EvolutionStage
  newStage: EvolutionStage
}

/**
 * Check if an XP change triggers an evolution.
 * Returns { evolved: true, newStage } if a stage boundary was crossed.
 */
export function checkEvolution(prevXP: number, newXP: number): EvolutionCheckResult {
  const prevStage = getEvolutionStage(prevXP)
  const newStage = getEvolutionStage(newXP)
  return {
    evolved: prevStage !== newStage,
    prevStage,
    newStage,
  }
}

/**
 * Get XP needed to reach the next evolution stage.
 * Returns 0 if already at max stage.
 */
export function xpToNextStage(cumulativeXP: number): number {
  const current = getEvolutionStage(cumulativeXP)
  const stages: EvolutionStage[] = ['Egg', 'Baby', 'Teen', 'Adult']
  const idx = stages.indexOf(current)
  if (idx === stages.length - 1) return 0 // already Adult
  const nextStage = stages[idx + 1]
  return EVOLUTION_THRESHOLDS[nextStage] - cumulativeXP
}
