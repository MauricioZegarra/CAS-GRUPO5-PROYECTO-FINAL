import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { adherenceAt } from "../src/domain/tracking.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = {
  id: "m1", name: "Amoxicillin", doseAmount: 1, doseUnit: "capsule",
  firstDoseTime: "08:00", everyHours: 8, durationDays: 7,
};
const start = new Date(2026, 10, 10);
/** Adherence before any of the pending doses is due. */
const rate = (doses: Dose[]) => adherenceAt(doses, start);

test("TC-06 every 8 hours for 7 days creates 21 reminders", () => {
  assert.equal(buildSchedule(med, start).length, 21);
});

test("TC-07 first reminder uses the registered time", () => {
  const first = buildSchedule(med, start)[0].time;
  assert.equal(first.getHours(), 8);
  assert.equal(first.getMinutes(), 0);
});

test("TC-08 invalid medication does not create a schedule", () => {
  assert.throws(() => buildSchedule({ ...med, everyHours: 0 }, start));
});

test("TC-09 a logged dose cannot be logged again", () => {
  const dose = logDose(buildSchedule(med, start)[0], "taken");
  assert.equal(dose.status, "taken");
  assert.throws(() => logDose(dose, "skipped"));
});

test("TC-10 a dose that is not due yet does not count, and without due doses there is no adherence (DEF-10)", () => {
  const [a, b, c, d] = buildSchedule(med, start);
  const doses = [logDose(a, "taken"), logDose(b, "taken"), logDose(c, "skipped"), d];
  assert.equal(rate(doses), 67);
  assert.equal(rate([d]), null);
});

// ---- Schedule size for different frequencies ----
test("TC-21 every 24 hours for 1 day creates 1 reminder", () => {
  assert.equal(buildSchedule({ ...med, everyHours: 24, durationDays: 1 }, start).length, 1);
});

test("TC-22 every hour for 1 day creates 24 reminders", () => {
  assert.equal(buildSchedule({ ...med, everyHours: 1, durationDays: 1 }, start).length, 24);
});

test("TC-23 every 12 hours for 365 days creates 730 reminders", () => {
  assert.equal(buildSchedule({ ...med, everyHours: 12, durationDays: 365 }, start).length, 730);
});

test("TC-24 every 5 hours for 1 day creates 5 reminders (0, 5, 10, 15, 20 h)", () => {
  assert.equal(buildSchedule({ ...med, everyHours: 5, durationDays: 1 }, start).length, 5);
});

// ---- Schedule content ----
test("TC-25 every reminder has a unique id", () => {
  const doses = buildSchedule(med, start);
  assert.equal(new Set(doses.map((d) => d.id)).size, doses.length);
  assert.equal(doses[0].id, "m1-0");
});

test("TC-26 every new reminder starts as pending", () => {
  assert.ok(buildSchedule(med, start).every((d) => d.status === "pending"));
});

test("TC-27 reminders are spaced by the same interval", () => {
  const doses = buildSchedule(med, start);
  for (let i = 1; i < doses.length; i++) {
    assert.equal(doses[i].time.getTime() - doses[i - 1].time.getTime(), 8 * 60 * 60 * 1000);
  }
});

test("TC-28 a medicine registered in the afternoon starts with the next dose, not with a missed one (DEF-10)", () => {
  const first = buildSchedule(med, new Date(2026, 10, 10, 15, 30))[0].time;
  assert.equal(first.getHours(), 16);
  assert.equal(first.getDate(), 10);
});

test("TC-29 a schedule that starts at 22:00 continues the next day at 06:00", () => {
  const second = buildSchedule({ ...med, firstDoseTime: "22:00" }, start)[1].time;
  assert.equal(second.getHours(), 6);
  assert.equal(second.getDate(), 11);
});

// ---- Dose log and adherence ----
test("TC-30 logging a dose returns a new object and keeps the original", () => {
  const original = buildSchedule(med, start)[0];
  const skipped = logDose(original, "skipped");
  assert.equal(skipped.status, "skipped");
  assert.equal(original.status, "pending");
});

test("TC-31 adherence is 100% when every logged dose was taken", () => {
  const [a, b] = buildSchedule(med, start);
  assert.equal(rate([logDose(a, "taken"), logDose(b, "taken")]), 100);
});

test("TC-32 adherence is 0% when every logged dose was skipped", () => {
  const [a, b] = buildSchedule(med, start);
  assert.equal(rate([logDose(a, "skipped"), logDose(b, "skipped")]), 0);
});

test("TC-33 adherence is rounded to a whole number (1 of 3 = 33%)", () => {
  const [a, b, c] = buildSchedule(med, start);
  assert.equal(rate([logDose(a, "taken"), logDose(b, "skipped"), logDose(c, "skipped")]), 33);
});
