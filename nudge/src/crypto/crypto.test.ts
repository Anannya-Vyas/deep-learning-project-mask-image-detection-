import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { generateKey, encryptRecord, decryptRecord } from './crypto'

describe('Encryption round-trip (Property 3)', () => {
  let key: CryptoKey

  beforeAll(async () => {
    key = await generateKey()
  })

  it('decrypt(encrypt(x, key), key) === x for arbitrary JSON objects', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          str: fc.string(),
          num: fc.float({ noNaN: true }),
          bool: fc.boolean(),
          arr: fc.array(fc.string(), { maxLength: 5 }),
        }),
        async (obj) => {
          const encrypted = await encryptRecord(obj, key)
          const decrypted = await decryptRecord<typeof obj>(encrypted, key)
          expect(decrypted).toEqual(obj)
        }
      ),
      { numRuns: 50 }
    )
  })

  it('produces different ciphertexts for the same plaintext (IV randomness)', async () => {
    const obj = { hello: 'world' }
    const enc1 = await encryptRecord(obj, key)
    const enc2 = await encryptRecord(obj, key)
    expect(enc1.iv).not.toBe(enc2.iv)
    expect(enc1.data).not.toBe(enc2.data)
  })
})
