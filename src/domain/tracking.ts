// MediFácil - Daily tracking rules used by the screens (RF-04, RF-05, RF-06, RF-07)
import type { Medication } from "./medication.ts";
import { dosesPerDay } from "./medication.ts";
import type { Dose, DoseStatus } from "./scheduler.ts";
import { DEFAULT_GRACE_MIN, logDose, snoozeDose, undoLog } from "./scheduler.ts";

export { DEFAULT_GRACE_MIN };

export type ViewStatus = DoseStatus | "missed";

/** Midnight of the day of `date`, or some days later. By calendar, because a day can last 23 or 25 hours. */
const startOfDay = (date: Date, days = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();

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
  // Limits as numbers: comparing dates as text took 2 s with one year of history (DEF-22)
  const from = startOfDay(day), to = startOfDay(day, 1);
  return doses
    .filter((d) => d.time.getTime() >= from && d.time.getTime() < to)
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

export type DayPart = "morning" | "afternoon" | "night";

/** Part of the day of a time, as people name it: the night goes on until 5:00. */
export function partOfDay(time: Date): DayPart {
  const hour = time.getHours();
  if (hour < 5 || hour >= 19) return "night";
  return hour < 12 ? "morning" : "afternoon";
}

export interface DoseSummary { taken: number; skipped: number; missed: number; pending: number }

/** Counts doses by the status shown to the user. */
export function summarize(doses: Dose[], now: Date, graceMin = DEFAULT_GRACE_MIN): DoseSummary {
  const s: DoseSummary = { taken: 0, skipped: 0, missed: 0, pending: 0 };
  for (const d of doses) if (!d.extra) s[viewStatus(d, now, graceMin)]++;
  return s;
}

/**
 * Adherence as defined by the WHO: doses taken / doses that were due (taken + skipped + missed),
 * as a whole percentage. Doses still pending are not due yet and are left out (DEF-01).
 * Null when no dose was due: "no data yet" must never read as 0 % (DEF-10).
 */
export function adherenceAt(doses: Dose[], now: Date, graceMin = DEFAULT_GRACE_MIN): number | null {
  const s = summarize(doses, now, graceMin);
  const due = s.taken + s.skipped + s.missed;
  return due === 0 ? null : Math.round((s.taken / due) * 100);
}

/** Rate used for ordering: a medicine with no due dose sorts after every real rate (0-100). */
const sortKey = (m: MedicationAdherence) => m.rate ?? Infinity;

export interface MedicationAdherence { medicationId: string; name: string; rate: number | null; taken: number; due: number }

/** Adherence of each medicine, lowest first, so the medicine that needs attention is on top; medicines with no due dose go last. */
export function adherenceByMedication(meds: Medication[], doses: Dose[], now: Date): MedicationAdherence[] {
  return meds
    .map((m) => {
      const own = doses.filter((d) => d.medicationId === m.id);
      const s = summarize(own, now);
      return { medicationId: m.id, name: m.name, rate: adherenceAt(own, now), taken: s.taken, due: s.taken + s.skipped + s.missed };
    })
    .sort((a, b) => Math.sign(sortKey(a) - sortKey(b)) || a.name.localeCompare(b.name));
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
export function logDoseById(doses: Dose[], id: string, status: "taken" | "skipped", at?: Date): Dose[] {
  return updateById(doses, id, (d) => logDose(d, status, at));
}

/** Returns a new list where the dose with `id` is back to pending (undo, RF-07). */
export function undoDoseById(doses: Dose[], id: string): Dose[] {
  return updateById(doses, id, undoLog);
}

/** Returns a new list where the dose with `id` is postponed (RF-06). */
export function snoozeDoseById(doses: Dose[], id: string, now: Date): Dose[] {
  return updateById(doses, id, (d) => snoozeDose(d, now));
}

export interface DayAdherence { day: Date; taken: number; due: number; rate: number | null }

/** Adherence of each of the last `days` calendar days, oldest first; today is the last one (RF-15). */
export function dailyAdherence(doses: Dose[], now: Date, days: number): DayAdherence[] {
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    const own = dosesForDay(doses, day);
    const s = summarize(own, now);
    return { day, taken: s.taken, due: s.taken + s.skipped + s.missed, rate: adherenceAt(own, now) };
  });
}

/** Consecutive days, ending today or yesterday, in which every due dose was taken. Days without doses do not break it. */
export function currentStreak(doses: Dose[], now: Date): number {
  const complete = new Set<number>();
  let failed = -Infinity;
  for (const d of doses) {
    const status = viewStatus(d, now);
    const day = startOfDay(d.time);
    if (d.extra || status === "pending" || day > now.getTime()) continue;
    if (status === "taken") complete.add(day);
    else failed = Math.max(failed, day);
  }
  return [...complete].filter((day) => day > failed).length;
}

/** Days of treatment covered by the units left at home; null when the user does not track them (RF-17). */
export function daysOfStock(med: Medication): number | null {
  if (med.stock === undefined) return null;
  const perDay = dosesPerDay(med) * med.doseAmount;
  return perDay === 0 ? null : Math.floor(med.stock / perDay + 1e-9);
}

/** Units left after a dose is taken (-1) or undone (+1); never below zero. */
export function moveStock(med: Medication, direction: 1 | -1): Medication {
  return med.stock === undefined ? med : { ...med, stock: Math.max(0, med.stock + direction * med.doseAmount) };
}
