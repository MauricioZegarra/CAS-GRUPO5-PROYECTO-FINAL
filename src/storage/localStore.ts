// Browser storage behind the same Repository contract. The Storage object is a port, so failures can be tested.
import type { Dose } from "../domain/scheduler.ts";
import type { AppData, Repository } from "./types.ts";

export const DATA_KEY = "medifacil-data-v1";
export const PREFERENCES_KEY = "medifacil-preferences-v1";
export const JOURNAL_KEY = "medifacil-journal-v1";
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

type StoredDose = Omit<Dose, "time" | "loggedAt"> & { time: number; loggedAt?: number };
interface Stored { medications: AppData["medications"]; doses: StoredDose[] }

const toStored = ({ loggedAt, time, ...d }: Dose): StoredDose => ({ ...d, time: time.getTime(), ...(loggedAt ? { loggedAt: loggedAt.getTime() } : {}) });
const toDose = ({ loggedAt, time, ...d }: StoredDose): Dose => ({ ...d, time: new Date(time), ...(loggedAt ? { loggedAt: new Date(loggedAt) } : {}) });

export function createLocalRepository(store: KeyValueStore | undefined): Repository {
  const read = (): AppData => {
    const raw = store?.getItem(DATA_KEY);
    if (!raw) return { medications: [], doses: [] };
    const data = JSON.parse(raw) as Stored;
    return { medications: data.medications, doses: data.doses.map(toDose) };
  };
  /** A full or blocked storage throws: the caller must tell the user, never lose a dose in silence (DEF-16). */
  const write = (data: AppData) => {
    if (!store) throw new Error("Storage is not available");
    const stored: Stored = { medications: data.medications, doses: data.doses.map(toStored) };
    store.setItem(DATA_KEY, JSON.stringify(stored));
  };
  const swap = (data: AppData, med: AppData["medications"][number]) => data.medications.map((m) => (m.id === med.id ? med : m));

  return {
    load() {
      try { return read(); } catch { return { medications: [], doses: [] }; }
    },
    addMedication(med, doses) {
      const data = read();
      write({ medications: [...data.medications, med], doses: [...data.doses, ...doses] });
    },
    updateMedication(med, doses) {
      const data = read();
      write({ medications: swap(data, med), doses: doses ? [...data.doses.filter((d) => d.medicationId !== med.id), ...doses] : data.doses });
    },
    updateDose(dose, med) {
      const data = read();
      write({ medications: med ? swap(data, med) : data.medications, doses: data.doses.map((d) => (d.id === dose.id ? dose : d)) });
    },
    addDoses(doses, med) {
      const data = read();
      write({ medications: med ? swap(data, med) : data.medications, doses: [...data.doses, ...doses] });
    },
    removeDose(id, med) {
      const data = read();
      write({ medications: med ? swap(data, med) : data.medications, doses: data.doses.filter((d) => d.id !== id) });
    },
    removeMedication(id) {
      const data = read();
      write({ medications: data.medications.filter((m) => m.id !== id), doses: data.doses.filter((d) => d.medicationId !== id) });
    },
    replaceAll: write,
    loadPreferences() {
      try { return store?.getItem(PREFERENCES_KEY) ?? null; } catch { return null; }
    },
    savePreferences(json) {
      try { store?.setItem(PREFERENCES_KEY, json); } catch { /* only the appearance is lost, not health data */ }
    },
    loadJournal() {
      try { return store?.getItem(JOURNAL_KEY) ?? null; } catch { return null; }
    },
    saveJournal(json) {
      if (!store) throw new Error("Storage is not available");
      store.setItem(JOURNAL_KEY, json);
    },
  };
}

/** localStorage, or undefined when the browser blocks it. */
export function browserStorage(): KeyValueStore | undefined {
  try { return globalThis.localStorage; } catch { return undefined; }
}
