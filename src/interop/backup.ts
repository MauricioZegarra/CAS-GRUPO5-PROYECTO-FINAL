// Backup file (RF-20). A restored file comes from outside the app, so every field is checked before it replaces the data.
import type { Journal } from "../domain/journal.ts";
import { parseJournal } from "../domain/journal.ts";
import type { AsNeeded, Meal, Medication } from "../domain/medication.ts";
import { MEALS, validateMedication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { MAX_SNOOZES } from "../domain/scheduler.ts";
import type { AppData } from "../storage/types.ts";

const FORMAT = "medifacil-backup";
/** Version 2 added the diary and the optional parts of a medicine. Files of version 1 are still read. */
const VERSION = 2;
const READABLE = [1, 2];
/** Far above any real use; protects the app from a hostile file. */
const MAX_DOSES = 100_000;

export interface Backup extends AppData { journal: Journal }

export const buildBackup = (data: Backup, now: Date): string =>
  JSON.stringify({ format: FORMAT, version: VERSION, createdAt: now.toISOString(), medications: data.medications, doses: data.doses, journal: data.journal });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string => { if (typeof v !== "string" || v === "" || v.length > 200) throw new Error("text"); return v; };
const number = (v: unknown): number => { if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("number"); return v; };
const date = (v: unknown): Date => { const d = new Date(text(v)); if (Number.isNaN(d.getTime())) throw new Error("date"); return d; };

const numbers = (v: unknown): number[] => { if (!Array.isArray(v) || v.length > 20) throw new Error("list"); return v.map(number); };
const meal = (v: unknown): Meal => { const found = MEALS.find((m) => m === v); if (!found) throw new Error("meal"); return found; };
const need = (v: unknown): AsNeeded => { if (!isRecord(v)) throw new Error("asNeeded"); return { minHours: number(v.minHours), maxPerDay: number(v.maxPerDay) }; };
const list = (v: unknown): string[] => { if (!Array.isArray(v)) throw new Error("list"); return v.map(text); };
/** The limits of a picture are checked with the rest of the medicine. */
const photo = (v: unknown): string => { if (typeof v !== "string") throw new Error("photo"); return v; };

/** A field that a file may not have. When it is there, it must be right. */
const optional = <K extends string, T>(v: Record<string, unknown>, key: K, read: (value: unknown) => T): Partial<Record<K, T>> =>
  v[key] === undefined ? {} : { [key]: read(v[key]) } as Record<K, T>;

function medication(v: unknown): Medication {
  if (!isRecord(v)) throw new Error("medicine");
  const med: Medication = {
    id: text(v.id), name: text(v.name), doseAmount: number(v.doseAmount), doseUnit: text(v.doseUnit), firstDoseTime: text(v.firstDoseTime),
    everyHours: number(v.everyHours), durationDays: number(v.durationDays),
    ...optional(v, "stock", number), ...optional(v, "color", number),
    // Version 2.
    ...optional(v, "times", list), ...optional(v, "weekdays", numbers), ...optional(v, "asNeeded", need), ...(v.ongoing === true ? { ongoing: true } : {}),
    ...optional(v, "meal", meal), ...optional(v, "photo", photo), ...optional(v, "look", numbers),
  };
  if (validateMedication(med).length > 0) throw new Error("medicine");
  return med;
}

function dose(v: unknown, owners: Set<string>): Dose {
  if (!isRecord(v)) throw new Error("dose");
  const status = (["pending", "taken", "skipped"] as const).find((x) => x === v.status);
  if (!status) throw new Error("status");
  const snoozes = v.snoozes === undefined ? 0 : number(v.snoozes);
  const medicationId = text(v.medicationId);
  if (!owners.has(medicationId) || snoozes < 0 || snoozes > MAX_SNOOZES) throw new Error("dose");
  return { id: text(v.id), medicationId, time: date(v.time), status, snoozes, ...optional(v, "loggedAt", date), ...(v.extra === true ? { extra: true } : {}) };
}

const unique = (ids: string[]) => new Set(ids).size === ids.length;

/** The data of a backup file, or null when the file is not a complete and valid backup. */
export function readBackup(file: string): Backup | null {
  try {
    const raw: unknown = JSON.parse(file);
    if (!isRecord(raw) || raw.format !== FORMAT || !READABLE.includes(raw.version as number)) return null;
    if (!Array.isArray(raw.medications) || !Array.isArray(raw.doses) || raw.doses.length > MAX_DOSES) return null;
    const medications = raw.medications.map(medication);
    const doses = raw.doses.map((d) => dose(d, new Set(medications.map((m) => m.id))));
    return unique(medications.map((m) => m.id)) && unique(doses.map((d) => d.id)) ? { medications, doses, journal: parseJournal(raw.journal) } : null;
  } catch {
    return null;
  }
}
