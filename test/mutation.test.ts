// Cases added after mutation testing: each one detects an injected defect that the first 99 tests let pass (DEF-09).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Medication } from "../src/domain/medication.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { DAY_MS } from "../src/domain/scheduler.ts";
import { MAX_SCHEDULED, upcomingReminders } from "../src/domain/reminders.ts";
import { buildDoctorReport } from "../src/domain/report.ts";
import { logDoseById, nextDose, viewStatus } from "../src/domain/tracking.ts";

const med: Medication = { id: "a", name: "Losartan", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 30 };
const now = new Date(2026, 10, 16, 12, 0);
const dose = (id: string, time: Date, status: Dose["status"] = "pending"): Dose => ({ id, medicationId: "a", time, status });
const later = (min: number) => new Date(now.getTime() + min * 60_000);

test("TC-100 at most 40 reminders are scheduled (iOS keeps 64)", () => {
  assert.equal(MAX_SCHEDULED, 40);
});

test("TC-101 a dose due at this very moment is not scheduled again", () => {
  assert.deepEqual(upcomingReminders([med], [dose("d", now)], now), []);
});

test("TC-102 reminders are in time order even when the doses are not", () => {
  const list = upcomingReminders([med], [dose("c", later(30)), dose("a", later(10)), dose("b", later(20))], now);
  assert.deepEqual(list.map((r) => r.doseId), ["a", "b", "c"]);
});

test("TC-103 the next dose is the earliest one even when the doses are not in order", () => {
  assert.equal(nextDose([dose("c", later(30)), dose("a", later(10)), dose("b", later(20))], now)!.id, "a");
});

test("TC-104 the report includes a dose taken exactly at each end of the period", () => {
  const first = dose("f", new Date(now.getTime() - 7 * DAY_MS), "taken");
  const last = dose("l", now, "taken");
  assert.match(buildDoctorReport([med], [first, last], now), /taken 2, skipped 0, missed 0/);
});

test("TC-105 the report leaves out a dose 1 ms before the period and 1 ms after now", () => {
  const before = dose("b", new Date(now.getTime() - 7 * DAY_MS - 1), "taken");
  const after = dose("a", new Date(now.getTime() + 1), "taken");
  assert.match(buildDoctorReport([med], [before, after], now), /taken 0, skipped 0, missed 0/);
});

test("TC-106 a medicine with exactly one due dose appears in the report", () => {
  assert.match(buildDoctorReport([med], [dose("d", later(-120), "taken")], now), /- Losartan: 100% \(1 of 1 doses\)/);
});

test("TC-107 the doses not taken are listed from the oldest to the newest", () => {
  const text = buildDoctorReport([med], [dose("n", new Date(2026, 10, 15, 8), "skipped"), dose("o", new Date(2026, 10, 12, 8), "skipped")], now);
  assert.ok(text.indexOf("12/11/2026 08:00") < text.indexOf("15/11/2026 08:00"));
  assert.ok(text.indexOf("12/11/2026 08:00") > 0);
});

test("TC-108 the grace time ends exactly 60 minutes after the dose", () => {
  const d = dose("d", now);
  assert.equal(viewStatus(d, new Date(now.getTime() + 3_600_000)), "pending");
  assert.equal(viewStatus(d, new Date(now.getTime() + 3_600_001)), "missed");
});

test("TC-109 the first dose of the list can also be logged by its id", () => {
  assert.equal(logDoseById([dose("first", now), dose("second", later(60))], "first", "taken")[0].status, "taken");
});
