// Backup file (RF-20). A restored file comes from outside the app, so every field is checked before it replaces the data.
import type { Medication } from "../domain/medication.ts";
import { validateMedication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { MAX_SNOOZES } from "../domain/scheduler.ts";
import type { AppData } from "../storage/types.ts";

const FORMAT = "medifacil-backup";
const VERSION = 1;
/** Far above any real use; protects the app from a hostile file. */
const MAX_DOSES = 100_000;

export const buildBackup = (data: AppData, now: Date): string =>
  JSON.stringify({ format: FORMAT, version: VERSION, createdAt: now.toISOString(), ...data }, null, 1);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string => { if (typeof v !== "string" || v === "" || v.length > 200) throw new Error("text"); return v; };
const number = (v: unknown): number => { if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("number"); return v; };
const date = (v: unknown): Date => { const d = new Date(text(v)); if (Number.isNaN(d.getTime())) throw new Error("date"); return d; };

function medication(v: unknown): Medication {
  if (!isRecord(v)) throw new Error("medicine");
  const med: Medication = {
    id: text(v.id), name: text(v.name), doseAmount: number(v.doseAmount), doseUnit: text(v.doseUnit), firstDoseTime: text(v.firstDoseTime),
    everyHours: number(v.everyHours), durationDays: number(v.durationDays),
    ...(v.stock === undefined ? {} : { stock: number(v.stock) }), ...(v.color === undefined ? {} : { color: number(v.color) }),
  };
  if (validateMedication(med).length > 0) throw new Error("medicine");
  return med;
}

function dose(v: unknown, owners: Set<string>): Dose {
  if (!isRecord(v)) throw new Error("dose");
  const status = v.status;
  if (status !== "pending" && status !== "taken" && status !== "skipped") throw new Error("status");
  const snoozes = v.snoozes === undefined ? 0 : number(v.snoozes);
  const medicationId = text(v.medicationId);
  if (!owners.has(medicationId) || snoozes < 0 || snoozes > MAX_SNOOZES) throw new Error("dose");
  return { id: text(v.id), medicationId, time: date(v.time), status, snoozes, ...(v.loggedAt === undefined ? {} : { loggedAt: date(v.loggedAt) }) };
}

const unique = (ids: string[]) => new Set(ids).size === ids.length;

/** The data of a backup file, or null when the file is not a complete and valid backup. */
export function readBackup(file: string): AppData | null {
  try {
    const raw: unknown = JSON.parse(file);
    if (!isRecord(raw) || raw.format !== FORMAT || raw.version !== VERSION) return null;
    if (!Array.isArray(raw.medications) || !Array.isArray(raw.doses) || raw.doses.length > MAX_DOSES) return null;
    const medications = raw.medications.map(medication);
    const doses = raw.doses.map((d) => dose(d, new Set(medications.map((m) => m.id))));
    return unique(medications.map((m) => m.id)) && unique(doses.map((d) => d.id)) ? { medications, doses } : null;
  } catch {
    return null;
  }
}
