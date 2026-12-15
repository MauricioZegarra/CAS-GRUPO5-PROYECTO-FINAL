// MediFácil - Reminder schedule and dose state changes (RF-02, RF-03, RF-04, RF-06, RF-07)
import type { Medication } from "./medication.ts";
import { dosesPerDay, validateMedication } from "./medication.ts";

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** Minutes a dose stays "pending" after its time before it counts as missed. */
export const DEFAULT_GRACE_MIN = 60;
/** A dose logged more than this many minutes before its time needs a second confirmation (DEF-11). */
export const EARLY_MIN = 60;
/** A missed dose can still be logged as taken for this long; later, memory is not a reliable source (DEF-12). */
export const LATE_LOG_HOURS = 48;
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
  /** Moment the user logged the dose. Missing in data saved before v2.0. */
  loggedAt?: Date;
  /** Taken only because it was needed (RF-27). Nothing was due, so it never counts for the adherence. */
  extra?: boolean;
}

/**
 * Builds every reminder of the treatment. Doses keep the rhythm set by the first dose time
 * (08:00 every 8 h gives 08:00, 16:00, 00:00), and the first one is the earliest that is not
 * already missed at `startDate`: registering a medicine at night never creates missed doses (DEF-10).
 */
export function buildSchedule(med: Medication, startDate: Date): Dose[] {
  const errors = validateMedication(med);
  if (errors.length > 0) throw new Error(errors.join("; "));
  if (med.asNeeded) return [];
  const times = med.times ? fixedTimes(med, med.times, startDate) : rhythm(med, startDate);
  return times.map((time, i) => ({ id: `${med.id}-${i}`, medicationId: med.id, time, status: "pending" as const, snoozes: 0 }));
}

/** Hours of the clock on the chosen days of the week, for the days of the treatment (RF-26). */
function fixedTimes(med: Medication, times: string[], startDate: Date): Date[] {
  const open = startDate.getTime() - DEFAULT_GRACE_MIN * MINUTE_MS;
  const days = Array.from({ length: med.durationDays }, (_, i) => new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i));
  return days.filter((d) => med.weekdays?.includes(d.getDay()) ?? true).flatMap((d) => times.map((clock) => {
    const [hh, mm] = clock.split(":").map(Number);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm);
  })).filter((d) => d.getTime() >= open);
}

/** Every so many hours, counted from the first dose. */
function rhythm(med: Medication, startDate: Date): Date[] {
  const [hh, mm] = med.firstDoseTime.split(":").map(Number);
  const slot = new Date(startDate);
  slot.setHours(hh, mm, 0, 0);
  const interval = med.everyHours * HOUR_MS;
  const late = startDate.getTime() - DEFAULT_GRACE_MIN * MINUTE_MS - slot.getTime();
  const first = slot.getTime() + Math.max(0, Math.ceil(late / interval)) * interval;

  const count = Math.ceil((med.durationDays * 24) / med.everyHours);
  // Calendar arithmetic, not milliseconds: 08:00 is still 08:00 the day after a clock change.
  const at = (i: number) => {
    const d = new Date(first);
    d.setHours(d.getHours() + i * med.everyHours);
    return d;
  };
  return Array.from({ length: count }, (_, i) => at(i));
}

/** Days planned ahead for a treatment without an end. */
export const AHEAD_DAYS = 60;

/**
 * Adds doses to a treatment without an end when fewer than half of the planned days remain (RF-26).
 * Returns null when nothing is missing, so nothing is written to the storage.
 */
export function extendSchedule(med: Medication, doses: Dose[], now: Date): Dose[] | null {
  if (!med.ongoing || med.asNeeded) return null;
  const last = Math.max(now.getTime(), ...doses.map((d) => d.time.getTime()));
  if (last - now.getTime() > (AHEAD_DAYS / 2) * DAY_MS) return null;
  const end = now.getTime() + AHEAD_DAYS * DAY_MS;
  const added = buildSchedule({ ...med, durationDays: AHEAD_DAYS * 2 }, new Date(last))
    .filter((d) => d.time.getTime() > last && d.time.getTime() < end)
    .map((d) => ({ ...d, id: `${d.id}-x${last}` }));
  return added.length > 0 ? added : null;
}

/** True when two versions of a medicine are taken at the same times, so its schedule does not change. */
export function sameSchedule(a: Medication, b: Medication): boolean {
  const key = (m: Medication) => JSON.stringify([m.firstDoseTime, m.everyHours, m.durationDays, m.times ?? null, m.weekdays ?? null, m.asNeeded !== undefined, m.ongoing ?? false]);
  return key(a) === key(b);
}

/** Whether one more dose of a medicine taken when needed respects its limits (RF-27). */
export type NeedCheck = { ok: true; left: number } | { ok: false; reason: "tooSoon" | "dayLimit"; next: Date };

export function checkNeed(med: Medication, doses: Dose[], now: Date): NeedCheck {
  const { minHours, maxPerDay } = med.asNeeded!;
  const taken = doses.filter((d) => d.medicationId === med.id && d.status === "taken" && now.getTime() - d.time.getTime() < DAY_MS)
    .map((d) => d.time.getTime()).sort((a, b) => a - b);
  // The oldest of the last `maxPerDay` doses has to be a day old before another one fits.
  if (taken.length >= maxPerDay) return { ok: false, reason: "dayLimit", next: new Date(taken[taken.length - maxPerDay] + DAY_MS) };
  const next = (taken.at(-1) ?? -Infinity) + minHours * HOUR_MS;
  if (next > now.getTime()) return { ok: false, reason: "tooSoon", next: new Date(next) };
  return { ok: true, left: maxPerDay - taken.length };
}

/** Dose of a medicine taken when needed: it starts already taken, at the moment it is logged. */
export const needDose = (med: Medication, now: Date): Dose =>
  ({ id: `${med.id}-n${now.getTime()}`, medicationId: med.id, time: now, status: "taken", snoozes: 0, loggedAt: now, extra: true });

/** Units needed for the planned doses of some days. */
export const unitsFor = (med: Medication, days: number): number => dosesPerDay(med) * med.doseAmount * days;

/**
 * New schedule after the user edits a medicine (RF-16). Logged and past doses are history and stay;
 * only future pending doses are replaced, and the treatment still ends on its planned day.
 */
export function rebuildSchedule(med: Medication, doses: Dose[], now: Date): Dose[] {
  const kept = doses.filter((d) => d.status !== "pending" || d.time.getTime() <= now.getTime());
  const begin = Math.min(...doses.map((d) => d.time.getTime()), now.getTime());
  const end = med.ongoing ? Infinity : begin + med.durationDays * DAY_MS;
  const last = Math.max(0, ...kept.map((d) => d.time.getTime()));
  const next = buildSchedule(med, now)
    .filter((d) => d.time.getTime() > Math.max(now.getTime(), last) && d.time.getTime() < end)
    .map((d) => ({ ...d, id: `${d.id}-e${now.getTime()}` }));
  return [...kept, ...next];
}

/** When a dose would be logged, compared with its time. */
export type LogTiming = "early" | "onTime" | "late" | "closed";

export function logTiming(dose: Dose, now: Date): LogTiming {
  const minutes = (now.getTime() - dose.time.getTime()) / MINUTE_MS;
  if (minutes < -EARLY_MIN) return "early";
  if (minutes <= DEFAULT_GRACE_MIN) return "onTime";
  return minutes <= LATE_LOG_HOURS * 60 ? "late" : "closed";
}

/** Marks one dose as taken or skipped and keeps the moment it was logged. A dose can only change once. */
export function logDose(dose: Dose, status: Exclude<DoseStatus, "pending">, at?: Date): Dose {
  if (dose.status !== "pending") throw new Error("Dose was already logged");
  return at ? { ...dose, status, loggedAt: at } : { ...dose, status };
}

/** Returns a logged dose to pending, so the user can correct a wrong tap (RF-07). */
export function undoLog(dose: Dose): Dose {
  if (dose.status === "pending") throw new Error("Dose is not logged");
  const { loggedAt: _removed, ...rest } = dose;
  return { ...rest, status: "pending" };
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
  return { ...dose, time: new Date(base + minutes * MINUTE_MS), snoozes: snoozeCount(dose) + 1 };
}
