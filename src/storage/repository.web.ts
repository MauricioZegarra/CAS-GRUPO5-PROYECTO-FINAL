// Browser storage: same Repository contract, saved in localStorage (used by `npm run web`)
import type { Dose } from "../domain/scheduler.ts";
import type { AppData, Repository } from "./types.ts";

const KEY = "medifacil-data-v1";
const PREFERENCES_KEY = "medifacil-preferences-v1";
type Stored = { medications: AppData["medications"]; doses: (Omit<Dose, "time"> & { time: number })[] };

function read(): AppData {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return { medications: [], doses: [] };
    const data = JSON.parse(raw) as Stored;
    return { medications: data.medications, doses: data.doses.map((d) => ({ ...d, time: new Date(d.time) })) };
  } catch {
    return { medications: [], doses: [] };
  }
}

function write(data: AppData): void {
  const stored: Stored = { medications: data.medications, doses: data.doses.map((d) => ({ ...d, time: d.time.getTime() })) };
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(stored)); } catch { /* storage blocked: keep in memory */ }
}

export const repository: Repository = {
  load: read,
  addMedication(med, doses) {
    const data = read();
    write({ medications: [...data.medications, med], doses: [...data.doses, ...doses] });
  },
  updateDose(dose) {
    const data = read();
    write({ ...data, doses: data.doses.map((d) => (d.id === dose.id ? dose : d)) });
  },
  removeMedication(medicationId) {
    const data = read();
    write({
      medications: data.medications.filter((m) => m.id !== medicationId),
      doses: data.doses.filter((d) => d.medicationId !== medicationId),
    });
  },
  loadPreferences() {
    try { return globalThis.localStorage?.getItem(PREFERENCES_KEY) ?? null; } catch { return null; }
  },
  savePreferences(json) {
    try { globalThis.localStorage?.setItem(PREFERENCES_KEY, json); } catch { /* storage blocked: keep in memory */ }
  },
};
