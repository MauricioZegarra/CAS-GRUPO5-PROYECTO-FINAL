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

  const late = inPeriod.filter((d) => d.status === "taken" && d.loggedAt && logTiming(d, d.loggedAt) === "late").length;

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
  if (perMed.length === 0) lines.push(t.noDoses);
  for (const m of perMed) lines.push(t.medicine(m.name, m.rate!, m.taken, m.due));

  const problems = inPeriod
    .filter((d) => ["missed", "skipped"].includes(viewStatus(d, now)))
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  if (perMed.length > 0) lines.push("", t.notTaken);
  if (perMed.length > 0 && problems.length === 0) lines.push(t.none);
  for (const d of problems) {
    const reason = d.status === "skipped" ? t.status.skipped : t.status.missed;
    lines.push(`- ${day(d.time)} ${time(d.time)} ${names.get(d.medicationId) ?? t.unknown} (${reason})`);
  }
  lines.push("", t.disclaimer);
  return lines.join("\n");
}
