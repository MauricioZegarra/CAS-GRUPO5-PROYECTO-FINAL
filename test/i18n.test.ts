// Languages: every text in English and Spanish (RF-09)
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAmount, LANGS, localizeUnit, texts } from "../src/i18n/texts.ts";
import { EMPTY_FORM, parseMedicationForm } from "../src/domain/form.ts";
import { validateMedication } from "../src/domain/medication.ts";
import { buildDoctorReport, REPORT_DAYS } from "../src/domain/report.ts";
import { planReminders } from "../src/domain/reminders.ts";
import { buildSchedule, logDose } from "../src/domain/scheduler.ts";
import { buildSampleData, localizeMedications } from "../src/data/sampleData.ts";

const start = new Date(2026, 10, 16);

/** Flat list "path -> text". Texts with parameters are called with sample values. */
function flatten(node: unknown, path = ""): [string, string][] {
  if (typeof node === "string") return [[path, node]];
  if (typeof node === "function") {
    const call = node as (...a: unknown[]) => string;
    // Most texts take numbers; the ones about names and dates take a text or a date.
    for (const values of [[7, 5, "08:00", 3], ["Zinc", "x", "08:00"], [start]]) { try { return [[path, call(...values)]]; } catch { /* the next kind of value */ } }
    throw new Error(`no value fits ${path}`);
  }
  return Object.entries(node as object).flatMap(([k, v]) => flatten(v, `${path}.${k}`));
}

const med = { id: "a", name: "Amoxicilina", doseAmount: 1, doseUnit: "cápsula", firstDoseTime: "08:00", everyHours: 8, durationDays: 7 };
test("TC-88 both languages have the same texts and none is empty", () => {
  const [en, es] = LANGS.map((l) => flatten(texts(l)));
  assert.deepEqual(es.map(([k]) => k), en.map(([k]) => k));
  for (const [key, text] of [...en, ...es]) assert.ok(text.trim().length > 0, key);
});

test("TC-89 no text is left untranslated, except values that are equal in both languages", () => {
  const en = new Map(flatten(texts("en")));
  const all = flatten(texts("es")).filter(([k, v]) => en.get(k) === v).map(([k]) => k), shared = all.filter((k) => /^\.(health|medi)\./.test(k)), same = all.filter((k) => !shared.includes(k));
  // Numbers, units, "No" and the colour "Coral" are the same in both languages
  assert.deepEqual(same, [".form.colors.1", ".form.fields.doseAmount.hint", ".form.fields.firstDoseTime.hint", ".form.fields.stock.hint"]);
  assert.deepEqual(shared, [".health.units.pressure", ".health.units.glucose", ".health.units.weight", ".medi.no"]);
});

test("TC-90 validation messages come in the chosen language", () => {
  const bad = { ...med, name: "", doseAmount: 0, doseUnit: "x".repeat(21), firstDoseTime: "25:00", everyHours: 0, durationDays: 0 };
  assert.equal(validateMedication(bad, "es").length, validateMedication(bad, "en").length);
  const r = parseMedicationForm({ ...EMPTY_FORM, name: "", everyHours: "25" }, "m", "es");
  assert.deepEqual(r, { ok: false, errors: ["El nombre debe tener al menos 2 caracteres", "La frecuencia debe estar entre 1 y 24 horas"] });
});

test("TC-91 the doctor report is written in Spanish with the same figures", () => {
  const now = new Date(2026, 10, 17, 12, 0);
  const [d1, d2, d3, d4] = buildSchedule(med, start);
  const doses = [logDose(d1, "taken"), logDose(d2, "taken"), logDose(d3, "skipped"), d4];
  const text = buildDoctorReport([med], doses, now, REPORT_DAYS, "es");
  assert.match(text, /Adherencia general: 50% \(tomadas 2, omitidas 1, perdidas 1\)/);
  assert.match(text, /- Amoxicilina: 50% \(2 de 4 dosis\)/);
  assert.match(text, /- 17\/11\/2026 00:00 Amoxicilina \(omitida\)/);
  assert.match(text, /- 17\/11\/2026 08:00 Amoxicilina \(perdida\)/);
  assert.match(text, /no diagnostica ni receta/);
});

test("TC-92 reminders and the undo message use the chosen language", () => {
  const [first] = planReminders([med], buildSchedule(med, start), start, { lang: "es" });
  assert.equal(first.title, "Hora de tu medicina");
  assert.equal(texts("es").today.marked("Losartán", "taken"), "Losartán: tomada");
  assert.equal(texts("es").today.marked("Losartán", "skipped"), "Losartán: omitida");
});

test("TC-93 common units change language in both directions; other units stay as typed", () => {
  assert.equal(localizeUnit("tablet", "es"), "tableta");
  assert.equal(localizeUnit("Cápsula", "en"), "capsule");
  assert.equal(localizeUnit("drops", "es"), "gotas");
  assert.equal(localizeUnit("ml", "es"), "ml");
});

test("TC-111 an amount has its unit in singular or plural", () => {
  assert.equal(formatAmount(1, "tablet", "es"), "1 tableta");
  assert.equal(formatAmount(0.5, "tabletas", "es"), "0.5 tableta");
  assert.equal(formatAmount(2, "tableta", "es"), "2 tabletas");
  assert.equal(formatAmount(11, "capsule", "en"), "11 capsules");
  assert.equal(formatAmount(5, "ml", "es"), "5 ml");
});

test("TC-94 sample medicines change language; names typed by the user never change", () => {
  const { medications } = buildSampleData(start);
  const own = { ...med, name: "Aspirin 100 mg", doseUnit: "tablet" };
  const es = localizeMedications([...medications, own], "es");
  assert.equal(es[0].name, "Losartán 50 mg");
  assert.equal(es[0].doseUnit, "tableta");
  assert.ok(es.every((m) => m.name));
  assert.equal(es.at(-1)!.name, "Aspirin 100 mg");
  assert.deepEqual(localizeMedications(medications, "en"), medications);
  // An own medicine with the same name as a sample is not translated
  assert.equal(localizeMedications([{ ...own, name: "Losartan 50 mg" }], "es")[0].name, "Losartan 50 mg");
});
