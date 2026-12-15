// MediFácil - Which reminders the phone schedules (RF-03, RNF-02)
import type { Lang } from "../i18n/texts.ts";
import { formatAmount, texts } from "../i18n/texts.ts";
import type { Medication } from "./medication.ts";
import type { Dose } from "./scheduler.ts";
import { MINUTE_MS } from "./scheduler.ts";

/**
 * Notifications the system keeps per app. iOS discards everything after 64, so the plan stays below it;
 * Android accepts up to 500 alarms.
 */
export const REMINDER_BUDGET = { ios: 60, android: 240 } as const;
/** Minutes after a dose for the second reminder of a dose with a high risk of being missed (RF-13). */
export const FOLLOW_UP_MIN = 20;

export type ReminderKind = "dose" | "followUp" | "renew" | "other";

export interface Reminder {
  id: string;
  kind: ReminderKind;
  doseIds: string[];
  date: Date;
  title: string;
  body: string;
}

export interface ReminderOptions {
  max?: number;
  lang?: Lang;
  /** Doses that get a second reminder. */
  followUp?: ReadonlySet<string>;
  /** Appointments and own reminders of the diary, already written in the language of the person. */
  others?: { id: string; at: number; title: string; body: string }[];
}

/** Future pending doses of existing medicines, grouped by the minute they are due. */
function groupByMinute(meds: Map<string, Medication>, doses: Dose[], now: Date): { at: number; doses: Dose[] }[] {
  const groups = new Map<number, Dose[]>();
  for (const d of doses) {
    if (d.status !== "pending" || d.time.getTime() <= now.getTime() || !meds.has(d.medicationId)) continue;
    const at = d.time.getTime();
    groups.set(at, [...(groups.get(at) ?? []), d]);
  }
  return [...groups].map(([at, list]) => ({ at, doses: list }));
}

/**
 * The reminders to schedule, in time order. Medicines due at the same time share one reminder, a dose with a
 * high risk gets a second one, and when the treatment is longer than the system limit the last reminder asks
 * the user to open the app, so the reminders never stop in silence (DEF-14).
 */
export function planReminders(meds: Medication[], doses: Dose[], now: Date, options: ReminderOptions = {}): Reminder[] {
  const { max = REMINDER_BUDGET.ios, lang = "en", followUp = new Set<string>(), others = [] } = options;
  const t = texts(lang).reminder;
  const byId = new Map(meds.map((m) => [m.id, m]));
  const describe = (list: Dose[]) => list.map((d) => {
    const med = byId.get(d.medicationId)!;
    return `${med.name}, ${formatAmount(med.doseAmount, med.doseUnit, lang)}`;
  }).join("\n");

  const plan: Reminder[] = others.filter((o) => o.at > now.getTime())
    .map((o) => ({ id: o.id, kind: "other", doseIds: [], date: new Date(o.at), title: o.title, body: o.body }));
  for (const g of groupByMinute(byId, doses, now)) {
    const title = g.doses.length === 1 ? t.title : t.titleMany(g.doses.length);
    plan.push({ id: `dose-${g.at}`, kind: "dose", doseIds: g.doses.map((d) => d.id), date: new Date(g.at), title, body: describe(g.doses) });
    const risky = g.doses.filter((d) => followUp.has(d.id));
    if (risky.length > 0) {
      plan.push({ id: `follow-${g.at}`, kind: "followUp", doseIds: risky.map((d) => d.id),
        date: new Date(g.at + FOLLOW_UP_MIN * MINUTE_MS), title: t.followUp, body: describe(risky) });
    }
  }
  plan.sort((a, b) => a.date.getTime() - b.date.getTime());
  if (plan.length <= max) return plan;

  const kept = plan.slice(0, max - 1);
  const last = kept[kept.length - 1];
  return [...kept, { id: "renew", kind: "renew", doseIds: [], date: new Date(last.date.getTime() + MINUTE_MS), title: t.renew, body: t.renewBody }];
}
