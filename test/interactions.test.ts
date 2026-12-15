// Mentions between medicines in official labels (RF-14), and quality of the catalogue that travels with the app
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import catalogue from "../src/knowledge/catalogue.json" with { type: "json" };
import type { Medication } from "../src/domain/medication.ts";
import { CATALOGUE, checkInteractions, editDistance, findIngredients, ingredientName, INGREDIENTS, plain } from "../src/knowledge/interactions.ts";

const med = (id: string, name: string): Medication => ({ id, name, doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 7 });
const names = (text: string) => findIngredients(text).map((i) => i.en);

// ---- Data contract ----
test("TC-223 the catalogue is the one that was generated: its content matches its hash", () => {
  const content = JSON.stringify([catalogue.ingredients, catalogue.interactions]);
  assert.equal(createHash("sha256").update(content).digest("hex"), CATALOGUE.sha256);
});

test("TC-224 every record of the catalogue is complete and refers to known ingredients", () => {
  const ids = new Set(INGREDIENTS.map((i) => i.rxcui));
  assert.equal(ids.size, INGREDIENTS.length);
  for (const i of INGREDIENTS) assert.ok(/^\d+$/.test(i.rxcui) && i.en && i.es && i.atc.length > 0, i.en);
  const pairs = new Set<string>();
  for (const e of catalogue.interactions) {
    assert.ok(ids.has(e.of) && ids.has(e.with) && e.of !== e.with, `${e.of} ${e.with}`);
    assert.match(e.label, /^[0-9a-f-]{36}$/);
    assert.match(e.date, /^20\d{6}$/);
    assert.ok(e.text.length > 20 && e.match.length > 0);
    pairs.add(`${e.of}>${e.with}`);
  }
  assert.equal(pairs.size, catalogue.interactions.length, "one sentence per pair");
  assert.deepEqual([CATALOGUE.stats.ingredients, CATALOGUE.stats.interactions], [INGREDIENTS.length, catalogue.interactions.length]);
});

// ---- Names ----
test("TC-225 a medicine is found by its name in English or Spanish, with or without accents", () => {
  for (const text of ["Losartan 50 mg", "LOSARTÁN potásico", "losartan"]) assert.deepEqual(names(text), ["losartan"]);
  assert.deepEqual(names("Paracetamol 500 mg"), ["acetaminophen"]);
  assert.deepEqual(names("Amoxicilina + ibuprofeno"), ["amoxicillin", "ibuprofen"]);
  assert.deepEqual(names("Ibuprofeno con amoxicilina"), ["ibuprofen", "amoxicillin"]);
  assert.deepEqual(names(""), []);
  assert.equal(ingredientName(findIngredients("ibuprofen")[0], "es"), "ibuprofeno");
  assert.equal(ingredientName(findIngredients("ibuprofeno")[0], "en"), "ibuprofen");
});

test("TC-226 typing errors are accepted only in long names: similar short names are other medicines", () => {
  assert.deepEqual(names("Losartam"), ["losartan"]);
  assert.deepEqual(names("Losarxxn"), []);
  assert.deepEqual(names("hidroclorotiasida"), ["hydrochlorothiazide"]);
  const short = INGREDIENTS.flatMap((i) => [plain(i.en), plain(i.es)]).filter((n) => n.length < 7);
  assert.ok(short.length > 0);
  for (const n of short) assert.deepEqual(names(`${n.slice(0, -1)}q`), [], n);
});

test("TC-227 prednisolone, which is not in the catalogue, is never taken for prednisone", () => {
  assert.deepEqual(names("Prednisona 5 mg"), ["prednisone"]);
  assert.deepEqual(names("Prednisolona 5 mg"), []);
});

test("TC-228 every ingredient of the catalogue is found by its own name, alone", () => {
  for (const i of INGREDIENTS) for (const name of [i.en, i.es]) assert.deepEqual(findIngredients(name).map((x) => x.rxcui), [i.rxcui], name);
});

test("TC-229 distance between words", () => {
  assert.equal(editDistance("kitten", "sitting", 5), 3);
  assert.equal(editDistance("same", "same", 0), 0);
  assert.equal(editDistance("kitten", "sitting", 2), 3, "above the limit the exact value does not matter");
  assert.equal(editDistance("ab", "abcdef", 2), 3);
  assert.equal(editDistance("ab", "abcd", 2), 2);
  assert.equal(plain("  Ácido fólico, 5 mg "), "acido folico mg");
});

// ---- Findings ----
test("TC-230 the same medicine twice comes first, and the same group last", () => {
  const { findings } = checkInteractions([med("a", "Ibuprofeno 400"), med("b", "Naproxeno 550"), med("c", "Ibuprofen 200 mg"), med("d", "Warfarina 5 mg")]);
  const kinds = findings.map((f) => f.kind);
  assert.deepEqual([...kinds].sort((x, y) => ["duplicate", "label", "sameGroup"].indexOf(x) - ["duplicate", "label", "sameGroup"].indexOf(y)), kinds);
  assert.deepEqual(findings[0].meds, ["a", "c"]);
  assert.ok(findings.some((f) => f.kind === "sameGroup" && f.meds.join() === "a,b"));
  const label = findings.find((f) => f.kind === "label" && f.meds.join() === "a,d")!;
  assert.ok(label.quote!.text.length > 20);
  assert.match(label.quote!.url, /^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/drugInfo\.cfm\?setid=[0-9a-f-]{36}$/);
  assert.match(label.quote!.date, /^20\d\d-\d\d-\d\d$/);
});

test("TC-231 the quoted sentence is the shortest of both labels and does not depend on the order", () => {
  const rx = (en: string) => INGREDIENTS.find((i) => i.en === en)!.rxcui;
  const [a, b] = [rx("ibuprofen"), rx("warfarin")];
  const texts = catalogue.interactions.filter((e) => (e.of === a && e.with === b) || (e.of === b && e.with === a)).map((e) => e.text);
  const quote = (list: Medication[]) => checkInteractions(list).findings[0].quote!.text;
  const one = quote([med("a", "Ibuprofen"), med("b", "Warfarin")]);
  assert.equal(one, quote([med("b", "Warfarin"), med("a", "Ibuprofen")]));
  assert.equal(one.length, Math.min(...texts.map((t) => t.length)));
});

test("TC-232 creams, eye drops and similar forms do not make two medicines equal in group", () => {
  // Diclofenac and ketorolac share M01AB (by mouth); clotrimazole-like medicines only share skin codes
  const skin = INGREDIENTS.flatMap((x) => INGREDIENTS.map((y) => [x, y] as const)).filter(([x, y]) => x.rxcui < y.rxcui
    && x.atc.some((c) => /^(D|S)/.test(c) && y.atc.includes(c)) && !x.atc.some((c) => !/^(D|S|M02|G0[12]|A01|R0[12])/.test(c) && y.atc.includes(c)));
  assert.ok(skin.length > 0);
  for (const [x, y] of skin) assert.ok(checkInteractions([med("a", x.en), med("b", y.en)]).findings.every((f) => f.kind !== "sameGroup"), `${x.en} ${y.en}`);
});

test("TC-233 a medicine outside the catalogue is reported as not checked, never as safe", () => {
  const own = med("z", "Jarabe de la abuela");
  assert.deepEqual(checkInteractions([med("a", "Losartan"), own]), { findings: [], unknown: [own] });
  assert.deepEqual(checkInteractions([]), { findings: [], unknown: [] });
});
