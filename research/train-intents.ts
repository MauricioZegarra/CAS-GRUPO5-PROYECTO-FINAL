// Trains the small classifier of the assistant and saves src/assistant/intents.json. Deterministic: same seed, same file.
// Usage: npm run research:intents
import fs from "node:fs";
import path from "node:path";
import { random } from "./simulate.ts";
import { train } from "./voice-corpus.ts";

const FILE = path.resolve(import.meta.dirname, "..", "src", "assistant", "intents.json");
if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify({ scale: 1, weights: [[0]], trainedWith: 0 }));
const { BUCKETS, features, INTENTS, probabilities } = await import("../src/assistant/intents.ts");

const samples = train(5400, 2026).map((s) => ({ found: features(s.text), y: INTENTS.indexOf(s.intent) }));
const weights = INTENTS.map(() => new Array<number>(BUCKETS + 1).fill(0));
const next = random(11), EPOCHS = 14, DECAY = 2e-4;
for (let epoch = 0; epoch < EPOCHS; epoch++) {
  const rate = 1.2 / (1 + epoch * 0.5);
  for (let n = samples.length - 1; n > 0; n--) { const k = Math.floor(next() * (n + 1)); [samples[n], samples[k]] = [samples[k], samples[n]]; }
  for (const { found, y } of samples) {
    const p = probabilities(weights, found), scale = 1 / Math.sqrt(found.length);
    weights.forEach((row, i) => {
      const step = rate * ((i === y ? 1 : 0) - p[i]);
      row[BUCKETS] += step * 0.1;
      for (const f of found) row[f] += step * scale - rate * DECAY * row[f];
    });
  }
}
const scale = Math.max(...weights.flat().map(Math.abs)) / 127;
fs.writeFileSync(FILE, JSON.stringify({ scale: Number(scale.toFixed(6)), trainedWith: samples.length, weights: weights.map((row) => row.map((w) => Math.round(w / scale))) }));
console.log(`saved ${path.relative(process.cwd(), FILE)}: ${Math.round(fs.statSync(FILE).size / 1024)} KB`);
