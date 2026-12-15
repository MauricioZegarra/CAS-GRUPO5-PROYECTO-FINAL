// MediFácil - Quality gate and control dashboard
// Runs every check, measures the ISO/IEC 25010:2023 quality model of the project,
// evaluates it with targets and weights (ISO/IEC 25040 evaluation steps) and writes:
//   quality/quality-report.json  measured values, scores and verdict
//   quality/traceability.md      requirement -> test -> result matrix
//   quality/dashboard.html       control dashboard (tablero de control)
// Usage: node scripts/quality-gate.mjs [--skip-e2e]   (exit code 1 when a target is not met)
import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const Q = (...p) => path.join(ROOT, "quality", ...p);
const SKIP_E2E = process.argv.includes("--skip-e2e");
const E2E_RUNS = ["corrida-01", "corrida-02", "corrida-03"];
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const sh = (cmd, env = {}) => spawnSync(cmd, { cwd: ROOT, shell: true, encoding: "utf8", env: { ...process.env, ...env } });
const step = (msg) => console.log(`\n▶ ${msg}`);

// ---------------------------------------------------------------- 1. Verification runs
step("Type check (tsc --noEmit)");
const tsc = sh("npx tsc --noEmit");
const typeErrors = (tsc.stdout.match(/error TS\d+/g) ?? []).length;
console.log(`  type errors: ${typeErrors}`);

step("Unit tests with coverage (node:test)");
fs.mkdirSync(Q("unit"), { recursive: true });
fs.mkdirSync(Q("coverage"), { recursive: true });
sh(`node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test --experimental-test-coverage ` +
  `--test-reporter=junit --test-reporter-destination=quality/unit/results.xml ` +
  `--test-reporter=lcov --test-reporter-destination=quality/coverage/lcov.info "test/**/*.test.ts"`);
const junit = fs.readFileSync(Q("unit", "results.xml"), "utf8");
const unitCases = [...junit.matchAll(/<testcase name="([^"]+)"[^>]*?(\/>|>([\s\S]*?)<\/testcase>)/g)].map((m) => ({
  id: (m[1].match(/^(TC-\d+)/) ?? [])[1], title: m[1], passed: !/<failure/.test(m[3] ?? ""),
}));
const unit = { total: unitCases.length, passed: unitCases.filter((c) => c.passed).length };
console.log(`  unit tests: ${unit.passed}/${unit.total} passed`);

const lcov = fs.readFileSync(Q("coverage", "lcov.info"), "utf8");
const lcovSum = (key) => [...lcov.matchAll(new RegExp(`^${key}:(\\d+)`, "gm"))].reduce((a, m) => a + Number(m[1]), 0);
const coverage = {
  files: (lcov.match(/^SF:/gm) ?? []).length,
  lines: +((100 * lcovSum("LH")) / lcovSum("LF")).toFixed(2),
  branches: +((100 * lcovSum("BRH")) / lcovSum("BRF")).toFixed(2),
  functions: +((100 * lcovSum("FNH")) / lcovSum("FNF")).toFixed(2),
};
console.log(`  coverage: lines ${coverage.lines}% | branches ${coverage.branches}% | functions ${coverage.functions}% (${coverage.files} files)`);

step("Mutation testing of the domain (defects injected one at a time)");
if (!SKIP_E2E) sh("node scripts/mutation.mjs");
const mutation = JSON.parse(fs.readFileSync(Q("mutation.json"), "utf8"));
console.log(`  ${mutation.killed}/${mutation.total} injected defects detected (${mutation.score}%)`);

step("Static metrics (LOC, CLOC, McCabe, nesting depth)");
sh("node scripts/metrics.mjs");
const metrics = JSON.parse(fs.readFileSync(Q("metrics.json"), "utf8"));
const domainFiles = metrics.files.filter((f) => f.layer === "domain");
const domainDensity = +(domainFiles.reduce((a, f) => a + f.cloc, 0) / domainFiles.reduce((a, f) => a + f.loc, 0)).toFixed(3);
const PLATFORM_FILES = ["src/storage/repository.ts", "src/storage/repository.web.ts", "src/notifications.ts", "src/notifications.web.ts"];
const platformNcloc = metrics.files.filter((f) => PLATFORM_FILES.includes(f.file)).reduce((a, f) => a + f.ncloc, 0);
const platformShare = +((100 * platformNcloc) / metrics.totals.ncloc).toFixed(1);
console.log(`  NCLOC ${metrics.totals.ncloc} | max CC ${metrics.totals.maxCC} | max ND ${metrics.totals.maxND} | domain comment density ${domainDensity}`);

step("Dependency audit (npm audit)");
const auditRaw = sh("npm audit --json").stdout;
const audit = JSON.parse(auditRaw).metadata.vulnerabilities;
console.log(`  known vulnerabilities: ${audit.total} (critical ${audit.critical}, high ${audit.high})`);

step("Schedule and reminder accuracy (all frequencies 1-24 h x durations 1, 7, 30, 365 days)");
const { buildSchedule, HOUR_MS } = await import(pathToFileURL(path.join(ROOT, "src/domain/scheduler.ts")).href);
const { upcomingReminders } = await import(pathToFileURL(path.join(ROOT, "src/domain/reminders.ts")).href);
let reminders = 0, correct = 0, maxDeviationMs = 0;
for (let h = 1; h <= 24; h++) {
  for (const days of [1, 7, 30, 365]) {
    const med = { id: `m${h}-${days}`, name: "Check", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: h, durationDays: days };
    const start = new Date(2026, 10, 16);
    const doses = buildSchedule(med, start);
    const expected = Math.ceil((days * 24) / h);
    doses.forEach((d, i) => {
      reminders++;
      const ok = d.time.getTime() === doses[0].time.getTime() + i * h * HOUR_MS && doses.length === expected && d.status === "pending";
      if (ok) correct++;
    });
    for (const r of upcomingReminders([med], doses, start, Infinity)) {
      const dose = doses.find((d) => d.id === r.doseId);
      maxDeviationMs = Math.max(maxDeviationMs, Math.abs(r.date.getTime() - dose.time.getTime()));
    }
  }
}
const scheduleAccuracy = +((100 * correct) / reminders).toFixed(2);
console.log(`  ${correct}/${reminders} reminders correct (${scheduleAccuracy}%) | max deviation ${maxDeviationMs} ms`);

// ---------------------------------------------------------------- 2. E2E: build once, run three times
if (!SKIP_E2E) {
  step("Production web build (expo export)");
  sh("npx expo export --platform web --output-dir dist");
  for (const run of E2E_RUNS) {
    step(`E2E ${run} (Playwright, Chromium, Pixel 7)`);
    fs.rmSync(Q("e2e", run), { recursive: true, force: true });
    const r = sh("npx playwright test", { E2E_RUN: run });
    console.log(`  ${(r.stdout.match(/\d+ (passed|failed)[^\n]*/g) ?? ["no result"]).join(" | ")}`);
  }
}
const bundleKb = (() => {
  const dir = path.join(ROOT, "dist", "_expo", "static", "js", "web");
  if (!fs.existsSync(dir)) return NaN;
  return Math.round(fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0) / 1024);
})();

const e2eRuns = E2E_RUNS.filter((r) => fs.existsSync(Q("e2e", r, "results.json"))).map((run) => {
  const json = JSON.parse(fs.readFileSync(Q("e2e", run, "results.json"), "utf8"));
  const cases = [];
  const walk = (s) => {
    for (const spec of s.specs ?? []) {
      for (const t of spec.tests) {
        const res = t.results[t.results.length - 1];
        cases.push({ id: spec.title.match(/^(E2E-\d+)/)[1], title: spec.title, passed: t.status === "expected", ms: Math.round(res.duration),
          annotations: Object.fromEntries((res.annotations ?? []).map((a) => [a.type, Number(a.description)])) });
      }
    }
    (s.suites ?? []).forEach(walk);
  };
  json.suites.forEach(walk);
  return { run, date: json.stats.startTime, total: cases.length, passed: cases.filter((c) => c.passed).length, flaky: json.stats.flaky, durationMs: Math.round(json.stats.duration), cases };
});
const e2eAll = e2eRuns.flatMap((r) => r.cases);
const e2e = { runs: e2eRuns.length, executions: e2eAll.length, passed: e2eAll.filter((c) => c.passed).length };
const lastRun = e2eRuns[e2eRuns.length - 1]?.cases ?? [];
const ann = (id, key) => Math.max(...e2eRuns.map((r) => r.cases.find((c) => c.id === id)?.annotations[key] ?? NaN));
const maxResponseMs = Math.max(...["ms-load", "ms-log-dose", "ms-open-add", "ms-open-history", "ms-open-today"].map((k) => ann("E2E-09", k)));
const tapsRegister = ann("E2E-01", "taps-register");
const externalRequests = ann("E2E-08", "external-requests");
console.log(`  E2E: ${e2e.passed}/${e2e.executions} executions passed in ${e2e.runs} runs | slowest response ${maxResponseMs} ms`);

// ---------------------------------------------------------------- 3. Traceability
const results = new Map([...unitCases.map((c) => [c.id, c.passed]), ...lastRun.map((c) => [c.id, e2eRuns.every((r) => r.cases.find((x) => x.id === c.id)?.passed)])]);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `TC-${String(a + i).padStart(2, "0")}`);
const REQUIREMENTS = [
  { id: "RF-01", iso: "Functional suitability", text: "Register a medication with validated data", es: "Registrar un medicamento con datos validados",
    accept: "Con datos válidos se guarda y aparece en Hoy; con un dato fuera de los límites se explica el error y no se guarda nada",
    tests: [...range(1, 5), ...range(11, 20), ...range(46, 56), "TC-90", "E2E-01", "E2E-02"] },
  { id: "RF-02", iso: "Functional suitability", text: "Build the reminder schedule of the whole treatment", es: "Generar el calendario de todo el tratamiento",
    accept: "El número de dosis es igual a días × 24 / frecuencia (redondeado hacia arriba) y todas están a intervalos exactos", tests: [...range(6, 8), ...range(21, 29), "E2E-01"] },
  { id: "RF-03", iso: "Functional suitability", text: "Remind at each dose time (local notification)", es: "Recordar en cada hora de dosis (notificación local)",
    accept: "Solo las dosis pendientes futuras generan recordatorio, como máximo 40, con nombre y cantidad", tests: [...range(83, 86), "TC-92", ...range(100, 102)] },
  { id: "RF-04", iso: "Functional suitability", text: "Log each dose as taken or skipped", es: "Registrar cada dosis como tomada u omitida",
    accept: "Un toque registra la dosis y muestra la siguiente", tests: ["TC-09", "TC-30", ...range(34, 45), "TC-103", "TC-109", "E2E-03"] },
  { id: "RF-05", iso: "Functional suitability", text: "Show history, missed doses and adherence", es: "Mostrar historial, dosis perdidas y adherencia",
    accept: "Una dosis sin registrar pasa a perdida después de 60 min; adherencia = tomadas / (tomadas + omitidas + perdidas)",
    tests: ["TC-10", ...range(31, 33), ...range(67, 72), "TC-79", "TC-80", "TC-81", "TC-87", "TC-108", "E2E-05"] },
  { id: "RF-06", iso: "Safety", text: "Postpone a reminder 10 min, up to 3 times", es: "Posponer un recordatorio 10 min, hasta 3 veces",
    accept: "Cada posposición mueve la dosis 10 min; después de la tercera la opción desaparece", tests: [...range(57, 62), "TC-85", "E2E-04"] },
  { id: "RF-07", iso: "Interaction capability", text: "Correct mistakes: undo a log, confirm a removal", es: "Corregir errores: deshacer y confirmar la eliminación",
    accept: "DESHACER devuelve la dosis a pendiente; eliminar exige una segunda confirmación", tests: [...range(63, 66), "E2E-03", "E2E-06"] },
  { id: "RF-08", iso: "Compatibility", text: "Share an adherence report with the doctor", es: "Compartir un reporte de adherencia con el médico",
    accept: "El reporte de 7 días incluye adherencia general y por medicina, dosis no tomadas y aviso de salud, en texto plano", tests: [...range(73, 78), "TC-82", "TC-91", ...range(104, 107), "E2E-07"] },
  { id: "RF-09", iso: "Interaction capability", text: "Use the app in Spanish or English", es: "Usar la app en español o inglés",
    accept: "Un toque cambia todas las pantallas, el reporte y los recordatorios; la elección se conserva al reabrir", tests: [...range(88, 97), "E2E-12"] },
  { id: "RF-10", iso: "Interaction capability", text: "Switch between day and night mode", es: "Cambiar entre modo día y modo noche",
    accept: "Un toque cambia todas las pantallas; todo texto mantiene un contraste ≥ 4,5:1 en ambos modos; la elección se conserva", tests: [...range(95, 99), "E2E-13"] },
  { id: "RF-11", iso: "Interaction capability", text: "Loading screen and introduction on first use", es: "Pantalla de carga e introducción en el primer uso",
    accept: "La introducción aparece solo la primera vez y se puede volver a abrir desde Historial", tests: ["TC-95", "E2E-14"] },
  { id: "RNF-01", iso: "Interaction capability", text: "Main task in 3 taps or fewer", es: "Tarea principal en 3 toques o menos",
    accept: "Registrar una medicina desde el primer uso ≤ 3 toques; registrar una dosis = 1 toque", tests: ["E2E-01", "E2E-03"] },
  { id: "RNF-02", iso: "Reliability", text: "Reminder at the dose time (deviation ≤ 1 min)", es: "Recordatorio a la hora de la dosis",
    accept: "Desviación entre la hora programada y la hora de la dosis ≤ 1 min", tests: ["TC-84"] },
  { id: "RNF-03", iso: "Performance efficiency", text: "Screen response in 2 s or less", es: "Respuesta de cada pantalla en 2 s o menos",
    accept: "Inicio (incluida la pantalla de carga) y cambio de pantalla ≤ 2000 ms", tests: ["E2E-09"] },
  { id: "RNF-04", iso: "Security", text: "Health data stored only on the device", es: "Datos de salud guardados solo en el dispositivo",
    accept: "Cero peticiones a otros servidores durante el uso completo; los datos se recuperan al reabrir", tests: ["TC-110", "E2E-08", "E2E-10"] },
  { id: "RNF-05", iso: "Maintainability", text: "Domain test coverage of 80% or more", es: "Cobertura de pruebas del dominio de 80 % o más",
    accept: "Cobertura de líneas y de ramas ≥ 80 %", tests: [] },
].map((r) => ({ ...r, passed: r.tests.every((t) => results.get(t) === true) }));
const functional = REQUIREMENTS.filter((r) => r.id.startsWith("RF"));
const implementedRF = functional.filter((r) => r.passed && r.tests.length > 0).length;

// ---------------------------------------------------------------- 4. Quality model (ISO/IEC 25010:2023) and evaluation
const defects = JSON.parse(fs.readFileSync(Q("defects.json"), "utf8")).findings;
const pct = (a, b) => +((100 * a) / b).toFixed(1);
const m = (id, name, formula, value, target, unit, higherIsBetter, source) => ({ id, name, formula, value, target, unit, higherIsBetter, source });
const MODEL = [
  { name: "Functional suitability", es: "Adecuación funcional", weight: 20, metrics: [
    m("FS-1", "Functional completeness", "implemented RF / required RF", pct(implementedRF, functional.length), 100, "%", true, "traceability"),
    m("FS-2", "Functional correctness", "passed tests / executed tests", pct(unit.passed + e2e.passed, unit.total + e2e.executions), 100, "%", true, "unit + E2E"),
  ] },
  { name: "Performance efficiency", es: "Eficiencia de desempeño", weight: 5, metrics: [
    m("PE-1", "Slowest screen response", "max(time from tap to screen ready)", maxResponseMs, 2000, "ms", false, "E2E-09"),
    m("PE-2", "Web bundle size", "size of the JavaScript bundle", bundleKb, 1024, "KB", false, "dist/"),
  ] },
  { name: "Compatibility", es: "Compatibilidad", weight: 2, metrics: [
    m("CO-1", "Report interoperability", "report delivered as plain UTF-8 text", results.get("E2E-07") ? 100 : 0, 100, "%", true, "E2E-07"),
  ] },
  { name: "Interaction capability", es: "Capacidad de interacción", weight: 15, metrics: [
    m("IC-1", "Taps to register a medicine", "taps counted in E2E-01", tapsRegister, 3, "taps", false, "E2E-01"),
    m("IC-2", "User error protection", "protected risky actions (take, skip, remove) / risky actions", pct(["E2E-03", "TC-65", "E2E-06"].filter((t) => results.get(t)).length, 3), 100, "%", true, "E2E-03, TC-65, E2E-06"),
    m("IC-3", "Accessible touch targets", "buttons with name and ≥ 44 px / buttons", results.get("E2E-11") ? 100 : 0, 100, "%", true, "E2E-11"),
    m("IC-4", "Text contrast, day and night", "modes with every text ≥ 4.5:1 / modes", pct(["TC-98", "TC-99"].filter((t) => results.get(t)).length, 2), 100, "%", true, "TC-98, TC-99"),
  ] },
  { name: "Reliability", es: "Fiabilidad", weight: 20, metrics: [
    m("RE-1", "Schedule accuracy", "correct reminders / generated reminders", scheduleAccuracy, 99, "%", true, `${reminders} reminders`),
    m("RE-2", "E2E repeatability", "passed executions / executions (3 runs, 0 retries)", pct(e2e.passed, e2e.executions), 100, "%", true, "corrida-01..03"),
    m("RE-3", "Recoverability", "data kept after closing (E2E-10) and after a database upgrade (TC-110)", pct(["E2E-10", "TC-110"].filter((t) => results.get(t)).length, 2), 100, "%", true, "E2E-10, TC-110"),
  ] },
  { name: "Security", es: "Seguridad", weight: 15, metrics: [
    m("SE-1", "Data sent off the device", "requests to hosts other than the device", externalRequests, 0, "req", false, "E2E-08"),
    m("SE-2", "Known vulnerabilities", "npm audit findings (all severities)", audit.total, 0, "", false, "npm audit"),
  ] },
  { name: "Maintainability", es: "Mantenibilidad", weight: 10, metrics: [
    m("MA-1", "Domain line coverage", "covered lines / lines", coverage.lines, 80, "%", true, "lcov"),
    m("MA-2", "Domain branch coverage", "covered branches / branches", coverage.branches, 80, "%", true, "lcov"),
    m("MA-3", "Maximum cyclomatic complexity", "max McCabe per function", metrics.totals.maxCC, 10, "", false, "metrics.json"),
    m("MA-4", "Maximum nesting depth", "max ND per function", metrics.totals.maxND, 5, "", false, "metrics.json"),
    m("MA-5", "Domain comment density", "CLOC / LOC (domain)", +(domainDensity * 100).toFixed(1), 10, "%", true, "metrics.json"),
    m("MA-6", "Type errors", "tsc --noEmit errors", typeErrors, 0, "", false, "tsc"),
    m("MA-7", "Mutation score (test strength)", "detected defects / injected defects", mutation.score, 90, "%", true, "mutation.json"),
  ] },
  { name: "Flexibility", es: "Flexibilidad", weight: 3, metrics: [
    m("FL-1", "Platform-specific code", "NCLOC of platform adapters / NCLOC", platformShare, 25, "%", false, "metrics.json"),
  ] },
  { name: "Safety", es: "Protección (Safety)", weight: 10, metrics: [
    m("SA-1", "Health risk controls verified", "verified controls / controls (disclaimer, missed alert, postpone limit)",
      pct(["TC-78", "TC-36", "TC-59"].filter((t) => results.get(t)).length, 3), 100, "%", true, "TC-78, TC-36, TC-59"),
  ] },
];

const scoreMetric = (x) => {
  if (!Number.isFinite(x.value)) return 0; // missing evidence never meets a target
  if (x.higherIsBetter) return Math.min(1, x.value / x.target);
  if (x.value <= x.target) return 1;
  return x.target === 0 ? 0 : Math.max(0, x.target / x.value);
};
for (const c of MODEL) {
  for (const x of c.metrics) { x.score = +scoreMetric(x).toFixed(3); x.met = x.score === 1; }
  c.score = +((100 * c.metrics.reduce((a, x) => a + x.score, 0)) / c.metrics.length).toFixed(1);
}
const overall = +(MODEL.reduce((a, c) => a + c.score * c.weight, 0) / MODEL.reduce((a, c) => a + c.weight, 0)).toFixed(1);
const level = overall >= 90 ? "Excellent" : overall >= 75 ? "Good" : overall >= 50 ? "Acceptable" : "Unsatisfactory";
const allMetrics = MODEL.flatMap((c) => c.metrics);
const gatePassed = allMetrics.every((x) => x.met) && REQUIREMENTS.every((r) => r.passed);

const kloc = metrics.totals.ncloc / 1000;
const defectStats = {
  total: defects.length, closed: defects.filter((d) => d.status === "Closed").length,
  densityPerKloc: +(defects.length / kloc).toFixed(2),
  byOrigin: Object.entries(defects.reduce((a, d) => ({ ...a, [d.origin]: (a[d.origin] ?? 0) + 1 }), {})),
};
const baseline = JSON.parse(fs.readFileSync(Q("history", "v0.2.0-summary.json"), "utf8"));
const baseMetrics = JSON.parse(fs.readFileSync(Q("history", baseline.metricsFile), "utf8")).totals;
const trend = [
  { metric: "Functional requirements", before: baseline.functionalRequirements, after: functional.length },
  { metric: "Unit tests", before: baseline.unitTests, after: unit.total },
  { metric: "E2E tests", before: baseline.e2eTests, after: lastRun.length },
  { metric: "Mutation score (%)", before: JSON.parse(fs.readFileSync(Q("mutation-upto-50.json"), "utf8")).score, after: mutation.score },
  { metric: "Files under coverage", before: baseline.coveredFiles, after: coverage.files },
  { metric: "NCLOC", before: baseMetrics.ncloc, after: metrics.totals.ncloc },
  { metric: "Max cyclomatic complexity", before: baseMetrics.maxCC, after: metrics.totals.maxCC },
  { metric: "Known vulnerabilities", before: baseline.vulnerabilities, after: audit.total },
];

const report = {
  product: "MediFácil", version: pkg.version, generatedAt: new Date().toISOString(),
  verdict: gatePassed ? "PASSED" : "FAILED", overallScore: overall, level,
  model: MODEL, requirements: REQUIREMENTS, unit, coverage, e2e: { ...e2e, runsDetail: e2eRuns.map(({ cases, ...r }) => r), cases: lastRun },
  metrics: metrics.totals, mutation, audit, schedule: { reminders, correct, scheduleAccuracy, maxDeviationMs }, bundleKb, defects: defectStats, trend,
};
fs.writeFileSync(Q("quality-report.json"), JSON.stringify(report, null, 2));

// ---------------------------------------------------------------- 5. Traceability matrix (markdown)
const tm = ["# MediFácil — Traceability matrix", "", `Version ${pkg.version} · generated ${report.generatedAt.slice(0, 10)} by \`npm run quality\``, "",
  "| Requirement | Description | Verified by | Result |", "|---|---|---|---|",
  ...REQUIREMENTS.map((r) => `| ${r.id} | ${r.text} | ${r.tests.length ? r.tests.join(", ") : `coverage ${coverage.lines}% lines / ${coverage.branches}% branches`} | ${r.passed ? "PASS" : "FAIL"} |`)];
fs.writeFileSync(Q("traceability.md"), tm.join("\n") + "\n");

// Acceptance criteria with the measured result (markdown, in Spanish)
const ac = ["# MediFácil — Requisitos y criterios de aceptación", "",
  `Versión ${pkg.version} · resultado de \`npm run quality\` del ${report.generatedAt.slice(0, 10)} · ${REQUIREMENTS.filter((r) => r.passed).length} de ${REQUIREMENTS.length} aceptados`, "",
  "Un requisito se acepta cuando pasan todas las pruebas enlazadas a él.", "",
  "| ID | Requisito | Característica ISO/IEC 25010 | Criterio de aceptación | Pruebas | Resultado |", "|---|---|---|---|---|---|",
  ...REQUIREMENTS.map((r) => `| ${r.id} | ${r.es} | ${r.iso} | ${r.accept} | ${r.tests.length ? (r.tests.length < 4 ? r.tests.join(", ") : `${r.tests.length} pruebas, de ${r.tests[0]} a ${r.tests[r.tests.length - 1]}`) : `cobertura ${coverage.lines} % / ${coverage.branches} %`} | ${r.passed ? "Aceptado" : "Rechazado"} |`)];
fs.mkdirSync(path.join(ROOT, "docs"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs", "criterios-de-aceptacion.md"), ac.join("\n") + "\n");

// Test completion report (ISO/IEC/IEEE 29119-3, markdown, in Spanish)
const upTo = (n) => JSON.parse(fs.readFileSync(Q(`mutation-upto-${n}.json`), "utf8")).score;
const tr = ["# MediFácil — Informe de cierre de pruebas", "",
  `Versión ${pkg.version} · ${report.generatedAt.slice(0, 10)} · generado por \`npm run quality\` · estructura según ISO/IEC/IEEE 29119-3`, "",
  `**Veredicto:** ${gatePassed ? "se cumplen todos los criterios de salida" : "hay criterios de salida sin cumplir"} (${overall}/100).`, "",
  "## Resultados", "", "| Nivel | Ejecutadas | Aprobadas | Evidencia |", "|---|---|---|---|",
  `| Unitarias | ${unit.total} | ${unit.passed} | quality/unit/results.xml |`,
  `| E2E (${e2e.runs} corridas) | ${e2e.executions} | ${e2e.passed} | quality/e2e/corrida-0N/ |`,
  `| Exactitud del calendario | ${reminders} recordatorios | ${correct} | scripts/quality-gate.mjs |`,
  `| Mutation testing | ${mutation.total} defectos inyectados | ${mutation.killed} detectados (${mutation.score} %) | quality/mutation.json |`, "",
  "## Cobertura", "", `Líneas ${coverage.lines} %, ramas ${coverage.branches} %, funciones ${coverage.functions} % en ${coverage.files} archivos (quality/coverage/lcov.info).`, "",
  "## Evolución de la capacidad de detección (dominio 1.1.0)", "", "| Suite | Defectos detectados |", "|---|---|",
  `| TC-01 a TC-50 | ${upTo(50)} % |`, `| TC-01 a TC-87 | ${upTo(87)} % |`, `| TC-01 a TC-99 | ${upTo(99)} % |`, `| TC-01 a TC-${unit.total} | ${mutation.score} % |`, "",
  ...(mutation.survivors.length ? ["Mutantes no detectados:", "", ...mutation.survivors.map((x) => `- \`${x.file}:${x.line}\` ${x.from} → ${x.to}${x.from === "101" && x.to === "102" ? ". Mutante equivalente: cualquier valor mayor que 100 ordena igual las medicinas sin dosis vencidas" : ""}`), ""] : []),
  "## Corridas E2E", "", "| Corrida | Inicio (UTC) | Aprobadas | Inestables | Duración |", "|---|---|---|---|---|",
  ...e2eRuns.map((r) => `| ${r.run} | ${r.date.slice(0, 19).replace("T", " ")} | ${r.passed}/${r.total} | ${r.flaky} | ${(r.durationMs / 1000).toFixed(1)} s |`), "",
  `Pantalla más lenta: ${maxResponseMs} ms (inicio completo, incluida la pantalla de carga).`, "",
  "## Defectos", "", `${defectStats.closed} de ${defectStats.total} cerrados; ${defectStats.densityPerKloc} por KNCLOC.`, "",
  "| ID | Origen | Severidad | Verificado por | Estado |", "|---|---|---|---|---|",
  ...defects.map((d) => `| ${d.id} | ${d.origin} | ${d.severity} | ${d.verifiedBy.join(", ")} | ${d.status === "Closed" ? "Cerrado" : "Abierto"} |`)];
fs.writeFileSync(path.join(ROOT, "docs", "informe-de-pruebas.md"), tr.join("\n") + "\n");

// ---------------------------------------------------------------- 6. Dashboard (HTML)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (x) => `${x.value}${x.unit && x.unit !== "%" ? " " + x.unit : x.unit}`;
const tgt = (x) => `${x.higherIsBetter ? "≥" : "≤"} ${x.target}${x.unit && x.unit !== "%" ? " " + x.unit : x.unit}`;
const badge = (ok) => `<span class="b ${ok ? "ok" : "ko"}">${ok ? "MET" : "NOT MET"}</span>`;
const tile = (label, value, sub) => `<div class="tile"><div class="tl">${label}</div><div class="tv">${value}</div><div class="ts">${sub}</div></div>`;
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MediFácil · Quality dashboard v${pkg.version}</title><style>
:root{--navy:#17324D;--teal:#1F7C78;--tealS:#E3F1F0;--or:#E8913F;--red:#C2413B;--redS:#FBE9E8;--ink:#1E293B;--mut:#64748B;--line:#D5DEE8;--bg:#F5F8FB}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 "Segoe UI",system-ui,sans-serif;color:var(--ink);background:var(--bg)}
header{background:var(--navy);color:#fff;padding:22px 32px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
h1{margin:0;font-size:22px}header p{margin:2px 0 0;color:#C9D6E3}.verdict{padding:10px 18px;border-radius:12px;font-weight:800;font-size:16px;background:${gatePassed ? "var(--teal)" : "var(--red)"}}
main{max-width:1180px;margin:0 auto;padding:24px 32px 48px}h2{font-size:16px;color:var(--navy);margin:28px 0 10px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(136px,1fr));gap:12px}.tile{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.tl{font-size:12px;color:var(--mut);font-weight:600;text-transform:uppercase;letter-spacing:.04em}.tv{font-size:28px;font-weight:800;color:var(--navy)}.ts{font-size:12px;color:var(--mut)}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{background:#EEF3F8;font-size:12px;color:var(--navy);text-transform:uppercase;letter-spacing:.03em}td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
tr.char td{background:var(--tealS);font-weight:700;color:var(--navy)}.b{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800}.ok{background:var(--tealS);color:var(--teal)}.ko{background:var(--redS);color:var(--red)}
.bar{height:8px;border-radius:99px;background:#E8EEF5;overflow:hidden;min-width:90px}.bar i{display:block;height:8px;background:var(--teal)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:860px){.grid2{grid-template-columns:1fr}}small{color:var(--mut)}footer{color:var(--mut);font-size:12px;margin-top:28px}
</style></head><body>
<header><div><h1>MediFácil · Quality control dashboard</h1><p>Version ${pkg.version} · ISO/IEC 25010:2023 model · evaluated ${report.generatedAt.slice(0, 16).replace("T", " ")} UTC</p></div>
<div class="verdict">Quality gate ${report.verdict} · ${overall}/100 · ${level}</div></header><main>
<div class="tiles">
${tile("Unit tests", `${unit.passed}/${unit.total}`, `node:test, TC-01 … TC-${unit.total}`)}
${tile("E2E executions", `${e2e.passed}/${e2e.executions}`, `${e2e.runs} runs × ${lastRun.length} tests, 0 retries`)}
${tile("Line coverage", `${coverage.lines}%`, `branches ${coverage.branches}% · ${coverage.files} files`)}
${tile("Mutation score", `${mutation.score}%`, `${mutation.killed} of ${mutation.total} injected`)}
${tile("Max complexity", metrics.totals.maxCC, `McCabe · max ND ${metrics.totals.maxND}`)}
${tile("Vulnerabilities", audit.total, "npm audit, all severities")}
${tile("Requirements", `${REQUIREMENTS.filter((r) => r.passed).length}/${REQUIREMENTS.length}`, "RF + RNF verified")}
</div>
<h2>Quality model and evaluation (ISO/IEC 25010:2023 · ISO/IEC 25040)</h2>
<table><thead><tr><th>Characteristic / metric</th><th>Formula</th><th>Source</th><th class="n">Value</th><th class="n">Target</th><th>Status</th></tr></thead><tbody>
${MODEL.map((c) => `<tr class="char"><td colspan="3">${c.name} <small>· ${c.es} · weight ${c.weight}%</small></td><td class="n" colspan="2">score ${c.score}</td><td><div class="bar"><i style="width:${c.score}%"></i></div></td></tr>
${c.metrics.map((x) => `<tr><td>${x.id} ${esc(x.name)}</td><td><small>${esc(x.formula)}</small></td><td><small>${esc(x.source)}</small></td><td class="n">${esc(fmt(x))}</td><td class="n">${esc(tgt(x))}</td><td>${badge(x.met)}</td></tr>`).join("")}`).join("")}
</tbody></table>
<div class="grid2"><div><h2>Traceability: requirement → test → result</h2>
<table><thead><tr><th>Req.</th><th>Description</th><th class="n">Tests</th><th>Result</th></tr></thead><tbody>
${REQUIREMENTS.map((r) => `<tr><td><b>${r.id}</b></td><td>${esc(r.text)}</td><td class="n">${r.tests.length || "lcov"}</td><td>${badge(r.passed)}</td></tr>`).join("")}
</tbody></table></div>
<div><h2>E2E runs (ISO/IEC/IEEE 29119-2 execution)</h2>
<table><thead><tr><th>Run</th><th>Started (UTC)</th><th class="n">Passed</th><th class="n">Flaky</th><th class="n">Duration</th></tr></thead><tbody>
${e2eRuns.map((r) => `<tr><td>${r.run}</td><td>${r.date.slice(0, 19).replace("T", " ")}</td><td class="n">${r.passed}/${r.total}</td><td class="n">${r.flaky}</td><td class="n">${(r.durationMs / 1000).toFixed(1)} s</td></tr>`).join("")}
</tbody></table>
<h2>Evolution v${baseline.version} → v${pkg.version}</h2>
<table><thead><tr><th>Indicator</th><th class="n">v${baseline.version}</th><th class="n">v${pkg.version}</th></tr></thead><tbody>
${trend.map((t) => `<tr><td>${t.metric}</td><td class="n">${t.before}</td><td class="n"><b>${t.after}</b></td></tr>`).join("")}
</tbody></table></div></div>
<h2>Quality control findings (IEEE 730) · ${defectStats.closed}/${defectStats.total} closed · ${defectStats.densityPerKloc} per KNCLOC</h2>
<table><thead><tr><th>ID</th><th>Origin</th><th>Finding</th><th>Action</th><th>Verified by</th><th>Status</th></tr></thead><tbody>
${defects.map((d) => `<tr><td><b>${d.id}</b></td><td>${esc(d.origin)}<br><small>${esc(d.characteristic)} · ${d.severity}</small></td><td>${esc(d.finding)}</td><td>${esc(d.action)}</td><td><small>${d.verifiedBy.join(", ")}</small></td><td>${badge(d.status === "Closed").replace("MET", "CLOSED").replace("NOT CLOSED", "OPEN")}</td></tr>`).join("")}
</tbody></table>
<h2>Code size and structure</h2>
<table><thead><tr><th>File</th><th>Layer</th><th class="n">LOC</th><th class="n">NCLOC</th><th class="n">CLOC</th><th class="n">Comment density</th><th class="n">Functions</th></tr></thead><tbody>
${metrics.files.map((f) => `<tr><td>${f.file}</td><td>${f.layer}</td><td class="n">${f.loc}</td><td class="n">${f.ncloc}</td><td class="n">${f.cloc}</td><td class="n">${(f.commentDensity * 100).toFixed(1)}%</td><td class="n">${f.functions}</td></tr>`).join("")}
<tr class="char"><td colspan="2">Total</td><td class="n">${metrics.totals.loc}</td><td class="n">${metrics.totals.ncloc}</td><td class="n">${metrics.totals.cloc}</td><td class="n">${(metrics.totals.commentDensity * 100).toFixed(1)}%</td><td class="n">${metrics.totals.functions}</td></tr>
</tbody></table>
<footer>Generated by <code>npm run quality</code> from tsc, node:test (junit + lcov), Playwright (JSON), npm audit and scripts/metrics.mjs. Evidence: quality/unit, quality/coverage, quality/e2e/corrida-01..03.</footer>
</main></body></html>`;
fs.writeFileSync(Q("dashboard.html"), html);

// ---------------------------------------------------------------- 7. Summary
step(`Quality model evaluation — overall ${overall}/100 (${level})`);
for (const c of MODEL) {
  console.log(`  ${c.name.padEnd(24)} w=${String(c.weight).padStart(2)}  score ${String(c.score).padStart(5)}`);
  for (const x of c.metrics) console.log(`    ${x.met ? "✔" : "✖"} ${x.id} ${x.name.padEnd(32)} ${String(fmt(x)).padStart(10)}  target ${tgt(x)}`);
}
console.log(`\nRequirements verified: ${REQUIREMENTS.filter((r) => r.passed).length}/${REQUIREMENTS.length}`);
console.log(`QUALITY GATE: ${report.verdict}  →  quality/dashboard.html`);
process.exit(gatePassed ? 0 : 1);
