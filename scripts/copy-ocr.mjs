// Copies the text recognition engine and its languages from node_modules to public/ocr, so the site serves them itself:
// no photo and no request ever goes to another server. Runs before the web build and the development server.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public", "ocr");
const modules = path.join(ROOT, "node_modules");
const files = [
  "tesseract.js/dist/worker.min.js",
  // The engine picks one of the three according to the processor
  ...["", "-simd", "-relaxedsimd"].map((v) => `tesseract.js-core/tesseract-core${v}-lstm.wasm.js`),
  ...["spa", "eng"].map((l) => `@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`),
];

fs.mkdirSync(OUT, { recursive: true });
let size = 0;
for (const f of files) {
  const from = path.join(modules, f);
  fs.copyFileSync(from, path.join(OUT, path.basename(f)));
  size += fs.statSync(from).size;
}
console.log(`public/ocr: ${files.length} files, ${(size / 1024 / 1024).toFixed(1)} MB`);
