// How well the assistant understands, and how it degrades with the mistakes of dictation (RF-32).
//   exact     the command and its data are right      asked    it asked for something: nothing wrong is offered
//   wrong     it offered another change or other data: the person would have to say "no"
// The dangerous error is `wrong`; the confirmation of every change is the barrier against it (risk R-12). Usage: npm run research:voice
import fs from "node:fs";
import path from "node:path";
import type { Command } from "../src/assistant/commands.ts";
import { understand } from "../src/assistant/commands.ts";
import { findIngredients } from "../src/knowledge/interactions.ts";
import { guess } from "../src/assistant/intents.ts";
import type { Medication } from "../src/domain/medication.ts";
import { random } from "./simulate.ts";
import { wilson } from "./stats.ts";
import { BLIND, noise, NOW, TEST } from "./voice-corpus.ts";

const base = { doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 30 };
const meds: Medication[] = [{ id: "a", name: "Losartán 50 mg", ...base }, { id: "b", name: "Metformina 850 mg", ...base }];
const two = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
const CHANGES = ["logDose", "addMedicine", "reading", "visit", "note", "feeling"];

/** The corpus names the medicines in Spanish; the same ingredient said in English is the same medicine. */
function spanish(name: string): string {
  const [i] = findIngredients(name);
  return i && name.toLowerCase().startsWith(i.en.toLowerCase()) && !name.toLowerCase().startsWith(i.es.toLowerCase()) ? i.es.charAt(0).toUpperCase() + i.es.slice(1) + name.slice(i.en.length) : name;
}
function keyOf(c: Command): string {
  switch (c.kind) {
    case "logDose": case "taken": case "stock": return c.med?.id ?? "";
    case "addMedicine": return `${spanish(c.draft.name ?? "")}|${c.draft.times?.join(",") ?? c.draft.everyHours}`;
    case "reading": return `${c.reading.kind} ${c.reading.value}${c.reading.lower ? `/${c.reading.lower}` : ""}`;
    case "visit": case "note": return stamp(c.at);
    default: return "";
  }
}
type Result = "exact" | "asked" | "wrong" | "lost";
function judge(said: string, kind: string, key?: string): Result {
  const c = understand(said, meds, NOW), right = kind.split("|").includes(c.kind) && (key === undefined || keyOf(c) === key || (c.kind === "addMedicine" && keyOf(c).replace(/ \d+ mg/, "") === key));
  if (right) return "exact";
  if (c.kind === "ask") return "asked";
  return CHANGES.includes(c.kind) ? "wrong" : "lost";
}
const misses: string[] = [];
const levels = [0, 0.05, 0.1, 0.2, 0.3].map((rate) => {
  const next = random(99), rounds = rate === 0 ? 1 : 50, count: Record<Result, number> = { exact: 0, asked: 0, wrong: 0, lost: 0 };
  let suggested = 0, n = 0;
  for (let r = 0; r < rounds; r++) for (const c of TEST) {
    const said = noise(c.say, rate, next), result = judge(said, c.kind, c.key);
    count[result]++; n++;
    if (result !== "exact" && rate === 0) misses.push(`${result}: ${c.say} -> ${JSON.stringify(understand(c.say, meds, NOW)).slice(0, 120)}`);
    if (result === "lost" && (guess(said) as string[]).some((g) => c.kind.split("|").includes(g))) suggested++;
  }
  return { wordErrors: rate, sentences: n, ...count, exactRate: count.exact / n, wrongRate: count.wrong / n, recoveredBySuggestion: count.lost === 0 ? null : suggested / count.lost };
});
const clean = levels[0];
const blind: Record<Result, number> = { exact: 0, asked: 0, wrong: 0, lost: 0 };
for (const c of BLIND) {
  const result = judge(c.say, c.kind, c.key);
  blind[result]++;
  if (result !== "exact") misses.push(`BLIND ${result}: ${c.say} -> ${JSON.stringify(understand(c.say, meds, NOW)).slice(0, 120)}`);
}
const intentCases = TEST.filter((c) => CHANGES.concat(["next", "progress", "stock"]).includes(c.kind));
const top1 = intentCases.filter((c) => guess(c.say)[0] === c.kind).length, top3 = intentCases.filter((c) => (guess(c.say) as string[]).includes(c.kind)).length;
const out = {
  blind: { cases: BLIND.length, ...blind, exactRate: wilson(blind.exact, BLIND.length), wrongRate: wilson(blind.wrong, BLIND.length) },
  cases: TEST.length, clean: { exact: wilson(clean.exact, clean.sentences), wrong: wilson(clean.wrong, clean.sentences) }, levels, classifier: { cases: intentCases.length, top1: wilson(top1, intentCases.length), top3: wilson(top3, intentCases.length) } };
fs.writeFileSync(path.resolve(import.meta.dirname, "out", "voice.json"), JSON.stringify(out, null, 1));
console.log(misses.join("\n")); console.table(levels); console.log(JSON.stringify(out.clean), JSON.stringify(out.classifier), JSON.stringify(out.blind));
