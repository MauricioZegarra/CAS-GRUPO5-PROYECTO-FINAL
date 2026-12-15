import { test } from "node:test";
import assert from "node:assert/strict";
import { validateMedication } from "../src/domain/medication.ts";
import type { Medication } from "../src/domain/medication.ts";

const valid: Medication = {
  id: "m1", name: "Paracetamol", doseAmount: 1, doseUnit: "tablet",
  firstDoseTime: "08:00", everyHours: 8, durationDays: 5,
};

test("TC-01 valid medication has no errors", () => {
  assert.deepEqual(validateMedication(valid), []);
});

test("TC-02 empty name is rejected", () => {
  assert.ok(validateMedication({ ...valid, name: " " }).includes("Name must have at least 2 characters"));
});

test("TC-03 wrong time format is rejected", () => {
  assert.equal(validateMedication({ ...valid, firstDoseTime: "25:00" }).length, 1);
});

// Boundary value analysis for frequency: 0 | 1 | 24 | 25
test("TC-04 frequency boundaries", () => {
  assert.equal(validateMedication({ ...valid, everyHours: 0 }).length, 1);
  assert.equal(validateMedication({ ...valid, everyHours: 1 }).length, 0);
  assert.equal(validateMedication({ ...valid, everyHours: 24 }).length, 0);
  assert.equal(validateMedication({ ...valid, everyHours: 25 }).length, 1);
});

test("TC-05 dose amount and duration limits", () => {
  assert.equal(validateMedication({ ...valid, doseAmount: 0 }).length, 1);
  assert.equal(validateMedication({ ...valid, durationDays: 0 }).length, 1);
  assert.equal(validateMedication({ ...valid, durationDays: 366 }).length, 1);
});

// ---- Name: boundary values (min 2 characters after trim) ----
test("TC-11 a one-character name is rejected", () => {
  assert.equal(validateMedication({ ...valid, name: "A" }).length, 1);
});

test("TC-12 a two-character name is accepted", () => {
  assert.deepEqual(validateMedication({ ...valid, name: "B6" }), []);
});

// ---- First dose time: valid and invalid partitions ----
test("TC-13 midnight 00:00 is a valid time", () => {
  assert.deepEqual(validateMedication({ ...valid, firstDoseTime: "00:00" }), []);
});

test("TC-14 23:59 is a valid time", () => {
  assert.deepEqual(validateMedication({ ...valid, firstDoseTime: "23:59" }), []);
});

test("TC-15 24:00 is rejected", () => {
  assert.ok(validateMedication({ ...valid, firstDoseTime: "24:00" }).includes("First dose time must use HH:mm"));
});

test("TC-16 a one-digit hour like 8:00 is rejected by the model", () => {
  assert.equal(validateMedication({ ...valid, firstDoseTime: "8:00" }).length, 1);
});

test("TC-17 minute 60 is rejected", () => {
  assert.equal(validateMedication({ ...valid, firstDoseTime: "08:60" }).length, 1);
});

// ---- Duration and frequency ----
test("TC-18 duration boundaries 1 and 365 days are accepted", () => {
  assert.deepEqual(validateMedication({ ...valid, durationDays: 1 }), []);
  assert.deepEqual(validateMedication({ ...valid, durationDays: 365 }), []);
});

test("TC-19 a decimal frequency like 1.5 hours is rejected", () => {
  assert.ok(validateMedication({ ...valid, everyHours: 1.5 }).includes("Frequency must be between 1 and 24 hours"));
});

test("TC-20 every wrong field is reported at the same time", () => {
  const errors = validateMedication({ ...valid, name: "", doseAmount: -1, firstDoseTime: "x", everyHours: 0, durationDays: 0 });
  assert.equal(errors.length, 5);
});
