// Rules of v2.0 about time: first dose, edited treatments, early and late logs, clock changes, trends and stock
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { formOf, parseMedicationForm } from "../src/domain/form.ts";
import type { Medication } from "../src/domain/medication.ts";
import { validateMedication } from "../src/domain/medication.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { buildSchedule, EARLY_MIN, LATE_LOG_HOURS, logDose, logTiming, rebuildSchedule, undoLog } from "../src/domain/scheduler.ts";
import { adherenceAt, currentStreak, dailyAdherence, daysOfStock, moveStock, summarize } from "../src/domain/tracking.ts";

const med: Medication = { id: "m", name: "Losartan", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 8, durationDays: 7 };
const at = (day: number, h: number, m = 0, s = 0) => new Date(2026, 10, day, h, m, s);
const dose = (id: string, time: Date, status: Dose["status"] = "pending"): Dose => ({ id, medicationId: "m", time, status });

// ---- First dose (DEF-10) ----
test("TC-122 registering at 22:34 with the default 08:00 creates no missed dose (DEF-10)", () => {
  const doses = buildSchedule(med, at(16, 22, 34));
  assert.equal(doses[0].time.getTime(), at(17, 0).getTime());
  assert.equal(summarize(doses, at(16, 22, 34)).missed, 0);
  assert.equal(adherenceAt(doses, at(16, 22, 34)), null);
});

test("TC-123 the dose of this moment is still offered up to 60 minutes late (boundary)", () => {
  assert.equal(buildSchedule(med, at(16, 9, 0))[0].time.getTime(), at(16, 8).getTime());
  assert.equal(buildSchedule(med, at(16, 9, 0, 1))[0].time.getTime(), at(16, 16).getTime());
});

test("TC-124 property: a new treatment never starts with a missed dose, and keeps its rhythm and its length", () => {
  fc.assert(fc.property(
    fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }), fc.integer({ min: 1, max: 24 }), fc.integer({ min: 1, max: 30 }), fc.integer({ min: 0, max: 1439 }),
    (hh, mm, everyHours, durationDays, minute) => {
      const now = at(16, 0, minute);
      const m = { ...med, everyHours, durationDays, firstDoseTime: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}` };
      const doses = buildSchedule(m, now);
      assert.equal(summarize(doses, now).missed, 0);
      assert.equal(doses.length, Math.ceil((durationDays * 24) / everyHours));
      assert.equal(doses[0].time.getMinutes(), mm);
      assert.ok(doses[0].time.getTime() - now.getTime() <= Math.max(everyHours, 24) * 3_600_000);
      assert.equal((doses[0].time.getTime() - at(16, hh, mm).getTime()) % (everyHours * 3_600_000), 0);
    }));
});

test("TC-125 the dose of 08:00 stays at 08:00 after the clock changes to winter time", () => {
  const zone = process.env.TZ;
  process.env.TZ = "America/New_York"; // clocks go back on 1 Nov 2026
  try {
    const doses = buildSchedule({ ...med, everyHours: 24, durationDays: 4 }, new Date(2026, 9, 30, 7));
    assert.deepEqual(doses.map((d) => [d.time.getDate(), d.time.getHours()]), [[30, 8], [31, 8], [1, 8], [2, 8]]);
  } finally {
    if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  }
});

// ---- Early and late logs (DEF-11, DEF-12) ----
test("TC-126 a log is early, on time, late or closed, with exact limits (DEF-11, DEF-12)", () => {
  const d = dose("d", at(16, 12));
  assert.deepEqual([EARLY_MIN, LATE_LOG_HOURS], [60, 48]);
  assert.equal(logTiming(d, at(16, 10, 59, 59)), "early");
  assert.equal(logTiming(d, at(16, 11)), "onTime");
  assert.equal(logTiming(d, at(16, 13)), "onTime");
  assert.equal(logTiming(d, at(16, 13, 0, 1)), "late");
  assert.equal(logTiming(d, at(18, 12)), "late");
  assert.equal(logTiming(d, at(18, 12, 0, 1)), "closed");
});

test("TC-127 a log keeps its moment, and undo removes it", () => {
  const logged = logDose(dose("d", at(16, 12)), "taken", at(16, 12, 5));
  assert.equal(logged.loggedAt!.getTime(), at(16, 12, 5).getTime());
  assert.deepEqual(undoLog(logged), dose("d", at(16, 12)));
  assert.equal("loggedAt" in logDose(dose("d", at(16, 12)), "taken"), false);
});

// ---- Edited treatment (RF-16) ----
test("TC-128 editing the times keeps the history and replaces only the future doses (RF-16)", () => {
  const doses = buildSchedule({ ...med, durationDays: 2 }, at(16, 7)); // 16: 8, 16 | 17: 0, 8, 16 | 18: 0
  doses[0] = logDose(doses[0], "taken", at(16, 8));
  const edited = rebuildSchedule({ ...med, durationDays: 2, everyHours: 12, firstDoseTime: "09:00" }, doses, at(16, 18));
  assert.deepEqual(edited.map((d) => [d.time, d.status]), [
    [at(16, 8), "taken"], [at(16, 16), "pending"], [at(16, 21), "pending"], [at(17, 9), "pending"], [at(17, 21), "pending"],
  ]);
  assert.equal(new Set(edited.map((d) => d.id)).size, edited.length);
});

test("TC-129 a dose taken in advance is not asked again after editing", () => {
  const doses = buildSchedule({ ...med, everyHours: 24, durationDays: 3 }, at(16, 7));
  doses[1] = logDose(doses[1], "taken", at(16, 20)); // the one of the 17th, taken early
  const edited = rebuildSchedule({ ...med, everyHours: 24, durationDays: 3 }, doses, at(16, 21));
  assert.deepEqual(edited.map((d) => d.time.getDate()), [16, 17, 18]);
});

test("TC-130 editing a treatment without doses starts it now, and its length is respected", () => {
  const edited = rebuildSchedule({ ...med, everyHours: 24, durationDays: 2 }, [], at(16, 7));
  assert.deepEqual(edited.map((d) => d.time), [at(16, 8), at(17, 8)]);
});

test("TC-131 an edited treatment that already ended gets no new dose", () => {
  const doses = buildSchedule({ ...med, everyHours: 24, durationDays: 2 }, at(10, 7));
  assert.equal(rebuildSchedule({ ...med, everyHours: 12, durationDays: 2 }, doses, at(16, 7)).length, 2);
});

test("TC-132 the form opens with the saved values and saves them back unchanged", () => {
  for (const m of [{ ...med, stock: 12 }, { ...med, doseAmount: 0.5 }]) {
    assert.deepEqual(parseMedicationForm(formOf(m), "m"), { ok: true, medication: m });
  }
  assert.equal(formOf(med).stock, "");
});

// ---- Trends (RF-15) ----
test("TC-133 daily adherence covers the last days, oldest first, and a day without doses has no rate (RF-15)", () => {
  const doses = [dose("a", at(14, 8), "taken"), dose("b", at(14, 20), "skipped"), dose("c", at(16, 8), "taken"), dose("d", at(16, 20))];
  const days = dailyAdherence(doses, at(16, 12), 3);
  assert.deepEqual(days.map((d) => [d.day.getTime(), d.taken, d.due, d.rate]), [
    [at(14, 0).getTime(), 1, 2, 50], [at(15, 0).getTime(), 0, 0, null], [at(16, 0).getTime(), 1, 1, 100]]);
});

test("TC-134 the streak counts complete days, skips days without doses and stops at the first failure", () => {
  const now = at(16, 12);
  const full = [dose("a", at(13, 8), "taken"), dose("b", at(15, 8), "taken"), dose("c", at(16, 8), "taken")];
  assert.equal(currentStreak(full, now), 3);
  assert.equal(currentStreak([dose("x", at(14, 8), "skipped"), ...full], now), 2);
  assert.equal(currentStreak([...full, dose("y", at(16, 9), "skipped")], now), 0);
  assert.equal(currentStreak([], now), 0);
  assert.equal(currentStreak([dose("f", at(20, 8))], now), 0);
});

test("TC-135 the streak reaches the first day even when it started late at night", () => {
  assert.equal(currentStreak([dose("a", at(14, 23, 50), "taken"), dose("b", at(15, 23, 50), "taken")], at(16, 0, 5)), 2);
});

// ---- Stock (RF-17) ----
test("TC-136 days covered by the units at home (RF-17)", () => {
  assert.equal(daysOfStock({ ...med, stock: 9 }), 3);                                  // 3 a day
  assert.equal(daysOfStock({ ...med, stock: 10, everyHours: 24, doseAmount: 2 }), 5);  // 2 a day
  assert.equal(daysOfStock({ ...med, stock: 2 }), 0);
  assert.equal(daysOfStock(med), null);
});

test("TC-137 taking a dose uses units and never goes below zero", () => {
  assert.equal(moveStock({ ...med, stock: 5, doseAmount: 2 }, -1).stock, 3);
  assert.equal(moveStock({ ...med, stock: 3, doseAmount: 2 }, 1).stock, 5);
  assert.equal(moveStock({ ...med, stock: 1, doseAmount: 2 }, -1).stock, 0);
  assert.equal(moveStock(med, -1), med);
});

test("TC-138 units at home accept 0 to 10000 (boundaries)", () => {
  const check = (stock: number) => validateMedication({ ...med, stock }).length;
  assert.deepEqual([-1, 0, 10000, 10001, NaN].map(check), [1, 0, 0, 1, 1]);
  const r = parseMedicationForm({ ...formOf(med), stock: "abc" }, "m");
  assert.deepEqual(r, { ok: false, errors: ["Units at home must be between 0 and 10000"] });
});
