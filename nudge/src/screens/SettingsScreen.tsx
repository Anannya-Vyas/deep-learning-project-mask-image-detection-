import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameState } from '../context/GameStateContext'
import { deleteAllData, exportUserData } from '../features/privacy/privacyService'
import { db } from '../db/NudgeDB'
import styles from './SettingsScreen.module.css'

export function SettingsScreen() {
  const navigate = useNavigate()
  const { userId, user, refreshState } = useGameState()
  const [deleting, setDeleting] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [syncEnabled, setSyncEnabled] = useState(user?.cloudSyncEnabled ?? false)

  const handleDeleteData = async () => {
    if (!confirm('Are you sure? This will permanently delete ALL your health data. This cannot be undone.')) return
    setDeleting(true)
    await deleteAllData(userId)
    setDeleted(true)
    setDeleting(false)
  }

  const handleExport = async () => {
    const data = await exportUserData(userId)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nudge-data-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleSleepTimeChange = async (time: string) => {
    await db.users.update(userId, { sleepTime: time })
    await refreshState()
  }

  const handleSyncToggle = async () => {
    const newVal = !syncEnabled
    setSyncEnabled(newVal)
    await db.users.update(userId, { cloudSyncEnabled: newVal })
  }

  if (deleted) {
    return (
      <div className={styles.container}>
        <div className={styles.deleted}>
          <span>🗑️</span>
          <h2>All data deleted</h2>
          <p>Your health data has been permanently removed from this device.</p>
          <button className={styles.primaryBtn} onClick={() => navigate('/')}>
            Start fresh
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>← Back</button>
        <h1 className={styles.title}>Settings</h1>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Sleep Schedule</h2>
        <div className={styles.row}>
          <span>Bedtime (for Night Review)</span>
          <input
            type="time"
            className={styles.timeInput}
            defaultValue={user?.sleepTime ?? '22:00'}
            onChange={(e) => handleSleepTimeChange(e.target.value)}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Privacy & Data</h2>
        <div className={styles.row}>
          <div>
            <span>Cloud Sync</span>
            <p className={styles.rowDesc}>Encrypt and back up your data to the cloud</p>
          </div>
          <button
            className={`${styles.toggle} ${syncEnabled ? styles.toggleOn : ''}`}
            onClick={handleSyncToggle}
            aria-label="Toggle cloud sync"
          >
            {syncEnabled ? '✓' : ''}
          </button>
        </div>
        <button className={styles.exportBtn} onClick={handleExport}>
          Export my data (JSON)
        </button>
        <button
          className={styles.deleteBtn}
          onClick={handleDeleteData}
          disabled={deleting}
        >
          {deleting ? 'Deleting...' : '🗑️ Delete all my data'}
        </button>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>About</h2>
        <p className={styles.about}>NUDGE v0.1.0 — Your personal gut health companion</p>
        <p className={styles.about}>All health data stays on your device. We never sell your data.</p>
      </section>
    </div>
  )
}
