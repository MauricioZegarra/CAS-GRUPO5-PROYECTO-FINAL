// SQLite storage (RNF-04). The database is received as a port, so the same SQL that runs on the phone
// is tested in Node.js with a real SQLite engine.
import type { Medication } from "../domain/medication.ts";
import type { Dose, DoseStatus } from "../domain/scheduler.ts";
import { MIGRATIONS, SCHEMA_VERSION } from "./schema.ts";
import type { Repository } from "./types.ts";

type Value = string | number | null;
/** The part of expo-sqlite this app uses. */
export interface SqliteDb {
  execSync(sql: string): void;
  runSync(sql: string, ...params: Value[]): unknown;
  getAllSync<T>(sql: string, ...params: Value[]): T[];
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- same shape as expo-sqlite
  getFirstSync<T>(sql: string, ...params: Value[]): T | null;
  withTransactionSync(task: () => void): void;
}

interface MedRow {
  id: string; name: string; dose_amount: number; dose_unit: string; first_dose_time: string;
  every_hours: number; duration_days: number; stock: number | null; color: number | null; options: string | null;
}
interface DoseRow { id: string; medication_id: string; time: number; status: DoseStatus; snoozes: number; logged_at: number | null; extra: number }

/** Optional parts of a medicine, saved together in one column. Undefined ones are left out by JSON. */
const optionsOf = ({ times, weekdays, asNeeded, ongoing, meal, photo, look }: Medication): string | null => {
  const json = JSON.stringify({ times, weekdays, asNeeded, ongoing, meal, photo, look });
  return json === "{}" ? null : json;
};

const toMedication = (m: MedRow): Medication => ({
  id: m.id, name: m.name, doseAmount: m.dose_amount, doseUnit: m.dose_unit,
  firstDoseTime: m.first_dose_time, everyHours: m.every_hours, durationDays: m.duration_days,
  ...(m.stock === null ? {} : { stock: m.stock }), ...(m.color === null ? {} : { color: m.color }),
  ...(m.options === null ? {} : JSON.parse(m.options) as Partial<Medication>),
});
const toDose = (d: DoseRow): Dose => ({
  id: d.id, medicationId: d.medication_id, time: new Date(d.time), status: d.status, snoozes: d.snoozes,
  ...(d.logged_at === null ? {} : { loggedAt: new Date(d.logged_at) }), ...(d.extra === 0 ? {} : { extra: true }),
});

/** Brings a database of any older version to the current schema, one transaction per step. */
export function migrate(db: SqliteDb): void {
  const current = db.getFirstSync<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
  for (let v = current + 1; v <= SCHEMA_VERSION; v++) {
    db.withTransactionSync(() => {
      db.execSync(MIGRATIONS[v]);
      db.execSync(`PRAGMA user_version = ${v}`);
    });
  }
}

export function createSqliteRepository(db: SqliteDb): Repository {
  db.execSync("PRAGMA journal_mode = WAL;");
  migrate(db);

  const insertMedication = (m: Medication) => db.runSync(
    "INSERT INTO medications (id, name, dose_amount, dose_unit, first_dose_time, every_hours, duration_days, stock, color, options) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    m.id, m.name, m.doseAmount, m.doseUnit, m.firstDoseTime, m.everyHours, m.durationDays, m.stock ?? null, m.color ?? null, optionsOf(m));
  const insertDose = (d: Dose) => db.runSync(
    "INSERT INTO doses (id, medication_id, time, status, snoozes, logged_at, extra) VALUES (?, ?, ?, ?, ?, ?, ?)",
    d.id, d.medicationId, d.time.getTime(), d.status, d.snoozes ?? 0, d.loggedAt?.getTime() ?? null, d.extra ? 1 : 0);
  const saveMedication = (m: Medication) => db.runSync(
    "UPDATE medications SET name = ?, dose_amount = ?, dose_unit = ?, first_dose_time = ?, every_hours = ?, duration_days = ?, stock = ?, color = ?, options = ? WHERE id = ?",
    m.name, m.doseAmount, m.doseUnit, m.firstDoseTime, m.everyHours, m.durationDays, m.stock ?? null, m.color ?? null, optionsOf(m), m.id);
  const deleteDosesOf = (id: string) => db.runSync("DELETE FROM doses WHERE medication_id = ?", id);

  const readSetting = (key: string) => db.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = ?", key)?.value ?? null;
  const writeSetting = (key: string, value: string) => { db.runSync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", key, value); };

  return {
    load: () => ({
      medications: db.getAllSync<MedRow>("SELECT * FROM medications ORDER BY name").map(toMedication),
      doses: db.getAllSync<DoseRow>("SELECT * FROM doses ORDER BY time").map(toDose),
    }),
    addMedication: (med, doses) => db.withTransactionSync(() => {
      insertMedication(med);
      doses.forEach(insertDose);
    }),
    updateMedication: (med, doses) => db.withTransactionSync(() => {
      saveMedication(med);
      if (!doses) return;
      deleteDosesOf(med.id);
      doses.forEach(insertDose);
    }),
    updateDose: (dose, med) => db.withTransactionSync(() => {
      db.runSync("UPDATE doses SET status = ?, time = ?, snoozes = ?, logged_at = ? WHERE id = ?",
        dose.status, dose.time.getTime(), dose.snoozes ?? 0, dose.loggedAt?.getTime() ?? null, dose.id);
      if (med) saveMedication(med);
    }),
    addDoses: (doses, med) => db.withTransactionSync(() => {
      doses.forEach(insertDose);
      if (med) saveMedication(med);
    }),
    removeDose: (id, med) => db.withTransactionSync(() => {
      db.runSync("DELETE FROM doses WHERE id = ?", id);
      if (med) saveMedication(med);
    }),
    removeMedication: (id) => db.withTransactionSync(() => {
      deleteDosesOf(id);
      db.runSync("DELETE FROM medications WHERE id = ?", id);
    }),
    replaceAll: (data) => db.withTransactionSync(() => {
      db.execSync("DELETE FROM doses; DELETE FROM medications;");
      data.medications.forEach(insertMedication);
      data.doses.forEach(insertDose);
    }),
    loadPreferences: () => readSetting("preferences"),
    savePreferences: (json) => writeSetting("preferences", json),
    loadJournal: () => readSetting("journal"),
    saveJournal: (json) => writeSetting("journal", json),
  };
}
