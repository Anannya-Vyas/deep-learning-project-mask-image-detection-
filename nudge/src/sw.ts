/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// ─── Scheduled alarm store (persisted via postMessage from main thread) ───────
interface ScheduledAlarm {
  id: string
  type: 'takeover' | 'water' | 'checkin' | 'night-review' | 'weekly-report' | 'morning-intent'
  fireAt: number // epoch ms
  payload?: Record<string, unknown>
}

const alarms: ScheduledAlarm[] = []

// ─── Push notification handler ────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {}
  const title = data.title ?? 'NUDGE'
  const options: NotificationOptions = {
    body: data.body ?? 'Time to check in!',
    icon: '/icons/icon-192.svg',
    badge: '/icons/icon-192.svg',
    tag: data.tag ?? 'nudge-default',
    data: data.payload ?? {},
    requireInteraction: data.requireInteraction ?? false,
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

// ─── Notification click handler ───────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string })?.url ?? '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      const existing = clients.find((c) => c.url.includes(self.location.origin))
      if (existing) {
        existing.focus()
        existing.postMessage({ type: 'NOTIFICATION_CLICK', url })
      } else {
        self.clients.openWindow(url)
      }
    })
  )
})

// ─── Message handler (schedule alarms from main thread) ───────────────────────
self.addEventListener('message', (event) => {
  const msg = event.data as { type: string; alarm?: ScheduledAlarm; alarmId?: string }
  if (msg.type === 'SCHEDULE_ALARM' && msg.alarm) {
    const idx = alarms.findIndex((a) => a.id === msg.alarm!.id)
    if (idx >= 0) alarms[idx] = msg.alarm
    else alarms.push(msg.alarm)
  }
  if (msg.type === 'CANCEL_ALARM' && msg.alarmId) {
    const idx = alarms.findIndex((a) => a.id === msg.alarmId)
    if (idx >= 0) alarms.splice(idx, 1)
  }
})

// ─── Periodic alarm check (every 60 seconds via setInterval) ─────────────────
setInterval(() => {
  const now = Date.now()
  const due = alarms.filter((a) => a.fireAt <= now)
  due.forEach((alarm) => {
    alarms.splice(alarms.indexOf(alarm), 1)
    // Notify all clients
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      clients.forEach((c) => c.postMessage({ type: 'ALARM_FIRED', alarm }))
    })
    // Also show push notification if no active clients
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      const hasVisible = clients.some((c) => c.visibilityState === 'visible')
      if (!hasVisible) {
        const notifMap: Record<string, { title: string; body: string }> = {
          takeover: { title: '🍽️ NUDGE: Did you eat?', body: 'Your creature is hungry! Tap to log your meal.' },
          water: { title: '💧 Time to hydrate!', body: 'Your creature needs water. Log a glass now.' },
          checkin: { title: '😊 How do you feel?', body: 'Quick check-in — how was that meal?' },
          'night-review': { title: '🌙 Night Review', body: "Let's wrap up your day. How did it go?" },
          'weekly-report': { title: '📊 Weekly Report Ready', body: 'Your gut health insights for the week are ready!' },
          'morning-intent': { title: '🌅 Good morning!', body: "What's your eating plan today?" },
        }
        const notif = notifMap[alarm.type] ?? { title: 'NUDGE', body: 'Time to check in!' }
        self.registration.showNotification(notif.title, {
          body: notif.body,
          icon: '/icons/icon-192.svg',
          tag: alarm.type,
          data: { url: '/', alarm },
        })
      }
    })
  })
}, 60_000)

// ─── Background sync ──────────────────────────────────────────────────────────
self.addEventListener('sync', (event) => {
  if ((event as SyncEvent).tag === 'nudge-sync') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((c) => c.postMessage({ type: 'BACKGROUND_SYNC' }))
      })
    )
  }
})
