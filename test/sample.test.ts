// Sample data used for demos and E2E preparation
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSampleData, SAMPLE_MEDICINES } from "../src/data/sampleData.ts";
import { validateMedication } from "../src/domain/medication.ts";

const now = new Date(2026, 10, 17, 12, 0);

test("TC-79 sample data has 6 valid medicines with taken, skipped and missed history", () => {
  const { medications, doses } = buildSampleData(now);
  assert.equal(medications.length, SAMPLE_MEDICINES.length);
  for (const m of medications) assert.deepEqual(validateMedication(m), []);
  const statuses = new Set(doses.filter((d) => d.time < now).map((d) => d.status));
  assert.ok(statuses.has("taken") && statuses.has("skipped") && statuses.has("pending"));
});

test("TC-80 loading samples twice adds no copies", () => {
  const first = buildSampleData(now);
  const second = buildSampleData(now, first.medications.map((m) => m.name));
  assert.equal(second.medications.length, 0);
  assert.equal(second.doses.length, 0);
});
