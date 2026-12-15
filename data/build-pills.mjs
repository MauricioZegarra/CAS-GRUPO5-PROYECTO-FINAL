// Data pipeline of the pill photos: official sources -> checks -> src/knowledge/pills.json and public/pills/*.webp (RF-24)
//   extract    metadata of the C3PI collection (133 774 pictures, public domain) of the U.S. National Library of Medicine
//              name and strength of each code from RxNorm, through the RxNav API
//   transform  only medicines of our catalogue with one active ingredient; background removed; colour and shape measured with
//              the same code that measures the photo of the person (src/vision/pill.ts)
//   check      data contract; any violation stops the build and the previous catalogue stays in place
//   load       one JSON file inside the app and one small picture per pill, both faces side by side
// Raw answers are cached in data/raw/pills. Usage: npm run data:pills
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { measure, shrink, studioObjects } from "../src/vision/pill.ts";

const DIR = import.meta.dirname;
const RAW = path.join(DIR, "raw", "pills");
const OUT = path.join(DIR, "..", "src", "knowledge", "pills.json");
const PICTURES = path.join(DIR, "..", "public", "pills");
const ARCHIVE = "https://data.lhncbc.nlm.nih.gov/public/Pills";
/** Side in pixels of each face in the app. */
const FACE = 240;
/** The studio photos are exposed for the gray card; this makes a white pill look white on the screen. The measures use the original. */
const LIGHT = 1.16;
for (const d of [RAW, path.join(RAW, "xml"), path.join(RAW, "photo"), PICTURES]) fs.mkdirSync(d, { recursive: true });

/** Runs `work` over the items, a few at a time, so the public services are not flooded. */
async function each(items, parallel, work) {
  let next = 0;
  await Promise.all(Array.from({ length: parallel }, async () => { while (next < items.length) await work(items[next++]); }));
}
async function download(url, file) {
  if (fs.existsSync(file)) return;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url).catch(() => null);
    if (res?.ok) { fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); return; }
    if (attempt === 5) throw new Error(`${res?.status ?? "no answer"} ${url}`);
    await new Promise((r) => setTimeout(r, 900 * attempt));
  }
}

// ---------------------------------------------------------------- extract
await download(`${ARCHIVE}/ALLXML/index.html`, path.join(RAW, "index.html"));
const discs = [...fs.readFileSync(path.join(RAW, "index.html"), "utf8").matchAll(/href='(PillProjectDisc\d+)\.xml'/g)].map((m) => m[1]);
await each(discs, 6, (d) => download(`${ARCHIVE}/ALLXML/${d}.xml`, path.join(RAW, "xml", `${d}.xml`)));

const field = (xml, name) => new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1].trim().replaceAll("&amp;", "&").replaceAll("&apos;", "'") ?? "";
/** The size of the pill has the same name as the size of the file, which comes first inside <File>. */
const sizeOf = (xml) => Number(field(xml.replace(/<File>[\s\S]*?<\/File>/, ""), "Size")) || null;
/** Every picture of the collection with the fields that are used here. */
export const pictures = discs.flatMap((disc) => fs.readFileSync(path.join(RAW, "xml", `${disc}.xml`), "latin1").split("<Image>").slice(1).map((xml) => ({
  disc, ndc: field(xml, "NDC11"), part: field(xml, "Part"), kind: field(xml, "Layout") || field(xml, "Class"), file: field(xml, "Name"), maker: field(xml, "LabeledBy"),
  imprint: field(xml, "Imprint"), color: field(xml, "Color"), shape: field(xml, "Shape"), mm: sizeOf(xml),
  background: field(xml, "Background"), camera: field(xml, "Camera"), rating: field(xml, "RatingShape"),
})));
const address = (p) => `${ARCHIVE}/${p.disc}/images/${encodeURIComponent(p.file).replace(/!/g, "%21")}`;

const catalogue = JSON.parse(fs.readFileSync(path.join(DIR, "..", "src", "knowledge", "catalogue.json"), "utf8"));
const reference = pictures.filter((p) => p.kind === "MC_SPL_SPLIMAGE_V3.0" && p.part === "1");
const namesFile = path.join(RAW, "names.json");
const names = fs.existsSync(namesFile) ? JSON.parse(fs.readFileSync(namesFile, "utf8")) : {};
const unnamed = [...new Set(reference.map((p) => p.ndc))].filter((n) => !(n in names));
await each(unnamed, 6, async (ndc) => {
  const status = (await (await fetch(`https://rxnav.nlm.nih.gov/REST/ndcstatus.json?ndc=${ndc}`)).json()).ndcStatus;
  names[ndc] = [status?.rxcui ?? "", status?.conceptName ?? ""];
  await new Promise((r) => setTimeout(r, 300));
});
fs.writeFileSync(namesFile, JSON.stringify(names));

// ---------------------------------------------------------------- transform
const OTHER_NAMES = { valproate: "divalproex|valpro" };
const ingredientOf = (name) => catalogue.ingredients.find((i) => new RegExp(`\\b(${OTHER_NAMES[i.en] ?? i.en})`, "i").test(name));
/** "losartan potassium 50 MG Oral Tablet [Cozaar]" -> "50 mg". */
const strengthOf = (name) => /(\d+(?:\.\d+)?)\s*(MG|MCG|MEQ|UNT)\b/i.exec(name)?.slice(1).join(" ").toLowerCase() ?? "";
/** The same code can have two pictures: the last one of the list replaces the other. */
const chosen = new Map();
for (const p of reference) {
  const full = names[p.ndc]?.[1] ?? "", name = full.replace(/\s*\[.*\]/, "");
  const ingredient = name.includes(" / ") ? undefined : ingredientOf(name);
  // Without a strength in RxNorm the picture would not help to choose, so it is left out.
  if (ingredient && strengthOf(name) !== "") chosen.set(p.ndc, { ...p, rxcui: ingredient.rxcui, strength: strengthOf(name), form: /capsule/i.test(name) ? "capsule" : "tablet" });
}

const round = (v, d = 0) => Number(v.toFixed(d));
const pills = [], rejected = [];
async function build(p) {
  const source = path.join(RAW, "photo", `${p.ndc}.jpg`);
  await download(address(p), source);
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const planes = shrink({ data, width: info.width, height: info.height }, 512);
  // The reference photos have one uniform gray behind: its colour is read in the upper left corner.
  const corner = [planes.lab[0], planes.lab[1], planes.lab[2]];
  // A gray pill over gray needs a finer limit; a shiny one, a coarser one.
  const good = (found) => found.length === 2 && found[1].size > 0.75 * found[0].size && found.every((f) => f.symmetry >= 0.9);
  const tries = [9, 6, 14, 4].map((contrast) => studioObjects(planes, corner, contrast).sort((a, b) => b.size - a.size).slice(0, 2));
  const faces = tries.find(good);
  if (!faces) { rejected.push(`${p.ndc} ${p.color} ${p.shape}`); return; }
  faces.sort((a, b) => a.box.x + a.box.y - b.box.x - b.box.y);
  const looks = faces.map((f) => measure(planes, f.mask));
  const mean = (get) => (get(looks[0]) + get(looks[1])) / 2;
  const scale = info.width / planes.width;
  const longest = Math.max(...faces.flatMap((f) => [f.box.width, f.box.height])) * scale;
  const cells = await Promise.all(faces.map(async (f, i) => {
    const small = Buffer.from(f.mask.map((on) => on * 255));
    const alpha = await sharp(small, { raw: { width: planes.width, height: planes.height, channels: 1 } }).resize(info.width, info.height, { fit: "fill", kernel: "cubic" }).blur(1.8).extractChannel(0).raw().toBuffer();
    const rgba = Buffer.from(data);
    for (let k = 0; k < alpha.length; k++) {
      // The edge is moved half a pixel inside, so no gray of the table remains around the pill.
      rgba[k * 4 + 3] = Math.max(0, Math.min(255, (alpha[k] - 150) * 4));
      for (let c = 0; c < 3; c++) rgba[k * 4 + c] = Math.min(255, rgba[k * 4 + c] * LIGHT);
    }
    const cut = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
    const area = { left: Math.max(0, Math.round(f.box.x * scale) - 2), top: Math.max(0, Math.round(f.box.y * scale) - 2), width: 0, height: 0 };
    area.width = Math.min(info.width - area.left, Math.round(f.box.width * scale) + 4);
    area.height = Math.min(info.height - area.top, Math.round(f.box.height * scale) + 4);
    const fit = (FACE - 8) / longest;
    const face = await sharp(cut).extract(area).resize(Math.round(area.width * fit), Math.round(area.height * fit), { fit: "fill" }).png().toBuffer({ resolveWithObject: true });
    return { input: face.data, left: i * FACE + Math.round((FACE - face.info.width) / 2), top: Math.round((FACE - face.info.height) / 2) };
  }));
  await sharp({ create: { width: FACE * 2, height: FACE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(cells).webp({ quality: 78, alphaQuality: 80, effort: 5 }).toFile(path.join(PICTURES, `${p.ndc}.webp`));
  pills.push({
    id: p.ndc, rxcui: p.rxcui, strength: p.strength, form: p.form, maker: p.maker, imprint: p.imprint, color: p.color, shape: p.shape.replace(/ \(.*/, ""), mm: p.mm,
    look: [...[0, 1].flatMap((h) => [0, 1, 2].map((c) => round(mean((l) => l.colors[h][c])))), round(mean((l) => l.elongation), 2), round(mean((l) => l.fullness), 2)],
  });
}
await each([...chosen.values()], 8, build);
pills.sort((a, b) => a.id.localeCompare(b.id));

// ---------------------------------------------------------------- check (data contract)
const errors = [];
const expect = (ok, message) => { if (!ok) errors.push(message); };
const known = new Set(catalogue.ingredients.map((i) => i.rxcui));
const covered = new Set(pills.map((p) => p.rxcui));
expect(new Set(pills.map((p) => p.id)).size === pills.length, "every pill has its own code");
expect(covered.size / known.size >= 0.9, "at least 90 % of the ingredients have a photo");
expect(rejected.length / chosen.size < 0.1, `fewer than 10 % of the photos are rejected (${rejected.length} of ${chosen.size})`);
for (const p of pills) {
  expect(/^\d{11}$/.test(p.id) && known.has(p.rxcui), `${p.id}: unknown code or ingredient`);
  expect(/^\d+(\.\d+)? (mg|mcg|meq|unt)$/.test(p.strength), `${p.id}: strength "${p.strength}"`);
  expect(p.color !== "" && p.shape !== "", `${p.id}: colour or shape is missing`);
  expect(p.mm === null || (p.mm >= 3 && p.mm <= 30), `${p.id}: impossible size ${p.mm} mm`);
  expect(p.look.length === 8 && p.look.every(Number.isFinite) && p.look[6] >= 1 && p.look[7] > 0.5 && p.look[7] < 1.4, `${p.id}: impossible measures ${p.look}`);
  expect(fs.existsSync(path.join(PICTURES, `${p.id}.webp`)), `${p.id}: no picture`);
}
const bytes = pills.reduce((n, p) => n + fs.statSync(path.join(PICTURES, `${p.id}.webp`)).size, 0);
const stats = { pictures: pictures.length, references: reference.length, selected: chosen.size, rejected: rejected.length, pills: pills.length, ingredients: covered.size, megabytes: round(bytes / 1e6, 1) };
console.log(stats, "\nrejected:", rejected.slice(0, 40).join("; "));
if (errors.length > 0) { console.error(`DATA CONTRACT FAILED (${errors.length}):\n  ${errors.slice(0, 20).join("\n  ")}`); process.exit(1); }
for (const f of fs.readdirSync(PICTURES)) if (f.endsWith(".webp") && !pills.some((p) => `${p.id}.webp` === f)) fs.rmSync(path.join(PICTURES, f));
const result = {
  meta: {
    version: new Date().toISOString().slice(0, 10),
    sources: [
      { name: "C3PI pill images, U.S. National Library of Medicine", url: `${ARCHIVE}/index.html`, use: "photos, imprint, colour, shape, size" },
      { name: "RxNorm (RxNav API), U.S. National Library of Medicine", url: "https://lhncbc.nlm.nih.gov/RxNav/", use: "name and strength of each code" },
    ],
    stats, sha256: crypto.createHash("sha256").update(JSON.stringify(pills)).digest("hex"),
  },
  pills,
};
fs.writeFileSync(OUT, `{"meta":${JSON.stringify(result.meta)},"pills":[\n${pills.map((p) => JSON.stringify(Object.values(p))).join(",\n")}\n]}\n`);
// On a phone the pictures travel inside the app: Metro needs each one written as a require. The browser asks for them one by one (pillPhoto.web.ts).
fs.writeFileSync(path.join(DIR, "..", "src", "platform", "pillPhoto.ts"), `// Generated by data/build-pills.mjs. Pictures of the pills inside the app of the phone.
import type { ImageSourcePropType } from "react-native";

const PHOTOS: Record<string, ImageSourcePropType> = {
${pills.map((p) => `  "${p.id}": require("../../public/pills/${p.id}.webp"),`).join("\n")}
};
/** Official picture of a pill, both faces side by side. */
export const pillPhoto = (id: string): ImageSourcePropType => PHOTOS[id] ?? {};
`);
console.log(`saved src/knowledge/pills.json (${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
