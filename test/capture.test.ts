// Text of a prescription and picture of a box turned into the fields of the form (RF-12)
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { EMPTY_FORM, parseMedicationForm } from "../src/domain/form.ts";
import { parseSig } from "../src/domain/sig.ts";
import { findStrength, readLabel } from "../src/vision/label.ts";
import type { Picture } from "../src/vision/preprocess.ts";
import { prepare, resize, scaleFor, stretch, TARGET_SIDE, toGray } from "../src/vision/preprocess.ts";

// ---- Text ----
const CASES: [string, ReturnType<typeof parseSig>][] = [
  ["Amoxicilina 500 mg, 1 cápsula cada 8 horas por 7 días", { name: "Amoxicilina 500 mg", doseAmount: "1", doseUnit: "capsule", everyHours: "8", durationDays: "7" }],
  ["Amoxicillin 500 mg, take one capsule every 8 hours for 7 days", { name: "Amoxicillin 500 mg", doseAmount: "1", doseUnit: "capsule", everyHours: "8", durationDays: "7" }],
  ["Tomar 2 tabletas de paracetamol 500 mg c/6h x 3 dias", { name: "Paracetamol 500 mg", doseAmount: "2", doseUnit: "tablet", everyHours: "6", durationDays: "3" }],
  ["Rx: Losartán 50 mg. Una tableta una vez al día durante 1 mes a las 8 am", { name: "Losartán 50 mg", doseAmount: "1", doseUnit: "tablet", everyHours: "24", durationDays: "30", firstDoseTime: "08:00" }],
  ["Ibuprofeno jarabe 5 ml tres veces al día por dos semanas", { name: "Ibuprofeno jarabe", doseAmount: "5", doseUnit: "ml", everyHours: "8", durationDays: "14" }],
  ["Metformin 850 mg 1 tablet twice daily at 7:30 pm", { name: "Metformin 850 mg", doseAmount: "1", doseUnit: "tablet", everyHours: "12", firstDoseTime: "19:30" }],
  ["Levotiroxina 50 mcg media tableta cada día desde las 06:15", { name: "Levotiroxina 50 mcg", doseAmount: "0.5", doseUnit: "tablet", everyHours: "24", firstDoseTime: "06:15" }],
  ["Salbutamol 2 puffs qid", { name: "Salbutamol", doseAmount: "2", doseUnit: "puff", everyHours: "6" }],
  ["Atorvastatin 20 mg 1/2 tablet at bedtime", { name: "Atorvastatin 20 mg", doseAmount: "0.5", doseUnit: "tablet", everyHours: "24" }],
  ["Amoxicilina 250 mg/5 ml, 7,5 ml 3 veces al dia", { name: "Amoxicilina 250 mg/5 ml", doseAmount: "7.5", doseUnit: "ml", everyHours: "8" }],
  ["Omeprazol 20 mg 1 cap cada 24 h a las 12 am", { name: "Omeprazol 20 mg", doseAmount: "1", doseUnit: "capsule", everyHours: "24", firstDoseTime: "00:00" }],
];
for (const [i, [text, fields]] of CASES.entries()) {
  test(`TC-${201 + i} prescription: "${text}"`, () => assert.deepEqual(parseSig(text), fields));
}

test("TC-212 nothing is invented: what is not written stays empty", () => {
  assert.deepEqual(parseSig(""), {});
  assert.deepEqual(parseSig("12345"), {});
  assert.deepEqual(parseSig("Caja de 30 tabletas"), { name: "Caja de" }, "the size of the box is not a dose");
  assert.equal(parseSig("Losartan 5 veces al dia").everyHours, undefined, "24 hours cannot be split in 5 equal parts of whole hours");
});

test("TC-213 property: any text is read without errors and never skips the validation of the form", () => {
  const word = fc.constantFrom("cada", "8", "horas", "por", "7", "días", "1/0", "a las", "99:99", "mg", "500", "tableta", "every", "\n", ",", "ñ", "x", "am");
  fc.assert(fc.property(fc.oneof(fc.string(), fc.array(word, { maxLength: 12 }).map((w) => w.join(" "))), (text) => {
    const fields = parseSig(text);
    const result = parseMedicationForm({ ...EMPTY_FORM, ...fields }, "m");
    if (result.ok) assert.ok(result.medication.doseAmount > 0 && result.medication.everyHours >= 1);
  }), { numRuns: 500 });
});

// ---- Text read from a picture ----
test("TC-214 the name comes from the official catalogue, with the strength next to it", () => {
  const read = readLabel("LABORATORIO XYZ 2 g\nLOSARTAN POTASICO\n50 mg\nCaja x 30 tabletas", "es");
  assert.equal(read.fields.name, "Losartán 50 mg");
  assert.equal(read.fields.doseAmount, undefined);
  assert.equal(readLabel("Losartan potassium tablets 50 mg", "en").fields.name, "Losartan 50 mg");
});

test("TC-215 one letter read wrong does not hide the medicine, and two medicines are both named", () => {
  assert.equal(readLabel("IBUPR0FENO\n400 mg".replace("0", "a"), "es").fields.name, "Ibuprofeno 400 mg");
  const both = readLabel("Losartan + Hydrochlorothiazide 100 mg", "en");
  assert.equal(both.ingredients.length, 2);
  assert.equal(both.fields.name, "Losartan + hydrochlorothiazide 100 mg");
});

test("TC-216 an unknown text gives no name: the user types it", () => {
  assert.deepEqual(readLabel("XQZW 500 mg", "es"), { fields: {}, ingredients: [] });
  assert.equal(readLabel("XQZW, 1 tableta cada 8 horas", "es").fields.everyHours, "8");
});

test("TC-217 the strength is the one closest to the name", () => {
  assert.equal(findStrength("5 g ... 250 mg", 8), "250 mg");
  assert.equal(findStrength("12,5 MG"), "12.5 mg");
  assert.equal(findStrength("0 mg"), undefined);
  assert.equal(findStrength("no numbers"), undefined);
});

// ---- Picture ----
const picture = (pixels: number[][], width: number): Picture => ({ data: new Uint8ClampedArray(pixels.flat()), width, height: pixels.length / width });

test("TC-218 brightness follows the eye, and transparent pixels are white", () => {
  assert.deepEqual([...toGray(picture([[255, 255, 255, 255], [0, 0, 0, 255], [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [0, 0, 0, 0]], 6))], [255, 0, 76, 150, 29, 255]);
});

test("TC-219 a pale picture recovers its full contrast; an empty one is left as it is", () => {
  const pale = new Uint8ClampedArray(200).fill(150).fill(100, 0, 100);
  assert.deepEqual([...new Set(stretch(pale))], [0, 255]);
  const flat = new Uint8ClampedArray(100).fill(120).fill(129, 50);
  assert.deepEqual(stretch(flat), flat, "a difference of 9 levels is noise");
  const visible = new Uint8ClampedArray(100).fill(120).fill(130, 50);
  assert.deepEqual([...new Set(stretch(visible))], [0, 255]);
  const speck = new Uint8ClampedArray(1000).fill(100).fill(200, 500);
  speck[0] = 0; speck[999] = 255;
  assert.deepEqual([speck[1], speck[998]].map((v) => [...stretch(speck)][speck.indexOf(v)]), [0, 255], "isolated pixels do not set the scale");
});

test("TC-220 the picture is enlarged up to 3 times, and a big photo is reduced to 1800 pixels", () => {
  assert.equal(TARGET_SIDE, 1800);
  assert.equal(scaleFor(100, 50), 3);
  assert.equal(scaleFor(3600, 100), 0.5);
  assert.equal(scaleFor(100, 1800), 1);
});

test("TC-221 resizing interpolates between neighbours and keeps flat areas flat", () => {
  const double = resize(new Uint8ClampedArray([0, 100, 100, 200]), 2, 2, 2);
  assert.deepEqual([double.width, double.height], [4, 4]);
  assert.deepEqual([...double.data], [0, 25, 75, 100, 25, 50, 100, 125, 75, 100, 150, 175, 100, 125, 175, 200]);
  assert.deepEqual([...resize(new Uint8ClampedArray(9).fill(7), 3, 3, 0.01).data], [7]);
});

test("TC-222 the prepared picture is gray, opaque and has the new size", () => {
  const out = prepare(picture([[10, 10, 10, 255], [90, 90, 90, 255]], 2));
  assert.deepEqual([out.width, out.height, out.data.length], [6, 3, 72]);
  for (let i = 0; i < out.data.length; i += 4) assert.deepEqual([out.data[i], out.data[i + 1], out.data[i + 3]], [out.data[i + 2], out.data[i + 2], 255]);
  assert.equal(Math.min(...out.data), 0);
});
