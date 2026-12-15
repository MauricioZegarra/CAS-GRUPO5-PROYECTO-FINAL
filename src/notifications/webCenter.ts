// Adapter from the NotificationCenter port to the Notification API of the browser.
import type { Reminder } from "../domain/reminders.ts";
import type { NotificationCenter, ReminderAccess } from "./scheduler.ts";

/** Timers longer than a day are pointless: the plan is rebuilt each time the app opens. */
const HORIZON_MS = 24 * 60 * 60 * 1000;

type Host = Pick<typeof globalThis, "setTimeout" | "clearTimeout"> & {
  Notification?: Pick<typeof Notification, "permission" | "requestPermission">;
  navigator?: { serviceWorker?: { ready: Promise<{ showNotification(title: string, options?: NotificationOptions): Promise<void> }> } };
};

const ACCESS: Record<NotificationPermission, ReminderAccess> = { granted: "granted", denied: "denied", default: "unknown" };

export function createWebCenter(host: Host, now: () => number = Date.now, ring: () => void = () => {}): NotificationCenter {
  let timers: ReturnType<typeof setTimeout>[] = [];
  const supported = () => host.Notification !== undefined && host.navigator?.serviceWorker !== undefined;
  const show = async (r: Reminder) => {
    if (!supported() || host.Notification!.permission !== "granted") return;
    ring();
    const worker = await host.navigator!.serviceWorker!.ready;
    await worker.showNotification(r.title, { body: r.body, tag: r.id, icon: "/icon-192.png", requireInteraction: true });
  };
  return {
    budget: 60,
    async access(_lang, ask) {
      if (!supported()) return "unavailable";
      const api = host.Notification!;
      return ACCESS[ask && api.permission === "default" ? await api.requestPermission() : api.permission];
    },
    async cancelAll() {
      timers.forEach((t) => host.clearTimeout(t));
      timers = [];
    },
    async schedule(r) {
      const wait = r.date.getTime() - now();
      if (wait > HORIZON_MS || r.kind === "renew") return;
      timers.push(host.setTimeout(() => void show(r), Math.max(0, wait)));
    },
  };
}
