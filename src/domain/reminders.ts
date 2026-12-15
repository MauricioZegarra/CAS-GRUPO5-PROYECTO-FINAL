// MediFácil - Which reminders the phone schedules (RF-03, RNF-02)
import type { Lang } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";
import type { Medication } from "./medication.ts";
import type { Dose } from "./scheduler.ts";

/** iOS keeps up to 64 scheduled notifications, so only the next 40 are scheduled; the list is rebuilt after every change. */
export const MAX_SCHEDULED = 40;

export interface Reminder {
  doseId: string;
  date: Date;
  title: string;
  body: string;
}

/**
 * Reminders for the next pending doses, in time order. Each reminder fires exactly at the
 * dose time (RNF-02); a postponed dose uses its new time. Doses of removed medicines are left out.
 */
export function upcomingReminders(meds: Medication[], doses: Dose[], now: Date, max = MAX_SCHEDULED, lang: Lang = "en"): Reminder[] {
  const title = texts(lang).reminder.title;
  const byId = new Map(meds.map((m) => [m.id, m]));
  return doses
    .filter((d) => d.status === "pending" && d.time.getTime() > now.getTime() && byId.has(d.medicationId))
    .sort((a, b) => a.time.getTime() - b.time.getTime())
    .slice(0, max)
    .map((d) => {
      const med = byId.get(d.medicationId)!;
      return { doseId: d.id, date: d.time, title, body: `${med.name} • ${med.doseAmount} ${med.doseUnit}` };
    });
}
