// Finds one pill in a photo and measures its colour and its shape (RF-24). Plain arrays in and out: the same code runs in the app,
// in the tests, in the pipeline that measures the official photos and in the experiment that evaluates it.
import type { Picture } from "./preprocess.ts";

/** Colour in CIELAB, where a distance is close to the difference that a person sees. */
export type Lab = [l: number, a: number, b: number];

/** What is measured of one pill. The size is not here: a photo has no scale. */
export interface PillLook {
  /** Colours of both halves along the pill; equal when the pill has one colour. Lighter half first. */
  colors: [Lab, Lab];
  /** Long side divided by short side: 1 is round. */
  elongation: number;
  /** Area divided by the area of the ellipse with the same sides: 1 is an ellipse, 1.15 a capsule, below 1 a diamond. */
  fullness: number;
}

/** Why a photo cannot be measured, to tell the person what to change. */
export type PillProblem = "notFound" | "tooSmall" | "cut" | "several" | "unclear";
export type PillReading = { ok: true; look: PillLook; box: Box } | { ok: false; problem: PillProblem };
export interface Box { x: number; y: number; width: number; height: number }

const SIDE = 420;
/** Share of the picture of the smallest pill that can be measured. */
const MIN_AREA = 0.0012;
/** Difference with the background that always counts as another object. */
const MIN_CONTRAST = 6;

const linear = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const LINEAR = Float64Array.from({ length: 256 }, (_, v) => linear(v));
const cube = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

/** sRGB to CIELAB with the D65 white. */
export function toLab(r: number, g: number, b: number): Lab {
  const [R, G, B] = [LINEAR[r], LINEAR[g], LINEAR[b]];
  const x = cube((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const y = cube(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const z = cube((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export const labDistance = (p: Lab, q: Lab): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

export interface Planes { width: number; height: number; lab: Float32Array }

/** Averages blocks of pixels until the long side fits in `side`: faster, and it removes the noise of the sensor. */
export function shrink({ data, width, height }: Picture, side = SIDE): Planes {
  const step = Math.max(1, Math.max(width, height) / side);
  const w = Math.floor(width / step), h = Math.floor(height / step);
  const lab = new Float32Array(w * h * 3);
  const block = (i: number): [from: number, to: number] => { const from = Math.floor(i * step); return [from, Math.max(from + 1, Math.floor((i + 1) * step))]; };
  for (let p = 0; p < w * h; p++) {
    const x = p % w, [x0, x1] = block(x), [y0, y1] = block((p - x) / w);
    const sum = [0, 0, 0];
    for (let v = y0; v < y1; v++) for (let q = (v * width + x0) * 4; q < (v * width + x1) * 4; q += 4) { sum[0] += data[q]; sum[1] += data[q + 1]; sum[2] += data[q + 2]; }
    const n = (x1 - x0) * (y1 - y0);
    lab.set(toLab(...(sum.map((s) => Math.round(s / n)) as Lab)), p * 3);
  }
  return { width: w, height: h, lab };
}

const median = (values: number[]): number => values.sort((a, b) => a - b)[values.length >> 1];

/** Terms of a curved surface over the picture, with coordinates from -1 to 1. */
const terms = (u: number, v: number): number[] => [1, u, v, u * u, u * v, v * v, u * u * u, u * u * v, u * v * v, v * v * v];
const TERMS = terms(0, 0).length;

/** Solves the normal equations of a least squares fit (Gauss, with the largest pivot). One column of `right` per channel. */
function solve(left: number[][], right: number[][]): number[][] {
  const rows = left.map((row, i) => [...row, ...right[i]]);
  for (let i = 0; i < TERMS; i++) {
    let pivot = i;
    for (let j = i + 1; j < TERMS; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j;
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    for (let j = 0; j < TERMS; j++) {
      if (j === i) continue;
      const k = rows[j][i] / rows[i][i];
      for (let c = i; c < rows[i].length; c++) rows[j][c] -= k * rows[i][c];
    }
  }
  return rows.map((row, i) => row.slice(TERMS).map((v) => v / row[i]));
}

/**
 * Colour of the table at each point, as a curved surface: the light of a lamp changes along the table, so one colour is not enough.
 * The fit is repeated without the points that are far from it, so the pill does not pull the surface (least trimmed squares).
 */
function background({ width, height, lab }: Planes): (x: number, y: number) => Lab {
  const at = (x: number, y: number) => terms((2 * x) / width - 1, (2 * y) / height - 1);
  const points: { t: number[]; color: Lab }[] = [];
  for (let y = 2; y < height; y += 5) for (let x = 2; x < width; x += 5) {
    const p = (y * width + x) * 3;
    points.push({ t: at(x, y), color: [lab[p], lab[p + 1], lab[p + 2]] });
  }
  let used = points, fit: number[][] = [];
  const value = (t: number[]) => [0, 1, 2].map((c) => t.reduce((s, v, i) => s + v * fit[i][c], 0)) as Lab;
  for (let round = 0; round < 5; round++) {
    const left = Array.from({ length: TERMS }, (_, i) => Array.from({ length: TERMS }, (__, j) => used.reduce((s, p) => s + p.t[i] * p.t[j], i === j ? 1e-6 : 0)));
    const right = Array.from({ length: TERMS }, (_, i) => [0, 1, 2].map((c) => used.reduce((s, p) => s + p.t[i] * p.color[c], 0)));
    fit = solve(left, right);
    const errors = points.map((p) => labDistance(p.color, value(p.t)));
    const limit = Math.max(2, 2.5 * median([...errors]));
    used = points.filter((_, i) => errors[i] <= limit);
  }
  return (x, y) => value(at(x, y));
}

interface Blob { pixels: number[]; box: Box }

/** Groups of touching pixels of the mask. */
function components(mask: Uint8Array, width: number, height: number, value = 1): Blob[] {
  const seen = new Uint8Array(mask.length), blobs: Blob[] = [];
  const grow = (start: number): Blob => {
    const pixels = [start];
    let x0 = width, x1 = 0, y0 = height, y1 = 0;
    const visit = (q: number, inside: boolean) => { if (inside && !seen[q] && mask[q] === value) { seen[q] = 1; pixels.push(q); } };
    seen[start] = 1;
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i], x = p % width, y = (p - x) / width;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      visit(p - 1, x > 0); visit(p + 1, x < width - 1); visit(p - width, y > 0); visit(p + width, y < height - 1);
    }
    return { pixels, box: { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 } };
  };
  for (let start = 0; start < mask.length; start++) if (mask[start] === value && !seen[start]) blobs.push(grow(start));
  return blobs;
}

const touches = ({ x, y, width, height }: Box, w: number, h: number) => x === 0 || y === 0 || x + width === w || y + height === h;

/** A shadow is the same table with less light: darker, and with its colour fading in the same proportion. */
const isShadow = (seen: Lab, table: Lab): boolean => {
  const light = Math.max(0, seen[0]) / Math.max(1, table[0]);
  return light < 0.93 && Math.hypot(seen[1] - table[1] * light, seen[2] - table[2] * light) < 5 + 4 * (1 - light);
};

/** Share of the mask that stays on itself after half a turn around its centre. Pills are symmetric; a shadow on one side breaks it. */
function symmetry(mask: Uint8Array, width: number): number {
  const { n, mx, my } = moments(mask, width);
  let kept = 0;
  mask.forEach((on, p) => {
    if (!on) return;
    const x = Math.round(2 * mx - (p % width)), y = Math.round(2 * my - Math.floor(p / width));
    if (mask[y * width + x]) kept++;
  });
  return kept / n;
}

interface Found { mask: Uint8Array; box: Box; size: number; symmetry: number }

/** Contrast, as a share of the strongest of the blob, where the edge of the pill may be. */
const EDGES = [0.25, 0.4, 0.55];

/** Objects over the table. Each one is cut in several ways, with and without its shadow, and the most symmetric cut stays. */
function segment(planes: Planes): Found[] {
  const { width, height, lab } = planes;
  const behind = background(planes);
  const distance = new Float32Array(width * height), shadow = new Uint8Array(width * height);
  for (let p = 0; p < distance.length; p++) {
    const table = behind(p % width, Math.floor(p / width));
    const seen: Lab = [lab[p * 3], lab[p * 3 + 1], lab[p * 3 + 2]];
    distance[p] = labDistance(seen, table);
    shadow[p] = isShadow(seen, table) ? 1 : 0;
  }
  const noise = median([...distance].filter((_, i) => i % 7 === 0));
  const rough = components(Uint8Array.from(distance, (d) => (d > Math.max(MIN_CONTRAST, 4 * noise) ? 1 : 0)), width, height);
  return rough.filter((b) => b.pixels.length > 30).map((blob) => {
    const strong = blob.pixels.map((p) => distance[p]).sort((x, y) => x - y)[Math.floor(blob.pixels.length * 0.8)];
    const cuts = [0, 1].flatMap((noShadow) => EDGES.map((edge): Found | null => {
      const mask = new Uint8Array(width * height);
      for (const p of blob.pixels) if (distance[p] > edge * strong && !(noShadow && shadow[p])) mask[p] = 1;
      const main = components(mask, width, height).reduce<Blob | null>((best, c) => (c.pixels.length > (best?.pixels.length ?? 0) ? c : best), null);
      if (!main || main.pixels.length < 0.2 * blob.pixels.length) return null;
      const full = fillHoles(main, width, height);
      return { mask: full, box: main.box, size: main.pixels.length, symmetry: symmetry(full, width) };
    })).filter((c) => c !== null);
    return cuts.reduce((best, c) => (c.symmetry > best.symmetry + 0.01 ? c : best), cuts[0]);
  });
}

/** Letters and shines leave holes inside the pill: everything enclosed belongs to it. */
function fillHoles(blob: Blob, width: number, height: number): Uint8Array {
  const own = new Uint8Array(width * height);
  for (const p of blob.pixels) own[p] = 1;
  for (const hole of components(own, width, height, 0)) if (!touches(hole.box, width, height)) for (const p of hole.pixels) own[p] = 1;
  return own;
}

/** Size and direction of the mask from its second moments; they do not depend on how the pill was turned. */
function moments(mask: Uint8Array, width: number) {
  let n = 0, mx = 0, my = 0;
  mask.forEach((on, p) => { if (on) { n++; mx += p % width; my += Math.floor(p / width); } });
  mx /= n; my /= n;
  let xx = 0, yy = 0, xy = 0;
  mask.forEach((on, p) => {
    if (!on) return;
    const dx = (p % width) - mx, dy = Math.floor(p / width) - my;
    xx += dx * dx; yy += dy * dy; xy += dx * dy;
  });
  return { n, mx, my, angle: Math.atan2(2 * xy, xx - yy) / 2 };
}

/** Measures the pill of a mask: sides along its own axes and the colour of each half. */
export function measure(planes: Planes, mask: Uint8Array): PillLook {
  const { width, lab } = planes;
  const { n, mx, my, angle } = moments(mask, width);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const along: number[] = [], across: number[] = [], where: number[] = [];
  mask.forEach((on, p) => {
    if (!on) return;
    const dx = (p % width) - mx, dy = Math.floor(p / width) - my;
    along.push(dx * cos + dy * sin); across.push(dy * cos - dx * sin); where.push(p);
  });
  const span = (v: number[]) => v.reduce((m, x) => Math.max(m, x), -Infinity) - v.reduce((m, x) => Math.min(m, x), Infinity) + 1;
  const first = span(along), second = span(across);
  const long = Math.max(first, second), short = Math.min(first, second);
  // The edge of the pill is in shadow: the colour comes from the inner part of each half.
  const half = (side: 1 | -1): Lab => {
    const channels: [number[], number[], number[]] = [[], [], []];
    where.forEach((p, i) => {
      const u = (along[i] / first) * 2 * side, v = Math.abs(across[i] / second) * 2;
      if (u > 0.12 && u < 0.75 && v < 0.6) for (let c = 0; c < 3; c++) channels[c].push(lab[p * 3 + c]);
    });
    return channels.map(median) as Lab;
  };
  const colors = [half(1), half(-1)].sort((p, q) => q[0] - p[0]) as [Lab, Lab];
  return { colors, elongation: long / short, fullness: n / ((Math.PI / 4) * long * short) };
}

/** Below these values the mask is not the outline of a pill, and guessing would be dangerous. */
const MIN_SYMMETRY = 0.9, FULLNESS: [number, number] = [0.78, 1.25];

/** Objects of a studio photo, where the background is one exact colour: the reference pictures of the catalogue. */
export function studioObjects(planes: Planes, table: Lab, contrast: number): Found[] {
  const { width, height, lab } = planes;
  const mask = Uint8Array.from({ length: width * height }, (_, p) => (labDistance([lab[p * 3], lab[p * 3 + 1], lab[p * 3 + 2]], table) > contrast ? 1 : 0));
  return components(mask, width, height).filter((b) => b.pixels.length > 0.02 * mask.length).map((b) => {
    const full = fillHoles(b, width, height);
    return { mask: full, box: b.box, size: full.reduce((n, v) => n + v, 0), symmetry: symmetry(full, width) };
  });
}

/** Finds the pill of a photo. The photo must have one pill, away from the edge, over a plain surface. */
export function readPill(picture: Picture): PillReading {
  const planes = shrink(picture);
  const { width, height } = planes;
  const found = segment(planes).sort((a, b) => b.size - a.size);
  const inside = found.filter((b) => !touches(b.box, width, height));
  const pill = inside.at(0), other = inside.at(1);
  if (!pill) return { ok: false, problem: found.length > 0 ? "cut" : "notFound" };
  if (pill.size < MIN_AREA * width * height) return { ok: false, problem: "tooSmall" };
  if (other && other.size > 0.5 * pill.size) return { ok: false, problem: "several" };
  const look = measure(planes, pill.mask);
  if (pill.symmetry < MIN_SYMMETRY || look.fullness < FULLNESS[0] || look.fullness > FULLNESS[1]) return { ok: false, problem: "unclear" };
  const { x, y, width: w, height: h } = pill.box;
  return { ok: true, look, box: { x: x / width, y: y / height, width: w / width, height: h / height } };
}

/** Square of a photo to keep, in its pixels: around the pill when it was found, the centre when not. */
export function aroundBox(box: Box | null, width: number, height: number): { x: number; y: number; size: number } {
  const side = Math.min(width, height);
  if (!box) return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), size: side };
  const size = Math.round(Math.min(side, Math.max(box.width * width, box.height * height) * 1.5));
  const start = (from: number, part: number, limit: number) => Math.round(Math.min(Math.max(0, (from + part / 2) * limit - size / 2), limit - size));
  return { x: start(box.x, box.width, width), y: start(box.y, box.height, height), size };
}
