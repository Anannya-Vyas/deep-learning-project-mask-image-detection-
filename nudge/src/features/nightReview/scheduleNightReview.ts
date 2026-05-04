/**
 * Schedules the nightly review alarm via the Service Worker.
 * Fires between 21:00–22:30 based on user's configured sleep time (default 22:00).
 */
export function scheduleNightReviewAlarm(userId: string, sleepTime = '22:00'): void {
  const [h, m] = sleepTime.split(':').map(Number)
  const fireAt = new Date()
  fireAt.setHours(h, m, 0, 0)
  if (fireAt.getTime() <= Date.now()) return // already passed today

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SCHEDULE_ALARM',
      alarm: {
        id: `night-review-${userId}-${fireAt.toDateString()}`,
        type: 'night-review',
        fireAt: fireAt.getTime(),
        payload: { userId },
      },
    })
  }
}
