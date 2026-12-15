// Puts a reminder plan in the notification centre of the device (RF-03). The centre is a port.
import type { Lang } from "../i18n/texts.ts";
import type { Reminder } from "../domain/reminders.ts";

/** granted: reminders will sound. approximate: Android may delay them. denied / unavailable: the user must be told. */
export type ReminderAccess = "granted" | "approximate" | "denied" | "unavailable" | "unknown";

/** The person must do something so that the reminders ring on time. Without exact alarms Android can wait up to one hour. */
export const needsAttention = (access: ReminderAccess): boolean => access === "unknown" || access === "denied" || access === "approximate";

export interface NotificationCenter {
  /** Reminders the system keeps for this app. */
  readonly budget: number;
  /** With `ask`, the system permission dialog can be shown. */
  access(lang: Lang, ask: boolean): Promise<ReminderAccess>;
  cancelAll(): Promise<void>;
  schedule(reminder: Reminder): Promise<void>;
}

export interface ReminderScheduler {
  readonly budget: number;
  access(lang: Lang, ask: boolean): Promise<ReminderAccess>;
  /** Replaces every scheduled reminder. Resolves to false when the device refused them. */
  replace(plan: Reminder[]): Promise<boolean>;
}

/**
 * Only one replacement runs at a time and the newest plan always wins. Without this, two quick changes
 * interleave their calls and leave duplicates, or a reminder of a dose already taken (DEF-15).
 */
export function createReminderScheduler(center: NotificationCenter): ReminderScheduler {
  let next: Reminder[] | null = null;
  let running: Promise<boolean> | null = null;

  const superseded = () => next !== null;
  const drain = async (): Promise<boolean> => {
    let ok = true;
    while (next) {
      const plan: Reminder[] = next;
      next = null;
      try {
        await center.cancelAll();
        // A newer plan may arrive during any of these calls, and then the rest of this one is of no use.
        for (let i = 0; i < plan.length && !superseded(); i++) await center.schedule(plan[i]);
        ok = true;
      } catch {
        ok = false; // a newer plan that arrived meanwhile is still tried
      }
    }
    running = null;
    return ok;
  };

  return {
    budget: center.budget,
    access: async (lang, ask) => {
      try { return await center.access(lang, ask); } catch { return "unavailable"; }
    },
    replace(plan) {
      next = plan;
      running ??= drain();
      return running;
    },
  };
}
