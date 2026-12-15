// MediFácil - Mutation testing: how many injected defects do the unit tests detect?
// Each mutant is the domain code with ONE small defect (an operator or a number changed).
// A mutant is "killed" when at least one test fails; mutation score = killed / valid mutants.
// Works on temporary copies: the project files are never changed.
// Usage: node scripts/mutation.mjs [--upto=N]   (--upto=50: only TC-01..TC-50, the suite of v0.2.0; writes mutation-upto-50.json)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mutantsOf } from "./mutants.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const UPTO = Number(process.argv.find((a) => a.startsWith("--upto="))?.slice(7) ?? 0);
const FILES = fs.readdirSync(path.join(ROOT, "src/domain")).map((f) => `src/domain/${f}`);
const ids = Array.from({ length: UPTO }, (_, i) => String(i + 1).padStart(2, "0")).join("|");
const PATTERN = UPTO ? [`--test-name-pattern=^TC-(${ids}) `] : [];
const TIMEOUT_MS = 20_000;

/** Runs the tests of a copy. The system may refuse to start a process under load: that is retried, never counted as a detected defect. */
async function testsPass(dir) {
  for (let attempt = 1; ; attempt++) {
    try { return await runTests(dir); } catch (e) {
      if (attempt === 5) throw e;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

/** Resolves to true when every unit test passes. */
function runTests(dir) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--test", ...PATTERN, "test/**/*.test.ts"], { cwd: dir, stdio: "ignore" });
    const timer = setTimeout(() => { p.kill(); resolve(false); }, TIMEOUT_MS); // an endless loop is a detected defect
    p.on("error", reject);
    p.on("exit", (code) => { clearTimeout(timer); resolve(code === 0); });
  });
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-mutation-"));
const workers = Math.max(2, Math.min(4, os.cpus().length - 2));
const copies = Array.from({ length: workers }, (_, i) => {
  const dir = path.join(tmp, `w${i}`);
  for (const d of ["src", "test"]) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
  return dir;
});

if (!(await testsPass(copies[0]))) throw new Error("The tests must pass before injecting defects");
const mutants = FILES.flatMap(mutantsOf);
const queue = [...mutants];
await Promise.all(copies.map(async (dir) => {
  for (let m = queue.shift(); m; m = queue.shift()) {
    const target = path.join(dir, m.file);
    const original = fs.readFileSync(target, "utf8");
    fs.writeFileSync(target, m.code);
    m.killed = !(await testsPass(dir));
    fs.writeFileSync(target, original);
  }
}));
// The copies must pass again without defects: proves that a detection came from the defect and not from the environment.
for (const dir of copies) if (!(await testsPass(dir))) throw new Error("Environment failure: results discarded");
fs.rmSync(tmp, { recursive: true, force: true });

const group = (key) => Object.values(mutants.reduce((a, m) => {
  const g = (a[m[key]] ??= { name: m[key], total: 0, killed: 0 });
  g.total++; if (m.killed) g.killed++;
  return a;
}, {})).map((g) => ({ ...g, score: +((100 * g.killed) / g.total).toFixed(1) }));
const killed = mutants.filter((m) => m.killed).length;
const report = {
  suite: UPTO ? `TC-01..TC-${UPTO}` : "all unit tests", date: new Date().toISOString(),
  total: mutants.length, killed, score: +((100 * killed) / mutants.length).toFixed(1),
  byFile: group("file"), byOperator: group("kind"),
  survivors: mutants.filter((m) => !m.killed).map(({ code, killed: _k, ...m }) => m),
};
const out = path.join(ROOT, "quality", UPTO ? `mutation-upto-${UPTO}.json` : "mutation.json");
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`Mutation score (${report.suite}): ${report.score}% — ${killed}/${mutants.length} injected defects detected`);
console.table(report.byFile);
console.table(report.byOperator);
for (const s of report.survivors) console.log(`  survived ${s.file}:${s.line}  ${s.from} -> ${s.to}`);
