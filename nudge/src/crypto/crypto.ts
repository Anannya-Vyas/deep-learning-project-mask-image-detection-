/**
 * crypto.ts — AES-GCM encryption/decryption via Web Crypto API
 * Key derivation: PBKDF2 from user PIN stored in localStorage
 */

const SALT_KEY = 'nudge_salt'
const KEY_ITERATIONS = 100_000
const KEY_LENGTH = 256

// ─── Key management ───────────────────────────────────────────────────────────

function getOrCreateSalt(): Uint8Array {
  const stored = localStorage.getItem(SALT_KEY)
  if (stored) {
    return new Uint8Array(JSON.parse(stored) as number[])
  }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  localStorage.setItem(SALT_KEY, JSON.stringify(Array.from(salt)))
  return salt
}

/**
 * Derives an AES-GCM CryptoKey from a PIN using PBKDF2.
 * The derived key is used for all encrypt/decrypt operations.
 */
export async function deriveKey(pin: string): Promise<CryptoKey> {
  const salt = getOrCreateSalt()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: KEY_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  )
}

/**
 * Generates a fresh random AES-GCM key (used when no PIN is set).
 */
export async function generateKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: KEY_LENGTH }, true, [
    'encrypt',
    'decrypt',
  ])
}

// ─── Encrypt / Decrypt ────────────────────────────────────────────────────────

export interface EncryptedRecord {
  iv: string   // base64
  data: string // base64
}

/**
 * Encrypts any JSON-serialisable value with AES-GCM.
 * Returns a base64-encoded IV + ciphertext pair.
 */
export async function encryptRecord<T>(value: T, key: CryptoKey): Promise<EncryptedRecord> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(JSON.stringify(value))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  return {
    iv: btoa(String.fromCharCode(...iv)),
    data: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
  }
}

/**
 * Decrypts an EncryptedRecord back to the original value.
 */
export async function decryptRecord<T>(record: EncryptedRecord, key: CryptoKey): Promise<T> {
  const iv = Uint8Array.from(atob(record.iv), (c) => c.charCodeAt(0))
  const data = Uint8Array.from(atob(record.data), (c) => c.charCodeAt(0))
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
  return JSON.parse(new TextDecoder().decode(plaintext)) as T
}

// ─── Key store (in-memory session cache) ─────────────────────────────────────

let _sessionKey: CryptoKey | null = null

export function setSessionKey(key: CryptoKey): void {
  _sessionKey = key
}

export function getSessionKey(): CryptoKey | null {
  return _sessionKey
}

export function clearSessionKey(): void {
  _sessionKey = null
}
