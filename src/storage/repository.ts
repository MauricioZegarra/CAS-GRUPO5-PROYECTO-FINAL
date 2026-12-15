// Phone storage: SQLite database saved only on the device (RNF-04)
import * as SQLite from "expo-sqlite";
import type { DoseStatus } from "../domain/scheduler.ts";
import { MIGRATIONS, SCHEMA_VERSION } from "./schema.ts";
import type { Repository } from "./types.ts";

interface MedRow {
  id: string; name: string; dose_amount: number; dose_unit: string;
  first_dose_time: string; every_hours: number; duration_days: number;
}
interface DoseRow { id: string; medication_id: string; time: number; status: DoseStatus; snoozes: number }

const db = SQLite.openDatabaseSync("medifacil.db");
db.execSync("PRAGMA journal_mode = WAL;");
const current = db.getFirstSync<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
for (let v = current + 1; v <= SCHEMA_VERSION; v++) {
  db.withTransactionSync(() => {
    db.execSync(MIGRATIONS[v]);
    db.execSync(`PRAGMA user_version = ${v}`);
  });
}

export const repository: Repository = {
  load() {
    const meds = db.getAllSync<MedRow>("SELECT * FROM medications ORDER BY name");
    const doses = db.getAllSync<DoseRow>("SELECT * FROM doses ORDER BY time");
    return {
      medications: meds.map((m) => ({
        id: m.id, name: m.name, doseAmount: m.dose_amount, doseUnit: m.dose_unit,
        firstDoseTime: m.first_dose_time, everyHours: m.every_hours, durationDays: m.duration_days,
      })),
      doses: doses.map((d) => ({
        id: d.id, medicationId: d.medication_id, time: new Date(d.time), status: d.status, snoozes: d.snoozes,
      })),
    };
  },
  addMedication(med, doses) {
    db.withTransactionSync(() => {
      db.runSync(
        "INSERT INTO medications (id, name, dose_amount, dose_unit, first_dose_time, every_hours, duration_days) VALUES (?, ?, ?, ?, ?, ?, ?)",
        med.id, med.name, med.doseAmount, med.doseUnit, med.firstDoseTime, med.everyHours, med.durationDays);
      for (const d of doses) {
        db.runSync("INSERT INTO doses (id, medication_id, time, status, snoozes) VALUES (?, ?, ?, ?, ?)",
          d.id, d.medicationId, d.time.getTime(), d.status, d.snoozes ?? 0);
      }
    });
  },
  updateDose(dose) {
    db.runSync("UPDATE doses SET status = ?, time = ?, snoozes = ? WHERE id = ?",
      dose.status, dose.time.getTime(), dose.snoozes ?? 0, dose.id);
  },
  removeMedication(medicationId) {
    db.withTransactionSync(() => {
      db.runSync("DELETE FROM doses WHERE medication_id = ?", medicationId);
      db.runSync("DELETE FROM medications WHERE id = ?", medicationId);
    });
  },
  loadPreferences() {
    return db.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'preferences'")?.value ?? null;
  },
  savePreferences(json) {
    db.runSync("INSERT OR REPLACE INTO settings (key, value) VALUES ('preferences', ?)", json);
  },
};
