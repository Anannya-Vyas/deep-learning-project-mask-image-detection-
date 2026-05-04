import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useGameState } from '../context/GameStateContext'
import { needsMorningIntent } from '../features/morningIntent/morningIntentService'
import { MorningIntentScreen } from '../features/morningIntent/MorningIntentScreen'
import { CheckInScreen } from '../features/checkIn/CheckInScreen'
import { SymptomCompanionScreen } from '../features/companion/SymptomCompanionScreen'
import { BuddyScreen } from '../features/social/BuddyScreen'
import { NightReviewScreen } from '../features/nightReview/NightReviewScreen'
import { WeeklyReportScreen } from '../features/weeklyReport/WeeklyReportScreen'
import { FoodScannerScreen } from '../features/scanner/FoodScannerScreen'
import { PrivacySummaryScreen } from '../features/privacy/PrivacySummaryScreen'
import { HomeScreen } from '../screens/HomeScreen'
import { SettingsScreen } from '../screens/SettingsScreen'
import { db } from '../db/NudgeDB'

export function AppRouter() {
  const { userId, user } = useGameState()
  const [needsPrivacy, setNeedsPrivacy] = useState(false)
  const [needsIntent, setNeedsIntent] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!userId) return
    Promise.all([
      db.users.get(userId),
      needsMorningIntent(userId),
    ]).then(([u, intent]) => {
      setNeedsPrivacy(!u?.privacyAcknowledged)
      setNeedsIntent(intent)
      setChecked(true)
    })
  }, [userId])

  const handlePrivacyAck = async () => {
    if (userId) await db.users.update(userId, { privacyAcknowledged: true })
    setNeedsPrivacy(false)
  }

  if (!checked) return null

  // Privacy gate — must acknowledge before anything else
  if (needsPrivacy) {
    return <PrivacySummaryScreen onAcknowledge={handlePrivacyAck} />
  }

  return (
    <Routes>
      <Route
        path="/"
        element={needsIntent ? <Navigate to="/morning-intent" replace /> : <HomeScreen />}
      />
      <Route path="/morning-intent" element={<MorningIntentScreen />} />
      <Route path="/checkin" element={<CheckInScreen />} />
      <Route path="/companion" element={<SymptomCompanionScreen />} />
      <Route path="/buddy" element={<BuddyScreen />} />
      <Route path="/night-review" element={<NightReviewScreen />} />
      <Route path="/weekly-report" element={<WeeklyReportScreen />} />
      <Route path="/scanner" element={
        <FoodScannerScreen
          onFoodSelected={() => {}}
          onClose={() => window.history.back()}
        />
      } />
      <Route path="/settings" element={<SettingsScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
