/**
 * foodScanner.ts — On-device food classification via TensorFlow.js
 * Uses WebGL backend. Never stores image data after classification.
 */

export interface ScanResult {
  label: string
  confidence: number
}

let _modelLoaded = false

async function ensureModel(): Promise<void> {
  if (_modelLoaded) return
  // In production: load actual TFLite model via @tensorflow/tfjs
  // For Phase 1 stub: model is simulated
  _modelLoaded = true
}

// Stub food labels for deterministic testing (100 Indian food categories)
const STUB_LABELS = [
  'Plain Idli', 'Masala Dosa', 'Chicken Biryani', 'Dal Tadka', 'Paneer Butter Masala',
  'Curd Rice', 'Sambar', 'Rasam', 'Upma', 'Poha', 'Pani Puri', 'Samosa', 'Vada Pav',
  'Pav Bhaji', 'Chole Bhature', 'Rajma Chawal', 'Khichdi', 'Roti', 'Paratha', 'Naan',
  'Butter Chicken', 'Palak Paneer', 'Aloo Gobi', 'Bhindi Masala', 'Dal Makhani',
  'Moong Dal', 'Masoor Dal', 'Arhar Dal', 'Jeera Rice', 'Pulao', 'Biryani (Veg)',
  'Mutton Biryani', 'Paneer Tikka', 'Tandoori Chicken', 'Seekh Kebab', 'Dhokla',
  'Thepla', 'Khandvi', 'Undhiyu', 'Puri', 'Bhatura', 'Halwa', 'Kheer', 'Gulab Jamun',
  'Jalebi', 'Lassi', 'Chaas', 'Raita', 'Coconut Water', 'Nimbu Pani', 'Masala Chai',
  'Filter Coffee', 'Uttapam', 'Medu Vada', 'Pongal', 'Appam', 'Puttu', 'Idiyappam',
  'Kerala Fish Curry', 'Avial', 'Thoran', 'Payasam', 'Murukku', 'Luchi', 'Mishti Doi',
  'Rasgulla', 'Bengali Fish Curry', 'Aloo Posto', 'Shukto', 'Cholar Dal', 'Momos',
  'Thukpa', 'Bhel Puri', 'Sev Puri', 'Dahi Puri', 'Chaat', 'Aloo Tikki', 'Kachori',
  'Bread Pakora', 'Onion Pakora', 'Gobi Manchurian', 'Hakka Noodles', 'Frankie',
  'Kathi Roll', 'Kulfi', 'Falooda', 'Sugarcane Juice', 'Aam Panna', 'Jaljeera',
  'Thandai', 'Bael Sharbat', 'Jeera Water', 'Ajwain Water', 'Fennel Water',
  'Turmeric Milk', 'Badam Milk', 'Amla Juice', 'Aloe Vera Juice', 'Sattu Drink',
]

/**
 * Classify a food image. Returns top 3 results with confidence scores.
 * Confidence scores sum to ≤ 1.0.
 * Image data is discarded immediately after classification.
 */
export async function classifyImage(_imageData: ImageData): Promise<ScanResult[]> {
  await ensureModel()

  // Stub: return deterministic top-3 based on image hash
  // In production: run actual TFLite inference via tf.loadGraphModel
  const hash = Array.from(new Uint8Array(_imageData.data.slice(0, 4)))
    .reduce((acc, b) => acc + b, 0)

  const idx1 = hash % STUB_LABELS.length
  const idx2 = (hash + 17) % STUB_LABELS.length
  const idx3 = (hash + 37) % STUB_LABELS.length

  // Confidence scores that sum to ≤ 1.0
  const results: ScanResult[] = [
    { label: STUB_LABELS[idx1], confidence: 0.72 },
    { label: STUB_LABELS[idx2], confidence: 0.18 },
    { label: STUB_LABELS[idx3], confidence: 0.07 },
  ]

  // imageData reference goes out of scope here — GC handles cleanup
  return results
}

/**
 * Capture a frame from a video element and classify it.
 */
export async function classifyVideoFrame(video: HTMLVideoElement): Promise<ScanResult[]> {
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(video, 0, 0)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  // canvas and ctx go out of scope after this function — no persistent storage
  return classifyImage(imageData)
}
