// Does the quality gate reject a broken product? Puts one serious fault at a time in a COPY of the project and runs the
// same checks as the gate, cheapest first, until one of them fails. A fault that no check detects is a blind spot.
// Usage: node scripts/gate-sensitivity.mjs --dir=<copy with its dependencies> [--faults=file.json] [--out=file.json] [--shard=1/4]
//        git clone . ../copy; npm ci --prefix ../copy; npm run quality:sensitivity -- --dir=../copy
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
if (!arg("dir")) throw new Error("Missing --dir: the faults are never put in the project itself");
const DIR = path.resolve(arg("dir"));
if (DIR === ROOT) throw new Error("--dir must be a copy of the project");
const [part, parts] = arg("shard", "1/1").split("/").map(Number); // several machines can share the faults
const faults = JSON.parse(fs.readFileSync(arg("faults", path.join(ROOT, "quality/fallos-sembrados.json")), "utf8")).filter((_, i) => i % parts === part - 1);
const OUT = path.resolve(arg("out", path.join(ROOT, "reports/quality/sensitivity.json")));
const scripts = JSON.parse(fs.readFileSync(path.join(DIR, "package.json"), "utf8")).scripts;

const STAGES = [
  ["Tipos", "npx tsc --noEmit"],
  ...(scripts.lint ? [["Análisis estático", "npm run lint"]] : []),
  ["Unitarias", "npm test"],
  ["Compilación", "npm run build:web"],
  ["Punta a punta", "npx playwright test --max-failures=1 --reporter=list"],
];
const env = { ...process.env, CI: "1", NODE_OPTIONS: "--experimental-strip-types --no-warnings" };

/** First check that fails, with the test or message that says why. */
function firstFailure() {
  for (const [stage, command] of STAGES) {
    const r = spawnSync(command, { cwd: DIR, shell: true, encoding: "utf8", env, maxBuffer: 1 << 28, timeout: 600_000 });
    if (r.status === 0) continue;
    const text = `${r.stdout}\n${r.stderr}`;
    const evidence = /\b(?:E2E|TC)-\d+ [^\n(]*/.exec(text.split("\n").find((l) => /not ok|✘|^\s*x\s+\d|✖/.test(l) && /(?:E2E|TC)-\d/.test(l)) ?? "")?.[0]
      ?? text.split("\n").find((l) => /error/i.test(l)) ?? `exit ${r.status}`;
    return { stage, evidence: evidence.trim().slice(0, 160) };
  }
  return null;
}

const control = firstFailure();
if (control) throw new Error(`The copy must pass without faults, and it fails in ${control.stage}: ${control.evidence}`);
console.log("Control: without faults every check passes");

const results = [];
for (const f of faults) {
  const file = path.join(DIR, f.archivo);
  const original = fs.readFileSync(file, "utf8");
  const code = original.replaceAll("\r", ""); // a copy made on Windows can have other line ends
  if (code.split(f.busca).length !== 2) throw new Error(`${f.id}: the code to change must appear once in ${f.archivo}`);
  fs.writeFileSync(file, code.replace(f.busca, () => f.cambia));
  let failure;
  try { failure = firstFailure(); } finally { fs.writeFileSync(file, original); }
  results.push({ id: f.id, fallo: f.fallo, capa: f.capa, detectado: failure !== null, etapa: failure?.stage ?? null, evidencia: failure?.evidence ?? null });
  console.log(`${f.id} ${failure ? `detected in ${failure.stage}: ${failure.evidence}` : "NOT DETECTED"}  (${f.fallo})`);
}
const detected = results.filter((r) => r.detectado).length;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ total: results.length, detectados: detected, resultados: results }, null, 2));
console.log(`${detected} of ${results.length} faults detected`);
process.exit(detected === results.length ? 0 : 1);
