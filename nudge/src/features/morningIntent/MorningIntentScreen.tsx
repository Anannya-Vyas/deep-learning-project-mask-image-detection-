import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { generateSuggestions, type MealSuggestion } from './intentSuggestions'
import { saveIntent, recordSkip } from './morningIntentService'
import { useGameState } from '../../context/GameStateContext'
import { foodSearch } from '../../food/foodSearch'
import type { PlannedMeal } from '../../db/types'
import styles from './MorningIntentScreen.module.css'

export function MorningIntentScreen() {
  const { userId } = useGameState()
  const navigate = useNavigate()
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([])
  const [selectedMeals, setSelectedMeals] = useState<PlannedMeal[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<MealSuggestion[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    generateSuggestions(userId).then((s) => {
      setSuggestions(s)
      setLoading(false)
    })
  }, [userId])

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      const results = await foodSearch(searchQuery, 5)
      setSearchResults(
        results.map((r) => ({
          foodId: r.item.id,
          foodName: r.item.name,
          gutImpactScore: r.item.gutImpactScore,
          reason: `Gut impact: ${r.item.gutImpactScore}/10`,
          bestTimeToEat: r.item.bestTimeToEat,
        }))
      )
    }, 200)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const addMeal = (suggestion: MealSuggestion) => {
    if (selectedMeals.length >= 5) return
    if (selectedMeals.some((m) => m.foodId === suggestion.foodId)) return
    const meal: PlannedMeal = {
      foodId: suggestion.foodId,
      foodName: suggestion.foodName,
      plannedTime: getDefaultMealTime(selectedMeals.length),
      gutImpactScore: suggestion.gutImpactScore,
    }
    setSelectedMeals((prev) => [...prev, meal])
    setSearchQuery('')
    setSearchResults([])
  }

  const removeMeal = (foodId: string) => {
    setSelectedMeals((prev) => prev.filter((m) => m.foodId !== foodId))
  }

  const handleSubmit = async () => {
    if (selectedMeals.length === 0) return
    await saveIntent(userId, selectedMeals)
    navigate('/')
  }

  const handleSkip = async () => {
    await recordSkip(userId)
    navigate('/')
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading your suggestions...</div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.emoji}>🌅</span>
        <h1 className={styles.title}>Good morning!</h1>
        <p className={styles.subtitle}>What's your eating plan today?</p>
      </div>

      {/* Suggestions */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Suggested for you</h2>
        <div className={styles.suggestionGrid}>
          {suggestions.map((s) => (
            <button
              key={s.foodId}
              className={`${styles.suggestionCard} ${
                selectedMeals.some((m) => m.foodId === s.foodId) ? styles.selected : ''
              }`}
              onClick={() => addMeal(s)}
              disabled={selectedMeals.length >= 5 && !selectedMeals.some((m) => m.foodId === s.foodId)}
            >
              <span className={styles.foodName}>{s.foodName}</span>
              <span className={styles.gutScore}>
                {getGutScoreEmoji(s.gutImpactScore)} {s.gutImpactScore}/10
              </span>
              <span className={styles.reason}>{s.reason}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Search */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Add a meal</h2>
        <input
          className={styles.searchInput}
          type="text"
          placeholder="Search Indian foods..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchResults.length > 0 && (
          <div className={styles.searchResults}>
            {searchResults.map((r) => (
              <button key={r.foodId} className={styles.searchResult} onClick={() => addMeal(r)}>
                <span>{r.foodName}</span>
                <span className={styles.gutScore}>{r.gutImpactScore}/10</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Selected meals */}
      {selectedMeals.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            Today's plan ({selectedMeals.length}/5)
          </h2>
          <div className={styles.selectedMeals}>
            {selectedMeals.map((meal) => (
              <div key={meal.foodId} className={styles.selectedMeal}>
                <span>{meal.foodName}</span>
                <span className={styles.mealTime}>{meal.plannedTime}</span>
                <button
                  className={styles.removeBtn}
                  onClick={() => removeMeal(meal.foodId)}
                  aria-label={`Remove ${meal.foodName}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <button
          className={styles.submitBtn}
          onClick={handleSubmit}
          disabled={selectedMeals.length === 0}
        >
          Lock in my plan 🔒
        </button>
        <button className={styles.skipBtn} onClick={handleSkip}>
          Skip for now
        </button>
      </div>
    </div>
  )
}

function getDefaultMealTime(index: number): string {
  const times = ['08:00', '11:00', '13:00', '17:00', '20:00']
  return times[index] ?? '12:00'
}

function getGutScoreEmoji(score: number): string {
  if (score >= 8) return '🟢'
  if (score >= 5) return '🟡'
  return '🔴'
}
