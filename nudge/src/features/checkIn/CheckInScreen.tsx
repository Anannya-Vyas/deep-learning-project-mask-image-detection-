import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { foodSearch } from '../../food/foodSearch'
import type { FoodItem } from '../../food/types'
import type { Symptom, Mood, LoggedFood } from '../../db/types'
import { submitCheckIn, skipCheckIn } from './checkInService'
import { useGameState } from '../../context/GameStateContext'
import styles from './CheckInScreen.module.css'

const SYMPTOMS: { id: Symptom; label: string; emoji: string }[] = [
  { id: 'none', label: 'No symptoms', emoji: '😊' },
  { id: 'bloated', label: 'Bloated', emoji: '🫃' },
  { id: 'gassy', label: 'Gassy', emoji: '💨' },
  { id: 'crampy', label: 'Crampy', emoji: '😣' },
  { id: 'tired', label: 'Tired', emoji: '😴' },
  { id: 'heartburn', label: 'Heartburn', emoji: '🔥' },
  { id: 'nauseous', label: 'Nauseous', emoji: '🤢' },
  { id: 'constipated', label: 'Constipated', emoji: '😤' },
  { id: 'loose_stool', label: 'Loose stool', emoji: '💧' },
  { id: 'brain_fog', label: 'Brain fog', emoji: '🌫️' },
]

const MOODS: { id: Mood; emoji: string; label: string }[] = [
  { id: 'great', emoji: '😄', label: 'Great' },
  { id: 'good', emoji: '🙂', label: 'Good' },
  { id: 'neutral', emoji: '😐', label: 'Neutral' },
  { id: 'low', emoji: '😕', label: 'Low' },
  { id: 'bad', emoji: '😞', label: 'Bad' },
]

export function CheckInScreen() {
  const { userId } = useGameState()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<FoodItem[]>([])
  const [selectedFoods, setSelectedFoods] = useState<LoggedFood[]>([])
  const [selectedSymptoms, setSelectedSymptoms] = useState<Symptom[]>(['none'])
  const [selectedMood, setSelectedMood] = useState<Mood>('neutral')
  const [submitting, setSubmitting] = useState(false)

  const hasLowGutImpact = selectedFoods.some((f) => f.gutImpactScore < 4)

  const handleSearch = useCallback(async (q: string) => {
    setQuery(q)
    if (q.trim().length < 2) {
      setSearchResults([])
      return
    }
    const results = await foodSearch(q, 5)
    setSearchResults(results.map((r) => r.item))
  }, [])

  const addFood = (food: FoodItem) => {
    if (selectedFoods.find((f) => f.foodId === food.id)) return
    setSelectedFoods((prev) => [
      ...prev,
      { foodId: food.id, foodName: food.name, gutImpactScore: food.gutImpactScore, method: 'search' },
    ])
    setQuery('')
    setSearchResults([])
  }

  const removeFood = (foodId: string) => {
    setSelectedFoods((prev) => prev.filter((f) => f.foodId !== foodId))
  }

  const toggleSymptom = (symptom: Symptom) => {
    if (symptom === 'none') {
      setSelectedSymptoms(['none'])
      return
    }
    setSelectedSymptoms((prev) => {
      const without = prev.filter((s) => s !== 'none')
      if (without.includes(symptom)) return without.filter((s) => s !== symptom) || ['none']
      return [...without, symptom]
    })
  }

  const handleSubmit = async () => {
    if (!userId || submitting) return
    setSubmitting(true)
    try {
      await submitCheckIn({
        userId,
        foods: selectedFoods,
        symptoms: selectedSymptoms.length === 0 ? ['none'] : selectedSymptoms,
        mood: selectedMood,
      })
      navigate('/')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSkip = async () => {
    if (!userId) return
    await skipCheckIn(userId)
    navigate('/')
  }

  const getGutScoreClass = (score: number) => {
    if (score >= 7) return styles.gutScoreGood
    if (score >= 4) return styles.gutScoreMid
    return styles.gutScoreBad
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span style={{ fontSize: '1.5rem' }}>🍽️</span>
        <h1>How was your meal?</h1>
      </div>

      {/* Food search */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>What did you eat?</div>
        <div className={styles.searchRow}>
          <input
            className={styles.searchInput}
            type="text"
            placeholder="Search foods (e.g. dal, idli, poha)..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            aria-label="Search food"
          />
        </div>

        {searchResults.length > 0 && (
          <div className={styles.searchResults}>
            {searchResults.map((food) => (
              <div
                key={food.id}
                className={styles.searchResultItem}
                onClick={() => addFood(food)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && addFood(food)}
              >
                <span className={styles.foodName}>{food.name}</span>
                <span className={`${styles.gutScore} ${getGutScoreClass(food.gutImpactScore)}`}>
                  {food.gutImpactScore}/10
                </span>
              </div>
            ))}
          </div>
        )}

        {selectedFoods.length > 0 && (
          <div className={styles.selectedFoods}>
            {selectedFoods.map((food) => (
              <div key={food.foodId} className={styles.foodChip}>
                <span>{food.foodName}</span>
                <button
                  className={styles.removeChip}
                  onClick={() => removeFood(food.foodId)}
                  aria-label={`Remove ${food.foodName}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Gut impact warning */}
      {hasLowGutImpact && (
        <div className={styles.warning} role="alert">
          <span>⚠️</span>
          <span>Some foods you logged may be hard on your gut. Your creature is concerned!</span>
        </div>
      )}

      {/* Symptoms */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Any symptoms?</div>
        <div className={styles.symptomGrid}>
          {SYMPTOMS.map((s) => (
            <button
              key={s.id}
              className={`${styles.symptomBtn} ${selectedSymptoms.includes(s.id) ? styles.selected : ''}`}
              onClick={() => toggleSymptom(s.id)}
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mood */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>How do you feel?</div>
        <div className={styles.moodRow}>
          {MOODS.map((m) => (
            <button
              key={m.id}
              className={`${styles.moodBtn} ${selectedMood === m.id ? styles.selected : ''}`}
              onClick={() => setSelectedMood(m.id)}
              aria-label={m.label}
              title={m.label}
            >
              {m.emoji}
            </button>
          ))}
        </div>
      </div>

      <button
        className={styles.submitBtn}
        onClick={handleSubmit}
        disabled={submitting}
      >
        {submitting ? 'Saving...' : '✅ Log Check-In'}
      </button>

      <button className={styles.skipBtn} onClick={handleSkip}>
        Skip this check-in
      </button>
    </div>
  )
}
