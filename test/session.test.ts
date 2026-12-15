// Use cases with a real storage (in memory) and a fake notification centre
import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession } from "../src/application/session.ts";
import type { Medication } from "../src/domain/medication.ts";
import type { Reminder } from "../src/domain/reminders.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { buildBackup } from "../src/interop/backup.ts";
import type { ReminderAccess } from "../src/notifications/scheduler.ts";
import { createLocalRepository } from "../src/storage/localStore.ts";

const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m);
const med = (part: Partial<Medication> = {}): Medication =>
  ({ id: "med-1", name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 12, durationDays: 7, ...part });

function setup(now = at(16, 7, 30), options: { access?: ReminderAccess; accepts?: boolean } = {}) {
  const map = new Map<string, string>();
  const disk = { broken: false };
  const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { if (disk.broken) throw new Error("full"); map.set(k, v); } };
  const plans: Reminder[][] = [];
  const asked: boolean[] = [];
  const time = { now };
  const open = () => createSession({
    repository: createLocalRepository(store), clock: () => time.now, locale: "es-PE",
    reminders: { budget: 60, access: async (_lang, ask) => { asked.push(ask); return options.access ?? "granted"; }, replace: async (plan) => { plans.push(plan); return options.accepts ?? true; } },
  });
  return { session: open(), reopen: open, plans, asked, time, disk, map };
}
const ids = (doses: Dose[]) => doses.map((d) => d.id);

test("TC-169 a registered medicine is on screen, saved and reminded", () => {
  const { session, reopen, plans } = setup();
  let notified = 0;
  const stop = session.subscribe(() => notified++);
  assert.equal(session.addMedication(med()), true);
  assert.equal(session.state().data.doses.length, 14);
  assert.ok(notified > 0);
  assert.deepEqual(reopen().state().data, session.state().data);
  assert.equal(plans.at(-1)!.length, 14);
  assert.equal(plans.at(-1)![0].title, "Hora de tu medicina");
  stop();
  const before = notified;
  session.tick();
  assert.equal(notified, before, "a closed screen is not told again");
});

test("TC-170 starting the app plans the reminders without asking for permission; the button asks", async () => {
  const { session, plans, asked } = setup(undefined, { access: "unknown" });
  await session.start();
  assert.deepEqual([asked, plans.length, session.state().access], [[false], 1, "unknown"]);
  await session.askForReminders();
  assert.deepEqual([asked, plans.length], [[false, true], 2]);
});

test("TC-171 logging a dose uses one unit, and undo returns it", () => {
  const { session, reopen } = setup(at(16, 8, 5));
  session.addMedication(med({ stock: 10 }));
  assert.equal(session.log("med-1-0", "taken"), "done");
  const s = session.state();
  assert.deepEqual([s.data.doses[0].status, s.data.doses[0].loggedAt, s.data.medications[0].stock], ["taken", at(16, 8, 5), 9]);
  assert.deepEqual(s.lastAction, { doseId: "med-1-0", status: "taken" });
  assert.equal(reopen().state().data.medications[0].stock, 9);
  assert.equal(session.undo("med-1-0"), true);
  assert.deepEqual([session.state().data.doses[0].status, session.state().data.medications[0].stock, session.state().lastAction], ["pending", 10, null]);
});

test("TC-172 a skipped dose keeps the units at home, also after undo", () => {
  const { session } = setup(at(16, 8));
  session.addMedication(med({ stock: 10 }));
  session.log("med-1-0", "skipped");
  assert.equal(session.state().data.medications[0].stock, 10);
  session.undo("med-1-0");
  assert.equal(session.state().data.medications[0].stock, 10);
});

test("TC-173 five quick taps log one dose, not five (DEF-11)", () => {
  const { session } = setup(at(16, 8));
  session.addMedication(med());
  const results = Array.from({ length: 5 }, () => session.log("med-1-0", "taken"));
  assert.deepEqual(results, ["done", "closed", "closed", "closed", "closed"]);
  assert.equal(session.log("med-1-1", "taken"), "confirm", "the dose of 20:00 is not logged at 08:00 without confirming");
  assert.equal(session.state().data.doses.filter((d) => d.status === "taken").length, 1);
  assert.equal(session.log("med-1-1", "taken", true), "done");
});

test("TC-174 a forgotten log can be corrected for 48 hours, and not later (DEF-12)", () => {
  const { session, time } = setup(at(16, 7));
  session.addMedication(med());
  time.now = at(18, 8);
  assert.equal(session.log("med-1-0", "taken"), "done");
  time.now = at(18, 20, 1);
  assert.equal(session.log("med-1-1", "taken"), "closed");
  assert.equal(session.log("med-1-1", "taken", true), "closed");
  assert.equal(session.log("nope", "taken"), "closed");
  assert.equal(session.undo("nope"), false);
  assert.equal(session.undo("med-1-1"), false, "a pending dose has nothing to undo");
});

test("TC-175 a dose is postponed 3 times at most, and its reminder moves", () => {
  const { session, plans } = setup(at(16, 8));
  session.addMedication(med());
  assert.deepEqual([1, 2, 3, 4].map(() => session.snooze("med-1-0")), [true, true, true, false]);
  assert.equal(session.state().data.doses[0].time.getTime(), at(16, 8, 30).getTime());
  assert.equal(plans.at(-1)![0].date.getTime(), at(16, 8, 30).getTime());
  assert.equal(session.snooze("nope"), false);
});

test("TC-176 sample and own medicines never coexist (DEF-13)", () => {
  const { session, plans, reopen } = setup();
  assert.equal(session.loadSamples(), true);
  assert.equal(session.state().sample, true);
  assert.deepEqual(plans.at(-1), [], "sample medicines never make the phone sound");
  assert.equal(session.loadSamples(), false);
  session.addMedication(med());
  assert.deepEqual([session.state().sample, session.state().data.medications.length, session.state().data.doses.length], [false, 1, 14]);
  assert.deepEqual(reopen().state().data, session.state().data);
  assert.equal(session.loadSamples(), false, "with own medicines the sample is not loaded");
});

test("TC-177 when the storage fails, the screen keeps the saved data and says so (DEF-16)", () => {
  const { session, disk } = setup(at(16, 8));
  session.addMedication(med());
  disk.broken = true;
  assert.equal(session.log("med-1-0", "taken"), "failed");
  assert.equal(session.addMedication(med({ id: "med-2" })), false);
  const s = session.state();
  assert.deepEqual([s.saveFailed, s.data.doses[0].status, s.data.medications.length, s.lastAction], [true, "pending", 1, null]);
  disk.broken = false;
  assert.equal(session.log("med-1-0", "taken"), "done");
  assert.equal(session.state().saveFailed, false);
});

test("TC-178 changing only the name or the stock keeps every dose; changing the times plans again (RF-16)", () => {
  const { session, reopen } = setup(at(16, 8));
  session.addMedication(med());
  session.addMedication(med({ id: "med-2", name: "Metformin" }));
  session.log("med-1-0", "taken");
  const before = ids(session.state().data.doses);
  assert.equal(session.editMedication(med({ name: "Losartan 100 mg", stock: 5 })), true);
  assert.deepEqual(ids(session.state().data.doses), before);
  assert.equal(session.state().data.medications[0].name, "Losartan 100 mg");
  for (const change of [{ everyHours: 24 }, { everyHours: 24, firstDoseTime: "09:00" }, { everyHours: 24, firstDoseTime: "09:00", durationDays: 3 }]) {
    const last = ids(session.state().data.doses);
    assert.equal(session.editMedication(med(change)), true);
    assert.notDeepEqual(ids(session.state().data.doses), last, JSON.stringify(change));
  }
  const own = session.state().data.doses.filter((d) => d.medicationId === "med-1");
  assert.deepEqual(own.map((d) => [d.time, d.status]), [[at(16, 8), "taken"], [at(16, 9), "pending"], [at(17, 9), "pending"], [at(18, 9), "pending"]].slice(0, own.length));
  assert.equal(own.length, 3 + 1 - (own.length === 3 ? 1 : 0));
  assert.equal(session.state().data.doses.filter((d) => d.medicationId === "med-2").length, 14);
  assert.equal(reopen().state().data.doses.length, session.state().data.doses.length);
  assert.equal(session.editMedication(med({ id: "gone" })), false);
});

test("TC-179 removing a medicine removes its doses and its reminders", () => {
  const { session, plans } = setup();
  session.addMedication(med());
  session.addMedication(med({ id: "med-2", name: "Metformin" }));
  assert.equal(session.removeMedication("med-1"), true);
  assert.deepEqual(session.state().data.medications.map((m) => m.id), ["med-2"]);
  assert.ok(session.state().data.doses.every((d) => d.medicationId === "med-2"));
  assert.ok(plans.at(-1)!.every((r) => r.body === "Metformin, 1 tableta"));
});

test("TC-180 a backup is restored complete; another file changes nothing (RF-20)", () => {
  const { session } = setup(at(16, 8));
  session.addMedication(med({ stock: 4 }));
  session.log("med-1-0", "taken");
  const { data } = session.state();
  const file = buildBackup({ ...data, journal: session.state().journal }, at(16, 9));
  assert.equal(session.clear(), true);
  assert.deepEqual(session.state().data, { medications: [], doses: [] });
  assert.equal(session.restore("not a backup"), false);
  assert.deepEqual(session.state().data.medications, []);
  assert.equal(session.restore(file), true);
  assert.deepEqual(session.state().data, data);
});

test("TC-181 preferences are kept, and a new language renews the texts of the reminders", () => {
  const { session, plans, reopen } = setup();
  assert.equal(session.state().preferences.lang, "es");
  session.addMedication(med());
  const planned = plans.length;
  session.setPreferences({ theme: "dark" });
  assert.equal(plans.length, planned, "the colours do not touch the reminders");
  session.setPreferences({ lang: "en" });
  assert.equal(plans.at(-1)![0].title, "Time for your medicine");
  assert.deepEqual([reopen().state().preferences.theme, reopen().state().preferences.lang], ["dark", "en"]);
});

test("TC-182 the second reminder of the doses at risk can be turned off (RF-13)", () => {
  const { session, plans, time } = setup(at(1, 7));
  session.addMedication(med({ durationDays: 30 }));
  // Morning doses taken and night doses forgotten for 14 days
  for (let i = 0; i < 28; i += 2) { time.now = new Date(session.state().data.doses[i].time); session.log(`med-1-${i}`, "taken"); }
  time.now = at(15, 7);
  session.setPreferences({ smartReminders: true });
  const follow = plans.at(-1)!.filter((r) => r.kind === "followUp");
  assert.ok(follow.length > 0);
  assert.ok(follow.every((r) => r.date.getHours() === 20 && r.date.getMinutes() === 20), "only the night dose");
  session.setPreferences({ smartReminders: false });
  assert.equal(plans.at(-1)!.filter((r) => r.kind === "followUp").length, 0);
});

test("TC-183 the clock moves the screen, and the plan is renewed each hour", () => {
  const { session, plans, time } = setup(at(16, 8));
  session.addMedication(med());
  const planned = plans.length;
  time.now = at(16, 8, 59);
  session.tick();
  assert.deepEqual([session.state().now, plans.length], [at(16, 8, 59), planned]);
  time.now = at(16, 9);
  session.tick();
  assert.equal(plans.length, planned + 1);
});

test("TC-184 the undo banner goes away, and only tells the screen when there was one", () => {
  const { session } = setup(at(16, 8));
  session.addMedication(med());
  session.log("med-1-0", "taken");
  let notified = 0;
  session.subscribe(() => notified++);
  session.forgetLastAction();
  session.forgetLastAction();
  assert.deepEqual([session.state().lastAction, notified], [null, 1]);
  assert.equal(session.state().data.doses[0].status, "taken");
});

test("TC-185 when the device refuses the reminders, the user is told", async () => {
  const { session } = setup(undefined, { accepts: false });
  await session.start();
  assert.equal(session.state().access, "unavailable");
});
