// MediFácil - Adherence report the patient can share with the doctor (RF-08)
import type { Lang } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";
import type { Medication } from "./medication.ts";
import type { Dose } from "./scheduler.ts";
import { DAY_MS, logTiming } from "./scheduler.ts";
import { adherenceAt, adherenceByMedication, summarize, viewStatus } from "./tracking.ts";

/** Number of days covered by the report. */
export const REPORT_DAYS = 7;

const pad = (n: number) => String(n).padStart(2, "0");
const day = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const time = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const takenLate = (d: Dose) => d.status === "taken" && d.loggedAt !== undefined && logTiming(d, d.loggedAt) === "late";

/**
 * Builds a plain-text report of the last REPORT_DAYS days: overall adherence,
 * adherence per medicine and the list of missed or skipped doses.
 * Plain text works in any messaging app and keeps the data under the user's control.
 */
export function buildDoctorReport(meds: Medication[], doses: Dose[], now: Date, days = REPORT_DAYS, lang: Lang = "en", sample = false): string {
  const t = texts(lang).report;
  const from = new Date(now.getTime() - days * DAY_MS);
  const inPeriod = doses.filter((d) => d.time.getTime() >= from.getTime() && d.time.getTime() <= now.getTime());
  const names = new Map(meds.map((m) => [m.id, m.name]));
  const s = summarize(inPeriod, now);

  const late = inPeriod.filter(takenLate).length;

  const lines = [
    ...(sample ? [t.sample] : []),
    t.title,
    t.period(day(from), day(now), days),
    t.overall(adherenceAt(inPeriod, now), s.taken, s.skipped, s.missed),
    ...(late > 0 ? [t.late(late)] : []),
    "",
    t.byMedicine,
  ];
  const perMed = adherenceByMedication(meds, inPeriod, now).filter((m) => m.due > 0);
  const byMedicine = perMed.map((m) => t.medicine(m.name, m.rate!, m.taken, m.due));

  const notTaken = inPeriod
    .filter((d) => ["missed", "skipped"].includes(viewStatus(d, now)))
    .sort((a, b) => a.time.getTime() - b.time.getTime())
    .map((d) => `- ${day(d.time)} ${time(d.time)} ${names.get(d.medicationId) ?? t.unknown} (${t.status[d.status === "skipped" ? "skipped" : "missed"]})`);
  if (perMed.length === 0) return [...lines, t.noDoses, ...notTaken, "", t.disclaimer].join("\n");
  return [...lines, ...byMedicine, "", t.notTaken, ...(notTaken.length > 0 ? notTaken : [t.none]), "", t.disclaimer].join("\n");
}
