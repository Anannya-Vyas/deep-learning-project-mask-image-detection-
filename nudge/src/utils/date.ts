/**
 * Date utility functions
 */

/**
 * Convert a Date to YYYY-MM-DD string in local timezone.
 */
export function toDateString(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Get today's date string.
 */
export function today(): string {
  return toDateString(new Date())
}

/**
 * Get yesterday's date string.
 */
export function yesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return toDateString(d)
}

/**
 * Parse a YYYY-MM-DD string to a Date object (local timezone).
 */
export function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Get the Monday of the week containing the given date.
 */
export function getWeekStart(date: Date = new Date()): string {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Monday
  d.setDate(diff)
  return toDateString(d)
}

/**
 * Get the Sunday of the week containing the given date.
 */
export function getWeekEnd(date: Date = new Date()): string {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() + (day === 0 ? 0 : 7 - day) // Sunday
  d.setDate(diff)
  return toDateString(d)
}

/**
 * Format a timestamp as a human-readable time string (HH:MM).
 */
export function formatTime(timestamp: number): string {
  const d = new Date(timestamp)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Check if a timestamp is between two HH:MM times today.
 */
export function isBetweenTimes(startHHMM: string, endHHMM: string): boolean {
  const now = new Date()
  const [sh, sm] = startHHMM.split(':').map(Number)
  const [eh, em] = endHHMM.split(':').map(Number)
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), sh, sm)
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh, em)
  return now >= start && now <= end
}
