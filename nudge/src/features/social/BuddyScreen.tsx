import { useState, useEffect } from 'react'
import { useGameState } from '../../context/GameStateContext'
import styles from './BuddyScreen.module.css'

const API = import.meta.env.VITE_SOCIAL_API_URL ?? 'http://localhost:3001'

interface BuddyData {
  buddyId: string
  streak: number
  weeklyAvgScore: number
}

export function BuddyScreen() {
  const { userId, currentStreak } = useGameState()
  const [buddy, setBuddy] = useState<BuddyData | null>(null)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [connectCode, setConnectCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [encouraged, setEncouraged] = useState(false)

  useEffect(() => {
    fetch(`${API}/buddy/${userId}`)
      .then((r) => r.json())
      .then((data) => { if (!data.error) setBuddy(data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [userId])

  const generateInvite = async () => {
    const res = await fetch(`${API}/buddy/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
    const data = await res.json()
    setInviteCode(data.code)
  }

  const connectBuddy = async () => {
    if (!connectCode.trim()) return
    const res = await fetch(`${API}/buddy/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, code: connectCode.trim() }),
    })
    const data = await res.json()
    if (data.connected) {
      setBuddy({ buddyId: data.buddyId, streak: 0, weeklyAvgScore: 0 })
      setConnectCode('')
    }
  }

  const sendEncouragement = async () => {
    if (!buddy || encouraged) return
    await fetch(`${API}/buddy/encourage/${buddy.buddyId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromUserId: userId }),
    })
    setEncouraged(true)
  }

  const disconnect = async () => {
    await fetch(`${API}/buddy/${userId}`, { method: 'DELETE' })
    setBuddy(null)
  }

  if (loading) return <div className={styles.loading}>Loading...</div>

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Accountability Buddy</h1>

      {!buddy ? (
        <div className={styles.noBuddy}>
          <p className={styles.subtitle}>Connect with a friend to stay accountable together!</p>

          <div className={styles.inviteSection}>
            <button className={styles.primaryBtn} onClick={generateInvite}>
              Generate Invite Code
            </button>
            {inviteCode && (
              <div className={styles.codeDisplay}>
                <span className={styles.codeLabel}>Your code:</span>
                <span className={styles.code}>{inviteCode}</span>
                <button
                  className={styles.copyBtn}
                  onClick={() => navigator.clipboard.writeText(inviteCode)}
                >
                  Copy
                </button>
              </div>
            )}
          </div>

          <div className={styles.divider}>or</div>

          <div className={styles.connectSection}>
            <input
              className={styles.codeInput}
              placeholder="Enter buddy's 6-digit code"
              value={connectCode}
              onChange={(e) => setConnectCode(e.target.value)}
              maxLength={6}
            />
            <button className={styles.primaryBtn} onClick={connectBuddy}>
              Connect
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.buddyView}>
          {/* Streak battle */}
          <div className={styles.streakBattle}>
            <h2 className={styles.battleTitle}>This Week's Streak Battle</h2>
            <div className={styles.streakRow}>
              <div className={styles.streakPlayer}>
                <span className={styles.playerLabel}>You</span>
                <div className={styles.streakBar}>
                  {'🔥'.repeat(Math.min(currentStreak, 7))}
                  {'⬜'.repeat(Math.max(0, 7 - currentStreak))}
                </div>
                <span className={styles.streakCount}>{currentStreak} days</span>
              </div>
              <span className={styles.vs}>VS</span>
              <div className={styles.streakPlayer}>
                <span className={styles.playerLabel}>Buddy</span>
                <div className={styles.streakBar}>
                  {'🔥'.repeat(Math.min(buddy.streak, 7))}
                  {'⬜'.repeat(Math.max(0, 7 - buddy.streak))}
                </div>
                <span className={styles.streakCount}>{buddy.streak} days</span>
              </div>
            </div>
            {currentStreak > buddy.streak + 3 && (
              <p className={styles.nudgeMsg}>You're ahead! Keep the pressure on 🔥</p>
            )}
            {buddy.streak > currentStreak + 3 && (
              <p className={styles.nudgeMsg}>Your buddy is pulling ahead! Time to catch up 💪</p>
            )}
          </div>

          {/* Scores */}
          <div className={styles.scoreRow}>
            <div className={styles.scoreCard}>
              <span className={styles.scoreLabel}>Your Score</span>
              <span className={styles.scoreValue}>—</span>
            </div>
            <div className={styles.scoreCard}>
              <span className={styles.scoreLabel}>Buddy's Score</span>
              <span className={styles.scoreValue}>{buddy.weeklyAvgScore}/100</span>
            </div>
          </div>

          {/* Actions */}
          <button
            className={`${styles.encourageBtn} ${encouraged ? styles.encouraged : ''}`}
            onClick={sendEncouragement}
            disabled={encouraged}
          >
            {encouraged ? '✅ Encouragement sent!' : '💪 Send encouragement'}
          </button>

          <button className={styles.disconnectBtn} onClick={disconnect}>
            Disconnect buddy
          </button>
        </div>
      )}
    </div>
  )
}
