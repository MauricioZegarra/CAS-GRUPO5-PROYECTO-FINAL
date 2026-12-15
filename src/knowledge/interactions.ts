// Interaction check without network: the catalogue travels inside the app, so no medicine name leaves the device (RF-14).
// The app repeats what an official label says and where; it never grades the danger nor tells the user what to do.
import type { Lang } from "../i18n/texts.ts";
import type { Medication } from "../domain/medication.ts";
import catalogue from "./catalogue.json" with { type: "json" };

export interface Ingredient { rxcui: string; en: string; es: string; atc: string[]; label: boolean }
interface Evidence { of: string; with: string; match: string; text: string; label: string; date: string }

export const CATALOGUE = catalogue.meta;
export const INGREDIENTS: Ingredient[] = catalogue.ingredients;
const byId = new Map(INGREDIENTS.map((i) => [i.rxcui, i]));
const evidence = new Map((catalogue.interactions as Evidence[]).map((e) => [`${e.of}>${e.with}`, e]));

/** Lower case, no accents, only letters and spaces. */
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();

/** Edits needed to turn `a` into `b`, giving up above `limit`. */
export function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return Math.min(row[b.length], limit + 1);
}

const NAMES = INGREDIENTS.flatMap((i) => [...new Set([plain(i.en), plain(i.es)])].map((name) => ({ name, words: name.split(" ").length, i })));

/**
 * Ingredients named in a free text, in the order they appear. Accepts one typing or reading error in names of 7 letters
 * or more and two in names of 11 or more; shorter names must be exact, because similar short names are other medicines.
 */
export function findIngredients(text: string): Ingredient[] {
  const words = plain(text).split(" ");
  const found: { at: number; i: Ingredient; errors: number }[] = [];
  for (const { name, words: n, i } of NAMES) {
    const allowed = name.length >= 11 ? 2 : name.length >= 7 ? 1 : 0;
    for (let at = 0; at + n <= words.length; at++) {
      const errors = editDistance(words.slice(at, at + n).join(" "), name, allowed);
      if (errors <= allowed) { found.push({ at, i, errors }); break; }
    }
  }
  // Two names can match the same misspelled word: the closest one wins.
  const best = new Map<number, { at: number; i: Ingredient; errors: number }>();
  for (const f of found) if (!best.has(f.at) || f.errors < best.get(f.at)!.errors) best.set(f.at, f);
  return [...new Map([...best.values()].sort((a, b) => a.at - b.at).map((f) => [f.i.rxcui, f.i])).values()];
}

export const ingredientName = (i: Ingredient, lang: Lang) => (lang === "es" ? i.es : i.en);
/** Groups of medicines taken by mouth or injection; skin, eye and gynaecological codes are left out. */
const systemic = (i: Ingredient) => i.atc.filter((c) => !/^(D|S|M02|G0[12]|A01|R0[12])/.test(c)).map((c) => c.slice(0, 5));

export type FindingKind = "duplicate" | "sameGroup" | "label";
export interface Finding {
  kind: FindingKind;
  /** Ids of the two medicines of the user. */
  meds: [string, string];
  names: [Ingredient, Ingredient];
  /** Sentence of the official label (in English) and where to read it. Only for `label`. */
  quote?: { of: Ingredient; text: string; url: string; date: string };
}

const labelUrl = (id: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${id}`;

function compare(a: Ingredient, b: Ingredient): Omit<Finding, "meds"> | null {
  if (a.rxcui === b.rxcui) return { kind: "duplicate", names: [a, b] };
  if (systemic(a).some((c) => systemic(b).includes(c))) return { kind: "sameGroup", names: [a, b] };
  const pair = [evidence.get(`${a.rxcui}>${b.rxcui}`), evidence.get(`${b.rxcui}>${a.rxcui}`)].filter((e) => e !== undefined);
  if (pair.length === 0) return null;
  // The shortest sentence is the clearest: long ones are cut from tables of the label.
  const e = pair.sort((x, y) => x.text.length - y.text.length)[0];
  const date = `${e.date.slice(0, 4)}-${e.date.slice(4, 6)}-${e.date.slice(6)}`;
  return { kind: "label", names: [a, b], quote: { of: byId.get(e.of)!, text: e.text, url: labelUrl(e.label), date } };
}

const ORDER: Record<FindingKind, number> = { duplicate: 0, label: 1, sameGroup: 2 };

export interface InteractionReport {
  findings: Finding[];
  /** Medicines the catalogue does not know: for them the app must say "not checked", never "no interactions". */
  unknown: Medication[];
}

/** Compares every pair of medicines of the user. */
export function checkInteractions(meds: Medication[]): InteractionReport {
  const known = meds.map((m) => ({ m, list: findIngredients(m.name) }));
  const findings: Finding[] = [];
  known.forEach((a, i) => known.slice(i + 1).forEach((b) => {
    for (const x of a.list) for (const y of b.list) {
      const f = compare(x, y);
      if (f) findings.push({ ...f, meds: [a.m.id, b.m.id] });
    }
  }));
  return { findings: findings.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]), unknown: known.filter((k) => k.list.length === 0).map((k) => k.m) };
}
