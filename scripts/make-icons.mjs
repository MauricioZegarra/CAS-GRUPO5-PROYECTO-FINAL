// Draws every icon of the app from one vector: the capsule in its cavity. Usage: node scripts/make-icons.mjs
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "..");
const INK = "#23235B", FOIL = "#D8DFEA", EDGE = "#7C889B", YELLOW = "#FFC83D";

const capsule = (white = "#FFFFFF", yellow = YELLOW, stroke = INK) => `<g transform="rotate(-40 36 36)">
  <path d="M36 25H25a11 11 0 0 0 0 22h11Z" fill="${yellow}"/><path d="M36 25h11a11 11 0 0 1 0 22H36Z" fill="${white}"/>
  <rect x="14" y="25" width="44" height="22" rx="11" fill="none" stroke="${stroke}" stroke-width="2"/></g>`;
const cavity = `<circle cx="36" cy="36" r="29" fill="#EAEEF5" stroke="${EDGE}" stroke-width="1.5"/>${capsule()}
  <path d="M17 25a22 22 0 0 1 13-11" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`;
/** `scale`: part of the canvas taken by the drawing. */
const svg = (size, inner, background, scale, radius = 0) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  ${background ? `<rect width="100" height="100" rx="${radius}" fill="${background}"/>` : ""}
  <g transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${(100 / 72) * scale})">${inner}</g></svg>`;

const OUT = {
  "assets/icon.png": [1024, svg(1024, cavity, INK, 0.82)],
  "assets/favicon.png": [48, svg(48, cavity, null, 1.1)],
  "assets/splash-icon.png": [1024, svg(1024, cavity, null, 0.6)],
  "assets/android-icon-foreground.png": [512, svg(512, cavity, null, 0.6)],
  "assets/android-icon-background.png": [512, svg(512, "", INK, 1)],
  "assets/android-icon-monochrome.png": [432, svg(432, capsule("none", "#fff", "#fff"), null, 0.62)],
  "public/icon-192.png": [192, svg(192, cavity, INK, 0.86, 22)],
  "public/icon-512.png": [512, svg(512, cavity, INK, 0.86, 22)],
  "public/icon-maskable-512.png": [512, svg(512, cavity, INK, 0.66)],
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, [size, markup]] of Object.entries(OUT)) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${markup}`);
  fs.writeFileSync(path.join(ROOT, file), await page.screenshot({ omitBackground: true }));
}
await browser.close();
console.log(`${Object.keys(OUT).length} icons`);
