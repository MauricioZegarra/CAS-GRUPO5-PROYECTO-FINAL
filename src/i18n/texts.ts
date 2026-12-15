// MediFácil - Every text of the app in English and Spanish (RF-09)
// `es` has the type of `en`, so a missing or extra text is a compile error.
import { en } from "./en.ts";
import type { Texts } from "./en.ts";
import { es } from "./es.ts";

export type { Texts };
export type Lang = "en" | "es";
export const LANGS: Lang[] = ["en", "es"];

const ALL: Record<Lang, Texts> = { en, es };

/** The texts of one language. */
export const texts = (lang: Lang): Texts => ALL[lang];

/** Common units: one and many, in both languages. A unit that is not here is shown as the user typed it. */
const UNITS: Record<Lang, [one: string, many: string]>[] = [
  { en: ["tablet", "tablets"], es: ["tableta", "tabletas"] },
  { en: ["capsule", "capsules"], es: ["cápsula", "cápsulas"] },
  { en: ["drop", "drops"], es: ["gota", "gotas"] },
  { en: ["spoon", "spoons"], es: ["cucharada", "cucharadas"] },
  { en: ["puff", "puffs"], es: ["inhalación", "inhalaciones"] },
  { en: ["sachet", "sachets"], es: ["sobre", "sobres"] },
];
const findUnit = (unit: string) => {
  const word = unit.trim().toLowerCase();
  return UNITS.find((u) => u.en.includes(word) || u.es.includes(word));
};

/** Shows a common unit in the chosen language and keeps its number: "tablet" <-> "tableta", "drops" <-> "gotas". */
export function localizeUnit(unit: string, lang: Lang): string {
  const word = unit.trim().toLowerCase();
  const found = findUnit(unit);
  if (!found) return unit;
  return found[lang][found.en[1] === word || found.es[1] === word ? 1 : 0];
}

/** Amount with its unit in the right number: "1 tablet", "2 tablets", "5 ml". */
export function formatAmount(amount: number, unit: string, lang: Lang): string {
  return `${amount} ${findUnit(unit)?.[lang][amount > 1 ? 1 : 0] ?? unit}`;
}
