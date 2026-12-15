// Mutation testing: how many injected defects do the unit tests detect, in each layer?
// Each mutant is the source with ONE small defect. It is "killed" when at least one test fails.
// Works on temporary copies: the project files are never changed.
// Usage: node scripts/mutation.mjs [--root=folder] [--out=file.json] [--only=text in the path] [--min=percent] [--everything]
//        --min ends with exit code 1 when a layer detects less than that
//        --everything adds the adapters of the device, to compare versions (research/README.md)
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mutantsOf } from "./mutants.mjs";

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const ROOT = path.resolve(arg("root", path.join(import.meta.dirname, "..")));
const OUT = path.resolve(arg("out", path.join(ROOT, "reports/quality/mutation.json")));
const ONLY = arg("only", "");
const TIMEOUT_MS = 20_000;
/** Only read by the tests and never changed: each copy links to the original. */
const LINKED = ["node_modules", "public", "assets", "server", "scripts", "e2e"];
const ISOLATION = Number(process.versions.node.split(".")[0]) >= 24 ? "--test-isolation=none" : "--experimental-test-isolation=none";
const NODE_ARGS = ["--experimental-strip-types", "--no-warnings", ISOLATION, "--test"];

/**
 * Logic of every layer. Left out, with the reason: texts (a different text is not a defect a program can see),
 * demonstration data, learned numbers, database sentences, screens and the files that only join a real device
 * with its adapter. The last two are checked by the end-to-end tests.
 */
const OUT_OF_SCOPE = /\.tsx$|src\/(i18n|ui|data|platform)\/|ai\/prior\.ts|schema\.ts|types\.ts|repository(\.web)?\.ts|notifications(\.web)?\.ts|notifications\/index(\.web)?\.ts/;
const EVERYTHING = process.argv.includes("--everything");
const NEVER = /\.tsx$|src\/(i18n|ui|data|platform)\/|ai\/prior\.ts|schema\.ts|types\.ts/;
const list = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? list(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const FILES = list("src").filter((f) => /\.ts$/.test(f) && (ONLY.endsWith(".ts") || !(EVERYTHING ? NEVER : OUT_OF_SCOPE).test(f)) && f.includes(ONLY));

/** Files that each test reaches through its imports. A test that never loads a file cannot notice a defect in it, so it is not run. */
const IMPORTS = /(?:from|import)\s*\(?\s*["'](\.[^"']+)["']/g;
const reached = (file, seen = new Set()) => {
  if (seen.has(file) || !fs.existsSync(path.join(ROOT, file))) return seen;
  seen.add(file);
  if (/\.(m?[jt]s|tsx)$/.test(file)) for (const [, to] of fs.readFileSync(path.join(ROOT, file), "utf8").matchAll(IMPORTS)) reached(path.posix.join(path.posix.dirname(file), to), seen);
  return seen;
};
const TESTS = fs.readdirSync(path.join(ROOT, "test")).filter((f) => f.endsWith(".test.ts")).map((f) => `test/${f}`).map((name) => ({ name, files: reached(name) }));
/** Tests of one source file; all of them without a file, or when it is loaded in a way that the imports do not show. */
const testsOf = (file) => { const own = TESTS.filter((t) => t.files.has(file)); return (own.length > 0 ? own : TESTS).map((t) => t.name); };

function runTests(dir, file) {
  return new Promise((resolve, reject) => {
    const tests = testsOf(file);
    const p = spawn(process.execPath, [...NODE_ARGS, ...tests], { cwd: dir, stdio: "ignore", detached: process.platform !== "win32" });
    // An endless loop is a detected defect. The runner starts one process per file: without its children, the loop would stay using the machine.
    const stop = () => { if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { stdio: "ignore" }); else process.kill(-p.pid, "SIGKILL"); };
    const timer = setTimeout(() => { stop(); resolve(false); }, TIMEOUT_MS);
    p.on("error", reject);
    p.on("exit", (code) => { clearTimeout(timer); resolve(code === 0); });
  });
}
/** The system may refuse to start a process under load: that is retried, never counted as a detected defect. */
async function testsPass(dir, file) {
  for (let attempt = 1; ; attempt++) {
    try { return await runTests(dir, file); } catch (e) {
      if (attempt === 5) throw e;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-mutation-"));
try {
  const copies = Array.from({ length: Math.max(2, Math.min(12, os.cpus().length - 4)) }, (_, i) => {
    const dir = path.join(tmp, `w${i}`);
    for (const d of ["src", "test", "data"]) if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true, filter: (f) => !/[\\/]data[\\/]raw/.test(f) });
    for (const f of ["package.json", "tsconfig.json", "app.json", "MediFacil.bat"]) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    for (const d of LINKED) if (fs.existsSync(path.join(ROOT, d))) fs.symlinkSync(path.join(ROOT, d), path.join(dir, d), "junction");
    return dir;
  });

  if (!(await testsPass(copies[0]))) throw new Error("The tests must pass before injecting defects");
  const mutants = FILES.flatMap((f) => mutantsOf(ROOT, f));
  console.log(`${mutants.length} defects in ${FILES.length} files, ${copies.length} at a time`);
  const queue = [...mutants];
  await Promise.all(copies.map(async (dir) => {
    for (let m = queue.shift(); m; m = queue.shift()) {
      const target = path.join(dir, m.file);
      const original = fs.readFileSync(target, "utf8");
      fs.writeFileSync(target, m.code);
      m.killed = !(await testsPass(dir, m.file));
      fs.writeFileSync(target, original);
    }
  }));
  // The copies must pass again without defects: proves that a detection came from the defect and not from the environment.
  for (const dir of copies) if (!(await testsPass(dir))) throw new Error("Environment failure: results discarded");

  const percent = (a, b) => +((100 * a) / b).toFixed(1);
  const group = (key) => Object.values(mutants.reduce((a, m) => {
    const g = (a[key(m)] ??= { name: key(m), total: 0, killed: 0 });
    g.total++;
    if (m.killed) g.killed++;
    return a;
  }, {})).map((g) => ({ ...g, score: percent(g.killed, g.total) }));
  const killed = mutants.filter((m) => m.killed).length;
  const report = {
    total: mutants.length, killed, score: percent(killed, mutants.length),
    byLayer: group((m) => m.file.split("/")[1]), byFile: group((m) => m.file), byOperator: group((m) => m.kind),
    survivors: mutants.filter((m) => !m.killed).map(({ file, line, kind, from, to }) => ({ file, line, kind, from: from.slice(0, 160), to })),
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(`Detected: ${killed} of ${mutants.length} (${report.score} %)`);
  console.table(report.byFile);
  console.table(report.byOperator);
  const weak = report.byLayer.filter((l) => l.score < Number(arg("min", "0")));
  for (const l of weak) console.log(`${l.name}: ${l.score} %, below the target of ${arg("min")} %`);
  if (weak.length > 0) process.exitCode = 1;
  for (const s of report.survivors) console.log(`  not detected ${s.file}:${s.line}  ${s.from.split("\n")[0].slice(0, 90)} -> ${s.to}`);
} finally {
  // First the links: deleting through them would reach the original folders.
  for (const d of fs.readdirSync(tmp)) for (const l of LINKED) fs.rmSync(path.join(tmp, d, l), { force: true, recursive: false });
  fs.rmSync(tmp, { recursive: true, force: true });
}
