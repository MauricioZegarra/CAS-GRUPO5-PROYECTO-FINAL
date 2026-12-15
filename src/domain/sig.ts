// Understands the usual wording of a prescription, in Spanish or English (RF-12):
// "Amoxicilina 500 mg, 1 cápsula cada 8 horas por 7 días" -> the fields of the form.
// Rules instead of a language model: they run offline, give the same answer every time and never invent a field.
// What is not written stays empty, and the user always reviews the form before saving.
import type { MedicationForm } from "./form.ts";
import { normalizeTime } from "./form.ts";

export type SigFields = Partial<Omit<MedicationForm, "stock" | "color">>;

const NUMBERS: Record<string, number> = {
  un: 1, una: 1, uno: 1, one: 1, a: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6,
  siete: 7, seven: 7, ocho: 8, eight: 8, diez: 10, ten: 10, doce: 12, twelve: 12, media: 0.5, medio: 0.5, half: 0.5,
};
const N = `(\\d+(?:[.,/]\\d+)?|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join("|")})`;

function value(text: string): number {
  if (text in NUMBERS) return NUMBERS[text];
  const [a, b] = text.replace(",", ".").split("/").map(Number);
  return b ? a / b : a;
}

const UNITS: [RegExp, string][] = [
  [/^(tab(let|leta|s)?(as|s)?|comprimidos?|pastillas?|grageas?|pills?)$/, "tablet"], [/^(cap(s|sula|sule)?s?)$/, "capsule"],
  [/^(ml|mililitros?|milliliters?|cc)$/, "ml"], [/^(gotas?|drops?)$/, "drops"], [/^(cucharadas?|spoons?|spoonfuls?|tablespoons?)$/, "spoon"],
  [/^(inhalaci[o]n(es)?|puffs?)$/, "puff"], [/^(sobres?|sachets?)$/, "sachet"],
];
const UNIT = "([a-z]+)";

/** Lower case and no accents, same length as the original so positions still match. */
const flat = (s: string) => s.normalize("NFC").split("").map((c) => c.normalize("NFD")[0]).join("").toLowerCase();

function amount(t: string): Pick<SigFields, "doseAmount" | "doseUnit"> {
  for (const m of t.matchAll(new RegExp(`\\b${N}\\s*${UNIT}\\b`, "g"))) {
    const unit = UNITS.find(([re]) => re.test(m[2]))?.[1];
    const before = t.slice(0, m.index);
    // "250 mg/5 ml" is the concentration of a syrup, not a dose
    if (/(mg|mcg|ug|g|ui|iu)\s*(\/|por|per|en|in|cada|each)\s*(cada\s*)?$/.test(before)) continue;
    // "caja de 30 tabletas" is the size of the box, not a dose
    if (unit && !/\b(caja|box|contiene|contains|frasco|bottle|envase|x|of|con)\s*(de|of|con)?\s*$/.test(before)) {
      return { doseAmount: String(value(m[1])), doseUnit: unit };
    }
  }
  return {};
}

const TIMES_A_DAY: [RegExp, number][] = [
  [/\b(qid|cuatro veces al dia|four times (a|per) day|four times daily)\b/, 6], [/\b(tid|tres veces al dia|three times (a|per) day|three times daily)\b/, 8],
  [/\b(bid|dos veces al dia|twice (a|per) day|twice daily|cada 12 hs)\b/, 12],
  [/\b(qd|una vez al dia|once (a|per) day|once daily|diari[oa]|diariamente|cada dia|todos los dias|every day|daily|cada noche|every night|al acostarse|at bedtime)\b/, 24],
];

function frequency(t: string): string | undefined {
  const every = new RegExp(`(?:\\bcada|\\bc/|\\bevery|\\bq)\\s*${N}\\s*(?:h|hs|hrs?|horas?|hours?)\\b`).exec(t);
  if (every) return String(value(every[1]));
  const times = new RegExp(`\\b${N}\\s*(?:veces|times)\\s*(?:al|por|a|per)\\s*(?:dia|day)\\b`).exec(t);
  if (times && 24 % value(times[1]) === 0) return String(24 / value(times[1]));
  const word = TIMES_A_DAY.find(([re]) => re.test(t));
  return word && String(word[1]);
}

const DAYS: Record<string, number> = { d: 1, s: 7, w: 7, m: 30 };
function duration(t: string): string | undefined {
  const m = new RegExp(`(?:\\bpor|\\bdurante|\\bx|\\bfor)\\s*${N}\\s*(dias?|semanas?|mes(?:es)?|days?|weeks?|months?)\\b`).exec(t);
  return m ? String(Math.round(value(m[1]) * DAYS[m[2][0]])) : undefined;
}

function firstTime(t: string): string | undefined {
  const m = /\b(?:a las?|desde las?|at|from|starting at)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m|p\.?\s?m)?\b/.exec(t);
  if (!m) return undefined;
  const [, hours, minutes = "00", half = ""] = m;
  const hour = (Number(hours) % (half ? 12 : 24)) + (half.startsWith("p") ? 12 : 0);
  return normalizeTime(`${hour}:${minutes}`);
}

const LEAD = new RegExp(`^\\s*(?:(?:receta|rx|rp|r/)\\s*[:.]?\\s*)?(?:(?:tomar?|tome|take|administrar|aplicar|usar?)\\s+)?(?:${N}\\s*${UNIT}\\s+(?:de|of)\\s+)?`);

/** The words before the strength, and the strength: "Amoxicilina 500 mg". Without a strength, the words before the dose. */
function medicineName(text: string, t: string): string | undefined {
  const start = LEAD.exec(t)![0].length;
  const rest = t.slice(start);
  const strength = /\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|g|ui|iu|%)(?:\s*\/\s*\d*\s*ml)?(?![a-z])/.exec(rest);
  const dose = /[,;.]|\b(?:tomar?|tome|take|\d|una?|one|dos|two|media|half|cada|every|c\/)/.exec(rest);
  const end = strength ? strength.index + strength[0].length : dose?.index;
  const name = text.slice(start, end === undefined ? undefined : start + end).split("\n").at(-1)!.replace(/[,.:\s-]+$/, "").trim();
  return /[a-z]{3}/.test(flat(name)) && name.length <= 60 ? name.charAt(0).toUpperCase() + name.slice(1) : undefined;
}

/** Fields found in the text; a field that is not written is left out. */
export function parseSig(text: string): SigFields {
  const t = flat(text);
  const fields: SigFields = { name: medicineName(text.normalize("NFC"), t), ...amount(t), everyHours: frequency(t), durationDays: duration(t), firstDoseTime: firstTime(t) };
  return Object.fromEntries(Object.entries(fields).filter((e) => e[1]));
}
