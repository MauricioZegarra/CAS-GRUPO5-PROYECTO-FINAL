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
  /** Fixed hours of the day, in order (RF-26). With them, `everyHours` is not used. */
  times?: string[];
  /** Days of the week when it is taken, 0 is Sunday (RF-26). Missing means every day. Only with `times`. */
  weekdays?: number[];
  /** Taken only when it is needed, with the limits of the prescription (RF-27). It has no schedule. */
  asNeeded?: AsNeeded;
  /** Without an end date: the schedule is extended while the app is used (RF-26). */
  ongoing?: boolean;
  /** What to do about food (RF-26). */
  meal?: Meal;
  /** Picture shown for it: the code of a pill of the catalogue, or a small photo taken by the person (RF-24). */
  photo?: string;
  /** Colour and shape measured in the person's own photo, to compare the next ones (RF-25). */
  look?: number[];
}

export interface AsNeeded {
  /** Hours that must pass between two doses. */
  minHours: number;
  /** Doses allowed in 24 hours. */
  maxPerDay: number;
}
export const MEALS = ["before", "with", "after"] as const;
export type Meal = (typeof MEALS)[number];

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
  timesMax: 8,
  perDayMax: 12,
  photoMax: 120_000,
} as const;

/** 24-hour time from 00:00 to 23:59. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** True when value is a whole number inside [min, max]. */
const isIntegerIn = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;

/** A pill of the catalogue ("pill:" and its 11 digits) or a picture inside the text itself. Never an address of the internet. */
const PHOTO_PATTERN = /^(pill:\d{11}|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;
const inOrder = (list: number[]) => list.length > 0 && list.every((v, i) => i === 0 || list[i - 1] < v);
/** Without repeated hours and from the first of the day to the last. */
const areHours = (times: string[]) => times.length <= LIMITS.timesMax && times.every((h) => TIME_PATTERN.test(h)) && inOrder(times.map((h) => Number(h.replace(":", ""))));
const areDays = (weekdays: number[]) => weekdays.every((d) => isIntegerIn(d, 0, 6)) && inOrder(weekdays);
const isNeed = ({ minHours, maxPerDay }: AsNeeded) => isIntegerIn(minHours, 1, LIMITS.hoursMax) && isIntegerIn(maxPerDay, 1, LIMITS.perDayMax);

/** Rules of the optional parts of the schedule and of the picture. */
function optionalRules(med: Medication, t: ReturnType<typeof texts>["errors"]): [failed: boolean, message: string][] {
  const { times, weekdays, asNeeded: need, photo, look } = med;
  return [
    [times !== undefined && !areHours(times), t.times],
    [weekdays !== undefined && !(times && areDays(weekdays)), t.weekdays],
    [need !== undefined && !isNeed(need), t.asNeeded],
    [photo !== undefined && (photo.length > LIMITS.photoMax || !PHOTO_PATTERN.test(photo)), t.photo],
    [look !== undefined && !(look.length === 8 && look.every(Number.isFinite)), t.photo],
  ];
}

/** Doses in one day, on average over a week. A medicine taken only when needed has none planned. */
export function dosesPerDay(med: Medication): number {
  if (med.asNeeded) return 0;
  if (med.times) return (med.times.length * (med.weekdays?.length ?? 7)) / 7;
  return 24 / med.everyHours;
}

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
    ...optionalRules(med, t),
  ];
  return [...new Set(rules.filter(([failed]) => failed).map(([, message]) => message))];
}

/** First colour no other medicine uses; with every colour taken, the least used one. */
export function freeColor(meds: Medication[]): number {
  const uses = Array.from({ length: COLORS }, (_, i) => meds.filter((m) => (m.color ?? 0) === i).length);
  return uses.indexOf(Math.min(...uses));
}
