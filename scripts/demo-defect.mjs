// For a live demonstration: puts one serious fault in a temporary copy and shows which test notices it.
// The project itself is never changed. Usage: npm run demo:defecto -- S-08      (without an id, it lists them)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const UNIT = ["S-01", "S-02", "S-03", "S-04", "S-05", "S-06", "S-07", "S-08", "S-12", "S-18"]; // the others need the browser
const faults = JSON.parse(fs.readFileSync(path.join(ROOT, "quality/fallos-sembrados.json"), "utf8")).filter((f) => UNIT.includes(f.id));
const fault = faults.find((f) => f.id === process.argv[2]?.toUpperCase());
if (!fault) {
  console.log("Elige un fallo:\n" + faults.map((f) => `  npm run demo:defecto -- ${f.id}   ${f.fallo}`).join("\n"));
  process.exit(0);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-demo-"));
const link = path.join(dir, "node_modules");
const test = () => spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--test", "test/**/*.test.ts"], { cwd: dir, encoding: "utf8" });
const passed = (r) => /^# pass (\d+)/m.exec(r.stdout)?.[1] ?? /ℹ pass (\d+)/.exec(r.stdout)?.[1];
try {
  for (const d of ["src", "test"]) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(dir, "package.json"));
  fs.symlinkSync(path.join(ROOT, "node_modules"), link, "junction");
  const before = test();
  console.log(`1. Sin el fallo: ${passed(before)} pruebas aprobadas.\n`);

  const file = path.join(dir, fault.archivo);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(fault.busca, () => fault.cambia));
  console.log(`2. Se siembra en una copia: ${fault.fallo}.\n   ${fault.archivo}\n   - ${fault.busca.trim()}\n   + ${fault.cambia.trim() || "(instrucción eliminada)"}\n`);
  const after = test();
  const failing = [...new Set(after.stdout.split("\n").filter((l) => /^\s*(not ok|✖)/.test(l)).map((l) => /TC-\d+ .*?(?= \(\d|$)/.exec(l)?.[0]).filter(Boolean))];
  console.log(`3. Las pruebas ${after.status === 0 ? "NO lo notan" : `lo rechazan. Fallan ${failing.length}:\n${failing.map((t) => `   ${t}`).join("\n")}`}`);
} finally {
  fs.rmSync(link, { force: true }); // the link first, so the real node_modules are never touched
  fs.rmSync(dir, { recursive: true, force: true });
}
