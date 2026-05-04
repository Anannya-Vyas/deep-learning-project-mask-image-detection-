import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { snoozeTakeover, resolveTakeover } from './takeoverScheduler'
import { useGameState } from '../../context/GameStateContext'
import { CreatureRenderer } from '../creature/CreatureRenderer'
import styles from './TakeoverOverlay.module.css'

const MAX_SNOOZES = 2
const SNOOZE_DURATION_MS = 15 * 60 * 1000 // 15 minutes

interface TakeoverOverlayProps {
  takeoverId: string
  mealName?: string
  onComplete: () => void
}

export function TakeoverOverlay({ takeoverId, mealName, onComplete }: TakeoverOverlayProps) {
  const { creatureState } = useGameState()
  const navigate = useNavigate()
  const [snoozeCount, setSnoozeCount] = useState(0)
  const [originalTitle] = useState(document.title)

  // Change tab title on mount
  useEffect(() => {
    document.title = '🍽️ NUDGE: Did you eat?'
    return () => {
      document.title = originalTitle
    }
  }, [originalTitle])

  // Prevent Escape key dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.preventDefault()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleAte = useCallback(() => {
    resolveTakeover(takeoverId)
    navigate('/checkin', { state: { fromTakeover: true, mealName } })
    onComplete()
  }, [takeoverId, navigate, mealName, onComplete])

  const handleSkip = useCallback(() => {
    resolveTakeover(takeoverId)
    navigate('/checkin', { state: { fromTakeover: true, skipped: true } })
    onComplete()
  }, [takeoverId, navigate, onComplete])

  const handleSnooze = useCallback(async () => {
    if (snoozeCount >= MAX_SNOOZES) return
    const newCount = await snoozeTakeover(takeoverId)
    setSnoozeCount(newCount)

    // Re-trigger after 15 minutes
    setTimeout(() => {
      setSnoozeCount(0) // reset display
    }, SNOOZE_DURATION_MS)

    onComplete() // temporarily dismiss
    setTimeout(() => {
      // Re-show takeover after snooze duration
      // In production this would be handled by SW alarm
    }, SNOOZE_DURATION_MS)
  }, [snoozeCount, takeoverId, onComplete])

  const getCreatureMessage = () => {
    if (snoozeCount === 0) {
      return mealName
        ? `You said you'd have ${mealName} around now. Did you eat it?`
        : "I need food! Did you eat?"
    }
    if (snoozeCount === 1) return "Okay, I'll wait! But I'm getting hungry... 🥺"
    return "I can't wait much longer... please eat something! 😢"
  }

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Meal check-in"
    >
      <div className={styles.content}>
        <div className={styles.creatureWrapper}>
          <CreatureRenderer
            state={snoozeCount > 1 ? 'anxious' : 'hungry'}
            size={200}
          />
        </div>

        <p className={styles.message}>{getCreatureMessage()}</p>

        <div className={styles.actions}>
          <button className={styles.ateBtn} onClick={handleAte}>
            ✅ I ate!
          </button>

          <button className={styles.skipBtn} onClick={handleSkip}>
            ⏭️ Skipping this meal
          </button>

          {snoozeCount < MAX_SNOOZES && (
            <button className={styles.snoozeBtn} onClick={handleSnooze}>
              ⏰ Remind me in 20 mins
              {snoozeCount > 0 && (
                <span className={styles.snoozeWarning}>
                  ({MAX_SNOOZES - snoozeCount} snooze{MAX_SNOOZES - snoozeCount !== 1 ? 's' : ''} left)
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
