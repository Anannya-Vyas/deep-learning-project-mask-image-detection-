import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { generateNightReview, completeNightReview } from './nightReviewService'
import { useGameState } from '../../context/GameStateContext'
import { CreatureRenderer } from '../creature/CreatureRenderer'
import { today } from '../../utils/date'
import type { NightReview } from '../../db/types'
import styles from './NightReviewScreen.module.css'

export function NightReviewScreen() {
  const { userId, refreshState } = useGameState()
  const navigate = useNavigate()
  const [review, setReview] = useState<NightReview | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    generateNightReview(userId, today()).then(setReview)
  }, [userId])

  const handleComplete = async () => {
    await completeNightReview(userId)
    await refreshState()
    navigate('/')
  }

  if (!review) return <div className={styles.loading}>Preparing your review...</div>

  const scoreColor = review.gutScore >= 70 ? 'green' : review.gutScore >= 50 ? 'blue' : review.gutScore >= 30 ? 'yellow' : 'red'
  const creatureState = review.gutScore >= 70 ? 'celebrating' : review.gutScore >= 50 ? 'happy' : 'tired'

  const screens = [
    // Screen 0: Summary
    <div key="summary" className={styles.screen}>
      <h2 className={styles.heading}>Today's Summary</h2>
      <div className={styles.summaryGrid}>
        <div className={styles.summaryItem}>
          <span className={styles.summaryEmoji}>🍽️</span>
          <span className={styles.summaryLabel}>Meals</span>
          <span className={styles.summaryValue}>{review.mealsLogged}/{review.mealsPlanned}</span>
        </div>
        <div className={styles.summaryItem}>
          <span className={styles.summaryEmoji}>💧</span>
          <span className={styles.summaryLabel}>Water</span>
          <span className={styles.summaryValue}>{Math.round(review.waterMl / 250)} glasses</span>
        </div>
        <div className={styles.summaryItem}>
          <span className={styles.summaryEmoji}>🏃</span>
          <span className={styles.summaryLabel}>Movement</span>
          <span className={styles.summaryValue}>{review.movementMin} min</span>
        </div>
        <div className={styles.summaryItem}>
          <span className={styles.summaryEmoji}>😊</span>
          <span className={styles.summaryLabel}>Check-ins</span>
          <span className={styles.summaryValue}>{review.checkInsCompleted}</span>
        </div>
      </div>
    </div>,

    // Screen 1: Health Score
    <div key="score" className={styles.screen}>
      <h2 className={styles.heading}>Your Health Score</h2>
      <div className={`${styles.scoreCircle} ${styles[scoreColor]}`}>
        <span className={styles.scoreNumber}>{review.gutScore}</span>
        <span className={styles.scoreMax}>/100</span>
      </div>
      {review.gutScore >= 70
        ? <p className={styles.scoreMsg}>Excellent day! Keep this momentum going 🌟</p>
        : review.gutScore >= 50
        ? <p className={styles.scoreMsg}>Good effort today. Small improvements add up!</p>
        : <p className={styles.scoreMsg}>Tomorrow is a fresh start. Let's do better together ❤️</p>
      }
    </div>,

    // Screen 2: Suggestion
    <div key="suggestion" className={styles.screen}>
      <h2 className={styles.heading}>One Tip for Tomorrow</h2>
      {review.suggestion
        ? <div className={styles.suggestionCard}>
            <span className={styles.suggestionEmoji}>💡</span>
            <p className={styles.suggestionText}>{review.suggestion}</p>
          </div>
        : <div className={styles.suggestionCard}>
            <span className={styles.suggestionEmoji}>🌟</span>
            <p className={styles.suggestionText}>You're doing great! Keep up the same habits tomorrow.</p>
          </div>
      }
    </div>,

    // Screen 3: Goodnight
    <div key="goodnight" className={styles.screen}>
      <CreatureRenderer state={creatureState} size={180} />
      <p className={styles.goodnightMsg}>
        {review.gutScore >= 70
          ? "We did amazing today! I'm so proud of us. Sleep well! 🌟"
          : review.gutScore >= 50
          ? "Not a perfect day, but we tried. Tomorrow we'll do better! 😊"
          : "I know today was tough. Rest now, and we'll start fresh tomorrow. ❤️"
        }
      </p>
      <button className={styles.goodnightBtn} onClick={handleComplete}>
        Goodnight 🌙
      </button>
    </div>,
  ]

  return (
    <div className={styles.container}>
      <div className={styles.progress}>
        {screens.map((_, i) => (
          <div key={i} className={`${styles.dot} ${i <= step ? styles.dotActive : ''}`} />
        ))}
      </div>

      {screens[step]}

      {step < screens.length - 1 && (
        <button className={styles.nextBtn} onClick={() => setStep((s) => s + 1)}>
          Next →
        </button>
      )}
    </div>
  )
}
