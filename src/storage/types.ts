import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";

export interface AppData {
  medications: Medication[];
  doses: Dose[];
}

/**
 * Storage port. Phone: SQLite (repository.ts). Browser: localStorage (repository.web.ts).
 * Every write is atomic: it is saved completely or it throws and nothing changes.
 */
export interface Repository {
  load(): AppData;
  addMedication(med: Medication, doses: Dose[]): void;
  /** Saves an edited medicine; with `doses`, also replaces its whole schedule. */
  updateMedication(med: Medication, doses?: Dose[]): void;
  /** Saves one dose (log, undo, snooze) and, when its stock moved, the medicine. */
  updateDose(dose: Dose, med?: Medication): void;
  removeMedication(medicationId: string): void;
  /** Replaces everything: restore a backup or clear the data. */
  replaceAll(data: AppData): void;
  /** Preferences as JSON text; null before the first save. */
  loadPreferences(): string | null;
  savePreferences(json: string): void;
}
