import { useState, useEffect, useRef } from 'react'
import { completeMovement, declineMovement } from './movementService'
import { useGameState } from '../../context/GameStateContext'
import styles from './MovementPrompt.module.css'

interface Movement {
  id: string
  name: string
  durationMin: number
  instructions: string
  benefit: string
}

interface MovementPromptProps {
  movement: Movement
  onDone: () => void
  onDecline: () => void
}

export function MovementPrompt({ movement, onDone, onDecline }: MovementPromptProps) {
  const { userId } = useGameState()
  const [active, setActive] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(movement.durationMin * 60)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!active) return
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current!)
          handleComplete()
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(intervalRef.current!)
  }, [active])

  const handleComplete = async () => {
    await completeMovement(userId, movement.id)
    onDone()
  }

  const handleDecline = async () => {
    await declineMovement(userId)
    onDecline()
  }

  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const progress = 1 - secondsLeft / (movement.durationMin * 60)

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.emoji}>🏃</span>
        <h3 className={styles.title}>{movement.name}</h3>
        <span className={styles.duration}>{movement.durationMin} min</span>
      </div>

      <p className={styles.instructions}>{movement.instructions}</p>
      <p className={styles.benefit}>💡 {movement.benefit}</p>

      {active ? (
        <div className={styles.timer}>
          <div className={styles.progressRing}>
            <svg viewBox="0 0 100 100" className={styles.svg}>
              <circle cx="50" cy="50" r="45" className={styles.trackCircle} />
              <circle
                cx="50" cy="50" r="45"
                className={styles.progressCircle}
                strokeDasharray={`${progress * 283} 283`}
              />
            </svg>
            <span className={styles.timerText}>
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
          </div>
          <button className={styles.doneBtn} onClick={handleComplete}>
            Done early ✓
          </button>
        </div>
      ) : (
        <div className={styles.actions}>
          <button className={styles.startBtn} onClick={() => setActive(true)}>
            Start timer ▶
          </button>
          <button className={styles.skipBtn} onClick={handleDecline}>
            Not right now
          </button>
        </div>
      )}
    </div>
  )
}
