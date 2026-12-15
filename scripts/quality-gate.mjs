// Quality gate: runs every check, measures the quality model (ISO/IEC 25010:2023) and decides.
// The verdict comes from exit codes and from counted results, never from the text a tool prints.
// Usage: npm run quality            everything; fault injection is repeated only when the code or the tests changed
//        npm run quality:fast       without fault injection and with one end-to-end run (continuous integration)
// Writes quality/resultados/informe.json, from which scripts/quality-docs.mjs makes the documents and the dashboard.
// Exit code 1 when a target is not met, a requirement is not accepted or the evidence does not add up.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Node 22 before 22.18 reads TypeScript only with this option: the program starts itself again with it.
if (!process.features.typescript) {
  const again = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...process.argv.slice(1)], { stdio: "inherit" });
  process.exit(again.status ?? 1);
}

const ROOT = path.resolve(import.meta.dirname, "..");
const at = (...p) => path.join(ROOT, ...p);
const json = (file) => JSON.parse(fs.readFileSync(at(file), "utf8"));
const FAST = process.argv.includes("--fast");
const E2E_RUNS = FAST ? 1 : 3;
const pkg = json("package.json");
for (const d of ["reports/quality", "quality/resultados"]) fs.mkdirSync(at(d), { recursive: true });

const run = (command, env = {}) => spawnSync(command, { cwd: ROOT, shell: true, encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...env } });
const problems = [];
/** Runs a check. Its failure is a problem of the gate even if the measures below look good. */
function check(name, command, env) {
  process.stdout.write(`${name}... `);
  const started = Date.now();
  const r = run(command, env);
  console.log(`${r.status === 0 ? "ok" : `FAILED (exit ${r.status})`} ${((Date.now() - started) / 1000).toFixed(0)} s`);
  if (r.status !== 0) {
    problems.push(`${name}: exit ${r.status}`);
    console.log(`${r.stdout}\n${r.stderr}`.split("\n").filter((l) => /error|not ok|✘|failed/i.test(l)).slice(0, 15).join("\n"));
  }
  return r;
}

// ---------------------------------------------------------------- 1. Checks
const types = check("Types", "npx tsc --noEmit");
const lint = check("Static analysis", "npx eslint . --max-warnings 0 --format json --output-file reports/quality/eslint.json");
const lintFindings = json("reports/quality/eslint.json").reduce((n, f) => n + f.errorCount + f.warningCount, 0);
const typeErrors = (types.stdout.match(/error TS\d+/g) ?? []).length;

const strip = "--experimental-strip-types --no-warnings";
check("Unit tests", `node ${strip} --test --experimental-test-coverage --test-reporter=junit --test-reporter-destination=reports/quality/unit.xml ` +
  `--test-reporter=lcov --test-reporter-destination=reports/quality/coverage.lcov "test/**/*.test.ts"`);
const unitCases = [...fs.readFileSync(at("reports/quality/unit.xml"), "utf8").matchAll(/<testcase name="([^"]+)"[^>]*?(\/>|>([\s\S]*?)<\/testcase>)/g)]
  .map((m) => ({ id: /^TC-\d+/.exec(m[1])?.[0], title: m[1].replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&amp;", "&"), passed: !/<(failure|skipped)/.test(m[3] ?? "") }));

/** Coverage of every layer with logic. A file that no test loads is missing in the report of the tool, so it counts here as 0 %. */
const mutationScope = /\.ts$/;
const NO_LOGIC = /src\/(i18n|ui|data|platform)\/|ai\/prior\.ts|schema\.ts|types\.ts|repository(\.web)?\.ts|notifications\/index(\.web)?\.ts/;
const list = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const logicFiles = list("src").filter((f) => mutationScope.test(f) && !NO_LOGIC.test(f));
const records = new Map(fs.readFileSync(at("reports/quality/coverage.lcov"), "utf8").split("end_of_record").map((r) => [/SF:(.+)/.exec(r)?.[1].trim().replaceAll("\\", "/"), r]));
const count = (record, key) => Number(new RegExp(`^${key}:(\\d+)`, "m").exec(record ?? "")?.[1] ?? 0);
const layers = {};
for (const f of logicFiles) {
  const r = records.get(f);
  if (!r) problems.push(`No test loads ${f}`);
  const l = (layers[f.split("/")[1]] ??= { lines: [0, 0], branches: [0, 0] });
  l.lines[0] += count(r, "LH"); l.lines[1] += r ? count(r, "LF") : 1;
  l.branches[0] += count(r, "BRH"); l.branches[1] += r ? count(r, "BRF") : 1;
}
const percent = (a, b) => (b === 0 ? 100 : +((100 * a) / b).toFixed(1));
const coverage = Object.entries(layers).map(([capa, l]) => ({ capa, lineas: percent(...l.lines), ramas: percent(...l.branches) }));

check("Static metrics", "node scripts/metrics.mjs");
const metrics = json("reports/quality/metrics.json");
const audit = JSON.parse(run("npm audit --json").stdout).metadata?.vulnerabilities;
if (!audit) problems.push("npm audit gave no answer");
console.log(`Known vulnerabilities: ${audit?.total ?? "unknown"}`);

// Fault injection takes minutes: its result is valid only for the same code and tests, and that is checked with their hash.
const hashOf = (...dirs) => crypto.createHash("sha256").update(dirs.flatMap(list).filter((f) => !f.endsWith(".tsx")).sort().map((f) => `${f}\n${fs.readFileSync(at(f), "utf8").replaceAll("\r", "")}`).join("\n")).digest("hex").slice(0, 16);
// Screens (.tsx) are left out: no unit test reads them, so they cannot change which defects are detected.
const sources = hashOf("src", "test");
const MUTATION = "quality/resultados/mutacion.json";
const valid = () => fs.existsSync(at(MUTATION)) && json(MUTATION).fuentes === sources;
if (!valid() && !FAST) {
  check("Fault injection (minutes)", `node scripts/mutation.mjs --out=${MUTATION}`);
  fs.writeFileSync(at(MUTATION), JSON.stringify({ fuentes: sources, ...json(MUTATION) }, null, 1));
}
const mutation = fs.existsSync(at(MUTATION)) ? json(MUTATION) : null;
if (!valid()) (FAST ? console.log : (m) => problems.push(m))("Fault injection was measured on other code: run npm run quality");
const sensitivity = fs.existsSync(at("quality/resultados/sensibilidad.json")) ? json("quality/resultados/sensibilidad.json") : null;

check("Voice experiment", "npm run -s research:voice");
const voice = json("research/out/voice.json");

check("Web build", "npm run build:web", { CI: "1" });
const e2eRuns = [];
for (let i = 1; i <= E2E_RUNS; i++) {
  check(`End-to-end tests, run ${i} of ${E2E_RUNS}`, "npx playwright test");
  const result = json("reports/e2e/results.json");
  const cases = [];
  const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
      const [t] = spec.tests;
      cases.push({ id: /^E2E-\d+/.exec(spec.title)[0], title: spec.title, passed: t.status === "expected", ms: Math.round(t.results.at(-1).duration), notes: Object.fromEntries((t.annotations ?? []).map((a) => [a.type, JSON.parse(a.description)])) });
    }
    (suite.suites ?? []).forEach(walk);
  };
  result.suites.forEach(walk);
  e2eRuns.push({ inicio: result.stats.startTime, segundos: Math.round(result.stats.duration / 1000), total: cases.length, aprobadas: cases.filter((c) => c.passed).length, cases });
}
const e2eCases = e2eRuns[0].cases.map((c) => ({ ...c, passed: e2eRuns.every((r) => r.cases.find((x) => x.id === c.id)?.passed) }));

// ---------------------------------------------------------------- 2. Schedule accuracy over every frequency and several lengths
const { buildSchedule, HOUR_MS } = await import(pathToFileURL(at("src/domain/scheduler.ts")).href);
let doses = 0, exact = 0;
for (let everyHours = 1; everyHours <= 24; everyHours++) {
  for (const durationDays of [1, 7, 30, 365]) {
    const made = buildSchedule({ id: "m", name: "Check", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours, durationDays }, new Date(2026, 5, 1));
    const right = made.length === Math.ceil((durationDays * 24) / everyHours);
    // Independent count with the hours of the clock in UTC minus the changes of the local offset
    made.forEach((d, i) => { doses++; if (right && d.time.getTime() - (d.time.getTimezoneOffset() - made[0].time.getTimezoneOffset()) * 60_000 === made[0].time.getTime() + i * everyHours * HOUR_MS) exact++; });
  }
}

// ---------------------------------------------------------------- 3. Traceability
const tests = new Map([...unitCases, ...e2eCases].map((c) => [c.id, c]));
if (tests.size !== unitCases.length + e2eCases.length) problems.push("Two tests have the same id, or one has none");
const expand = (refs) => refs.flatMap((ref) => {
  const m = /^(\w+)-(\d+)\.\.\w+-(\d+)$/.exec(ref);
  if (!m) return [ref];
  return Array.from({ length: m[3] - m[2] + 1 }, (_, i) => `${m[1]}-${String(Number(m[2]) + i).padStart(2, "0")}`);
});
const isTest = (id) => /^(TC|E2E)-/.test(id);
const requirements = json("quality/requisitos.json").requisitos.map((r) => ({ ...r, pruebas: expand(r.pruebas) }));
const defects = json("quality/defectos.json").defectos.map((d) => ({ ...d, verificadoPor: expand(d.verificadoPor) }));
const risks = json("quality/riesgos.json").riesgos.map((r) => ({ ...r, evidencia: expand(r.evidencia), npr: r.severidad * r.ocurrencia * r.deteccion, nprResidual: r.severidad * r.ocurrenciaResidual * r.deteccionResidual }));
for (const [owner, ids] of [...requirements.map((r) => [r.id, r.pruebas]), ...defects.map((d) => [d.id, d.verificadoPor]), ...risks.map((r) => [r.id, r.evidencia])]) {
  for (const id of ids.filter(isTest)) if (!tests.has(id)) problems.push(`${owner} cites ${id}, which does not exist`);
}
const cited = new Set(requirements.flatMap((r) => r.pruebas));
const orphans = [...tests.keys()].filter((id) => !cited.has(id) && !defects.some((d) => d.verificadoPor.includes(id)));
if (orphans.length > 0) problems.push(`Tests without requirement or defect: ${orphans.join(", ")}`);
const passes = (id) => tests.get(id)?.passed === true;
const share = (ids) => percent(ids.filter(passes).length, ids.length);

// ---------------------------------------------------------------- 4. Quality model
const note = (id, key) => Math.max(...e2eRuns.map((r) => { const v = r.cases.find((c) => c.id === id)?.notes[key]; return typeof v === "object" ? Math.max(...Object.entries(v).filter(([k]) => k !== "doses").map(([, ms]) => ms)) : v ?? NaN; }));
const total = unitCases.length + e2eRuns.reduce((n, r) => n + r.total, 0);
const passed = unitCases.filter((c) => c.passed).length + e2eRuns.reduce((n, r) => n + r.aprobadas, 0);
const maxCC = (ui) => Math.max(...metrics.functions.filter((f) => ui === (f.layer === "ui" || f.layer === "platform")).map((f) => f.cc));
const m = (id, caracteristica, sub, nombre, formula, valor, op, meta, unidad, fuente) => ({ id, caracteristica, sub, nombre, formula, valor, op, meta, unidad, fuente });
const model = [
  m("FS-2", "Adecuación funcional", "Corrección", "Pruebas aprobadas", "aprobadas / ejecutadas, sin reintentos", percent(passed, total), ">=", 100, "%", `${total} ejecuciones`),
  m("FS-3", "Adecuación funcional", "Corrección", "Exactitud del calendario", "dosis en su hora exacta / dosis generadas, con 24 frecuencias × 4 duraciones", percent(exact, doses), ">=", 100, "%", `${doses} dosis`),
  m("FS-4", "Adecuación funcional", "Corrección", "Frases que Medi convierte en el cambio exacto", "frases exactas / frases del conjunto de prueba, en español e inglés", +(100 * voice.clean.exact.value).toFixed(1), ">=", 95, "%", `${voice.cases} frases, research/out/voice.json`),
  m("RE-1", "Fiabilidad", "Madurez", "Repetibilidad de las pruebas E2E", "corridas completas aprobadas / corridas", percent(e2eRuns.filter((r) => r.aprobadas === r.total).length, e2eRuns.length), ">=", 100, "%", `${e2eRuns.length} corridas de ${e2eRuns[0].total}`),
  m("RE-2", "Fiabilidad", "Tolerancia a fallos", "Fallos provocados que la app soporta", "escenarios aprobados / escenarios (sin red, almacenamiento lleno, datos dañados, avisos rechazados)", share(["E2E-46", "E2E-47", "E2E-48", "E2E-61", "E2E-62", "E2E-63", "E2E-64", "TC-151", "TC-154", "TC-161", "TC-177", "TC-185"]), ">=", 100, "%", "12 escenarios"),
  m("RE-3", "Fiabilidad", "Recuperabilidad", "Datos conservados", "escenarios aprobados / escenarios (cerrar, actualizar desde v1.0 y v1.1, copia)", share(["E2E-33", "TC-110", "TC-152", "TC-156", "TC-240", "E2E-22"]), ">=", 100, "%", "6 escenarios"),
  m("IC-1", "Capacidad de interacción", "Operabilidad", "Toques para registrar con una frase", "toques contados por la prueba, sin la escritura", passes("E2E-58") ? note("E2E-58", "taps") : NaN, "<=", 3, "toques", "E2E-58"),
  m("IC-5", "Capacidad de interacción", "Operabilidad", "Toques para registrar paso a paso", "toques contados por la prueba, una pregunta por pantalla con respuesta propuesta", passes("E2E-01") ? note("E2E-01", "taps") : NaN, "<=", 7, "toques", "E2E-01"),
  m("IC-2", "Capacidad de interacción", "Inclusividad", "Pantallas sin hallazgos de accesibilidad", "revisiones axe WCAG 2.2 AA aprobadas / revisiones (día, noche, texto grande, escritorio)", share(["E2E-40", "E2E-41", "E2E-42", "E2E-54"]), ">=", 100, "%", "axe-core"),
  m("IC-3", "Capacidad de interacción", "Inclusividad", "Contraste, tamaño, teclado y reflujo", "pruebas aprobadas / pruebas", share(["TC-98", "TC-99", "E2E-43", "E2E-44", "E2E-45"]), ">=", 100, "%", "5 pruebas"),
  m("IC-4", "Capacidad de interacción", "Protección contra errores", "Acciones riesgosas protegidas", "protegidas / riesgosas (adelantar dosis, registrar, quitar, restaurar, borrar, doble toque)", share(["E2E-03", "E2E-07", "E2E-08", "E2E-13", "E2E-22", "TC-173"]), ">=", 100, "%", "6 acciones"),
  m("SE-1", "Seguridad", "Confidencialidad", "Datos enviados fuera del dispositivo", "peticiones a otros servidores en toda la batería E2E (cada prueba falla si ocurre una)", e2eRuns.reduce((n, r) => n + r.total - r.aprobadas, 0) === 0 && passes("E2E-50") ? 0 : NaN, "<=", 0, "peticiones", `${e2eRuns[0].total} pruebas`),
  m("SE-2", "Seguridad", "Resistencia", "Vulnerabilidades conocidas", "hallazgos de npm audit, de cualquier nivel", audit?.total ?? NaN, "<=", 0, "hallazgos", "npm audit"),
  m("SE-3", "Seguridad", "Integridad", "Ataques rechazados", "pruebas aprobadas / pruebas (cabeceras, envío de datos, código en un nombre, archivos ajenos, calendario)", share(["E2E-49", "E2E-50", "E2E-51", "TC-236", "TC-241", "TC-242"]), ">=", 100, "%", "6 pruebas"),
  m("SA-1", "Protección", "Identificación de riesgos", "Controles de riesgo verificados", "riesgos con todos sus controles comprobados / riesgos", percent(risks.filter((r) => r.evidencia.filter(isTest).every(passes)).length, risks.length), ">=", 100, "%", `${risks.length} riesgos`),
  m("SA-3", "Protección", "Operación segura", "Cambios equivocados que Medi llega a proponer", "propuestas distintas de lo dicho / frases, con 5 % de palabras mal oídas; todas esperan el «sí»", +(100 * voice.levels.find((l) => l.wordErrors === 0.05).wrongRate).toFixed(1), "<=", 3, "%", `${voice.levels[1].sentences} frases con ruido simulado`),
  m("SA-2", "Protección", "Operación segura", "Mayor riesgo residual", "máximo NPR después de los controles", Math.max(...risks.map((r) => r.nprResidual)), "<=", 30, "NPR", "riesgos.json"),
  m("PE-1", "Eficiencia de desempeño", "Comportamiento temporal", "Respuesta más lenta", "máximo entre abrir, cambiar de sección y registrar", note("E2E-52", "milliseconds"), "<=", 2000, "ms", "E2E-52"),
  m("PE-2", "Eficiencia de desempeño", "Capacidad", "Respuesta con un año de historial", "máximo entre abrir y registrar con 8 760 dosis", note("E2E-53", "milliseconds"), "<=", 2000, "ms", "E2E-53"),
  m("PE-3", "Eficiencia de desempeño", "Uso de recursos", "Descarga de la primera visita", "bytes comprimidos recibidos", note("E2E-56", "kilobytes"), "<=", 1000, "KB", "E2E-56"),
  m("MA-1", "Mantenibilidad", "Capacidad de ser probado", "Cobertura de ramas de la peor capa", "mínimo por capa de ramas ejecutadas / ramas", Math.min(...coverage.map((c) => c.ramas)), ">=", 90, "%", `${coverage.length} capas`),
  m("MA-2", "Mantenibilidad", "Capacidad de ser probado", "Defectos inyectados detectados en la peor capa", "mínimo por capa de defectos detectados / inyectados", mutation ? Math.min(...mutation.byLayer.map((l) => l.score)) : NaN, ">=", 85, "%", mutation ? `${mutation.total} defectos` : "sin medir"),
  m("MA-3", "Mantenibilidad", "Analizabilidad", "Hallazgos de análisis estático", "errores de tsc + hallazgos de ESLint con tipos", typeErrors + lintFindings, "<=", 0, "hallazgos", "tsc, ESLint"),
  m("MA-4", "Mantenibilidad", "Modificabilidad", "Complejidad ciclomática máxima de la lógica", "mayor valor de McCabe por función, sin contar pantallas", maxCC(false), "<=", 10, "", `pantallas: ${maxCC(true)}`),
  m("MA-5", "Mantenibilidad", "Capacidad de ser probado", "Fallos graves que la puerta rechaza", "fallos sembrados detectados / sembrados", sensitivity ? percent(sensitivity.detectados, sensitivity.total) : NaN, ">=", 100, "%", sensitivity ? `${sensitivity.total} fallos` : "sin medir"),
  m("CO-1", "Compatibilidad", "Interoperabilidad", "Formatos estándar válidos", "pruebas aprobadas / pruebas (FHIR R4, RFC 5545, texto plano)", share(["TC-234", "TC-236", "TC-237", "TC-239", "E2E-17", "E2E-21"]), ">=", 100, "%", "6 pruebas"),
  m("FL-1", "Flexibilidad", "Adaptabilidad", "Formatos de pantalla con las mismas tareas", "aprobados / formatos (teléfono, 320 px con texto grande, escritorio, instalada)", share(["E2E-01", "E2E-45", "E2E-54", "E2E-55"]), ">=", 100, "%", "4 formatos"),
].map((x) => ({ ...x, cumple: Number.isFinite(x.valor) && (x.op === ">=" ? x.valor >= x.meta : x.valor <= x.meta) }));
// Missing evidence never meets a target. In the fast gate, what it does not measure again is only informed.
const missing = model.filter((x) => !x.cumple && !(FAST && ["MA-2", "MA-5"].includes(x.id)));
const measured = new Map(model.map((x) => [x.id, x.cumple]));
for (const r of requirements) r.aceptado = r.pruebas.every(passes) && (r.metricas ?? []).every((id) => measured.get(id));
const accepted = requirements.filter((r) => r.aceptado).length;
model.unshift({ ...m("FS-1", "Adecuación funcional", "Completitud", "Requisitos aceptados", "requisitos con todas sus pruebas aprobadas / requisitos", percent(accepted, requirements.length), ">=", 100, "%", `${requirements.length} requisitos`), cumple: accepted === requirements.length });
for (const x of missing) problems.push(`${x.id} ${x.nombre}: ${x.valor} (target ${x.op} ${x.meta})`);
for (const r of requirements.filter((q) => !q.aceptado && !(FAST && q.metricas))) problems.push(`${r.id} is not accepted`);

/** What this gate cannot know. It is written in every report, so a green gate is not read as more than it is. */
const pending = [
  { que: "Entrega del aviso en teléfonos reales", por: "Depende del fabricante y del ahorro de batería", como: "Protocolo de la sección 7 del plan de pruebas: 3 teléfonos, 20 avisos cada uno" },
  { que: "Facilidad de uso con adultos mayores", por: "Las pruebas automáticas no reemplazan a personas", como: "Plan de usabilidad: 5 a 8 participantes, éxito por tarea y SUS" },
  { que: "Exactitud clínica de los avisos entre medicinas", por: "Hace falta un químico farmacéutico", como: "Ficha de anotación de research/out" },
  { que: "Acierto de la estimación de olvidos en pacientes", por: "Se evaluó con pacientes simulados", como: "Estudio con consentimiento y comité de ética" },
];

const report = {
  version: pkg.version, fecha: new Date().toISOString(), commit: run("git rev-parse --short HEAD").stdout.trim(), node: process.version, modo: FAST ? "rápido" : "completo",
  aprobado: problems.length === 0, problemas: problems, modelo: model, sinMedir: pending,
  unitarias: { total: unitCases.length, aprobadas: unitCases.filter((c) => c.passed).length },
  e2e: { corridas: e2eRuns.map(({ cases, ...r }) => r), tiempos: Object.fromEntries(["E2E-52", "E2E-53"].map((id) => [id, e2eRuns.at(-1).cases.find((c) => c.id === id)?.notes.milliseconds])) },
  pruebas: [...tests.values()].map(({ id, title, passed: ok }) => ({ id, titulo: title.slice(id.length + 1), aprobada: ok })),
  cobertura: coverage, mutacion: mutation && { total: mutation.total, detectados: mutation.killed, porcentaje: mutation.score, porCapa: mutation.byLayer, porOperador: mutation.byOperator },
  sensibilidad: sensitivity, requisitos: requirements, defectos: defects, riesgos: risks,
  codigo: { ...metrics.totals, capas: Object.entries(Object.groupBy(metrics.files, (f) => f.layer)).map(([capa, f]) => ({ capa, archivos: f.length, lineas: f.reduce((n, x) => n + x.ncloc, 0) })) },
};
fs.writeFileSync(at(FAST ? "reports/quality/informe.json" : "quality/resultados/informe.json"), JSON.stringify(report, null, 1));

console.log(`\nRequirements accepted: ${accepted}/${requirements.length}. Targets met: ${model.filter((x) => x.cumple).length}/${model.length}.`);
for (const p of problems) console.log(`  - ${p}`);
console.log(problems.length === 0 ? "GATE PASSED" : "GATE FAILED");
process.exit(problems.length === 0 ? 0 : 1);
