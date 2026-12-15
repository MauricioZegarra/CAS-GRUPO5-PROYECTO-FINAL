// Photos and looks of real pills, and which of them looks like the one in a photo (RF-24, RF-25). No network: the list travels
// inside the app. The app says "looks like" and never "it is": many pills share colour and shape, and only the code tells them apart.
import type { Lab, PillLook } from "../vision/pill.ts";
import { findIngredients } from "./interactions.ts";
import catalogue from "./pills.json" with { type: "json" };

export interface Pill {
  /** National Drug Code of the United States, 11 digits; also the name of its picture. */
  id: string;
  rxcui: string;
  strength: string;
  form: string;
  maker: string;
  /** Code on the pill. Parts of both faces separated by ";". */
  imprint: string;
  color: string;
  shape: string;
  mm: number | null;
  look: PillLook;
}

type Row = [string, string, string, string, string, string, string, string, number | null, number[]];
export const lookOf = (v: number[]): PillLook => ({ colors: [[v[0], v[1], v[2]], [v[3], v[4], v[5]]], elongation: v[6], fullness: v[7] });
/** The same look as 8 numbers, the way it is saved with a medicine. */
export const look8 = ({ colors: [p, q], elongation, fullness }: PillLook): number[] => [...p, ...q, elongation, fullness].map((v) => Math.round(v * 100) / 100);
export const PILLS_META = catalogue.meta;
export const PILLS: Pill[] = (catalogue.pills as Row[]).map(([id, rxcui, strength, form, maker, imprint, color, shape, mm, look]) => ({ id, rxcui, strength, form, maker, imprint, color, shape, mm, look: lookOf(look) }));

/** Numbers of the look in the order of the model. */
const values = ({ colors: [p, q], elongation, fullness }: PillLook) => ({ light: (p[0] + q[0]) / 2, hue: [p, q] as [Lab, Lab], long: Math.log(elongation), full: fullness });

/** Usual error of a photo made at home, for each measure. Fitted in research/exp-pills.ts with photos that are not in the test. */
export interface Spread { light: number; chroma: number; long: number; full: number }
export const SPREAD: Spread = { light: 20.9, chroma: 6.6, long: 0.156, full: 0.051 };

/**
 * Largest distance that still says "it looks like yours": 5 of 100 pills of somebody else pass it. It was chosen in the same experiment,
 * apart for the official photos and for the photos that the person made with the same phone, which are more alike.
 */
export const MINE_LIMIT = { official: 1.65, own: 2.08 };

/** How different a photo is from a pill, in units of the usual error. 0 is identical. */
export function lookDistance(photo: PillLook, pill: PillLook, s: Spread = SPREAD): number {
  const a = values(photo), b = values(pill);
  const hue = (p: Lab, q: Lab) => ((p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / s.chroma ** 2;
  // Which half is the lighter one can change with the light, so both orders are tried.
  const color = Math.min(hue(a.hue[0], b.hue[0]) + hue(a.hue[1], b.hue[1]), hue(a.hue[0], b.hue[1]) + hue(a.hue[1], b.hue[0])) / 2;
  return color + ((a.light - b.light) / s.light) ** 2 + ((a.long - b.long) / s.long) ** 2 + ((a.full - b.full) / s.full) ** 2;
}

/** Letters and digits of a code, without the marks that people skip or confuse. */
export const plainCode = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** True when the code typed by the person is on the pill: one of its parts, both faces together, or the start of them. */
export function codeFits(typed: string, imprint: string): boolean {
  const code = plainCode(typed);
  if (code === "") return true;
  const parts = imprint.split(";").map(plainCode).filter((p) => p !== "");
  return parts.includes(code) || plainCode(parts.join("")).includes(code) || plainCode([...parts].reverse().join("")).includes(code);
}

export interface Match { pill: Pill; distance: number }

/** Pills ordered by likeness. With a code, only the ones that carry it. */
export function matchPills(photo: PillLook | null, code = "", among: Pill[] = PILLS): Match[] {
  return among.filter((p) => codeFits(code, p.imprint))
    .map((pill) => ({ pill, distance: photo ? lookDistance(photo, pill.look) : 0 }))
    .sort((a, b) => a.distance - b.distance);
}

const strengthIn = (name: string): string => {
  const found = /(\d+(?:[.,]\d+)?)\s*(mg|mcg|g)\b/i.exec(name);
  if (!found) return "";
  const amount = Number(found[1].replace(",", ".")), unit = found[2].toLowerCase();
  return unit === "g" ? `${amount * 1000} mg` : `${amount} ${unit}`;
};
/**
 * Official photos for a medicine written by the person, the ones of its strength first. A combination of two ingredients has none:
 * the photo of only one of them would be a mistake.
 */
export function pillsOf(name: string): Pill[] {
  const ingredients = findIngredients(name);
  if (ingredients.length !== 1) return [];
  const strength = strengthIn(name), own = PILLS.filter((p) => p.rxcui === ingredients[0].rxcui);
  const amount = (p: Pill) => Number.parseFloat(p.strength);
  return own.sort((a, b) => Number(b.strength === strength) - Number(a.strength === strength) || amount(a) - amount(b));
}

/** Look of the photo chosen for a medicine, official or own. Null with a drawing, or when the own photo could not be measured. */
export function lookOfMedicine({ photo, look }: { photo?: string; look?: number[] }): PillLook | null {
  if (photo?.startsWith("pill:")) return PILLS.find((p) => `pill:${p.id}` === photo)?.look ?? null;
  return look ? lookOf(look) : null;
}
