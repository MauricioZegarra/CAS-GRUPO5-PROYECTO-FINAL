// Experiment 4: reading REAL medicine packages. Pictures of the official labels published by DailyMed (U.S. National Library
// of Medicine), read with the same engine, languages and clean-up as the app. Truth: ingredient and strengths of the label record.
// Usage: npm run research:ocr   (pictures are cached in research/cache)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import jpeg from "jpeg-js";
import { createScheduler, createWorker } from "tesseract.js";
import { INGREDIENTS } from "../src/knowledge/interactions.ts";
import { readLabel } from "../src/vision/label.ts";
import type { Picture } from "../src/vision/preprocess.ts";
import { prepare } from "../src/vision/preprocess.ts";
import { wilson } from "./stats.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, "research", "cache");
const PER_DRUG = 2;
fs.mkdirSync(CACHE, { recursive: true });

interface Label { set_id: string; package_label_principal_display_panel?: string[]; openfda?: { substance_name?: string[] } }
interface Sample { drug: string; rxcui: string; setid: string; file: string; strengths: string[] }

// Chosen only by file name, before seeing any result: pictures named like a package, never a chemical structure or a chart.
const PACKAGE = /label|carton|pack|box|bottle|pdp|principal|display|container|blister|\d\s*mg/i;
const OTHER = /struct|formula|chem|fig|graph|logo|mechan|chart|table|instruction/i;

async function collect(): Promise<Sample[]> {
  const listFile = path.join(CACHE, "samples.json");
  if (fs.existsSync(listFile)) return JSON.parse(fs.readFileSync(listFile, "utf8"));
  const samples: Sample[] = [];
  for (const i of INGREDIENTS) {
    const raw = path.join(ROOT, "data", "raw", `label-${i.en.replace(/\W+/g, "-")}.json`);
    const labels: Label[] = JSON.parse(fs.readFileSync(raw, "utf8")).results ?? [];
    let n = 0;
    for (const l of labels.filter((x) => x.openfda?.substance_name?.length === 1)) {
      if (n === PER_DRUG) break;
      const panel = (l.package_label_principal_display_panel ?? []).join(" ");
      const strengths = [...new Set([...panel.matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|g)(?![a-z])/gi)].map((m) => `${m[1]} ${m[2].toLowerCase()}`))];
      if (strengths.length === 0) continue;
      const res = await fetch(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${l.set_id}/media.json`);
      if (!res.ok) continue;
      const media: { url: string; name: string; mime_type: string }[] = (await res.json()).data?.media ?? [];
      const pick = media.find((m) => m.mime_type === "image/jpeg" && PACKAGE.test(m.name) && !OTHER.test(m.name));
      if (!pick) continue;
      const image = await fetch(pick.url);
      if (!image.ok) continue;
      const file = `${i.rxcui}-${n}.jpg`;
      fs.writeFileSync(path.join(CACHE, file), Buffer.from(await image.arrayBuffer()));
      samples.push({ drug: i.en, rxcui: i.rxcui, setid: l.set_id, file, strengths });
      n++;
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  fs.writeFileSync(listFile, JSON.stringify(samples, null, 1));
  return samples;
}

const toJpeg = (p: Picture) => jpeg.encode({ data: Buffer.from(p.data), width: p.width, height: p.height }, 95).data;
const samples = await collect();
console.log(`${samples.length} official package pictures of ${new Set(samples.map((s) => s.drug)).size} medicines`);

// One folder with both languages, as the app serves them
const langPath = path.join(CACHE, "lang");
fs.mkdirSync(langPath, { recursive: true });
for (const l of ["spa", "eng"]) fs.copyFileSync(path.join(ROOT, `node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`), path.join(langPath, `${l}.traineddata.gz`));
const scheduler = createScheduler();
await Promise.all(Array.from({ length: Math.min(8, os.cpus().length - 2) }, async () =>
  scheduler.addWorker(await createWorker(["spa", "eng"], 1, { langPath, cachePath: langPath, cacheMethod: "none" }))));

const VARIANTS = { original: (p: Picture) => p, prepared: prepare };
type Variant = keyof typeof VARIANTS;
const rows = await Promise.all(samples.map(async (s) => {
  const picture = jpeg.decode(fs.readFileSync(path.join(CACHE, s.file)), { useTArray: true, maxMemoryUsageInMB: 2048, maxResolutionInMP: 200 });
  const out: Record<string, unknown> = { drug: s.drug, setid: s.setid, width: picture.width, height: picture.height };
  for (const v of Object.keys(VARIANTS) as Variant[]) {
    const image = VARIANTS[v]({ data: new Uint8ClampedArray(picture.data), width: picture.width, height: picture.height });
    const { data } = await scheduler.addJob("recognize", toJpeg(image));
    const { fields, ingredients } = readLabel(data.text, "en");
    const strength = /(\d+(?:\.\d+)?) (mg|mcg|g)$/.exec(fields.name ?? "")?.[0];
    out[v] = { found: ingredients.map((i) => i.en), right: ingredients[0]?.rxcui === s.rxcui, strength: strength ?? null, strengthRight: strength !== undefined && s.strengths.includes(strength) };
  }
  return out as { drug: string; setid: string; width: number; height: number } & Record<Variant, { found: string[]; right: boolean; strength: string | null; strengthRight: boolean }>;
}));
await scheduler.terminate();

const n = rows.length;
const rate = (k: number) => { const w = wilson(k, n); return { k, n, value: +w.value.toFixed(3), low: +w.low.toFixed(3), high: +w.high.toFixed(3) }; };
const summary = Object.fromEntries((Object.keys(VARIANTS) as Variant[]).map((v) => {
  const right = rows.filter((r) => r[v].right).length, none = rows.filter((r) => r[v].found.length === 0).length;
  return [v, { medicineRight: rate(right), medicineWrong: rate(n - right - none), nothingRead: rate(none), medicineAndStrength: rate(rows.filter((r) => r[v].right && r[v].strengthRight).length) }];
}));
console.table(Object.fromEntries(Object.entries(summary).map(([v, s]) => [v, Object.fromEntries(Object.entries(s).map(([k, x]) => [k, `${x.k}/${n} = ${(100 * x.value).toFixed(1)} % [${(100 * x.low).toFixed(1)}-${(100 * x.high).toFixed(1)}]`]))])));
console.log("wrong:", rows.filter((r) => !r.prepared.right && r.prepared.found.length).map((r) => `${r.drug}->${r.prepared.found.join("+")}`).join(", "));
fs.writeFileSync(path.join(ROOT, "research", "out", "ocr.json"), JSON.stringify({ source: "DailyMed, U.S. National Library of Medicine", engine: "tesseract.js 7, spa+eng", pictures: n, medicines: new Set(rows.map((r) => r.drug)).size, summary, rows }, null, 1));
