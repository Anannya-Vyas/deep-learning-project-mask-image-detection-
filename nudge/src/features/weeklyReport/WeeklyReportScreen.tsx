import { useState, useEffect } from 'react'
import { useGameState } from '../../context/GameStateContext'
import { generateWeeklyReport } from './weeklyReportEngine'
import { downloadReportCard, shareReportCard } from './reportCardRenderer'
import { formatInsight } from '../patterns/patternEngine'
import { awardXP } from '../../gamification/xpEngine'
import { getWeekStart } from '../../utils/date'
import type { WeeklyReport } from '../../db/types'
import styles from './WeeklyReportScreen.module.css'

export function WeeklyReportScreen() {
  const { userId } = useGameState()
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [viewed, setViewed] = useState(false)

  useEffect(() => {
    const weekStart = getWeekStart()
    generateWeeklyReport(userId, weekStart).then(async (r) => {
      setReport(r)
      if (!viewed) {
        await awardXP(userId, 'weekly_report_view')
        setViewed(true)
      }
    })
  }, [userId])

  if (!report) return <div className={styles.loading}>Generating your weekly report...</div>

  return (
    <div className={styles.container}>
      <div id="report-card" className={styles.reportCard}>
        {/* Section 1: Week at a Glance */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Week of {report.weekStart}</h2>
          <div className={styles.statsGrid}>
            <div className={styles.stat}>
              <span className={styles.statEmoji}>⭐</span>
              <span className={styles.statValue}>{report.avgGutScore}/100</span>
              <span className={styles.statLabel}>Avg Score</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statEmoji}>🔥</span>
              <span className={styles.statValue}>{report.streakLength}</span>
              <span className={styles.statLabel}>Day Streak</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statEmoji}>💧</span>
              <span className={styles.statValue}>{Math.round(report.hydrationCompliance * 100)}%</span>
              <span className={styles.statLabel}>Hydration</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statEmoji}>✨</span>
              <span className={styles.statValue}>+{report.totalXP}</span>
              <span className={styles.statLabel}>XP Earned</span>
            </div>
          </div>
        </section>

        {/* Section 2: Best Foods */}
        {report.topPositiveFoods.length > 0 && (
          <section className={styles.section}>
            <h3 className={styles.subTitle}>✅ Your Best Foods This Week</h3>
            <ul className={styles.foodList}>
              {report.topPositiveFoods.map((f) => (
                <li key={f} className={styles.foodItem}>{f}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Section 3: Trigger Foods */}
        {report.topNegativeFoods.length > 0 && (
          <section className={styles.section}>
            <h3 className={styles.subTitle}>⚠️ Foods That Caused Symptoms</h3>
            <ul className={styles.foodList}>
              {report.topNegativeFoods.map((f) => (
                <li key={f} className={`${styles.foodItem} ${styles.negative}`}>{f}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Section 4: Pattern Insights */}
        {report.insights.length > 0 && (
          <section className={styles.section}>
            <h3 className={styles.subTitle}>🔍 Patterns I Noticed</h3>
            {report.insights.map((insight) => (
              <div key={insight.id} className={styles.insightCard}>
                <p className={styles.insightText}>{formatInsight(insight)}</p>
                <span className={styles.confidence}>
                  {Math.round(insight.confidence * 100)}% confidence
                </span>
              </div>
            ))}
          </section>
        )}
      </div>

      {/* Share actions */}
      <div className={styles.shareActions}>
        <button
          className={styles.shareBtn}
          onClick={() => shareReportCard(report, 'report-card')}
        >
          Share 📤
        </button>
        <button
          className={styles.downloadBtn}
          onClick={() => downloadReportCard(report, 'report-card')}
        >
          Download 💾
        </button>
      </div>
    </div>
  )
}
