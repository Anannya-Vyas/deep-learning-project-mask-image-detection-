import { useNavigate } from 'react-router-dom'
import styles from './PrivacySummaryScreen.module.css'

interface PrivacySummaryScreenProps {
  onAcknowledge: () => void
}

export function PrivacySummaryScreen({ onAcknowledge }: PrivacySummaryScreenProps) {
  const navigate = useNavigate()

  return (
    <div className={styles.container}>
      <div className={styles.icon}>🔒</div>
      <h1 className={styles.title}>Your Privacy Matters</h1>
      <p className={styles.subtitle}>Before we start, here's exactly what NUDGE does with your data.</p>

      <div className={styles.points}>
        <div className={styles.point}>
          <span className={styles.pointIcon}>📱</span>
          <div>
            <strong>Stored on your device</strong>
            <p>All your health data — meals, symptoms, water logs — stays on your phone by default. Nothing leaves your device unless you choose to sync.</p>
          </div>
        </div>
        <div className={styles.point}>
          <span className={styles.pointIcon}>🤖</span>
          <div>
            <strong>AI runs locally</strong>
            <p>Pattern recognition and gut score calculations happen entirely in your browser. No raw health data is sent to any server.</p>
          </div>
        </div>
        <div className={styles.point}>
          <span className={styles.pointIcon}>🚫</span>
          <div>
            <strong>Never sold</strong>
            <p>We will never sell, share, or monetise your health data. No ads. No third-party analytics on your symptoms.</p>
          </div>
        </div>
        <div className={styles.point}>
          <span className={styles.pointIcon}>🗑️</span>
          <div>
            <strong>Delete anytime</strong>
            <p>You can permanently delete all your data from Settings at any time. It's gone within 10 seconds.</p>
          </div>
        </div>
        <div className={styles.point}>
          <span className={styles.pointIcon}>👥</span>
          <div>
            <strong>Buddy visibility</strong>
            <p>Your accountability buddy only sees your streak count and weekly score — never what you ate or your symptoms.</p>
          </div>
        </div>
      </div>

      <button className={styles.acknowledgeBtn} onClick={onAcknowledge}>
        I understand — let's start! 🚀
      </button>
    </div>
  )
}
