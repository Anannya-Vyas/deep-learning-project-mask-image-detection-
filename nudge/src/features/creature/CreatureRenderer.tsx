/**
 * CreatureRenderer — delegates to CreatureCanvas (CSS/SVG animated creature).
 * Lottie files are kept as future upgrade path for designer assets.
 */
import type { CreatureState, EvolutionStage } from '../../db/types'
import { CreatureCanvas } from './CreatureCanvas'

interface CreatureRendererProps {
  state: CreatureState
  size?: number
  className?: string
  evolutionStage?: EvolutionStage
}

export function CreatureRenderer({ state, size = 160, evolutionStage = 'Baby' }: CreatureRendererProps) {
  return <CreatureCanvas state={state} size={size} evolutionStage={evolutionStage} />
}
