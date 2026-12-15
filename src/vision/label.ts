// From the text read on a box or a prescription to the fields of the form (RF-12).
import type { Lang } from "../i18n/texts.ts";
import type { SigFields } from "../domain/sig.ts";
import { parseSig } from "../domain/sig.ts";
import type { Ingredient } from "../knowledge/interactions.ts";
import { findIngredients, ingredientName } from "../knowledge/interactions.ts";

export interface LabelReading { fields: SigFields; ingredients: Ingredient[] }

/** "500 mg", "12.5mg", "0,25 mcg": the amount closest to the name. Boxes print it after the name, so one printed before it is used only when nothing follows within 80 letters. */
export function findStrength(text: string, near = 0): string | undefined {
  const all = [...text.matchAll(/(\d{1,4}(?:[.,]\d{1,3})?)\s*(mg|mcg|g)(?![a-z])/gi)].filter((m) => Number(m[1].replace(",", ".")) > 0);
  const distance = (index: number) => (index >= near ? index - near : 80 + near - index);
  const best = all.sort((a, b) => distance(a.index) - distance(b.index)).at(0);
  return best && `${best[1].replace(",", ".")} ${best[2].toLowerCase()}`;
}

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The name comes only from an ingredient of the official catalogue: a misread word is never offered as a medicine.
 * Without a known ingredient the fields stay empty and the user types the name.
 */
export function readLabel(text: string, lang: Lang): LabelReading {
  const ingredients = findIngredients(text);
  const { name: _guess, ...sig } = parseSig(text.replace(/\s*\n\s*/g, " "));
  if (ingredients.length === 0) return { fields: sig, ingredients };
  const first = ingredients[0];
  const stem = first.en.slice(0, 5);
  const near = Math.max(0, text.toLowerCase().search(new RegExp(`${stem}|${first.es.slice(0, 5)}`, "i")));
  const strength = findStrength(text, near);
  const names = ingredients.slice(0, 2).map((i) => ingredientName(i, lang)).join(" + ");
  return { fields: { ...sig, name: upperFirst(strength ? `${names} ${strength}` : names) }, ingredients };
}
