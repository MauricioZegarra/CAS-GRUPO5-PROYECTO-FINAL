// The measurement of pills, pinned (RF-24). The experiment of research/exp-pills.ts holds only for this exact measurement: if any
// number of the vision changes, its results and the limits chosen with them are no longer true, so the change must be deliberate.
// After a deliberate change: PILL_MEASURES=write npm test, look at the difference, and run the experiment again.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import type { Picture } from "../src/vision/preprocess.ts";
import type { Lab } from "../src/vision/pill.ts";
import { aroundBox, isShadow, measure, readPill, shrink, studioObjects, toLab } from "../src/vision/pill.ts";

type Rgb = [number, number, number];
interface Shape { x: number; y: number; a: number; b: number; turn?: number; color: Rgb; other?: Rgb; kind?: "ellipse" | "capsule" | "diamond" | "half"; mark?: Rgb }
interface Scene { table: Rgb; shapes: Shape[]; width?: number; height?: number; lamp?: [x: number, y: number, curve: number]; noise?: number; shadow?: number }

/** Is the point inside the shape? `u` and `v` go from -1 to 1 along its own axes. */
const INSIDE: Record<NonNullable<Shape["kind"]>, (u: number, v: number, ratio: number) => boolean> = {
  ellipse: (u, v) => u * u + v * v <= 1,
  capsule: (u, v, ratio) => Math.abs(v) <= 1 && Math.hypot(Math.max(0, Math.abs(u) * ratio - (ratio - 1)), v) <= 1,
  diamond: (u, v) => Math.abs(u) ** 1.4 + Math.abs(v) ** 1.4 <= 1, // with round corners, as they are made
  half: (u, v) => u * u + v * v <= 1 && v > -0.1,
};

/** A table with a lamp, pills with the darker edge of a round body, their shadow and the noise of a sensor. Always the same picture. */
function draw({ table, shapes, width = 200, height = 150, lamp = [0.3, -0.1, 0.1], noise = 3, shadow = 0 }: Scene): Picture {
  const data = new Uint8ClampedArray(width * height * 4);
  let seed = 7;
  const random = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 2 ** 32 - 0.5; };
  const local = (s: Shape, x: number, y: number): [number, number] => {
    const t = ((s.turn ?? 0) * Math.PI) / 180, dx = x - s.x, dy = y - s.y;
    return [(dx * Math.cos(t) + dy * Math.sin(t)) / s.a, (dy * Math.cos(t) - dx * Math.sin(t)) / s.b];
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const X = x / width - 0.5, Y = y / height - 0.5, light = 1 + lamp[0] * X + lamp[1] * Y + lamp[2] * X * Y;
    let color = table.map((v) => v * light) as Rgb;
    for (const s of shapes) {
      const is = INSIDE[s.kind ?? "ellipse"], [u, v] = local(s, x, y);
      if (is(u, v, s.a / s.b)) {
        const edge = 1 - 0.18 * (u * u + v * v) ** 2, base = s.mark && Math.abs(u) < 0.25 && Math.abs(v) < 0.2 ? s.mark : u > 0 && s.other ? s.other : s.color;
        color = base.map((c) => c * edge) as Rgb;
      } else if (shadow > 0 && is(...local(s, x - shadow, y - shadow), s.a / s.b)) color = color.map((c) => c * 0.6) as Rgb;
    }
    data.set([...color.map((c) => c + noise * 2 * random()), 255], (y * width + x) * 4);
  }
  return { data, width, height };
}

const WOOD: Rgb = [150, 110, 75], BLUE: Rgb = [60, 80, 120], GREY: Rgb = [120, 122, 125];
const WHITE: Rgb = [238, 236, 230], PINK: Rgb = [225, 130, 140], RED: Rgb = [185, 40, 45], YELLOW: Rgb = [225, 190, 60], GREEN: Rgb = [60, 130, 80];
const SCENES: Record<string, Scene> = {
  "round white on wood": { table: WOOD, shapes: [{ x: 90, y: 70, a: 24, b: 24, color: WHITE }] },
  "oval with letters and shadow": { table: WOOD, shapes: [{ x: 110, y: 80, a: 40, b: 20, turn: 25, color: PINK, mark: RED }], shadow: 6 },
  "capsule of two colours, almost vertical": { table: GREY, shapes: [{ x: 100, y: 75, a: 42, b: 15, turn: 80, kind: "capsule", color: RED, other: WHITE }], shadow: 4 },
  "diamond": { table: BLUE, shapes: [{ x: 100, y: 75, a: 36, b: 26, turn: 10, kind: "diamond", color: YELLOW }] },
  "dark pill on dark blue, strong lamp": { table: BLUE, shapes: [{ x: 70, y: 90, a: 26, b: 20, turn: 120, color: GREEN }], lamp: [0.8, 0.4, 0.5], noise: 6 },
  "little contrast": { table: [205, 200, 190], shapes: [{ x: 100, y: 75, a: 30, b: 22, color: WHITE }], shadow: 5, noise: 2 },
  "the large one and a small one": { table: GREY, shapes: [{ x: 70, y: 70, a: 30, b: 20, color: WHITE }, { x: 160, y: 110, a: 14, b: 14, color: RED }] },
  "two of similar size": { table: GREY, shapes: [{ x: 60, y: 70, a: 25, b: 25, color: WHITE }, { x: 145, y: 80, a: 20, b: 20, color: RED }] },
  "half a pill": { table: WOOD, shapes: [{ x: 100, y: 75, a: 34, b: 34, kind: "half", turn: 30, color: WHITE }] },
  "cut on the right": { table: WOOD, shapes: [{ x: 190, y: 75, a: 30, b: 20, color: WHITE }] },
  "cut below, with another inside": { table: WOOD, shapes: [{ x: 60, y: 148, a: 30, b: 20, color: WHITE }, { x: 130, y: 60, a: 22, b: 22, color: PINK }] },
  "empty table": { table: WOOD, shapes: [], lamp: [0.9, -0.6, 0.4] },
  "very small": { table: WOOD, width: 240, height: 180, shapes: [{ x: 100, y: 75, a: 3.5, b: 3.5, color: WHITE }], noise: 1 },
  "large photo": { table: WOOD, width: 900, height: 640, shapes: [{ x: 500, y: 300, a: 130, b: 80, turn: 60, color: PINK, other: WHITE }], shadow: 14 },
};

const MEASURES = new URL("./pill-measures.json", import.meta.url);
/** The same number of decimals that any processor repeats. */
const rounded = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_, x: unknown) => (typeof x === "number" ? Math.round(x * 1e6) / 1e6 : x)));
const close = (seen: unknown, right: unknown, what: string): void => {
  if (typeof right === "number") assert.ok(Math.abs((seen as number) - right) < 5e-6, `${what}: ${String(seen)} / ${right}`);
  else if (right !== null && typeof right === "object") {
    assert.deepEqual(Object.keys(seen as object), Object.keys(right), what);
    for (const [k, v] of Object.entries(right)) close((seen as Record<string, unknown>)[k], v, `${what}.${k}`);
  } else assert.equal(seen, right, what);
};

test("TC-369 the measurement of fourteen photos is exactly the one that the experiment evaluated", () => {
  const seen = Object.fromEntries(Object.entries(SCENES).map(([name, scene]) => [name, rounded(readPill(draw(scene)))]));
  if (process.env.PILL_MEASURES === "write") fs.writeFileSync(MEASURES, `${JSON.stringify(seen, null, 1)}\n`);
  close(seen, JSON.parse(fs.readFileSync(MEASURES, "utf8")), "photo");
});

test("TC-370 what is measured is what was drawn: sides, outline, colours and place", () => {
  const read = (name: string) => { const r = readPill(draw(SCENES[name])); assert.ok(r.ok, `${name}: ${r.ok ? "" : r.problem}`); return r; };
  const round = read("round white on wood"), oval = read("oval with letters and shadow"), capsule = read("capsule of two colours, almost vertical"), diamond = read("diamond"), large = read("large photo");
  const near = (value: number, right: number, margin: number, what: string) => { assert.ok(Math.abs(value - right) <= margin, `${what}: ${value} / ${right}`); };
  near(round.look.elongation, 1, 0.06, "round");
  near(oval.look.elongation, 2, 0.15, "the shadow and the letters do not change the shape");
  near(capsule.look.elongation, 42 / 15, 0.3, "capsule: its dark ends measure a little shorter");
  assert.ok(capsule.look.fullness > 1.05 && diamond.look.fullness < 0.9, "a capsule fills more than an ellipse and a diamond less");
  assert.ok(capsule.look.colors[0][0] - capsule.look.colors[1][0] > 30 && capsule.look.colors[1][1] > 35, "white and red");
  near((large.box.x + large.box.width / 2) * 900, 500, 12, "place in a large photo");
  const problems = Object.keys(SCENES).map((name) => { const r = readPill(draw(SCENES[name])); return r.ok ? null : r.problem; });
  assert.deepEqual([problems[7], problems[8], problems[9], problems[11], problems[12]], ["several", "unclear", "cut", "notFound", "tooSmall"]);
});

test("TC-371 colours against values calculated apart with the formulas of the standard", () => {
  // CIE 15, white D65, matrix of sRGB (IEC 61966-2-1). Calculated with another program.
  const known: [Rgb, Lab][] = [
    [[0, 255, 0], [87.734722, -86.182716, 83.179321]], [[0, 0, 255], [32.297011, 79.18752, -107.860162]], [[128, 64, 32], [34.724816, 25.000032, 31.372063]],
    [[12, 200, 99], [71.066643, -63.457311, 38.848089]], [[10, 11, 5], [2.843881, -1.106049, 2.185897]], [[3, 2, 6], [0.685813, 0.817724, -1.421684]], [[240, 238, 232], [94.098486, -0.375774, 3.133984]],
  ];
  for (const [rgb, lab] of known) toLab(...rgb).forEach((v, i) => { assert.ok(Math.abs(v - lab[i]) < 2e-3, `${rgb.join()}: ${v} / ${lab[i]}`); });
});

test("TC-372 a large photo is made small with the average of each block, and no pixel is left out", () => {
  // 5 x 4 pixels into 2 x 1: columns 0-1 and 2-4, rows 0-1; red is the column times 10 and green the row times 10.
  const data = new Uint8ClampedArray(5 * 4 * 4);
  for (let p = 0; p < 20; p++) data.set([(p % 5) * 10, Math.floor(p / 5) * 10, 200, 255], p * 4);
  const small = shrink({ data, width: 5, height: 4 }, 2);
  assert.deepEqual([small.width, small.height], [2, 1]);
  const expected = [...toLab(5, 5, 200), ...toLab(30, 5, 200)].map(Math.fround);
  assert.deepEqual([...small.lab], expected);
  const same = shrink({ data, width: 5, height: 4 });
  assert.deepEqual([same.width, same.height, ...same.lab.slice(57)], [5, 4, ...[...toLab(40, 30, 200)].map(Math.fround)], "a small photo is not changed");
  assert.equal(shrink({ data: new Uint8ClampedArray(840 * 2 * 4), width: 840, height: 2 }).width, 420);
});

/** An exact picture with colours by letter, to check the official photos, which have one colour behind. */
function letters(rows: string[], colors: Record<string, Lab>) {
  const width = rows[0].length, height = rows.length, lab = new Float32Array(width * height * 3);
  rows.forEach((row, y) => { Array.from(row).forEach((c, x) => { lab.set(colors[c], (y * width + x) * 3); }); });
  return { width, height, lab };
}

test("TC-373 official photos: every object apart, with its holes filled and without the dust", () => {
  const planes = letters([
    "............", ".aaaaa......", ".a...a..bb..", ".a...a..bb..", ".aaaaa......", "...........d", "............",
  ], { ".": [50, 0, 0], a: [80, 0, 0], b: [50, 20, 0], d: [50, 0, 60] });
  const found = studioObjects(planes, [50, 0, 0], 10);
  assert.deepEqual(found.map((f) => [f.box, f.size, f.symmetry]), [[{ x: 1, y: 1, width: 5, height: 4 }, 20, 1], [{ x: 8, y: 2, width: 2, height: 2 }, 4, 1]]);
  assert.deepEqual(studioObjects(planes, [50, 0, 0], 20).length, 1, "a difference equal to the limit is still the table");
  assert.deepEqual(studioObjects(planes, [50, 0, 0], 30), []);
  const look = measure(planes, found[0].mask);
  assert.equal(look.elongation, 1.25);
  assert.ok(Math.abs(look.fullness - 4 / Math.PI) < 1e-9, "a rectangle fills more than its ellipse");
});

test("TC-374 touching the edge, half turn and diagonal: the small geometry", () => {
  const objects = (rows: string[]) => studioObjects(letters(rows, { ".": [0, 0, 0], a: [90, 0, 0] }), [0, 0, 0], 5);
  const ring = objects(["aaa", "a.a", "a.a"]);
  assert.equal(ring[0].size, 7, "an opening to the edge is not a hole");
  assert.equal(objects(["....", ".a..", "..a.", "...."]).length, 2, "two that touch only at a corner are two");
  assert.equal(objects(["aa", "aa"]).length, 1);
  const corner = objects([".....", ".a...", ".a...", ".aaa.", "....."])[0];
  assert.ok(corner.symmetry < 0.9, `an L is not a pill: ${corner.symmetry}`);
  // Half and centre of the square that is kept.
  assert.deepEqual(aroundBox(null, 301, 400), { x: 0, y: 50, size: 301 });
  assert.deepEqual(aroundBox({ x: 0.5, y: 0.1, width: 0.1, height: 0.3 }, 1000, 500), { x: 438, y: 13, size: 225 });
  assert.deepEqual(aroundBox({ x: 0.9, y: 0.9, width: 0.1, height: 0.1 }, 100, 100), { x: 85, y: 85, size: 15 });
});

test("TC-375 a shadow is the table with less light; a darker object of another colour is not", () => {
  const table: Lab = [80, 10, 20];
  assert.equal(isShadow([40, 5, 10], table), true, "half the light and half the colour");
  assert.equal(isShadow([75, 9.375, 18.75], table), false, "94 % of the light is the table itself");
  assert.equal(isShadow([74, 9.25, 18.5], table), true, "92 % is already a shadow");
  // With half the light, the colour may be up to 7 away from the one expected; with all of it taken, up to 9.
  assert.equal(isShadow([40, 5 + 6.9, 10], table), true);
  assert.equal(isShadow([40, 5 + 7.1, 10], table), false);
  assert.equal(isShadow([40, 5, 10 - 6.9], table), true);
  assert.equal(isShadow([40, 5, 10 - 7.1], table), false);
  assert.equal(isShadow([0, 8.9, 0], table), true);
  assert.equal(isShadow([0, 9.1, 0], table), false);
  assert.equal(isShadow([-3, 0, 8.9], table), true, "a value below black counts as black");
  assert.equal(isShadow([0.5, 0, 0], [0, 0, 0]), true, "a black table does not divide by zero");
});

test("TC-376 two objects at opposite edges are two, even if their pixels are consecutive in memory", () => {
  const objects = (rows: string[]) => studioObjects(letters(rows, { ".": [0, 0, 0], a: [90, 0, 0] }), [0, 0, 0], 5);
  assert.deepEqual(objects(["...a", "a...", "...."]).map((f) => [f.box.x, f.box.y, f.box.width, f.box.height]), [[3, 0, 1, 1], [0, 1, 1, 1]]);
  assert.deepEqual(objects(["....", "..aa", "aa.."]).map((f) => [f.box.width, f.box.height, f.size]), [[2, 1, 2], [2, 1, 2]]);
  assert.deepEqual(objects(["a..", "a..", "a.."]).map((f) => f.box), [{ x: 0, y: 0, width: 1, height: 3 }]);
});
