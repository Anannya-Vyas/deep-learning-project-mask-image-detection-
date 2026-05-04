/**
 * Minimal nanoid-like ID generator using Web Crypto.
 * Generates a 21-character URL-safe random ID.
 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export function nanoid(size = 21): string {
  const bytes = crypto.getRandomValues(new Uint8Array(size))
  return Array.from(bytes)
    .map((b) => ALPHABET[b & 63])
    .join('')
}
