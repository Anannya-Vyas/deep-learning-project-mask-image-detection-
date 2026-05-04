import { Router } from 'express'
import { randomInt } from 'crypto'

const router = Router()

// In-memory store (replace with DB in production)
const inviteCodes = new Map<string, string>() // code → userId
const connections = new Map<string, string>() // userId → buddyUserId
const buddyData = new Map<string, { streak: number; weeklyAvgScore: number }>()

const ENCOURAGEMENT_MESSAGES = [
  "You've got this! 💪",
  "Keep going, don't stop now! 🔥",
  "I believe in you! ⭐",
  "One meal at a time! 🍽️",
  "Your creature needs you! 🐾",
  "Stay strong! 💚",
  "You're doing amazing! 🌟",
  "Don't give up! ❤️",
  "We're in this together! 🤝",
  "Your gut will thank you! 😊",
]

const dailyEncouragements = new Map<string, string>() // `${from}-${to}` → date

// POST /buddy/invite — generate 6-digit invite code
router.post('/invite', (req, res) => {
  const { userId } = req.body as { userId: string }
  if (!userId) return res.status(400).json({ error: 'userId required' })
  const code = String(randomInt(100000, 999999))
  inviteCodes.set(code, userId)
  // Expire after 24h
  setTimeout(() => inviteCodes.delete(code), 24 * 60 * 60 * 1000)
  res.json({ code })
})

// POST /buddy/connect — link two users via invite code
router.post('/connect', (req, res) => {
  const { userId, code } = req.body as { userId: string; code: string }
  const inviterId = inviteCodes.get(code)
  if (!inviterId) return res.status(404).json({ error: 'Invalid or expired code' })
  if (inviterId === userId) return res.status(400).json({ error: 'Cannot connect with yourself' })

  connections.set(userId, inviterId)
  connections.set(inviterId, userId)
  inviteCodes.delete(code)
  res.json({ connected: true, buddyId: inviterId })
})

// GET /buddy/:userId — returns buddy's streak + weekly avg score only
router.get('/:userId', (req, res) => {
  const buddyId = connections.get(req.params.userId)
  if (!buddyId) return res.status(404).json({ error: 'No buddy connected' })
  const data = buddyData.get(buddyId) ?? { streak: 0, weeklyAvgScore: 0 }
  // Only expose streak and score — no meal/symptom data
  res.json({ buddyId, streak: data.streak, weeklyAvgScore: data.weeklyAvgScore })
})

// POST /buddy/update — update a user's public stats (called from frontend)
router.post('/update', (req, res) => {
  const { userId, streak, weeklyAvgScore } = req.body as {
    userId: string; streak: number; weeklyAvgScore: number
  }
  buddyData.set(userId, { streak, weeklyAvgScore })
  res.json({ updated: true })
})

// POST /buddy/encourage/:buddyId — send encouragement (1/day limit)
router.post('/encourage/:buddyId', (req, res) => {
  const { fromUserId } = req.body as { fromUserId: string }
  const today = new Date().toDateString()
  const key = `${fromUserId}-${req.params.buddyId}`
  if (dailyEncouragements.get(key) === today) {
    return res.status(429).json({ error: 'Already sent encouragement today' })
  }
  dailyEncouragements.set(key, today)
  const msg = ENCOURAGEMENT_MESSAGES[Math.floor(Math.random() * ENCOURAGEMENT_MESSAGES.length)]
  res.json({ sent: true, message: msg })
})

// DELETE /buddy/:userId — disconnect buddy
router.delete('/:userId', (req, res) => {
  const buddyId = connections.get(req.params.userId)
  if (buddyId) {
    connections.delete(buddyId)
    buddyData.delete(buddyId)
  }
  connections.delete(req.params.userId)
  buddyData.delete(req.params.userId)
  res.json({ disconnected: true })
})

export { router as buddyRouter }
