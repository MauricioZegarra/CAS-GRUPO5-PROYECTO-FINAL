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
  /** Adds doses (a treatment without an end, or one taken when needed) and saves the medicine when its stock moved. */
  addDoses(doses: Dose[], med?: Medication): void;
  /** Deletes one dose taken when needed, after undoing it. */
  removeDose(id: string, med?: Medication): void;
  removeMedication(medicationId: string): void;
  /** Replaces everything: restore a backup or clear the data. */
  replaceAll(data: AppData): void;
  /** Preferences as JSON text; null before the first save. */
  loadPreferences(): string | null;
  savePreferences(json: string): void;
  /** Health diary and emergency card as JSON text; null before the first save. Saving throws when it fails. */
  loadJournal(): string | null;
  saveJournal(json: string): void;
}
