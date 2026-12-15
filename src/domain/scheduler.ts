// MediFácil - Reminder schedule and dose state changes (RF-02, RF-03, RF-04, RF-06, RF-07)
import type { Medication } from "./medication.ts";
import { validateMedication } from "./medication.ts";

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/** Minutes a reminder is postponed with "Remind me later" (RF-06). */
export const SNOOZE_MIN = 10;
/** A dose can be postponed at most 3 times, so it is never hidden for long. */
export const MAX_SNOOZES = 3;

export type DoseStatus = "pending" | "taken" | "skipped";

export interface Dose {
  id: string;
  medicationId: string;
  time: Date;
  status: DoseStatus;
  /** Times the reminder was postponed. Missing means 0 (data saved by v0.2). */
  snoozes?: number;
}

/** Builds every reminder for the full treatment, starting on startDate. */
export function buildSchedule(med: Medication, startDate: Date): Dose[] {
  const errors = validateMedication(med);
  if (errors.length > 0) throw new Error(errors.join("; "));

  const [hh, mm] = med.firstDoseTime.split(":").map(Number);
  const first = new Date(startDate);
  first.setHours(hh, mm, 0, 0);

  const end = first.getTime() + med.durationDays * DAY_MS;
  const doses: Dose[] = [];
  for (let t = first.getTime(); t < end; t += med.everyHours * HOUR_MS) {
    doses.push({ id: `${med.id}-${doses.length}`, medicationId: med.id, time: new Date(t), status: "pending", snoozes: 0 });
  }
  return doses;
}

/** Marks one dose as taken or skipped. A dose can only change once. */
export function logDose(dose: Dose, status: Exclude<DoseStatus, "pending">): Dose {
  if (dose.status !== "pending") throw new Error("Dose was already logged");
  return { ...dose, status };
}

/** Returns a logged dose to pending, so the user can correct a wrong tap (RF-07). */
export function undoLog(dose: Dose): Dose {
  if (dose.status === "pending") throw new Error("Dose is not logged");
  return { ...dose, status: "pending" };
}

/** Number of times a dose was postponed. */
export const snoozeCount = (dose: Dose): number => dose.snoozes ?? 0;

/** True when the reminder can still be postponed. */
export const canSnooze = (dose: Dose): boolean => dose.status === "pending" && snoozeCount(dose) < MAX_SNOOZES;

/**
 * Postpones a pending reminder (RF-06). The new time is `minutes` after the later of
 * the dose time and `now`, so a late dose is not moved into the past.
 */
export function snoozeDose(dose: Dose, now: Date, minutes = SNOOZE_MIN): Dose {
  if (dose.status !== "pending") throw new Error("Only a pending dose can be postponed");
  if (!canSnooze(dose)) throw new Error(`A dose can be postponed at most ${MAX_SNOOZES} times`);
  const base = Math.max(dose.time.getTime(), now.getTime());
  return { ...dose, time: new Date(base + minutes * 60_000), snoozes: snoozeCount(dose) + 1 };
}

/** Adherence = taken doses / logged doses, as a percentage (0-100). Missed doses are counted in tracking.adherenceAt. */
export function adherenceRate(doses: Dose[]): number {
  const logged = doses.filter((d) => d.status !== "pending");
  if (logged.length === 0) return 0;
  const taken = logged.filter((d) => d.status === "taken").length;
  return Math.round((taken / logged.length) * 100);
}
