import type { WeeklyReport } from '../../db/types'

/**
 * Renders the weekly report as a shareable PNG card.
 * Uses html2canvas to capture a DOM element.
 */
export async function renderReportCard(
  report: WeeklyReport,
  elementId: string
): Promise<Blob | null> {
  const el = document.getElementById(elementId)
  if (!el) return null

  try {
    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(el, {
      backgroundColor: '#0f0f1a',
      scale: 2,
      width: 540,
      height: 960,
    })
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  } catch {
    return null
  }
}

/**
 * Download the report card as a PNG file.
 */
export async function downloadReportCard(report: WeeklyReport, elementId: string): Promise<void> {
  const blob = await renderReportCard(report, elementId)
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `nudge-week-${report.weekStart}.png`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Share the report card via the Web Share API.
 */
export async function shareReportCard(report: WeeklyReport, elementId: string): Promise<void> {
  const blob = await renderReportCard(report, elementId)
  if (!blob) return

  const file = new File([blob], `nudge-week-${report.weekStart}.png`, { type: 'image/png' })

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: 'My NUDGE Weekly Report',
      text: `Week of ${report.weekStart} — Gut Score: ${report.avgGutScore}/100 🌟`,
      files: [file],
    })
  } else {
    // Fallback: download
    await downloadReportCard(report, elementId)
  }
}
