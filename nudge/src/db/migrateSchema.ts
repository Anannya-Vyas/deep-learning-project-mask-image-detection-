import { db } from './NudgeDB'

/**
 * migrateSchema — opens the database which triggers Dexie's built-in
 * version upgrade chain. Returns the current DB version after migration.
 * Safe to call multiple times (idempotent).
 */
export async function migrateSchema(): Promise<number> {
  // Opening the DB triggers all pending version upgrades automatically
  await db.open()
  return db.verno
}

/**
 * getCurrentVersion — returns the current schema version without triggering
 * a migration. Useful for diagnostics.
 */
export function getCurrentVersion(): number {
  return db.verno
}
