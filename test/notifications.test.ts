// Delivery of the reminders to the device (RF-03, RNF-02), with a fake notification centre
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
import type { Reminder } from "../src/domain/reminders.ts";
import { texts } from "../src/i18n/texts.ts";
import type { ExpoNotifications } from "../src/notifications/expoCenter.ts";
import { createExpoCenter } from "../src/notifications/expoCenter.ts";
import type { NotificationCenter } from "../src/notifications/scheduler.ts";
import { createReminderScheduler, needsAttention } from "../src/notifications/scheduler.ts";
import { createWebCenter } from "../src/notifications/webCenter.ts";

const reminder = (id: string, date = new Date(1000), kind: Reminder["kind"] = "dose"): Reminder => ({ id, kind, date, doseIds: [`${id}-d`], title: `T ${id}`, body: `B ${id}` });
const pause = () => new Promise((r) => setTimeout(r, 1));

/** Slow centre, as a real phone: every call takes time, so overlapping calls would interleave. */
function slowCenter() {
  const kept: string[] = [];
  let cancels = 0;
  const center: NotificationCenter = {
    budget: 7,
    access: async () => "granted",
    async cancelAll() { await pause(); cancels++; kept.length = 0; },
    async schedule(r) { await pause(); kept.push(r.id); },
  };
  return { center, kept, cancels: () => cancels };
}

test("TC-158 quick changes never leave duplicated or old reminders: the last plan wins (DEF-15)", async () => {
  const { center, kept } = slowCenter();
  const s = createReminderScheduler(center);
  const plan = (n: number) => Array.from({ length: 5 }, (_, i) => reminder(`p${n}-${i}`));
  const results = await Promise.all([s.replace(plan(1)), s.replace(plan(2)), s.replace(plan(3))]);
  assert.deepEqual(kept, ["p3-0", "p3-1", "p3-2", "p3-3", "p3-4"]);
  assert.deepEqual(results, [true, true, true]);
});

test("TC-159 a change that arrives in the middle of a plan stops it and starts the new one", async () => {
  const { center, kept, cancels } = slowCenter();
  const s = createReminderScheduler(center);
  const first = s.replace(Array.from({ length: 50 }, (_, i) => reminder(`a${i}`)));
  while (kept.length < 3) await pause();
  const second = s.replace([reminder("b")]);
  await Promise.all([first, second]);
  assert.deepEqual(kept, ["b"]);
  assert.equal(cancels(), 2);
});

test("TC-160 two plans one after the other are both delivered", async () => {
  const { center, kept } = slowCenter();
  const s = createReminderScheduler(center);
  await s.replace([reminder("a")]);
  await s.replace([reminder("b")]);
  assert.deepEqual(kept, ["b"]);
  assert.equal(s.budget, 7);
});

test("TC-161 a device that refuses a reminder is reported, and the next plan is tried again", async () => {
  const { center, kept } = slowCenter();
  let refuse = true;
  const s = createReminderScheduler({ ...center, schedule: async (r) => { if (refuse) throw new Error("denied"); await center.schedule(r); } });
  assert.equal(await s.replace([reminder("a")]), false);
  refuse = false;
  assert.equal(await s.replace([reminder("b")]), true);
  assert.deepEqual(kept, ["b"]);
});

test("TC-162 an error while asking for permission means that reminders are not available", async () => {
  const { center } = slowCenter();
  assert.equal(await createReminderScheduler(center).access("es", true), "granted");
  assert.equal(await createReminderScheduler({ ...center, access: async () => { throw new Error("x"); } }).access("es", true), "unavailable");
});

// ---- Phone ----
interface Permissions { granted: boolean; canAskAgain: boolean; afterAsking?: boolean; exact: boolean; exactAfterAsking?: boolean | "error" }
function fakeExpo(p: Permissions) {
  const calls: string[] = [];
  const scheduled: unknown[] = [];
  const channels: unknown[] = [];
  const api = {
    setNotificationHandler: () => undefined,
    setNotificationChannelAsync: async (id: string, options: object) => { calls.push("channel"); channels.push({ id, ...options }); return null; },
    getPermissionsAsync: async () => ({ granted: p.granted, canAskAgain: p.canAskAgain }),
    requestPermissionsAsync: async () => { calls.push("ask"); return { granted: p.afterAsking ?? false, canAskAgain: false }; },
    getExactAlarmPermissionsAsync: async () => ({ granted: p.exact }),
    requestExactAlarmPermissionsAsync: async () => {
      calls.push("askExact");
      if (p.exactAfterAsking === "error") throw new Error("not declared");
      return { granted: p.exactAfterAsking ?? false };
    },
    cancelAllScheduledNotificationsAsync: async () => { calls.push("cancel"); },
    scheduleNotificationAsync: async (request: unknown) => { scheduled.push(request); return "id"; },
  };
  return { api: api as unknown as ExpoNotifications, calls, scheduled, channels };
}

test("TC-163 Android: exact reminders need the alarm permission, and without it the app says so (DEF-17)", async () => {
  const cases: [Permissions, boolean, string, string[]][] = [
    [{ granted: true, canAskAgain: true, exact: true }, true, "granted", ["channel"]],
    [{ granted: true, canAskAgain: true, exact: false }, false, "approximate", ["channel"]],
    [{ granted: true, canAskAgain: true, exact: false, exactAfterAsking: true }, true, "granted", ["channel", "askExact"]],
    [{ granted: true, canAskAgain: true, exact: false, exactAfterAsking: "error" }, true, "approximate", ["channel", "askExact"]],
    [{ granted: false, canAskAgain: true, exact: true }, false, "unknown", ["channel"]],
    [{ granted: false, canAskAgain: false, exact: true }, false, "denied", ["channel"]],
    [{ granted: false, canAskAgain: true, exact: true, afterAsking: true }, true, "granted", ["channel", "ask"]],
    [{ granted: false, canAskAgain: true, exact: true, afterAsking: false }, true, "denied", ["channel", "ask"]],
  ];
  for (const [permissions, ask, expected, calls] of cases) {
    const phone = fakeExpo(permissions);
    assert.equal(await createExpoCenter(phone.api, "android", 240).access("es", ask), expected, JSON.stringify(permissions));
    assert.deepEqual(phone.calls, calls);
  }
});

test("TC-164 iOS: there is no channel and no alarm permission", async () => {
  const phone = fakeExpo({ granted: true, canAskAgain: true, exact: false });
  assert.equal(await createExpoCenter(phone.api, "ios", 60).access("en", true), "granted");
  assert.deepEqual(phone.calls, []);
});

test("TC-165 each reminder reaches the phone with its time, its texts and the delivery of an alarm clock (DEF-17)", async () => {
  const phone = fakeExpo({ granted: true, canAskAgain: true, exact: true });
  const center = createExpoCenter(phone.api, "android", 240);
  await center.access("es", false);
  await center.cancelAll();
  await center.schedule(reminder("a", new Date(5000)));
  assert.deepEqual(phone.channels, [{ id: "doses", name: "Recordatorios de medicinas", importance: 7, sound: "reminder.wav" }]);
  assert.deepEqual(phone.scheduled, [{
    identifier: "a", content: { title: "T a", body: "B a", sound: "reminder.wav", data: { kind: "dose", doseIds: ["a-d"] } },
    trigger: { type: "date", date: new Date(5000), channelId: "doses", delivery: "alarmClock" },
  }]);
  assert.deepEqual([phone.calls, center.budget], [["channel", "cancel"], 240]);
});

// ---- Browser ----
function fakeBrowser(permission: NotificationPermission, afterAsking: NotificationPermission = permission) {
  const timers = new Map<number, { run: () => void; wait: number }>();
  const shown: unknown[] = [];
  let next = 1;
  const host = {
    setTimeout: (run: () => void, wait: number) => { timers.set(next, { run, wait }); return next++; },
    clearTimeout: (id: number) => { timers.delete(id); },
    Notification: { permission, requestPermission: async () => (host.Notification.permission = afterAsking) },
    navigator: { serviceWorker: { ready: Promise.resolve({ showNotification: async (title: string, options: object) => { shown.push({ title, ...options }); } }) } },
  };
  return { host: host as unknown as Parameters<typeof createWebCenter>[0], raw: host, timers, shown };
}

test("TC-166 browser: the permission is asked only when the user wants, and once", async () => {
  assert.equal(await createWebCenter(fakeBrowser("default", "granted").host).access("es", false), "unknown");
  assert.equal(await createWebCenter(fakeBrowser("default", "granted").host).access("es", true), "granted");
  assert.equal(await createWebCenter(fakeBrowser("default", "denied").host).access("es", true), "denied");
  assert.equal(await createWebCenter(fakeBrowser("denied", "granted").host).access("es", true), "denied");
  const { raw } = fakeBrowser("granted");
  assert.equal(await createWebCenter({ ...raw, Notification: undefined } as never).access("es", true), "unavailable");
  assert.equal(await createWebCenter({ ...raw, navigator: {} } as never).access("es", true), "unavailable");
});

test("TC-167 browser: a reminder of the next 24 hours is shown at its time; later ones wait for the next plan", async () => {
  const b = fakeBrowser("granted");
  const now = 1_000_000, day = 24 * 3_600_000;
  let rings = 0;
  const center = createWebCenter(b.host, () => now, () => { rings++; });
  await center.schedule(reminder("soon", new Date(now + 5000)));
  await center.schedule(reminder("limit", new Date(now + day)));
  await center.schedule(reminder("later", new Date(now + day + 1)));
  await center.schedule(reminder("renew", new Date(now + 10), "renew"));
  await center.schedule(reminder("past", new Date(now - 10)));
  assert.deepEqual([...b.timers.values()].map((t) => t.wait), [5000, day, 0]);
  [...b.timers.values()][0].run();
  await pause();
  assert.equal(rings, 1);
  assert.deepEqual(b.shown, [{ title: "T soon", body: "B soon", tag: "soon", icon: "/icon-192.png", requireInteraction: true }]);
});

test("TC-168 browser: a new plan removes the timers of the old one, and without permission nothing is shown", async () => {
  const b = fakeBrowser("granted");
  const center = createWebCenter(b.host, () => 0);
  await center.schedule(reminder("a"));
  const [old] = [...b.timers.values()];
  await center.cancelAll();
  assert.equal(b.timers.size, 0);
  b.raw.Notification.permission = "denied";
  old.run();
  await pause();
  assert.deepEqual(b.shown, []);
  assert.equal(center.budget, 60);
});

test("TC-336 Today says it when the reminders will not ring or can ring late", () => {
  assert.deepEqual((["granted", "approximate", "denied", "unknown", "unavailable"] as const).map(needsAttention), [false, true, true, true, false]);
  for (const lang of ["es", "en"] as const) assert.match(texts(lang).access.approximate, lang === "es" ? /una hora/ : /one hour/, "the delay that Android allows, measured in the emulator");
});

test("TC-337 the Android package has a white icon for the reminders and asks for what they need", async () => {
  const { expo } = JSON.parse(fs.readFileSync("app.json", "utf8")) as { expo: { android: { permissions: string[] }; plugins: (string | [string, Record<string, unknown>])[] } };
  for (const p of ["SCHEDULE_EXACT_ALARM", "RECORD_AUDIO", "CAMERA"]) assert.ok(expo.android.permissions.some((x) => x.endsWith(p)), p);
  const [, options] = expo.plugins.find((p): p is [string, Record<string, unknown>] => Array.isArray(p) && p[0] === "expo-notifications")!;
  // Android paints every point that is not transparent: with the icon of the app, the bar shows a white spot
  const { data, info } = await sharp(options.icon as string).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = Array.from({ length: info.width * info.height }, (_, i) => data[i * 4 + 3]);
  const painted = alpha.filter((a) => a > 128).length / alpha.length;
  assert.ok(painted > 0.1 && painted < 0.6, `painted ${painted}`);
  assert.ok(alpha.every((a, i) => a === 0 || (data[i * 4] > 250 && data[i * 4 + 1] > 250 && data[i * 4 + 2] > 250)), "only white");
});
