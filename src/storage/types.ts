import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";

export interface AppData {
  medications: Medication[];
  doses: Dose[];
}

/** Storage layer. Phone: SQLite (repository.ts). Browser: localStorage (repository.web.ts). */
export interface Repository {
  load(): AppData;
  addMedication(med: Medication, doses: Dose[]): void;
  /** Saves the status, time and postpone count of one dose (log, undo and snooze). */
  updateDose(dose: Dose): void;
  removeMedication(medicationId: string): void;
  /** Language, day/night mode and introduction as JSON text; null before the first save. */
  loadPreferences(): string | null;
  savePreferences(json: string): void;
}
