import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { dosesForDay, logDoseById, nextDose, summarize, viewStatus } from "../src/domain/tracking.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = {
  id: "m1", name: "Losartan", doseAmount: 1, doseUnit: "tablet",
  firstDoseTime: "08:00", everyHours: 8, durationDays: 2,
};
const start = new Date(2026, 10, 10);
// 6 doses: day 10 at 08:00 and 16:00 | day 11 at 00:00, 08:00, 16:00 | day 12 at 00:00
const doses = buildSchedule(med, start);
const at = (h: number, m = 0, day = 10) => new Date(2026, 10, day, h, m);

// ---- viewStatus: pending becomes missed after the grace time (60 min) ----
test("TC-34 a dose before its time is pending", () => {
  assert.equal(viewStatus(doses[0], at(7, 30)), "pending");
});

test("TC-35 a dose 30 minutes late is still pending", () => {
  assert.equal(viewStatus(doses[0], at(8, 30)), "pending");
});

test("TC-36 a dose 61 minutes late is missed", () => {
  assert.equal(viewStatus(doses[0], at(9, 1)), "missed");
});

test("TC-37 exactly 60 minutes late is the last pending moment (boundary)", () => {
  assert.equal(viewStatus(doses[0], at(9, 0)), "pending");
});

test("TC-38 a taken dose stays taken after the grace time", () => {
  assert.equal(viewStatus(logDose(doses[0], "taken"), at(20)), "taken");
});

test("TC-39 a custom grace of 0 minutes marks the dose missed 1 minute later", () => {
  assert.equal(viewStatus(doses[0], at(8, 1), 0), "missed");
});

// ---- nextDose ----
test("TC-40 next dose is the earliest one the user can still take", () => {
  const list: Dose[] = [logDose(doses[0], "taken"), ...doses.slice(1)];
  assert.equal(nextDose(list, at(9))?.id, "m1-1");
});

test("TC-41 there is no next dose when every dose is logged", () => {
  assert.equal(nextDose(doses.map((d) => logDose(d, "taken")), at(9)), undefined);
});

// ---- dosesForDay and summarize ----
test("TC-42 doses of one day are filtered and sorted by time", () => {
  const day = dosesForDay([...doses].reverse(), start);
  assert.deepEqual(day.map((d) => d.id), ["m1-0", "m1-1"]);
});

test("TC-43 summary counts taken, skipped, missed and pending doses", () => {
  const list = [logDose(doses[0], "taken"), logDose(doses[1], "skipped"), ...doses.slice(2)];
  // On day 11 at 10:00: the 00:00 and 08:00 doses are missed; 16:00 and day 12 00:00 are pending
  assert.deepEqual(summarize(list, at(10, 0, 11)), { taken: 1, skipped: 1, missed: 2, pending: 2 });
});

// ---- logDoseById ----
test("TC-44 logging by id changes only that dose and returns a new list", () => {
  const updated = logDoseById(doses, "m1-1", "taken");
  assert.equal(updated[1].status, "taken");
  assert.equal(updated.filter((d) => d.status === "taken").length, 1);
  assert.equal(doses[1].status, "pending");
});

test("TC-45 logging an unknown id is rejected", () => {
  assert.throws(() => logDoseById(doses, "nope", "taken"), /does not exist/);
});
