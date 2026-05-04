import { useNavigate } from 'react-router-dom'
import { useGameState } from '../context/GameStateContext'
import { CreatureRenderer } from '../features/creature/CreatureRenderer'
import { WaterWidget } from '../features/water/WaterWidget'
import { Confetti } from '../components/Confetti'
import { xpToNextStage, EVOLUTION_THRESHOLDS } from '../gamification/evolutionEngine'
import styles from './HomeScreen.module.css'

export function HomeScreen() {
  const navigate = useNavigate()
  const {
    creatureState, evolutionStage, cumulativeXP,
    currentStreak, badgeCount, isEvolving, isCelebrating,
  } = useGameState()

  const displayState = isEvolving ? 'evolving' : isCelebrating ? 'celebrating' : creatureState
  const xpNeeded = xpToNextStage(cumulativeXP)
  const stageXP = EVOLUTION_THRESHOLDS[evolutionStage]
  const nextStageXP =
    evolutionStage === 'Adult' ? cumulativeXP :
    evolutionStage === 'Egg' ? 500 :
    evolutionStage === 'Baby' ? 2000 : 5000
  const xpProgress = evolutionStage === 'Adult' ? 1 :
    Math.max(0, (cumulativeXP - stageXP) / (nextStageXP - stageXP))

  // Responsive creature size — 40% of viewport width, capped at 200px
  const creatureSize = Math.min(Math.floor(window.innerWidth * 0.4), 200)

  return (
    <div className={styles.container}>
      <Confetti active={isCelebrating} />

      {/* Title bar */}
      <div className={styles.titleBar}>
        <span className={styles.gameTitle}>NUDGE</span>
        <button className={styles.settingsBtn} onClick={() => navigate('/settings')}>⚙️</button>
      </div>

      {/* Scrollable content */}
      <div className={styles.scrollArea}>
        {/* Creature */}
        <div className={styles.creatureSection}>
          <CreatureRenderer state={displayState} size={creatureSize} evolutionStage={evolutionStage} />
          <div className={styles.evolutionBadge}>{evolutionStage} Stage</div>
        </div>

        {/* XP bar */}
        <div className={styles.xpSection}>
          <div className={styles.xpBar}>
            <div className={styles.xpFill} style={{ width: `${Math.min(xpProgress * 100, 100)}%` }} />
          </div>
          <div className={styles.xpLabels}>
            <span>{cumulativeXP} XP</span>
            {evolutionStage !== 'Adult' && <span>{xpNeeded} to evolve</span>}
          </div>
        </div>

        {/* Stats */}
        <div className={styles.statsRow}>
          <div className={styles.stat}>
            <span className={styles.statEmoji}>🔥</span>
            <span className={styles.statValue}>{currentStreak}</span>
            <span className={styles.statLabel}>Streak</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statEmoji}>🏅</span>
            <span className={styles.statValue}>{badgeCount}</span>
            <span className={styles.statLabel}>Badges</span>
          </div>
        </div>

        {/* Water widget */}
        <WaterWidget />
      </div>

      {/* Grass strip */}
      <div className={styles.ground} />

      {/* Hotbar — fixed at bottom */}
      <div className={styles.hotbar}>
        <button className={styles.actionBtn} onClick={() => navigate('/checkin')}>
          <span>🍽️</span>
          <span>Eat</span>
        </button>
        <button className={styles.actionBtn} onClick={() => navigate('/companion')}>
          <span>💬</span>
          <span>Chat</span>
        </button>
        <button className={styles.actionBtn} onClick={() => navigate('/buddy')}>
          <span>🤝</span>
          <span>Buddy</span>
        </button>
        <button className={styles.actionBtn} onClick={() => navigate('/weekly-report')}>
          <span>📊</span>
          <span>Stats</span>
        </button>
        <button className={styles.actionBtn} onClick={() => navigate('/night-review')}>
          <span>🌙</span>
          <span>Review</span>
        </button>
      </div>
    </div>
  )
}
