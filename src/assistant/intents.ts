// Small text classifier of the device: when the rules do not understand a sentence, it guesses what it was about, and the app asks
// "did you mean…?" (RF-32). It never runs a command by itself. Multinomial logistic regression over hashed pieces of words, trained by
// research/train-intents.ts; the pieces survive the mistakes of dictation better than whole words.
import { digits, simplify } from "./language.ts";
import model from "./intents.json" with { type: "json" };

export const INTENTS = ["logDose", "addMedicine", "reading", "visit", "note", "next", "progress", "stock", "feeling"] as const;
export type Intent = (typeof INTENTS)[number];
export const BUCKETS = 1024;

/** FNV-1a: same result on every device. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h % BUCKETS;
}

/** Buckets of the words and of their pieces of 3 and 4 letters, each one once, with the numbers written as "9". */
export function features(text: string): number[] {
  const words = digits(simplify(text)).replace(/\d+/g, "9").split(" ").filter((w) => w !== "");
  const found = new Set<number>();
  for (const w of words) {
    found.add(hash(`=${w}`));
    const marked = `<${w}>`;
    for (const n of [3, 4]) for (let i = 0; i + n <= marked.length; i++) found.add(hash(marked.slice(i, i + n)));
  }
  return [...found];
}

/** Probability of each intent from the weights; row = intent, the last column is the constant. */
export function probabilities(weights: number[][], found: number[]): number[] {
  const scale = 1 / Math.sqrt(Math.max(1, found.length));
  const z = weights.map((row) => row[BUCKETS] + found.reduce((s, f) => s + row[f], 0) * scale);
  const top = Math.max(...z), e = z.map((v) => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

/** Weights are saved as whole numbers between -127 and 127. */
const WEIGHTS = model.weights.map((row) => row.map((w) => w * model.scale));
/** An intent less likely than this is not offered. Chosen in the training, with sentences that are not in the test. */
export const FLOOR = 0.18;

/** Up to three things that the sentence could be about, the most likely first. */
export function guess(text: string): Intent[] {
  const found = features(text);
  if (found.length === 0) return [];
  return probabilities(WEIGHTS, found).map((p, i) => ({ p, intent: INTENTS[i] })).filter((x) => x.p >= FLOOR).sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.intent);
}
