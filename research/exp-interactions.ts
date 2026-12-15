// Experiment 3: what the interaction catalogue covers, and a random sample for a pharmacist to judge.
// The catalogue says that an official label MENTIONS another medicine. Whether the sentence describes a real interaction
// needs a professional: until the sheet is filled in, no precision is claimed. Usage: npm run research:interactions
import fs from "node:fs";
import path from "node:path";
import catalogue from "../src/knowledge/catalogue.json" with { type: "json" };
import { random } from "./simulate.ts";

const OUT = path.resolve(import.meta.dirname, "out");
const SAMPLE = 120, SEED = 20_261_215;
const { ingredients, interactions, meta } = catalogue;
const name = new Map(ingredients.map((i) => [i.rxcui, i]));
const pair = (a: string, b: string) => [a, b].sort().join("-");

const pairs = new Map<string, number>();
for (const e of interactions) pairs.set(pair(e.of, e.with), (pairs.get(pair(e.of, e.with)) ?? 0) + 1);
const possible = (ingredients.length * (ingredients.length - 1)) / 2;
const both = [...pairs.values()].filter((n) => n === 2).length;
const round = (v: number) => +v.toFixed(3);
const byMatch = Object.fromEntries([...Map.groupBy(interactions, (e) => e.match)].map(([k, v]) => [k, v.length]));
const summary = {
  source: "openFDA drug labels and RxNorm", catalogue: meta.version, sha256: meta.sha256,
  ingredients: ingredients.length, labelsRead: meta.stats.labelsRead, sentences: interactions.length, byMatch,
  pairs: pairs.size, possiblePairs: possible, pairShare: round(pairs.size / possible),
  // Labels are not symmetric: many pairs are mentioned by only one of the two. The app looks at both.
  mentionedByBoth: both, mentionedByOnlyOne: pairs.size - both, oneSidedShare: round((pairs.size - both) / pairs.size),
  annotated: 0,
};
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "interactions.json"), JSON.stringify(summary, null, 1));
console.log(summary);

const FILE = path.join(OUT, "ficha-farmaceutica.csv");
if (fs.existsSync(FILE) && /;(si|no|dudoso);/i.test(fs.readFileSync(FILE, "utf8"))) {
  console.log("The sheet already has answers: it is not written again");
} else {
  const r = random(SEED);
  const sample = interactions.map((e) => ({ e, order: r() })).sort((a, b) => a.order - b.order).slice(0, SAMPLE).map((x) => x.e);
  const cell = (s: string) => `"${s.replaceAll('"', '""').replace(/\s+/g, " ").trim()}"`;
  const rows = sample.map((e, i) => [String(i + 1), cell(name.get(e.of)!.es), cell(name.get(e.with)!.es), cell(e.text), `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${e.label}`, "", "", ""].join(";"));
  const head = "n;medicina_de_la_etiqueta;medicina_mencionada;frase;fuente;interaccion_real(si/no/dudoso);gravedad(alta/media/baja);comentario";
  fs.writeFileSync(FILE, `\uFEFF${[head, ...rows].join("\r\n")}\r\n`); // the mark lets a spreadsheet read the accents
  console.log(`${rows.length} sentences to annotate in research/out/ficha-farmaceutica.csv`);
}
