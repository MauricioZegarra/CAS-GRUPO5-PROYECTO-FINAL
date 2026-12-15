// MediFácil - Health diary: measurements, how the person feels, appointments, own reminders and emergency card (RF-28 to RF-31)
import type { Dose } from "./scheduler.ts";
import { DAY_MS } from "./scheduler.ts";
import { dailyAdherence } from "./tracking.ts";

export const READING_KINDS = ["pressure", "glucose", "weight"] as const;
export type ReadingKind = (typeof READING_KINDS)[number];

/** One measurement. Moments are milliseconds, so the diary is plain JSON. */
export interface Reading {
  id: string;
  kind: ReadingKind;
  at: number;
  /** Upper pressure in mmHg, glucose in mg/dL or weight in kg. */
  value: number;
  /** Lower pressure in mmHg. Only for the pressure. */
  lower?: number;
}

export const SYMPTOMS = ["dizzy", "headache", "nausea", "tired", "sleepless", "pain", "swelling", "cough"] as const;
export type Symptom = (typeof SYMPTOMS)[number];
export interface Feeling { id: string; at: number; /** 1 very bad to 5 very good. */ level: number; symptoms: Symptom[] }

export interface Visit { id: string; at: number; doctor: string; place: string; questions: string[] }

/** A reminder of anything else, said or written by the person (RF-31). Daily ones start again the next day. */
export interface Note { id: string; at: number; text: string; daily?: boolean; /** Moment of the last time it was marked as done. */ doneAt?: number }

/** What a stranger needs to know in an emergency. Only what the person writes. */
export interface EmergencyCard { name: string; blood: string; allergies: string; conditions: string; contact: string; phone: string }

export interface Journal { readings: Reading[]; feelings: Feeling[]; visits: Visit[]; notes: Note[]; card: EmergencyCard }

export const BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
export const EMPTY_CARD: EmergencyCard = { name: "", blood: "", allergies: "", conditions: "", contact: "", phone: "" };
export const emptyJournal = (): Journal => ({ readings: [], feelings: [], visits: [], notes: [], card: EMPTY_CARD });

/** Values that a home device can show. Outside them it is a typing mistake, not a measurement. */
export const READING_LIMITS: Record<ReadingKind, [min: number, max: number]> = { pressure: [60, 280], glucose: [20, 700], weight: [20, 350] };
export const LOWER_LIMITS: [min: number, max: number] = [30, 180];
export const TEXT_MAX = 120, QUESTIONS_MAX = 12;

const inside = (v: number | undefined, [min, max]: [number, number]): boolean => v !== undefined && Number.isFinite(v) && v >= min && v <= max;

export function validReading(r: Pick<Reading, "kind" | "value" | "lower">): boolean {
  if (!inside(r.value, READING_LIMITS[r.kind])) return false;
  return r.kind === "pressure" ? inside(r.lower, LOWER_LIMITS) && r.lower! < r.value : r.lower === undefined;
}

export type ReadingLevel = "usual" | "high" | "low" | "urgent";

/**
 * Where a value falls in published limits. It is not a diagnosis, and the screen always shows the source.
 *   pressure  high from 140/90: World Health Organization, hypertension fact sheet. Urgent above 180/120: American Heart Association.
 *   glucose   low under 70 mg/dL and urgent under 54: American Diabetes Association, Standards of Care, section 6.
 *             High from 180 mg/dL: upper limit of the target after meals in the same document.
 *   weight    no limit: it depends on the height and on each person.
 */
export function readingLevel(r: Reading): ReadingLevel {
  if (r.kind === "pressure") {
    if (r.value > 180 || r.lower! > 120) return "urgent";
    return r.value >= 140 || r.lower! >= 90 ? "high" : "usual";
  }
  if (r.kind === "glucose") {
    if (r.value < 54) return "urgent";
    if (r.value < 70) return "low";
    return r.value >= 180 ? "high" : "usual";
  }
  return "usual";
}

/** Measurements of one kind, oldest first. */
export const readingsOf = (journal: Journal, kind: ReadingKind): Reading[] => journal.readings.filter((r) => r.kind === kind).sort((a, b) => a.at - b.at);
/** Appointments that have not passed, the closest first. One of this same hour is still shown. */
export const nextVisits = (journal: Journal, now: Date): Visit[] => journal.visits.filter((v) => v.at > now.getTime() - 3_600_000).sort((a, b) => a.at - b.at);

/** Moment when a reminder is due today or later. A daily one that was already done waits for tomorrow. */
export function noteTime(note: Note, now: Date): number {
  if (!note.daily) return note.at;
  const first = new Date(note.at), today = new Date(now);
  today.setHours(first.getHours(), first.getMinutes(), 0, 0);
  const at = Math.max(note.at, today.getTime());
  if (note.doneAt === undefined || new Date(note.doneAt).toDateString() !== new Date(at).toDateString()) return at;
  const next = new Date(at);
  next.setDate(next.getDate() + 1);
  return next.getTime();
}
/** Reminders that are still to be done, the closest first. */
export const openNotes = (journal: Journal, now: Date): Note[] => journal.notes.filter((n) => n.daily || n.doneAt === undefined)
  .sort((a, b) => noteTime(a, now) - noteTime(b, now));

/** Days needed in each group before two averages are compared. */
export const MIN_DAYS = 5;
export interface Comparison { complete: number; incomplete: number; completeDays: number; incompleteDays: number }

/**
 * Average upper pressure on the days with every dose taken and on the other days, over the last 60 days.
 * It describes the own record of the person: it does not say that one thing causes the other. Null while there are few days.
 */
export function comparePressure(journal: Journal, doses: Dose[], now: Date): Comparison | null {
  const days = new Map(dailyAdherence(doses, now, 60).filter((d) => d.rate !== null).map((d) => [d.day.getTime(), d.rate!]));
  const groups: [number[], number[]] = [[], []];
  const byDay = new Map<number, Reading[]>();
  for (const r of readingsOf(journal, "pressure")) {
    const day = new Date(r.at).setHours(0, 0, 0, 0);
    byDay.set(day, [...(byDay.get(day) ?? []), r]);
  }
  for (const [day, list] of byDay) {
    const rate = days.get(day);
    if (rate !== undefined) groups[rate === 100 ? 0 : 1].push(list.reduce((s, r) => s + r.value, 0) / list.length);
  }
  if (groups.some((g) => g.length < MIN_DAYS)) return null;
  const [complete, incomplete] = groups.map((g) => Math.round(g.reduce((a, b) => a + b, 0) / g.length));
  return { complete, incomplete, completeDays: groups[0].length, incompleteDays: groups[1].length };
}

/** Moments when the phone reminds an appointment: the day before and two hours before. */
export const visitReminders = (visit: Visit, now: Date): number[] => [visit.at - DAY_MS, visit.at - 2 * 3_600_000].filter((at) => at > now.getTime());

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max = TEXT_MAX): string => (typeof v === "string" ? v.slice(0, max) : "");
const moment = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isRecord) : []);

function reading(v: Record<string, unknown>): Reading[] {
  const kind = READING_KINDS.find((k) => k === v.kind);
  if (!kind || !moment(v.at) || typeof v.value !== "number") return [];
  const r: Reading = { id: text(v.id), kind, at: v.at, value: v.value, ...(typeof v.lower === "number" ? { lower: v.lower } : {}) };
  return r.id !== "" && validReading(r) ? [r] : [];
}
function feeling(v: Record<string, unknown>): Feeling[] {
  const { level } = v;
  if (!moment(v.at) || typeof level !== "number" || ![1, 2, 3, 4, 5].includes(level) || text(v.id) === "") return [];
  return [{ id: text(v.id), at: v.at, level, symptoms: SYMPTOMS.filter((s) => Array.isArray(v.symptoms) && v.symptoms.includes(s)) }];
}
function visit(v: Record<string, unknown>): Visit[] {
  if (!moment(v.at) || text(v.id) === "") return [];
  const questions = Array.isArray(v.questions) ? v.questions.map((q) => text(q)).filter((q) => q !== "").slice(0, QUESTIONS_MAX) : [];
  return [{ id: text(v.id), at: v.at, doctor: text(v.doctor), place: text(v.place), questions }];
}

function note(v: Record<string, unknown>): Note[] {
  if (!moment(v.at) || text(v.id) === "" || text(v.text) === "") return [];
  return [{ id: text(v.id), at: v.at, text: text(v.text), ...(v.daily === true ? { daily: true } : {}), ...(moment(v.doneAt) ? { doneAt: v.doneAt } : {}) }];
}

/** Reads a saved or restored diary. A damaged entry is left out and the rest stays. */
export function parseJournal(raw: unknown): Journal {
  let saved = raw;
  if (typeof raw === "string") {
    try { saved = JSON.parse(raw); } catch { return emptyJournal(); }
  }
  if (!isRecord(saved)) return emptyJournal();
  const card = isRecord(saved.card) ? saved.card : {};
  return {
    readings: list(saved.readings).flatMap(reading), feelings: list(saved.feelings).flatMap(feeling), visits: list(saved.visits).flatMap(visit),
    notes: list(saved.notes).flatMap(note),
    card: {
      name: text(card.name), blood: BLOOD_TYPES.includes(text(card.blood)) ? text(card.blood) : "", allergies: text(card.allergies),
      conditions: text(card.conditions), contact: text(card.contact), phone: text(card.phone).replace(/[^\d+ ]/g, ""),
    },
  };
}
