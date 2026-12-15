// Puts a reminder plan in the notification centre of the device (RF-03). The centre is a port.
import type { Lang } from "../i18n/texts.ts";
import type { Reminder } from "../domain/reminders.ts";

/** granted: reminders will sound. approximate: Android may delay them. denied / unavailable: the user must be told. */
export type ReminderAccess = "granted" | "approximate" | "denied" | "unavailable" | "unknown";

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

  const drain = async (): Promise<boolean> => {
    let ok = true;
    try {
      while (next) {
        const plan: Reminder[] = next;
        next = null;
        await center.cancelAll();
        for (const r of plan) {
          if (next) break;
          await center.schedule(r);
        }
      }
    } catch {
      ok = false;
      next = null;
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
