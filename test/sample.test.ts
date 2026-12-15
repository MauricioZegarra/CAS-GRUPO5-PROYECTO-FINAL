// Sample data used for demonstrations
import { test } from "node:test";
import assert from "node:assert/strict";
import { assessRisk } from "../src/ai/risk.ts";
import { buildSampleData, isSample } from "../src/data/sampleData.ts";
import { validateMedication } from "../src/domain/medication.ts";
import { summarize } from "../src/domain/tracking.ts";
import { checkInteractions } from "../src/knowledge/interactions.ts";

const now = new Date(2026, 10, 17, 12, 0);

test("TC-79 sample data has 4 valid medicines with taken, skipped and missed history", () => {
  const { medications, doses } = buildSampleData(now);
  assert.equal(medications.length, 4);
  for (const m of medications) assert.deepEqual(validateMedication(m), []);
  const s = summarize(doses, now);
  assert.ok(s.taken > 40 && s.skipped > 2 && s.missed > 5 && s.pending > 50, JSON.stringify(s));
});

test("TC-80 sample medicines are recognised, and own medicines are not", () => {
  const { medications } = buildSampleData(now);
  assert.ok(medications.every(isSample));
  assert.equal(isSample({ ...medications[0], id: "med-1" }), false);
});

test("TC-112 the sample shows every function: risk estimate, stock and a label that mentions another medicine", () => {
  const { medications, doses } = buildSampleData(now);
  const risk = assessRisk(doses, now);
  const night = doses.filter((d) => d.time.getHours() === 22 && risk.doses.has(d.id));
  assert.ok(risk.ready && night.some((d) => risk.doses.get(d.id)!.high), "a night dose stands out");
  assert.ok(medications.some((m) => m.stock !== undefined));
  assert.ok(checkInteractions(medications).findings.some((f) => f.kind === "label"));
});
