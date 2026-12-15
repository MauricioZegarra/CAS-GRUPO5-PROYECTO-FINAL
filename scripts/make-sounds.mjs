// Composes the sounds of the app: soft marimba notes, calculated here, so they need no licence. Usage: node scripts/make-sounds.mjs
// Older ears lose the high tones first: every fundamental stays under 1100 Hz.
import fs from "node:fs";
import path from "node:path";

const RATE = 22_050;
const OUT = path.resolve(import.meta.dirname, "..", "public", "media");
const NOTE = { G4: 392, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };

/** One struck bar: the fundamental and two partials that fade sooner. */
function strike(samples, at, frequency, length, volume) {
  const start = Math.round(at * RATE);
  for (let i = 0; i < length * RATE && start + i < samples.length; i++) {
    const t = i / RATE;
    const attack = Math.min(1, t / 0.006);
    const wave = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 4.5) + 0.32 * Math.sin(2 * Math.PI * frequency * 2.0 * t) * Math.exp(-t * 9) + 0.14 * Math.sin(2 * Math.PI * frequency * 3.9 * t) * Math.exp(-t * 22);
    samples[start + i] += volume * attack * wave;
  }
}

/** @param notes [second, note, volume] */
function compose(seconds, notes) {
  const samples = new Float64Array(Math.round(seconds * RATE));
  for (const [at, note, volume = 0.5] of notes) strike(samples, at, NOTE[note], seconds - at, volume);
  const fade = Math.round(0.08 * RATE);
  for (let i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22); data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write("data", 36); data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => data.writeInt16LE(Math.round((v / peak) * 0.82 * 32_767), 44 + i * 2));
  return data;
}

const SOUNDS = {
  // One dose logged: two notes going up
  "taken.wav": compose(0.75, [[0, "E5"], [0.11, "A5", 0.6]]),
  // Every dose of the day: a short melody
  "complete.wav": compose(1.7, [[0, "C5"], [0.14, "E5"], [0.28, "G5"], [0.46, "C6", 0.7], [0.46, "E5", 0.35]]),
  // Reminder: the same call twice, long enough to be heard from another room
  "reminder.wav": compose(3.2, [0, 1.5].flatMap((s) => [[s, "G5"], [s + 0.2, "E5"], [s + 0.4, "G5"], [s + 0.62, "C6", 0.65]])),
};
fs.mkdirSync(OUT, { recursive: true });
for (const [name, data] of Object.entries(SOUNDS)) fs.writeFileSync(path.join(OUT, name), data);
console.log(Object.entries(SOUNDS).map(([n, d]) => `${n}: ${Math.round(d.length / 1024)} KB`).join(", "));
