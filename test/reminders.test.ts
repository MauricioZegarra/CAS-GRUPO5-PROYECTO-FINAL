// Reminders scheduled on the phone (RF-03, RNF-02)
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose, snoozeDose } from "../src/domain/scheduler.ts";
import { MAX_SCHEDULED, upcomingReminders } from "../src/domain/reminders.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = { id: "p", name: "Paracetamol", doseAmount: 5, doseUnit: "ml", firstDoseTime: "10:00", everyHours: 6, durationDays: 30 };
const start = new Date(2026, 10, 16);
const at = (h: number, m = 0) => new Date(2026, 10, 16, h, m);

test("TC-83 only future pending doses get a reminder, earliest first, at most 40", () => {
  const doses = buildSchedule(med, start); // 120 doses
  doses[1] = logDose(doses[1], "taken");   // 16:00 taken
  const list = upcomingReminders([med], doses, at(11));
  assert.equal(list.length, MAX_SCHEDULED);
  assert.equal(list[0].date.getHours(), 22);
  assert.ok(list.every((r, i) => i === 0 || r.date > list[i - 1].date));
});

test("TC-84 each reminder fires exactly at the dose time with name and dose (RNF-02)", () => {
  const doses = buildSchedule(med, start);
  const list = upcomingReminders([med], doses, at(9));
  const byId = new Map(doses.map((d) => [d.id, d]));
  const maxDeviation = Math.max(...list.map((r) => Math.abs(r.date.getTime() - byId.get(r.doseId)!.time.getTime())));
  assert.equal(maxDeviation, 0);
  assert.equal(list[0].title, "Time for your medicine");
  assert.equal(list[0].body, "Paracetamol • 5 ml");
});

test("TC-85 a postponed dose is reminded at its new time", () => {
  const doses = buildSchedule(med, start);
  doses[0] = snoozeDose(doses[0], at(9, 55));
  assert.equal(upcomingReminders([med], doses, at(9, 56))[0].date.getTime(), at(10, 10).getTime());
});

test("TC-86 doses of a removed medicine get no reminder", () => {
  assert.deepEqual(upcomingReminders([], buildSchedule(med, start), at(9)), []);
});
