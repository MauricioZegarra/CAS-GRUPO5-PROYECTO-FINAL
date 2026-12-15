// How well a home photo finds its pill (RF-25). Photos: class C3PI_Test of the U.S. National Library of Medicine, taken with phones,
// webcams and compact cameras over different tables; two per pill, chosen by chance before seeing any result (research/pill-photos.mjs).
// The pills are split in two halves by their code. The first one fits the usual error of a photo (SPREAD) and the limit of "looks like
// yours"; the second one is only measured. Question by question:
//   1. can the photo be measured?   2. is the pill among the first ones, by its look alone, and with the code typed?
//   3. with five medicines of a person, does the app point to the right one, and does it stay silent with a pill of somebody else?
// Usage: npm run research:pills
import fs from "node:fs";
import path from "node:path";
import jpeg from "jpeg-js";
import type { Spread } from "../src/knowledge/pills.ts";
import { lookDistance, matchPills, PILLS, plainCode } from "../src/knowledge/pills.ts";
import type { PillLook } from "../src/vision/pill.ts";
import { readPill } from "../src/vision/pill.ts";
import { random } from "./simulate.ts";
import { grouped } from "./stats.ts";

const DIR = path.join(import.meta.dirname, "cache", "pills"), OUT = path.join(import.meta.dirname, "out", "pills.json"), READ = path.join(DIR, "readings.json");
interface Photo { ndc: string; file: string; camera: string; background: string }
interface Read extends Photo { look: PillLook | null; problem: string | null; ms: number }

const byId = new Map(PILLS.map((p) => [p.id, p]));
const photos = (JSON.parse(fs.readFileSync(path.join(DIR, "photos.json"), "utf8")) as Photo[]).filter((p) => byId.has(p.ndc));
let reads: Read[];
if (fs.existsSync(READ) && !process.argv.includes("--again")) reads = JSON.parse(fs.readFileSync(READ, "utf8")) as Read[];
else {
  reads = photos.map((p) => {
    const { data, width, height } = jpeg.decode(fs.readFileSync(path.join(DIR, p.file)), { useTArray: true });
    const start = performance.now();
    const r = readPill({ data: new Uint8ClampedArray(data), width, height });
    return { ...p, look: r.ok ? r.look : null, problem: r.ok ? null : r.problem, ms: performance.now() - start };
  });
  fs.writeFileSync(READ, JSON.stringify(reads));
}

/** Half of each pill: by its code, so both photos of a pill are always on the same side. */
const inFit = (ndc: string) => Array.from(ndc).reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 2 === 0;
const measured = reads.filter((r): r is Read & { look: PillLook } => r.look !== null);
const fit = measured.filter((r) => inFit(r.ndc)), test = measured.filter((r) => !inFit(r.ndc));

// ------------------------------------------------------------ fit: usual error of each measure, as 1.48 x median absolute error
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const robust = (v: number[]) => 1.4826 * median(v.map(Math.abs));
const light = (l: PillLook) => (l.colors[0][0] + l.colors[1][0]) / 2;
const errors = fit.map((r) => {
  const a = r.look, b = byId.get(r.ndc)!.look;
  return { light: light(a) - light(b), a: a.colors[0][1] - b.colors[0][1], b: a.colors[0][2] - b.colors[0][2], long: Math.log(a.elongation / b.elongation), full: a.fullness - b.fullness };
});
const fitted: Spread = {
  light: robust(errors.map((e) => e.light)), chroma: Math.hypot(robust(errors.map((e) => e.a)), robust(errors.map((e) => e.b))) / Math.SQRT2,
  long: Math.max(0.04, robust(errors.map((e) => e.long))), full: Math.max(0.03, robust(errors.map((e) => e.full))),
};

// ------------------------------------------------------------ test: position of the right pill in the whole list
function ranks(rows: typeof test, s: Spread) {
  return rows.map((r) => {
    const right = byId.get(r.ndc)!, own = lookDistance(r.look, right.look, s);
    // Pills of the same medicine and strength with the same look are the same answer for the person.
    return 1 + PILLS.filter((p) => p.id !== right.id && lookDistance(r.look, p.look, s) < own).length;
  });
}
/** Intervals resample whole pills: two photos, or twenty rounds, of one pill are not independent. */
interface Ranked { ndc: string; rank: number }
const share = (v: Ranked[], top: number) => grouped(v, (x) => x.ndc, (x) => x.rank <= top);
const look: Ranked[] = ranks(test, fitted).map((rank, i) => ({ ndc: test[i].ndc, rank }));
const coded = test.filter((r) => plainCode(byId.get(r.ndc)!.imprint) !== "").map((r) => {
  const pill = byId.get(r.ndc)!, code = pill.imprint.split(";").find((p) => plainCode(p).length > 1) ?? pill.imprint;
  return { ndc: r.ndc, onlyCode: matchPills(null, code).length, rank: 1 + matchPills(r.look, code).findIndex((m) => m.pill.id === pill.id) };
});

// ------------------------------------------------------------ five medicines of a person
const next = random(2026), pick = <T>(list: T[]) => list[Math.floor(next() * list.length)];
interface Trial { ndc: string; right: boolean; nearest: number; own: boolean }
/** `own`: the pill of the photo is one of the five. */
function trials(rows: typeof test, own: boolean, rounds: number): Trial[] {
  return rows.flatMap((r) => Array.from({ length: rounds }, () => {
    const right = byId.get(r.ndc)!, five = own ? [right] : [];
    while (five.length < 5) { const p = pick(PILLS); if (p.rxcui !== right.rxcui && !five.some((x) => x.rxcui === p.rxcui)) five.push(p); }
    const [best] = five.map((p) => ({ id: p.id, d: lookDistance(r.look, p.look, fitted) })).sort((a, b) => a.d - b.d);
    return { ndc: r.ndc, right: best.id === right.id, nearest: best.d, own };
  }));
}
/** Highest distance that accepts at most 5 % of the pills of somebody else, chosen with the first half. */
const strangers = trials(fit, false, 4).map((x) => x.nearest).sort((a, b) => a - b);
const limit = strangers[Math.floor(strangers.length * 0.05)];
const mine = trials(test, true, 4), others = trials(test, false, 4);
const of = (rows: Trial[], hit: (x: Trial) => boolean) => grouped(rows, (x) => x.ndc, hit);
const five = {
  limit,
  nearestIsRight: of(mine, (x) => x.right),
  saysTheRightOne: of(mine, (x) => x.right && x.nearest <= limit),
  saysAnotherOfMine: of(mine, (x) => !x.right && x.nearest <= limit),
  acceptsAStranger: of(others, (x) => x.nearest <= limit),
};

// ------------------------------------------------------------ the same, when the person photographed the own pills before (phone against phone)
/** Two photos of the same pill, taken by somebody: the first one is the saved one and the last one is the new one. */
const pairs = (rows: typeof test) => Map.groupBy(rows, (r) => r.ndc).entries().filter(([, v]) => v.length > 1).map(([ndc, v]) => ({ ndc, rxcui: byId.get(ndc)!.rxcui, saved: v[0].look, seen: v[v.length - 1].look })).toArray();
function ownTrials(rows: ReturnType<typeof pairs>, own: boolean, rounds: number): Trial[] {
  return rows.flatMap((r) => Array.from({ length: rounds }, () => {
    const five = own ? [r] : [];
    while (five.length < 5) { const p = pick(rows); if (p.rxcui !== r.rxcui && !five.some((x) => x.rxcui === p.rxcui)) five.push(p); }
    const [best] = five.map((p) => ({ id: p.ndc, d: lookDistance(r.seen, p.saved, fitted) })).sort((a, b) => a.d - b.d);
    return { ndc: r.ndc, right: best.id === r.ndc, nearest: best.d, own };
  }));
}
const ownStrangers = ownTrials(pairs(fit), false, 20).map((x) => x.nearest).sort((a, b) => a - b);
const ownLimit = ownStrangers[Math.floor(ownStrangers.length * 0.05)];
const ownMine = ownTrials(pairs(test), true, 20), ownOthers = ownTrials(pairs(test), false, 20);
const fiveOwnPhotos = {
  pills: { fit: pairs(fit).length, test: pairs(test).length }, limit: ownLimit,
  nearestIsRight: of(ownMine, (x) => x.right), saysTheRightOne: of(ownMine, (x) => x.right && x.nearest <= ownLimit),
  saysAnotherOfMine: of(ownMine, (x) => !x.right && x.nearest <= ownLimit), acceptsAStranger: of(ownOthers, (x) => x.nearest <= ownLimit),
};

const reasons = Object.fromEntries(Map.groupBy(reads, (r) => r.problem ?? "measured").entries().map(([k, v]) => [k, v.length]));
const ms = reads.map((r) => r.ms).sort((a, b) => a - b);
const out = {
  photos: reads.length, pills: new Set(reads.map((r) => r.ndc)).size, catalogue: PILLS.length, reasons, measured: grouped(reads, (r) => r.ndc, (r) => r.look !== null), milliseconds: { median: median(ms), p95: ms[Math.floor(ms.length * 0.95)] },
  split: { fit: fit.length, test: test.length }, spread: fitted,
  byLook: { top1: share(look, 1), top5: share(look, 5), top10: share(look, 10), top50: share(look, 50), medianRank: median(look.map((x) => x.rank)) },
  withCode: { photos: coded.length, top1: share(coded, 1), top5: share(coded, 5), candidatesOfTheCodeAlone: median(coded.map((c) => c.onlyCode)) },
  fiveMedicines: five, fiveOwnPhotos,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, (_, v: unknown) => (typeof v === "number" ? Number(v.toFixed(3)) : v), 1));
