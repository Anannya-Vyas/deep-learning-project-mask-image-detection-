import { useState, useEffect } from 'react'
import { logWater, getTodayWater, calculateDailyTarget } from './hydrationService'
import { useGameState } from '../../context/GameStateContext'
import { db } from '../../db/NudgeDB'
import styles from './WaterWidget.module.css'

const QUICK_AMOUNTS = [100, 250, 500]

export function WaterWidget() {
  const { userId } = useGameState()
  const [totalMl, setTotalMl] = useState(0)
  const [targetMl, setTargetMl] = useState(2000)

  useEffect(() => {
    if (!userId) return
    const load = async () => {
      const [total, user] = await Promise.all([
        getTodayWater(userId),
        db.users.get(userId),
      ])
      setTotalMl(total)
      if (user) setTargetMl(calculateDailyTarget(user.weightKg))
    }
    load()
  }, [userId])

  const handleLog = async (ml: number) => {
    if (!userId) return
    await logWater(userId, ml)
    setTotalMl((prev) => prev + ml)
  }

  const progress = Math.min(totalMl / targetMl, 1)
  const goalMet = totalMl >= targetMl

  return (
    <div className={styles.widget}>
      <div className={styles.header}>
        <span className={styles.title}>💧 Hydration</span>
        <span className={styles.amount}>
          {totalMl} / {targetMl} ml
        </span>
      </div>

      <div className={styles.progressBar} role="progressbar" aria-valuenow={totalMl} aria-valuemax={targetMl}>
        <div className={styles.progressFill} style={{ width: `${progress * 100}%` }} />
      </div>

      {goalMet ? (
        <div className={styles.goalMet}>🎉 Daily goal met!</div>
      ) : (
        <div className={styles.buttons}>
          {QUICK_AMOUNTS.map((ml) => (
            <button
              key={ml}
              className={styles.waterBtn}
              onClick={() => handleLog(ml)}
              aria-label={`Log ${ml}ml water`}
            >
              +{ml}ml
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
