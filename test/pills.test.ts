// Photos of pills (RF-24, RF-25): measuring one in a picture, the official list, and the live query of labels
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Readable } from "node:stream";
import { INGREDIENTS } from "../src/knowledge/interactions.ts";
import { askLabels, readLabels } from "../src/knowledge/liveMedicine.ts";
import { codeFits, look8, lookDistance, lookOf, lookOfMedicine, matchPills, PILLS, PILLS_META, pillsOf } from "../src/knowledge/pills.ts";
import type { Picture } from "../src/vision/preprocess.ts";
import { aroundBox, labDistance, readPill, toLab } from "../src/vision/pill.ts";
import { texts } from "../src/i18n/texts.ts";
import { findMedicine, medicineHandler } from "../server/medicine.mjs";

type Rgb = [number, number, number];
interface Shape { x: number; y: number; a: number; b: number; turn?: number; color: Rgb; other?: Rgb }
/** A table with the light of one side and ellipses on it. */
function draw(shapes: Shape[], table: Rgb = [70, 90, 110], width = 400, height = 300): Picture {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const light = 0.85 + (0.3 * x) / width;
    let color = table.map((v) => v * light) as Rgb;
    for (const s of shapes) {
      const t = ((s.turn ?? 0) * Math.PI) / 180, dx = x - s.x, dy = y - s.y;
      const u = (dx * Math.cos(t) + dy * Math.sin(t)) / s.a, v = (dy * Math.cos(t) - dx * Math.sin(t)) / s.b;
      if (u * u + v * v <= 1) color = u > 0 && s.other ? s.other : s.color;
    }
    data.set([...color, 255], (y * width + x) * 4);
  }
  return { data, width, height };
}
const WHITE: Rgb = [240, 238, 232], RED: Rgb = [190, 40, 45];
const problem = (p: Picture) => { const r = readPill(p); return r.ok ? "ok" : r.problem; };

test("TC-315 colour is measured as a person sees it: known values of CIELAB", () => {
  const near = (a: number[], b: number[]) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.05, `${a.join()} / ${b.join()}`));
  near(toLab(255, 255, 255), [100, 0, 0]);
  near(toLab(0, 0, 0), [0, 0, 0]);
  near(toLab(255, 0, 0), [53.24, 80.09, 67.2]);
  assert.equal(labDistance([50, 3, 4], [50, 0, 0]), 5);
});

test("TC-316 one pill is found and its shape does not depend on how it was turned", () => {
  for (const turn of [0, 30, 45, 90, 135]) {
    const r = readPill(draw([{ x: 200, y: 150, a: 70, b: 35, turn, color: WHITE }]));
    assert.ok(r.ok, String(turn));
    assert.ok(Math.abs(r.look.elongation - 2) < 0.12, `${turn}: ${r.look.elongation}`);
    assert.ok(Math.abs(r.look.fullness - 1) < 0.06);
    assert.ok(r.look.colors[0][0] > 85);
  }
  const round = readPill(draw([{ x: 120, y: 140, a: 40, b: 40, color: RED }]));
  assert.ok(round.ok && Math.abs(round.look.elongation - 1) < 0.05);
  assert.ok(round.ok && Math.abs((round.box.x + round.box.width / 2) * 400 - 120) < 4, "the box is around the pill");
});

test("TC-317 a capsule of two colours keeps both, the lighter one first", () => {
  const r = readPill(draw([{ x: 200, y: 150, a: 80, b: 34, color: RED, other: WHITE }]));
  assert.ok(r.ok);
  const [light, dark] = r.look.colors;
  assert.ok(labDistance(light, toLab(...WHITE)) < 8 && labDistance(dark, toLab(...RED)) < 8);
});

test("TC-318 a photo that cannot be measured says why, and never guesses", () => {
  assert.equal(problem(draw([])), "notFound");
  assert.equal(problem(draw([{ x: 200, y: 150, a: 5, b: 5, color: WHITE }])), "tooSmall");
  assert.equal(problem(draw([{ x: 0, y: 150, a: 70, b: 40, color: WHITE }])), "cut");
  assert.equal(problem(draw([{ x: 100, y: 150, a: 45, b: 45, color: WHITE }, { x: 300, y: 150, a: 45, b: 45, color: RED }])), "several");
});

test("TC-319 the photo that is kept is a square inside the picture, around the pill", () => {
  assert.deepEqual(aroundBox(null, 400, 300), { x: 50, y: 0, size: 300 });
  assert.deepEqual(aroundBox({ x: 0.4, y: 0.4, width: 0.2, height: 0.2 }, 400, 300), { x: 140, y: 90, size: 120 });
  for (const box of [{ x: 0, y: 0, width: 0.3, height: 0.2 }, { x: 0.8, y: 0.8, width: 0.19, height: 0.19 }, { x: 0.05, y: 0.05, width: 0.9, height: 0.9 }]) {
    const { x, y, size } = aroundBox(box, 400, 300);
    assert.ok(x >= 0 && y >= 0 && x + size <= 400 && y + size <= 300);
  }
});

test("TC-320 data contract of the official list: complete, unique and inside its ranges", () => {
  assert.equal(PILLS.length, PILLS_META.stats.pills);
  assert.equal(new Set(PILLS.map((p) => p.id)).size, PILLS.length);
  const known = new Set(INGREDIENTS.map((i) => i.rxcui));
  const pictures = new Set(fs.readdirSync(new URL("../public/pills/", import.meta.url)));
  for (const p of PILLS) {
    assert.match(p.id, /^\d{11}$/);
    assert.ok(known.has(p.rxcui), `${p.id}: ingredient ${p.rxcui}`);
    assert.ok(pictures.has(`${p.id}.webp`), `${p.id}: picture`);
    assert.ok(p.mm === null || (p.mm >= 3 && p.mm <= 30), `${p.id}: ${p.mm} mm`);
    assert.ok(p.look.elongation >= 1 && p.look.elongation < 5 && p.look.fullness > 0.7 && p.look.fullness < 1.3, p.id);
    assert.ok(!/&(amp|lt|quot|apos);/.test(p.maker + p.imprint), p.maker);
  }
  assert.equal(pictures.size, PILLS.length, "no picture without its row");
});

test("TC-321 every official pill is the most alike to itself", () => {
  for (const p of PILLS.filter((_, i) => i % 40 === 0)) assert.equal(matchPills(p.look)[0].distance, 0);
  const [p] = PILLS;
  assert.deepEqual(look8(lookOf(look8(p.look))), look8(p.look));
  assert.ok(lookDistance(p.look, { ...p.look, elongation: p.look.elongation * 1.5 }) > 1);
  const { colors: [a, b], ...rest } = p.look;
  assert.equal(lookDistance({ colors: [b, a], ...rest }, p.look), 0, "which half is the lighter one does not matter");
});

test("TC-322 the code of a pill is accepted as people type it", () => {
  for (const typed of ["L484", "l484", "L 484", "L-484", "48"]) assert.equal(codeFits(typed, "L484"), true, typed);
  for (const typed of ["TEVA;7365", "teva 7365", "7365 teva", "TEVA", "7365", ""]) assert.equal(codeFits(typed, "TEVA;7365"), true, typed);
  for (const typed of ["L485", "X"]) assert.equal(codeFits(typed, "L484"), false, typed);
  // The example shown in the field must give a result, and a useful one
  for (const lang of ["es", "en"] as const) {
    const example = /[A-Z0-9]+$/.exec(texts(lang).finder.codeHint)![0];
    assert.equal(matchPills(null, example)[0].pill.strength, "50 mg", `${lang}: ${example}`);
  }
  const { imprint, id } = PILLS.find((p) => p.imprint.length > 5)!;
  assert.ok(matchPills(null, imprint).some((m) => m.pill.id === id));
});

test("TC-323 photos offered for a medicine: its ingredient, its strength first, and none for a combination", () => {
  const list = pillsOf("Losartán 50 mg");
  assert.ok(list.length > 3);
  assert.equal(list[0].strength, "50 mg");
  assert.equal(new Set(list.map((p) => p.rxcui)).size, 1);
  assert.deepEqual(pillsOf("Amoxicilina con ibuprofeno"), []);
  assert.deepEqual(pillsOf("Vitamina inventada"), []);
  const [first] = list;
  assert.deepEqual(lookOfMedicine({ photo: `pill:${first.id}` }), first.look);
  assert.equal(lookOfMedicine({ photo: "pill:99999999999" }), null);
  assert.equal(lookOfMedicine({ photo: "data:image/jpeg;base64,AA" }), null);
  assert.deepEqual(lookOfMedicine({ look: look8(first.look) }), lookOf(look8(first.look)));
});

// ---- Live query ----
const SETID = "12345678-1234-1234-1234-123456789abc";
const label = { title: "LOSARTAN tablet", date: "Nov 1, 2026", url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${SETID}`, pictures: [`/api/medicine?label=${SETID}&picture=box%201.jpg`] };

test("TC-324 an answer with another form is left out: no address of another site reaches the screen", () => {
  assert.deepEqual(readLabels({ labels: [label] }, "https://x.org"), [{ ...label, pictures: [`https://x.org${label.pictures[0]}`] }]);
  for (const bad of [null, [], {}, { labels: {} }, { labels: [null, 3] }, { labels: [{ ...label, url: "https://evil.example/?setid=1" }] }, { labels: [{ ...label, pictures: ["https://evil.example/a.jpg"] }] }, { labels: [{ ...label, title: 5 }] }]) assert.deepEqual(readLabels(bad), []);
});

test("TC-325 the app sends only the name of the medicine, in the body and never in the address", async () => {
  const calls: [string, RequestInit][] = [];
  const answer = async (url: string, init: RequestInit) => { calls.push([url, init]); return Response.json({ labels: [label] }); };
  assert.equal((await askLabels("Losartán 50 mg", "", answer as never)).length, 1);
  assert.deepEqual([calls[0][0], calls[0][1].method, calls[0][1].body], ["/api/medicine", "POST", '{"name":"Losartán 50 mg"}']);
  await assert.rejects(askLabels("x", "", (async () => new Response("", { status: 502 }))), /502/);
});

/** The server with a false internet: what it answers and the addresses that it asked. */
async function serve(method: string, url: string, body: string, source: (url: string) => Response) {
  const asked: string[] = [], out = { status: 0, headers: {} as Record<string, unknown>, body: "" as unknown };
  const res = { writeHead: (status: number, headers: Record<string, unknown>) => { out.status = status; out.headers = headers; return res; }, end: (b: unknown) => { out.body = b; } };
  await medicineHandler(Object.assign(Readable.from([body]), { method, url }), res, (async (u: string) => { asked.push(u); return source(u); }) as never);
  return { ...out, asked };
}
const internet = (url: string): Response => {
  if (url.includes("approximateTerm")) return Response.json({ approximateGroup: { candidate: [{ rxcui: "52175", name: "losartan" }] } });
  if (url.endsWith("media.json")) return Response.json({ data: { media: [{ name: "box 1.jpg" }, { name: "../../etc/passwd" }, { name: "virus.exe" }] } });
  if (url.includes("image.cfm")) return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
  return Response.json({ data: [{ setid: SETID, title: "LOSARTAN", published_date: "Nov 1, 2026" }, { setid: "bad", title: "x", published_date: "" }] });
};

test("TC-326 the server asks the official sources and returns only pictures with a safe name", async () => {
  const r = await serve("POST", "/api/medicine", '{"name":"losartán 50 mg"}', internet);
  assert.equal(r.status, 200);
  const { labels } = JSON.parse(r.body as string) as { labels: { pictures: string[] }[] };
  assert.deepEqual(labels.map((l) => l.pictures), [[`/api/medicine?label=${SETID}&picture=box%201.jpg`]]);
  assert.equal(r.headers["Cache-Control"], "no-store");
  assert.equal(readLabels(JSON.parse(r.body as string)).length, 1, "the app understands what its server says");
  assert.deepEqual(await findMedicine("zzzz", (async () => Response.json({}))), { found: null, labels: [] });
});

test("TC-327 the server is not a door to other addresses, and a source that fails is said clearly", async () => {
  for (const url of [`/api/medicine?label=${SETID}&picture=https://evil.example/a.jpg`, `/api/medicine?label=..%2F..&picture=a.jpg`, `/api/medicine?label=${SETID}`, "/api/medicine", `/api/medicine?label=${SETID}&picture=a.svg`]) {
    const r = await serve("GET", url, "", internet);
    assert.deepEqual([r.status, r.asked], [400, []], url);
  }
  const good = await serve("GET", `/api/medicine?label=${SETID}&picture=box%201.jpg`, "", internet);
  assert.deepEqual([good.status, good.headers["Content-Type"]], [200, "image/jpeg"]);
  for (const body of ["{", "{}", '{"name":"ab"}', '{"name":"<script>"}', `{"name":"${"a".repeat(61)}"}`, `{"name":"${"a".repeat(2000)}"}`]) assert.equal((await serve("POST", "/api/medicine", body, internet)).status, 400, body.slice(0, 30));
  assert.equal((await serve("DELETE", "/api/medicine", "", internet)).status, 405);
  assert.equal((await serve("POST", "/api/medicine", '{"name":"losartan"}', () => new Response("", { status: 500 }))).status, 502);
  assert.equal((await serve("GET", `/api/medicine?label=${SETID}&picture=a.jpg`, "", () => new Response("<html>", { headers: { "content-type": "text/html" } }))).status, 502);
});
