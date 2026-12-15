// What makes the app personal: colour of each medicine (RF-21), greeting, plant and sounds (RF-22)
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyJournal } from "../src/domain/journal.ts";
import { EMPTY_FORM, formOf, parseMedicationForm } from "../src/domain/form.ts";
import type { Medication } from "../src/domain/medication.ts";
import { COLORS, freeColor, validateMedication } from "../src/domain/medication.ts";
import { defaultPreferences, NAME_MAX, parsePreferences } from "../src/domain/preferences.ts";
import { partOfDay } from "../src/domain/tracking.ts";
import { buildBackup, readBackup } from "../src/interop/backup.ts";
import { formOfUnit, PLANT_STEPS, plantStep } from "../src/ui/art/things.ts";
import { palettes, tintOf } from "../src/ui/theme.ts";

const med = (color?: number): Medication => ({
  id: `m${color}`, name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 30, ...(color === undefined ? {} : { color }),
});

test("TC-243 colour boundaries: none, first and last are valid; below, above and fractions are not", () => {
  for (const ok of [undefined, 0, COLORS - 1]) assert.deepEqual(validateMedication(med(ok)), [], String(ok));
  for (const bad of [-1, COLORS, 0.5, NaN]) assert.deepEqual(validateMedication(med(bad)), ["Choose one of the colours of the list"], String(bad));
});

test("TC-244 a new medicine gets the first free colour; with all taken, the least used one", () => {
  assert.equal(freeColor([]), 0);
  assert.equal(freeColor([med(0), med(2)]), 1);
  assert.equal(freeColor([med(undefined)]), 1, "a medicine without colour is drawn with the first one");
  const all = Array.from({ length: COLORS }, (_, i) => med(i));
  assert.equal(freeColor(all), 0);
  assert.equal(freeColor([...all, med(0), med(1)]), 2);
});

test("TC-245 the colour goes through the form and the backup, and stays absent when it was never chosen", () => {
  for (const original of [med(3), med(0), med(undefined)]) {
    assert.deepEqual(parseMedicationForm(formOf(original), original.id), { ok: true, medication: original });
    const copy = readBackup(buildBackup({ medications: [original], doses: [], journal: emptyJournal() }, new Date(0)));
    assert.deepEqual(copy?.medications, [original]);
  }
  const typed = parseMedicationForm({ ...EMPTY_FORM, name: "Zinc" }, "z");
  assert.equal(typed.ok && "color" in typed.medication, false);
});

test("TC-246 parts of the day change at 5:00, 12:00 and 19:00", () => {
  const at = (h: number, m = 0) => partOfDay(new Date(2026, 10, 10, h, m));
  assert.deepEqual([at(0), at(4, 59), at(5), at(11, 59), at(12), at(18, 59), at(19), at(23, 59)],
    ["night", "night", "morning", "morning", "afternoon", "afternoon", "night", "night"]);
});

test("TC-247 the plant grows exactly at its days and never goes past the last drawing", () => {
  PLANT_STEPS.forEach((days, step) => {
    assert.equal(plantStep(days), step);
    if (days > 0) assert.equal(plantStep(days - 1), step - 1);
  });
  assert.equal(plantStep(400), PLANT_STEPS.length - 1);
});

test("TC-248 the drawing follows the unit in both languages; an unknown unit is a tablet", () => {
  const pairs: [string, string][] = [["tableta", "tablet"], ["tablets", "tablet"], ["cápsula", "capsule"], ["capsules", "capsule"], ["ml", "syrup"], ["gotas", "drops"], ["drops", "drops"],
    ["inhalación", "inhaler"], ["puff", "inhaler"], ["sobre", "sachet"], ["sachet", "sachet"], ["", "tablet"], ["unidad", "tablet"]];
  for (const [unit, form] of pairs) assert.equal(formOfUnit(unit), form, unit);
});

test("TC-249 each medicine colour is different, in both modes, and a wrong number never breaks the screen", () => {
  for (const theme of ["light", "dark"] as const) {
    assert.ok(palettes[theme]);
    const tints = Array.from({ length: COLORS }, (_, i) => tintOf(i, theme));
    assert.equal(new Set(tints.map((t) => t.main)).size, COLORS);
    assert.equal(new Set(tints.map((t) => t.soft)).size, COLORS);
  }
  assert.deepEqual(tintOf(undefined, "light"), tintOf(0, "light"));
  assert.deepEqual(tintOf(COLORS, "light"), tintOf(0, "light"));
});

test("TC-250 name and sounds are optional: sounds on, no name, and a long or damaged name never breaks the greeting", () => {
  const base = defaultPreferences("es-PE");
  assert.deepEqual([base.name, base.sounds], ["", true]);
  assert.equal(parsePreferences(JSON.stringify({ name: "Rosa", sounds: false }), "es").name, "Rosa");
  assert.equal(parsePreferences(JSON.stringify({ sounds: false }), "es").sounds, false);
  assert.equal(parsePreferences(JSON.stringify({ name: "x".repeat(99) }), "es").name.length, NAME_MAX);
  assert.equal(parsePreferences(JSON.stringify({ name: { a: 1 }, sounds: "no" }), "es").name, "");
});
