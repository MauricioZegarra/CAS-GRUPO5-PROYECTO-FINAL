// Browser preview: phone notifications are not available, so these are no-ops.
import type { Lang } from "./i18n/texts.ts";
import type { Medication } from "./domain/medication.ts";
import type { Dose } from "./domain/scheduler.ts";

export async function setupNotifications(_lang: Lang): Promise<boolean> {
  return false;
}

export async function rescheduleReminders(_meds: Medication[], _doses: Dose[], _now: Date, _lang: Lang): Promise<void> {}
