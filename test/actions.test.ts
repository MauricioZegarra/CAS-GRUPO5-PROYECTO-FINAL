// Postpone (RF-06) and undo (RF-07) of a dose
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, canSnooze, logDose, MAX_SNOOZES, SNOOZE_MIN, snoozeDose, undoLog } from "../src/domain/scheduler.ts";
import { snoozeDoseById, undoDoseById, viewStatus } from "../src/domain/tracking.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = {
  id: "m1", name: "Amoxicillin", doseAmount: 1, doseUnit: "capsule",
  firstDoseTime: "08:00", everyHours: 8, durationDays: 7,
};
const start = new Date(2026, 10, 16);
const at = (h: number, m = 0) => new Date(2026, 10, 16, h, m);

test("TC-57 a dose postponed before its time moves 10 minutes after the dose time", () => {
  const dose = buildSchedule(med, start)[0];
  const later = snoozeDose(dose, at(7, 50));
  assert.equal(later.time.getTime(), at(8, SNOOZE_MIN).getTime());
  assert.equal(later.snoozes, 1);
  assert.equal(later.status, "pending");
});

test("TC-58 a late dose is postponed from now, never into the past", () => {
  const dose = buildSchedule(med, start)[0];
  const later = snoozeDose(dose, at(8, 30));
  assert.equal(later.time.getTime(), at(8, 40).getTime());
});

test("TC-59 a dose can be postponed 3 times and not a 4th time (boundary)", () => {
  let dose = buildSchedule(med, start)[0];
  for (let i = 0; i < MAX_SNOOZES; i++) dose = snoozeDose(dose, at(8));
  assert.equal(dose.snoozes, 3);
  assert.equal(canSnooze(dose), false);
  assert.throws(() => snoozeDose(dose, at(8)), /at most 3 times/);
});

test("TC-60 a logged dose cannot be postponed", () => {
  const dose = logDose(buildSchedule(med, start)[0], "taken");
  assert.equal(canSnooze(dose), false);
  assert.throws(() => snoozeDose(dose, at(8)), /Only a pending dose/);
});

test("TC-61 a postponed dose is not missed while its new grace time runs", () => {
  const dose = snoozeDose(buildSchedule(med, start)[0], at(8, 55)); // new time 09:05
  assert.equal(viewStatus(dose, at(10, 0)), "pending");
  assert.equal(viewStatus(dose, at(10, 6)), "missed");
});

test("TC-62 data saved by v0.2 without a postpone count is read as 0", () => {
  const { snoozes, ...old } = buildSchedule(med, start)[0];
  assert.equal(snoozes, 0);
  assert.equal(canSnooze(old), true);
  assert.equal(snoozeDose(old, at(8)).snoozes, 1);
});

test("TC-63 undo returns a taken dose to pending", () => {
  const dose = logDose(buildSchedule(med, start)[0], "taken");
  assert.equal(undoLog(dose).status, "pending");
});

test("TC-64 undo of a pending dose is rejected", () => {
  assert.throws(() => undoLog(buildSchedule(med, start)[0]), /not logged/);
});

test("TC-65 a dose can be logged again after undo", () => {
  const dose = undoLog(logDose(buildSchedule(med, start)[0], "skipped"));
  assert.equal(logDose(dose, "taken").status, "taken");
});

test("TC-66 undo and postpone by id change only the chosen dose", () => {
  const doses = buildSchedule(med, start);
  const logged = doses.map((d, i) => (i === 1 ? logDose(d, "taken") : d));
  const undone = undoDoseById(logged, doses[1].id);
  assert.equal(undone[1].status, "pending");
  assert.equal(logged[1].status, "taken", "input list is not modified");
  const snoozed = snoozeDoseById(doses, doses[2].id, at(7));
  assert.equal(snoozed[2].snoozes, 1);
  assert.equal(snoozed[3], doses[3]);
  assert.throws(() => undoDoseById(doses, "nope"), /does not exist/);
});
