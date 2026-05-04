/**
 * syncEngine.ts — Optional cloud sync with AES-256 encryption.
 * Disabled by default. User must explicitly opt in.
 */
import { encryptRecord, decryptRecord, getSessionKey } from '../../crypto/crypto'

const SYNC_API = import.meta.env.VITE_SYNC_API_URL ?? ''

export async function syncToCloud(userId: string, data: object): Promise<void> {
  const key = getSessionKey()
  if (!key) throw new Error('No encryption key — cannot sync')
  if (!SYNC_API) throw new Error('Sync API URL not configured')

  const encrypted = await encryptRecord(data, key)
  await fetch(`${SYNC_API}/sync/${userId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload: encrypted }),
  })
}

export async function restoreFromCloud(userId: string): Promise<object | null> {
  const key = getSessionKey()
  if (!key || !SYNC_API) return null

  const res = await fetch(`${SYNC_API}/sync/${userId}`)
  if (!res.ok) return null
  const { payload } = await res.json()
  return decryptRecord<object>(payload, key)
}
