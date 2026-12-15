// MediFácil - Daily tracking rules used by the screens (RF-04, RF-05, RF-06, RF-07)
import type { Medication } from "./medication.ts";
import type { Dose, DoseStatus } from "./scheduler.ts";
import { logDose, snoozeDose, undoLog } from "./scheduler.ts";

export type ViewStatus = DoseStatus | "missed";

/** Minutes a dose stays "pending" after its time before it counts as missed. */
export const DEFAULT_GRACE_MIN = 60;

/** Status shown to the user: a pending dose becomes "missed" after the grace time. */
export function viewStatus(dose: Dose, now: Date, graceMin = DEFAULT_GRACE_MIN): ViewStatus {
  if (dose.status !== "pending") return dose.status;
  return now.getTime() > dose.time.getTime() + graceMin * 60_000 ? "missed" : "pending";
}

/** The next dose the user can still take: earliest pending dose that is not missed. */
export function nextDose(doses: Dose[], now: Date, graceMin = DEFAULT_GRACE_MIN): Dose | undefined {
  return doses
    .filter((d) => viewStatus(d, now, graceMin) === "pending")
    .sort((a, b) => a.time.getTime() - b.time.getTime())[0];
}

/** Doses scheduled on the same calendar day as `day`, in time order. */
export function dosesForDay(doses: Dose[], day: Date): Dose[] {
  return doses
    .filter((d) => d.time.toDateString() === day.toDateString())
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

export interface DoseSummary { taken: number; skipped: number; missed: number; pending: number }

/** Counts doses by the status shown to the user. */
export function summarize(doses: Dose[], now: Date, graceMin = DEFAULT_GRACE_MIN): DoseSummary {
  const s: DoseSummary = { taken: 0, skipped: 0, missed: 0, pending: 0 };
  for (const d of doses) s[viewStatus(d, now, graceMin)]++;
  return s;
}

/**
 * Adherence as defined by the WHO: doses taken / doses that were due (taken + skipped + missed),
 * as a whole percentage. Doses still pending are not due yet and are left out (DEF-01).
 */
export function adherenceAt(doses: Dose[], now: Date, graceMin = DEFAULT_GRACE_MIN): number {
  const s = summarize(doses, now, graceMin);
  const due = s.taken + s.skipped + s.missed;
  return due === 0 ? 0 : Math.round((s.taken / due) * 100);
}

/** Rate used for ordering: a medicine with no due dose sorts after every real rate (0-100). */
const sortKey = (m: MedicationAdherence) => (m.due === 0 ? 101 : m.rate);

export interface MedicationAdherence { medicationId: string; name: string; rate: number; taken: number; due: number }

/** Adherence of each medicine, lowest first, so the medicine that needs attention is on top; medicines with no due dose go last. */
export function adherenceByMedication(meds: Medication[], doses: Dose[], now: Date): MedicationAdherence[] {
  return meds
    .map((m) => {
      const own = doses.filter((d) => d.medicationId === m.id);
      const s = summarize(own, now);
      return { medicationId: m.id, name: m.name, rate: adherenceAt(own, now), taken: s.taken, due: s.taken + s.skipped + s.missed };
    })
    .sort((a, b) => sortKey(a) - sortKey(b) || a.name.localeCompare(b.name));
}

/** Applies `change` to the dose with `id` and returns a new list; the input is not modified. */
function updateById(doses: Dose[], id: string, change: (d: Dose) => Dose): Dose[] {
  const index = doses.findIndex((d) => d.id === id);
  if (index < 0) throw new Error(`Dose ${id} does not exist`);
  const copy = doses.slice();
  copy[index] = change(doses[index]);
  return copy;
}

/** Returns a new list where the dose with `id` is logged as taken or skipped. */
export function logDoseById(doses: Dose[], id: string, status: "taken" | "skipped"): Dose[] {
  return updateById(doses, id, (d) => logDose(d, status));
}

/** Returns a new list where the dose with `id` is back to pending (undo, RF-07). */
export function undoDoseById(doses: Dose[], id: string): Dose[] {
  return updateById(doses, id, undoLog);
}

/** Returns a new list where the dose with `id` is postponed (RF-06). */
export function snoozeDoseById(doses: Dose[], id: string, now: Date): Dose[] {
  return updateById(doses, id, (d) => snoozeDose(d, now));
}
