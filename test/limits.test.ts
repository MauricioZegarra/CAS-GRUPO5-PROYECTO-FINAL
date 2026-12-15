// Boundary values of the input limits (RF-01, DEF-04, DEF-05)
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, validateMedication } from "../src/domain/medication.ts";
import type { Medication } from "../src/domain/medication.ts";

const med: Medication = {
  id: "m1", name: "Losartan", doseAmount: 1, doseUnit: "tablet",
  firstDoseTime: "07:00", everyHours: 24, durationDays: 30,
};

test("TC-51 a name of exactly 60 characters is valid (upper boundary)", () => {
  assert.deepEqual(validateMedication({ ...med, name: "A".repeat(LIMITS.nameMax) }), []);
});

test("TC-52 a name of 61 characters is rejected", () => {
  assert.deepEqual(validateMedication({ ...med, name: "A".repeat(61) }), ["Name must have at most 60 characters"]);
});

test("TC-53 a dose of exactly 1000 is valid (upper boundary)", () => {
  assert.deepEqual(validateMedication({ ...med, doseAmount: 1000 }), []);
});

test("TC-54 a dose over 1000 is rejected", () => {
  assert.deepEqual(validateMedication({ ...med, doseAmount: 1000.5 }), ["Dose amount must be 1000 or less"]);
});

test("TC-55 a unit longer than 20 characters is rejected", () => {
  assert.deepEqual(validateMedication({ ...med, doseUnit: "u".repeat(21) }), ["Unit must have at most 20 characters"]);
  assert.deepEqual(validateMedication({ ...med, doseUnit: "u".repeat(20) }), []);
});

test("TC-56 spaces around the name do not count for its length", () => {
  assert.deepEqual(validateMedication({ ...med, name: `  ${"B".repeat(60)}  ` }), []);
});
