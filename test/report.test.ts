// Report for the doctor (RF-08)
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import { buildDoctorReport } from "../src/domain/report.ts";
import type { Medication } from "../src/domain/medication.ts";

const amox: Medication = { id: "a", name: "Amoxicillin", doseAmount: 1, doseUnit: "capsule", firstDoseTime: "08:00", everyHours: 8, durationDays: 7 };
const start = new Date(2026, 10, 16);
const now = new Date(2026, 10, 17, 12, 0);

test("TC-73 the report shows the period and the overall adherence", () => {
  const [d1, d2, d3, d4] = buildSchedule(amox, start); // 16/11 08:00, 16:00, 17/11 00:00, 08:00
  const text = buildDoctorReport([amox], [logDose(d1, "taken"), logDose(d2, "taken"), logDose(d3, "skipped"), d4], now);
  assert.match(text, /Period: 10\/11\/2026 to 17\/11\/2026 \(7 days\)/);
  assert.match(text, /Overall adherence: 50% \(taken 2, skipped 1, missed 1\)/);
});

test("TC-74 the report lists each medicine with taken and due doses", () => {
  const [d1, d2, d3, d4] = buildSchedule(amox, start);
  const text = buildDoctorReport([amox], [logDose(d1, "taken"), logDose(d2, "taken"), logDose(d3, "skipped"), d4], now);
  assert.match(text, /- Amoxicillin: 50% \(2 of 4 doses\)/);
});

test("TC-75 the report lists each dose not taken with date, time and reason", () => {
  const [d1, d2, d3, d4] = buildSchedule(amox, start);
  const text = buildDoctorReport([amox], [logDose(d1, "taken"), logDose(d2, "taken"), logDose(d3, "skipped"), d4], now);
  assert.match(text, /- 17\/11\/2026 00:00 Amoxicillin \(skipped\)/);
  assert.match(text, /- 17\/11\/2026 08:00 Amoxicillin \(missed\)/);
});

test("TC-76 with every dose taken the report says so", () => {
  const doses = buildSchedule(amox, start).map((d) => (d.time <= now ? logDose(d, "taken") : d));
  assert.match(buildDoctorReport([amox], doses, now), /- None\. Every due dose was taken\./);
});

test("TC-77 future doses and doses older than 7 days are left out", () => {
  const old = buildSchedule({ ...amox, id: "o", name: "Old" }, new Date(2026, 10, 1)).map((d) => logDose(d, "skipped"));
  const text = buildDoctorReport([amox], [...old, ...buildSchedule(amox, new Date(2026, 10, 20))], now);
  assert.match(text, /No doses were due in this period/);
  assert.doesNotMatch(text, /Old/);
});

test("TC-78 the report carries the health disclaimer", () => {
  assert.match(buildDoctorReport([], [], now), /does not diagnose or prescribe/);
});

test("TC-113 the report marks sample data, so it is never read as a real patient (DEF-13)", () => {
  assert.match(buildDoctorReport([amox], [], now, 7, "en", true), /^SAMPLE DATA - NOT A REAL PATIENT\n/);
  assert.doesNotMatch(buildDoctorReport([amox], [], now), /SAMPLE/);
});

test("TC-114 the report says how many doses were logged from memory (DEF-12)", () => {
  const [d1, d2] = buildSchedule(amox, start);
  const onTime = logDose(d1, "taken", new Date(d1.time.getTime() + 3_600_000));
  const late = logDose(d2, "taken", new Date(d2.time.getTime() + 3_600_001));
  assert.match(buildDoctorReport([amox], [onTime, late], now), /Logged from memory, more than 1 hour later: 1/);
  assert.doesNotMatch(buildDoctorReport([amox], [onTime], now), /from memory/);
});

test("TC-115 without due doses the report says so instead of 0 % (DEF-10)", () => {
  assert.match(buildDoctorReport([amox], [], now), /Overall adherence: no doses were due/);
});

test("TC-82 a dose whose medicine was removed is reported as unknown medicine", () => {
  const [d1] = buildSchedule(amox, start);
  assert.match(buildDoctorReport([], [logDose(d1, "skipped")], now), /08:00 Unknown medicine \(skipped\)/);
});
