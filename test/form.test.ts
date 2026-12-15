import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_FORM, formatTime, normalizeTime, parseMedicationForm, toNumber } from "../src/domain/form.ts";

test("TC-46 a valid form becomes a Medication with clean values", () => {
  const r = parseMedicationForm({ ...EMPTY_FORM, name: "  Metformin ", doseUnit: "" }, "m9");
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.medication.name, "Metformin");
    assert.equal(r.medication.doseUnit, "tablet");
    assert.equal(r.medication.everyHours, 8);
    assert.equal(r.medication.id, "m9");
  }
});

test("TC-47 a decimal comma is accepted (0,5 ml)", () => {
  assert.equal(toNumber("0,5"), 0.5);
  const r = parseMedicationForm({ ...EMPTY_FORM, name: "Syrup", doseAmount: "0,5", doseUnit: "ml" }, "m2");
  assert.ok(r.ok);
});

test("TC-48 an empty number field is reported as an error", () => {
  const r = parseMedicationForm({ ...EMPTY_FORM, name: "Aspirin", everyHours: "" }, "m3");
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.errors, ["Frequency must be between 1 and 24 hours"]);
});

test("TC-49 a short time like 8:5 is normalized to 08:05 and shown back the same way", () => {
  assert.equal(normalizeTime("8:5"), "08:05");
  assert.equal(formatTime(new Date(2026, 0, 1, 8, 5)), "08:05");
});

test("TC-50 an invalid form returns the errors and no medication", () => {
  const r = parseMedicationForm({ ...EMPTY_FORM, name: "X", firstDoseTime: "noon" }, "m4");
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errors.length, 2);
});
