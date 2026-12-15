// The plan of a medicine and the moments of the app in words that people use (RF-26, RNF-06).
import type { Lang, Texts } from "../i18n/texts.ts";
import { formatAmount } from "../i18n/texts.ts";
import type { Reading } from "./journal.ts";
import type { Medication } from "./medication.ts";
import { buildSchedule } from "./scheduler.ts";

/** "08:00" as people say it: "8:00 a. m.". */
export function clockOf(time: string, t: Texts): string {
  const [h, m] = time.split(":").map(Number);
  return t.clock(new Date(2026, 0, 1, h, m));
}

/** Short list of days: "Lun, Mié, Vie". Monday goes first, as in the calendars of Peru. */
export const daysText = (weekdays: number[], t: Texts): string => [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => t.days.short[d]).join(", ");

/** When it is taken: hours and days. */
export function timesText(med: Medication, t: Texts): string {
  if (med.asNeeded) return t.plan.needed(med.asNeeded.minHours, med.asNeeded.maxPerDay);
  if (!med.times) return med.everyHours === 24 ? t.plan.times(clockOf(med.firstDoseTime, t)) : `${t.plan.hours(med.everyHours)}, ${clockOf(med.firstDoseTime, t)}`;
  return `${t.plan.times(med.times.map((x) => clockOf(x, t)).join(", "))}${med.weekdays ? ` (${daysText(med.weekdays, t)})` : ""}`;
}

/** Amount and schedule in one line. */
export const planText = (med: Medication, t: Texts, lang: Lang): string => `${formatAmount(med.doseAmount, med.doseUnit, lang)}. ${timesText(med, t)}`;

export const dayText = (date: Date, t: Texts): string => date.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" });

/** "Until Friday 20 November" or "no end date". */
export function untilText(med: Medication, now: Date, t: Texts): string {
  if (med.asNeeded ?? med.ongoing) return t.plan.ongoing;
  const last = buildSchedule(med, now).at(-1);
  return last ? t.plan.until(dayText(last.time, t)) : t.plan.finished;
}

/** "a las 3:00 p. m.", "mañana a las 8:00 a. m." or the whole date. */
export function momentText(date: Date, now: Date, t: Texts): string {
  const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  const clock = t.clock(date);
  if (days === 0) return t.medi.say.at(clock);
  return days === 1 ? t.medi.say.tomorrowAt(clock) : `${dayText(date, t)} ${t.medi.say.at(clock)}`;
}

/** "130/85 mmHg". */
export const readingText = (r: Pick<Reading, "kind" | "value" | "lower">, t: Texts): string => `${r.value}${r.lower === undefined ? "" : `/${r.lower}`} ${t.health.units[r.kind]}`;
