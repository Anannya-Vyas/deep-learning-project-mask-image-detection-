/**
 * encryptedTable.ts — transparent encryption wrapper for sensitive Dexie tables.
 * Wraps add/put/get operations so sensitive fields are encrypted at rest.
 */

import type { Table } from 'dexie'
import { encryptRecord, decryptRecord, getSessionKey } from './crypto'

type WithEncrypted<T> = T & { encryptedPayload?: string }

/**
 * Encrypts the `sensitiveFields` of a record and stores the result
 * in `encryptedPayload`. The original fields are removed from the stored object.
 */
export async function encryptForStorage<T extends object>(
  record: T,
  sensitiveFields: (keyof T)[]
): Promise<WithEncrypted<Omit<T, keyof T>>> {
  const key = getSessionKey()
  if (!key) return record as WithEncrypted<Omit<T, keyof T>>

  const sensitive: Partial<T> = {}
  const rest = { ...record } as Record<string, unknown>

  for (const field of sensitiveFields) {
    sensitive[field] = record[field]
    delete rest[field as string]
  }

  const encrypted = await encryptRecord(sensitive, key)
  return { ...rest, encryptedPayload: JSON.stringify(encrypted) } as WithEncrypted<Omit<T, keyof T>>
}

/**
 * Decrypts `encryptedPayload` and merges the sensitive fields back into the record.
 */
export async function decryptFromStorage<T extends object>(
  record: WithEncrypted<T>,
  sensitiveFields: (keyof T)[]
): Promise<T> {
  const key = getSessionKey()
  if (!key || !record.encryptedPayload) return record as T

  try {
    const encrypted = JSON.parse(record.encryptedPayload) as { iv: string; data: string }
    const decrypted = await decryptRecord<Partial<T>>(encrypted, key)
    const result = { ...record } as Record<string, unknown>
    delete result['encryptedPayload']
    for (const field of sensitiveFields) {
      if (field in decrypted) result[field as string] = decrypted[field]
    }
    return result as T
  } catch {
    // If decryption fails (e.g. wrong key), return record without sensitive fields
    return record as T
  }
}

/**
 * Helper: encrypt and add a record to a Dexie table.
 */
export async function encryptedAdd<T extends object>(
  table: Table<T, string>,
  record: T,
  sensitiveFields: (keyof T)[]
): Promise<string> {
  const encrypted = await encryptForStorage(record, sensitiveFields)
  return table.add(encrypted as T)
}

/**
 * Helper: encrypt and put (upsert) a record in a Dexie table.
 */
export async function encryptedPut<T extends object>(
  table: Table<T, string>,
  record: T,
  sensitiveFields: (keyof T)[]
): Promise<string> {
  const encrypted = await encryptForStorage(record, sensitiveFields)
  return table.put(encrypted as T)
}

/**
 * Helper: get and decrypt a record from a Dexie table.
 */
export async function encryptedGet<T extends object>(
  table: Table<T, string>,
  id: string,
  sensitiveFields: (keyof T)[]
): Promise<T | undefined> {
  const record = await table.get(id)
  if (!record) return undefined
  return decryptFromStorage(record as WithEncrypted<T>, sensitiveFields)
}
