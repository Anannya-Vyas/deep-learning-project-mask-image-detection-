import { useState, useRef, useCallback } from 'react'
import { classifyVideoFrame, type ScanResult } from './foodScanner'
import { foodSearchSync } from '../../food/foodSearch'
import styles from './FoodScannerScreen.module.css'

interface FoodScannerScreenProps {
  onFoodSelected: (foodId: string, foodName: string) => void
  onClose: () => void
}

export function FoodScannerScreen({ onFoodSelected, onClose }: FoodScannerScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [streaming, setStreaming] = useState(false)
  const [results, setResults] = useState<ScanResult[]>([])
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 640, height: 480 },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setStreaming(true)
        setError(null)
      }
    } catch {
      setError('Camera access denied. Please allow camera permission and try again.')
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((t) => t.stop())
      videoRef.current.srcObject = null
    }
    setStreaming(false)
  }, [])

  const captureAndClassify = useCallback(async () => {
    if (!videoRef.current || scanning) return
    setScanning(true)
    try {
      const scanResults = await classifyVideoFrame(videoRef.current)
      setResults(scanResults)
      stopCamera()
    } catch {
      setError('Classification failed. Please try again.')
    } finally {
      setScanning(false)
    }
  }, [scanning, stopCamera])

  const handleSelect = (label: string) => {
    // Find matching food in database
    const matches = foodSearchSync(label, 1)
    if (matches.length > 0) {
      onFoodSelected(matches[0].item.id, matches[0].item.name)
    } else {
      onFoodSelected(label.toLowerCase().replace(/\s+/g, '-'), label)
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Scan Your Food</h2>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close scanner">✕</button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {!streaming && results.length === 0 && (
        <div className={styles.placeholder}>
          <span className={styles.cameraIcon}>📷</span>
          <p>Point your camera at your food</p>
          <button className={styles.startBtn} onClick={startCamera}>
            Open Camera
          </button>
        </div>
      )}

      {streaming && (
        <div className={styles.cameraView}>
          <video ref={videoRef} className={styles.video} playsInline muted />
          <div className={styles.scanOverlay}>
            <div className={styles.scanFrame} />
          </div>
          <button
            className={styles.captureBtn}
            onClick={captureAndClassify}
            disabled={scanning}
            aria-label="Capture photo"
          >
            {scanning ? '⏳' : '📸'}
          </button>
        </div>
      )}

      {results.length > 0 && (
        <div className={styles.results}>
          <h3 className={styles.resultsTitle}>What I see:</h3>
          {results.map((r, i) => (
            <button
              key={i}
              className={`${styles.resultItem} ${i === 0 && r.confidence >= 0.6 ? styles.topResult : ''}`}
              onClick={() => handleSelect(r.label)}
            >
              <span className={styles.resultLabel}>{r.label}</span>
              <span className={styles.resultConf}>{Math.round(r.confidence * 100)}%</span>
            </button>
          ))}
          <button className={styles.retryBtn} onClick={() => { setResults([]); startCamera() }}>
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
