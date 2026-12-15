// MediFácil - Medication model and input validation (RF-01: register medication)
import type { Lang } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";

export interface Medication {
  id: string;
  name: string;
  doseAmount: number;      // e.g. 1 (tablet)
  doseUnit: string;        // e.g. "tablet", "ml"
  firstDoseTime: string;   // "HH:mm", 24-hour format
  everyHours: number;      // frequency: 1..24
  durationDays: number;    // treatment length: 1..365
  /** Units left at home (RF-17). Missing means the user does not track it. */
  stock?: number;
  /** Colour chosen to recognise the medicine: 0 to COLORS - 1 (RF-21). Missing in data of older versions. */
  color?: number;
}

/** Colours a medicine can have. */
export const COLORS = 6;

/** Input limits agreed in the requirements baseline (RF-01, DEF-04, DEF-05). */
export const LIMITS = {
  nameMin: 2,
  nameMax: 60,
  doseMax: 1000,
  unitMax: 20,
  hoursMin: 1,
  hoursMax: 24,
  daysMin: 1,
  daysMax: 365,
  stockMax: 10000,
} as const;

/** 24-hour time from 00:00 to 23:59. */
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** True when value is a whole number inside [min, max]. */
const isIntegerIn = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;

/**
 * Checks every field against the limits of the requirements baseline.
 * Returns one plain-language message per problem, in the chosen language; an empty list means the input is valid.
 */
export function validateMedication(med: Medication, lang: Lang = "en"): string[] {
  const t = texts(lang).errors;
  const name = med.name.trim();
  const rules: [failed: boolean, message: string][] = [
    [name.length < LIMITS.nameMin, t.nameShort],
    [name.length > LIMITS.nameMax, t.nameLong],
    [!(med.doseAmount > 0), t.doseZero],
    [med.doseAmount > LIMITS.doseMax, t.doseHigh],
    [med.doseUnit.trim().length > LIMITS.unitMax, t.unitLong],
    [!TIME_PATTERN.test(med.firstDoseTime), t.time],
    [!isIntegerIn(med.everyHours, LIMITS.hoursMin, LIMITS.hoursMax), t.hours],
    [!isIntegerIn(med.durationDays, LIMITS.daysMin, LIMITS.daysMax), t.days],
    [med.stock !== undefined && !(med.stock >= 0 && med.stock <= LIMITS.stockMax), t.stock],
    [med.color !== undefined && !isIntegerIn(med.color, 0, COLORS - 1), t.color],
  ];
  return rules.filter(([failed]) => failed).map(([, message]) => message);
}

/** First colour no other medicine uses; with every colour taken, the least used one. */
export function freeColor(meds: Medication[]): number {
  const uses = Array.from({ length: COLORS }, (_, i) => meds.filter((m) => (m.color ?? 0) === i).length);
  return uses.indexOf(Math.min(...uses));
}
