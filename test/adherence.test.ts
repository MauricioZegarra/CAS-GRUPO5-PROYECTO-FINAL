// Adherence with missed doses (RF-05, DEF-01) and per medicine
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { adherenceAt, adherenceByMedication } from "../src/domain/tracking.ts";
import type { Medication } from "../src/domain/medication.ts";

const amox: Medication = { id: "a", name: "Amoxicillin", doseAmount: 1, doseUnit: "capsule", firstDoseTime: "08:00", everyHours: 8, durationDays: 7 };
const losa: Medication = { id: "l", name: "Losartan", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "07:00", everyHours: 24, durationDays: 30 };
const start = new Date(2026, 10, 16);
const at = (h: number, m = 0) => new Date(2026, 10, 16, h, m);

test("TC-67 a missed dose lowers adherence (WHO definition)", () => {
  const [d1, d2, d3] = buildSchedule(amox, start); // 08:00, 16:00, 00:00
  const doses: Dose[] = [logDose(d1, "taken"), d2, d3];
  // at 17:30 the 16:00 dose is missed: 1 taken of 2 due
  assert.equal(adherenceAt(doses, at(17, 30)), 50);
});

test("TC-68 doses not yet due do not change adherence", () => {
  const [d1, d2] = buildSchedule(amox, start);
  assert.equal(adherenceAt([logDose(d1, "taken"), d2], at(9)), 100);
});

test("TC-69 there is no adherence when no dose was due yet (DEF-10)", () => {
  assert.equal(adherenceAt(buildSchedule(amox, start), at(7)), null);
  assert.equal(adherenceAt([], at(7)), null);
});

test("TC-70 skipped and missed doses both count as not taken", () => {
  const [d1, d2, d3] = buildSchedule(amox, start);
  const doses = [logDose(d1, "taken"), logDose(d2, "skipped"), d3];
  assert.equal(adherenceAt(doses, new Date(2026, 10, 17, 2)), 33);
});

test("TC-71 adherence per medicine lists the lowest rate first", () => {
  const a = buildSchedule(amox, start).map((d, i) => (i === 0 ? logDose(d, "skipped") : d));
  const l = buildSchedule(losa, start).map((d, i) => (i === 0 ? logDose(d, "taken") : d));
  const list = adherenceByMedication([losa, amox], [...a, ...l], at(10));
  assert.deepEqual(list.map((m) => [m.name, m.rate, m.taken, m.due]), [["Amoxicillin", 0, 0, 1], ["Losartan", 100, 1, 1]]);
});

test("TC-72 a medicine with no due doses has no rate and due 0", () => {
  const list = adherenceByMedication([amox], buildSchedule(amox, start), at(7));
  assert.deepEqual(list.map((m) => [m.rate, m.due]), [[null, 0]]);
});

test("TC-81 medicines with the same rate are listed by name", () => {
  const list = adherenceByMedication([losa, amox], [], at(10));
  assert.deepEqual(list.map((m) => m.name), ["Amoxicillin", "Losartan"]);
});

test("TC-87 a medicine with no due dose is listed after medicines with a rate", () => {
  const l = buildSchedule(losa, start).map((d, i) => (i === 0 ? logDose(d, "taken") : d));
  const list = adherenceByMedication([amox, losa], [...buildSchedule({ ...amox, firstDoseTime: "20:00" }, start), ...l], at(10));
  assert.deepEqual(list.map((m) => [m.name, m.due]), [["Losartan", 1], ["Amoxicillin", 0]]);
});
