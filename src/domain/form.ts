// MediFácil - Turns the text typed in the form into a valid Medication (RF-01)
import type { Lang } from "../i18n/texts.ts";
import type { Meal, Medication } from "./medication.ts";
import { validateMedication } from "./medication.ts";
import { AHEAD_DAYS } from "./scheduler.ts";

/** Raw text of the fields of the Add screen, exactly as the user typed it. */
export interface MedicationForm {
  name: string;
  doseAmount: string;
  doseUnit: string;
  firstDoseTime: string;
  everyHours: string;
  durationDays: string;
  /** Units left at home; empty when the user does not track them. */
  stock: string;
  color?: number;
  /** How the schedule was chosen: fixed hours, every so many hours, or only when needed. Missing means every so many hours. */
  mode?: PlanMode;
  times?: string[];
  weekdays?: number[];
  /** Doses allowed in 24 hours, for a medicine taken when needed; `everyHours` is then the shortest wait. */
  perDay?: string;
  ongoing?: boolean;
  meal?: Meal;
  photo?: string;
  look?: number[];
}
export type PlanMode = "times" | "hours" | "needed";
/** A medicine taken when needed has no end: this only fills the field of the old schedule. */
const NEEDED_DAYS = 365;

/** Either a clean, valid Medication or the list of messages to show under the form. */
export type ParseResult = { ok: true; medication: Medication } | { ok: false; errors: string[] };

/** Default values: 1 tablet at 08:00 every 8 hours for 7 days, so a typical case needs only the name. */
export const EMPTY_FORM: MedicationForm = {
  name: "", doseAmount: "1", doseUnit: "tablet", firstDoseTime: "08:00", everyHours: "8", durationDays: "7", stock: "",
};

/** Reads a number typed by the user. Accepts a decimal comma ("0,5"). Empty text is NaN. */
export function toNumber(text: string): number {
  const clean = text.trim().replace(",", ".");
  return clean === "" ? NaN : Number(clean);
}

/** Pads a time like "8:5" to "08:05" so the user can type it short. */
export function normalizeTime(text: string): string {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(text.trim());
  return m ? `${m[1].padStart(2, "0")}:${m[2].padStart(2, "0")}` : text.trim();
}

/** Hours in order and without repeating. All the days of the week is the same as choosing none. */
function fixedHours(times: string[], weekdays: number[]) {
  const sorted = [...new Set(times.map(normalizeTime))].sort();
  return { firstDoseTime: sorted.at(0) ?? "08:00", everyHours: 24, times: sorted, ...(weekdays.length % 7 === 0 ? {} : { weekdays: [...weekdays].sort((a, b) => a - b) }) };
}

/**
 * Converts the form text into a Medication and validates it (RF-01).
 * Spaces are trimmed and an empty unit becomes "tablet".
 */
function planOf(form: MedicationForm): Pick<Medication, "firstDoseTime" | "everyHours" | "durationDays" | "times" | "weekdays" | "asNeeded" | "ongoing"> {
  const { mode = "hours", times = [], weekdays = [], ongoing = false } = form;
  if (mode === "needed") {
    return { firstDoseTime: "08:00", everyHours: 24, durationDays: NEEDED_DAYS, asNeeded: { minHours: toNumber(form.everyHours), maxPerDay: toNumber(form.perDay ?? "") } };
  }
  const length = ongoing ? { durationDays: AHEAD_DAYS, ongoing } : { durationDays: toNumber(form.durationDays) };
  if (mode === "hours") return { firstDoseTime: normalizeTime(form.firstDoseTime), everyHours: toNumber(form.everyHours), ...length };
  return { ...fixedHours(times, weekdays), ...length };
}

export function parseMedicationForm(form: MedicationForm, id: string, lang: Lang = "en"): ParseResult {
  const medication: Medication = {
    id,
    name: form.name.trim(),
    doseAmount: toNumber(form.doseAmount),
    doseUnit: form.doseUnit.trim() || "tablet",
    ...planOf(form),
    ...(form.stock.trim() === "" ? {} : { stock: toNumber(form.stock) }),
    ...(form.color === undefined ? {} : { color: form.color }),
    ...(form.meal === undefined ? {} : { meal: form.meal }),
    ...(form.photo === undefined ? {} : { photo: form.photo }),
    ...(form.look === undefined ? {} : { look: form.look }),
  };
  const errors = validateMedication(medication, lang);
  return errors.length === 0 ? { ok: true, medication } : { ok: false, errors };
}

function modeOf({ asNeeded, times, weekdays = [] }: Medication): Partial<MedicationForm> {
  if (asNeeded) return { mode: "needed", everyHours: String(asNeeded.minHours), perDay: String(asNeeded.maxPerDay) };
  return times ? { mode: "times", times, weekdays } : {};
}

/** The form filled with a saved medicine, to edit it (RF-16). */
export function formOf(med: Medication): MedicationForm {
  return {
    name: med.name, doseAmount: String(med.doseAmount), doseUnit: med.doseUnit, firstDoseTime: med.firstDoseTime,
    everyHours: String(med.everyHours), durationDays: String(med.durationDays), stock: med.stock === undefined ? "" : String(med.stock),
    ...(med.color === undefined ? {} : { color: med.color }),
    ...modeOf(med),
    ...(med.ongoing ? { ongoing: true } : {}), ...(med.meal ? { meal: med.meal } : {}), ...(med.photo ? { photo: med.photo } : {}), ...(med.look ? { look: med.look } : {}),
  };
}

/** "HH:mm" in 24-hour format. */
export function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
