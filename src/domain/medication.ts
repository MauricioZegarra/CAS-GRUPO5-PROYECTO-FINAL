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
}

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
  const errors: string[] = [];
  const name = med.name.trim();

  if (name.length < LIMITS.nameMin) errors.push(t.nameShort);
  if (name.length > LIMITS.nameMax) errors.push(t.nameLong);
  if (!(med.doseAmount > 0)) errors.push(t.doseZero);
  if (med.doseAmount > LIMITS.doseMax) errors.push(t.doseHigh);
  if (med.doseUnit.trim().length > LIMITS.unitMax) errors.push(t.unitLong);
  if (!TIME_PATTERN.test(med.firstDoseTime)) errors.push(t.time);
  if (!isIntegerIn(med.everyHours, LIMITS.hoursMin, LIMITS.hoursMax)) {
    errors.push(t.hours);
  }
  if (!isIntegerIn(med.durationDays, LIMITS.daysMin, LIMITS.daysMax)) {
    errors.push(t.days);
  }
  return errors;
}
