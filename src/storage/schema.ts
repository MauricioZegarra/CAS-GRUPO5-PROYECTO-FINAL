// Database schema of the phone, apart from the SQLite library so the upgrades can be tested in Node.js

/** Schema version stored in PRAGMA user_version. Each step upgrades a database saved by an older version. */
export const SCHEMA_VERSION = 6;
export const MIGRATIONS: Record<number, string> = {
  1: `
    CREATE TABLE IF NOT EXISTS medications (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, dose_amount REAL NOT NULL, dose_unit TEXT NOT NULL,
      first_dose_time TEXT NOT NULL, every_hours INTEGER NOT NULL, duration_days INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS doses (
      id TEXT PRIMARY KEY NOT NULL, medication_id TEXT NOT NULL, time INTEGER NOT NULL, status TEXT NOT NULL);`,
  2: `
    ALTER TABLE doses ADD COLUMN snoozes INTEGER NOT NULL DEFAULT 0;
    CREATE INDEX IF NOT EXISTS idx_doses_medication ON doses(medication_id);`,
  3: `
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
  4: `
    ALTER TABLE medications ADD COLUMN stock REAL;
    ALTER TABLE doses ADD COLUMN logged_at INTEGER;
    DELETE FROM doses WHERE medication_id NOT IN (SELECT id FROM medications);`,
  5: `
    ALTER TABLE medications ADD COLUMN color INTEGER;`,
  // `options` keeps the optional parts of a medicine as JSON: they are always read together and never searched.
  6: `
    ALTER TABLE medications ADD COLUMN options TEXT;
    ALTER TABLE doses ADD COLUMN extra INTEGER NOT NULL DEFAULT 0;`,
};
