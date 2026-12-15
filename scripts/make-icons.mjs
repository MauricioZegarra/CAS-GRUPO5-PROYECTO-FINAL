// Draws every icon of the app from one vector: a capsule that is also a check mark. Usage: npm run icons
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { MARK } from "../src/ui/art/things.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const TEAL = `<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#00918A"/><stop offset="1" stop-color="#005A55"/></linearGradient></defs>`;
const WHITE = MARK.replaceAll(/#[0-9A-F]{6}/g, "#FFFFFF");
/** `scale`: part of the canvas taken by the symbol. */
const svg = (size, inner, background, scale, radius = 0) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  ${background ? `${TEAL}<rect width="100" height="100" rx="${radius}" fill="url(#t)"/>` : ""}
  <g transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})">${inner}</g></svg>`;

const OUT = {
  "assets/icon.png": [1024, svg(1024, MARK, true, 0.86)],
  "assets/favicon.png": [48, svg(48, MARK, true, 0.96, 24)],
  "assets/splash-icon.png": [1024, svg(1024, MARK, true, 0.5, 50)],
  "assets/android-icon-foreground.png": [512, svg(512, MARK, false, 0.62)],
  "assets/android-icon-background.png": [512, svg(512, "", true, 1)],
  "assets/android-icon-monochrome.png": [432, svg(432, WHITE, false, 0.62)],
  "assets/notification-icon.png": [96, svg(96, WHITE, false, 0.96)],
  "public/icon-192.png": [192, svg(192, MARK, true, 0.88, 22)],
  "public/icon-512.png": [512, svg(512, MARK, true, 0.88, 22)],
  "public/icon-maskable-512.png": [512, svg(512, MARK, true, 0.68)],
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
