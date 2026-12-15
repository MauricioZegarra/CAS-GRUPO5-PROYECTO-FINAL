// Consumer photos for the pill experiment: two per pill of the catalogue, chosen by chance before seeing any result.
// Source: C3PI collection (class C3PI_Test: phones, webcams and compact cameras). Saved at 900 px in research/cache/pills.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { random } from "./simulate.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const XML = path.join(ROOT, "data", "raw", "pills", "xml"), OUT = path.join(ROOT, "research", "cache", "pills");
const PER_PILL = 2;
fs.mkdirSync(OUT, { recursive: true });
const known = new Set(fs.readdirSync(path.join(ROOT, "data", "raw", "pills", "photo")).map((f) => f.slice(0, 11)));
const catalogue = process.argv.includes("--partial") ? known : new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "src", "knowledge", "pills.json"), "utf8")).pills.map((p) => p[0]));
const field = (xml, name) => new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1].trim() ?? "";
const photos = fs.readdirSync(XML).sort().flatMap((f) => fs.readFileSync(path.join(XML, f), "latin1").split("<Image>").slice(1).map((xml) => ({
  disc: f.slice(0, -4), ndc: field(xml, "NDC11"), part: field(xml, "Part"), kind: field(xml, "Class"), file: field(xml, "Name"), camera: field(xml, "Camera"), background: field(xml, "Background"), shape: field(xml, "RatingShape"),
}))).filter((p) => p.kind === "C3PI_Test" && p.part === "1" && /\.jpg$/i.test(p.file) && p.shape === "Clear" && catalogue.has(p.ndc));
const next = random(2026);
const byPill = Map.groupBy(photos, (p) => p.ndc);
const chosen = [...byPill.keys()].sort().flatMap((ndc) => {
  const own = byPill.get(ndc);
  return Array.from({ length: Math.min(PER_PILL, own.length) }, () => own.splice(Math.floor(next() * own.length), 1)[0]);
});
let i = 0, failed = 0;
const kept = [];
await Promise.all(Array.from({ length: 12 }, async () => {
  while (i < chosen.length) {
    const p = chosen[i++], name = `${p.ndc}-${p.file.replace(/\W/g, "_")}.jpg`, file = path.join(OUT, name);
    try {
      if (!fs.existsSync(file)) {
        const res = await fetch(`https://data.lhncbc.nlm.nih.gov/public/Pills/${p.disc}/images/${encodeURIComponent(p.file).replace(/!/g, "%21")}`);
        if (!res.ok) throw new Error(String(res.status));
        await sharp(Buffer.from(await res.arrayBuffer())).resize(900, 900, { fit: "inside" }).jpeg({ quality: 92 }).toFile(file);
      }
      kept.push({ ndc: p.ndc, file: name, camera: p.camera, background: p.background });
    } catch { failed++; }
  }
}));
kept.sort((a, b) => a.file.localeCompare(b.file));
fs.writeFileSync(path.join(OUT, "photos.json"), JSON.stringify(kept));
console.log({ pills: byPill.size, photos: kept.length, failed });
