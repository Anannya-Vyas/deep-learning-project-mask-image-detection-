import { Router } from 'express'
import webpush from 'web-push'

const router = Router()

// Store push subscriptions (in-memory; use DB in production)
const subscriptions = new Map<string, webpush.PushSubscription>()

// Configure VAPID keys (generate with: npx web-push generate-vapid-keys)
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY ?? 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY ?? 'UUxI4O8-FbRouAevSmBQ6o18hgE4nSG3qwvJTfKc-ls'

webpush.setVapidDetails('mailto:nudge@example.com', VAPID_PUBLIC, VAPID_PRIVATE)

// POST /notify/subscribe — register push subscription
router.post('/subscribe', (req, res) => {
  const { userId, subscription } = req.body as {
    userId: string
    subscription: webpush.PushSubscription
  }
  subscriptions.set(userId, subscription)
  res.json({ subscribed: true })
})

// POST /notify/:userId — send push notification to a user
router.post('/:userId', async (req, res) => {
  const sub = subscriptions.get(req.params.userId)
  if (!sub) return res.status(404).json({ error: 'No subscription for user' })

  const { title, body, tag } = req.body as { title: string; body: string; tag?: string }

  try {
    await webpush.sendNotification(sub, JSON.stringify({ title, body, tag }))
    res.json({ sent: true })
  } catch (err) {
    // Subscription expired — remove it
    subscriptions.delete(req.params.userId)
    res.status(410).json({ error: 'Subscription expired' })
  }
})

export { router as notificationRouter }
