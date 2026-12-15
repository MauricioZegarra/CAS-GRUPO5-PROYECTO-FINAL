// MediFácil - Asistente de evidencias: cada integrante ejecuta una verificación real
// y el resultado queda en quality/evidencias/ con su nombre, fecha y equipo.
// Uso: npm run evidencia
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { mutantsOf } from "./mutants.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = process.env.EVIDENCIAS_DIR ?? path.join(ROOT, "quality", "evidencias");
const q = JSON.parse(fs.readFileSync(path.join(ROOT, "quality", "quality-report.json"), "utf8"));
const TEAM = ["Cari Quispe, Juan Manuel", "Chura Monroy, Daniel Wilston", "Lopez Arela, Ower Frank", "Phocco Tapia, Alejandro Josue", "Zegarra Puma, Mauricio Eduardo"];
const REFERENCE = "Ejecución de referencia (sin integrante)"; // worked example, not a personal contribution

const lines = readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();
async function ask(text) {
  process.stdout.write(text);
  const { value, done } = await lines.next();
  if (done) throw new Error("Entrada terminada: no se guardó la evidencia");
  return value.trim();
}
async function required(text) {
  for (;;) { const v = await ask(text); if (v) return v; console.log("  Escribe una respuesta."); }
}
async function choose(title, options) {
  console.log(`\n${title}`);
  options.forEach((o, i) => console.log(`  ${i + 1}. ${o}`));
  for (;;) { const n = Number(await ask("Número: ")); if (Number.isInteger(n) && n >= 1 && n <= options.length) return n - 1; console.log("  Opción no válida."); }
}
async function number(text) {
  for (;;) { const v = (await ask(text)).replace(",", "."); if (v !== "" && Number.isFinite(Number(v))) return Number(v); console.log("  Escribe un número."); }
}
const yesNo = async (text) => { for (;;) { const v = (await ask(`${text} (s/n): `)).toLowerCase(); if (/^[sn]/.test(v)) return v[0] === "s"; } };
const num = (v) => v.toLocaleString("es-ES", { useGrouping: false });
const cell = (v) => String(v).replaceAll("|", "/");

/** Runs the unit tests of a folder and returns the counts and the failed cases. */
function unitTests(dir = ROOT, pattern) {
  const r = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--test", "--test-reporter=tap",
    ...(pattern ? [`--test-name-pattern=${pattern}`] : []), "test/**/*.test.ts"], { cwd: dir, encoding: "utf8", timeout: 60_000 });
  // Only TC cases are counted: with a filter, Node.js also counts the files without selected tests.
  const cases = [...r.stdout.matchAll(/^\s*(not ok|ok) \d+ - (TC-\d+.*)$/gm)].filter((m) => !/# SKIP/i.test(m[2]));
  const failed = cases.filter((m) => m[1] === "not ok").map((m) => m[2]);
  return { total: cases.length, passed: cases.length - failed.length, failed, ok: r.status === 0 };
}

// ---------------------------------------------------------------- 1. acceptance
async function acceptance() {
  console.log("\nAbre la app (demo/presentar.cmd) antes de continuar.");
  const own = (await choose("¿Quién realiza las tareas?", ["Yo", "Un usuario invitado (observo y anoto)"])) === 0;
  const who = own ? "El integrante" : `Usuario invitado: ${await required("Edad y perfil del usuario, sin su nombre: ")}`;
  const TASKS = [["RF-01", "Registrar una medicina cada 8 horas"], ["RF-04", "Marcar una dosis como tomada"], ["RF-07", "Deshacer ese registro"],
    ["RF-06", "Posponer un recordatorio"], ["RF-09, RF-10", "Cambiar el idioma y el modo noche"], ["RF-08", "Abrir el reporte para el médico"]];
  const rows = [];
  for (const [rf, task] of TASKS) {
    await ask(`\n${task}. ENTER para empezar a medir...`);
    const start = Date.now();
    const done = await yesNo("¿Se completó sin ayuda?");
    rows.push([rf, task, done ? "Sí" : "No", `${((Date.now() - start) / 1000).toFixed(0)} s`, await ask("Observación (opcional): ")]);
  }
  const ok = rows.filter((r) => r[2] === "Sí").length;
  const body = [`Realizó las tareas: ${who}.`, "", "| Requisito | Tarea | Sin ayuda | Tiempo | Observación |", "|---|---|---|---|---|", ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`), "",
    `**Tareas completadas sin ayuda: ${ok} de ${rows.length} (${Math.round((100 * ok) / rows.length)} %). Meta: 90 %.**`];
  if (await yesNo("\n¿Responder ahora el cuestionario SUS?")) {
    const ITEMS = ["Me gustaría usar esta app con frecuencia", "Me pareció innecesariamente compleja", "Me pareció fácil de usar", "Necesitaría ayuda técnica para usarla",
      "Sus funciones están bien integradas", "Hay demasiada inconsistencia", "La mayoría aprendería a usarla rápido", "Me pareció muy incómoda de usar", "Me sentí seguro al usarla", "Necesité aprender muchas cosas antes de usarla"];
    console.log("De 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo).");
    const answers = [];
    for (const [i, t] of ITEMS.entries()) {
      let v;
      do v = await number(`  ${i + 1}. ${t}: `); while (![1, 2, 3, 4, 5].includes(v));
      answers.push(v);
    }
    const sus = 2.5 * answers.reduce((a, v, i) => a + (i % 2 ? 5 - v : v - 1), 0);
    body.push("", `**SUS: ${num(sus)} de 100** (promedio de referencia: 68). Respuestas: ${answers.join(", ")}.`);
  }
  return body;
}

// ---------------------------------------------------------------- 2. traceability review
async function traceability() {
  const r = q.requirements[await choose("Requisito que vas a revisar", q.requirements.map((x) => `${x.id} ${x.es}`))];
  const unit = r.tests.filter((t) => t.startsWith("TC-"));
  console.log(`\nCriterio de aceptación: ${r.accept}\nPruebas enlazadas: ${r.tests.join(", ")}`);
  const t = unit.length ? unitTests(ROOT, `^(${unit.join("|")}) `) : null;
  if (t) console.log(`Resultado en este equipo: ${t.passed} de ${t.total} pruebas unitarias aprobadas.`);
  console.log("Las pruebas están en test/ y e2e/. Ábrelas y compáralas con el criterio.");
  const covered = await yesNo("¿Las pruebas comprueban todo el criterio?");
  return [`Requisito revisado: **${r.id}**, ${r.es}.`, "", `- Criterio: ${r.accept}.`, `- Pruebas enlazadas: ${r.tests.join(", ")}.`,
    t ? `- Ejecución en este equipo: ${t.passed} de ${t.total} pruebas unitarias aprobadas.` : "- Este requisito se verifica con pruebas E2E.",
    `- ¿Las pruebas cubren todo el criterio? **${covered ? "Sí" : "No"}**.`, `- Sustento: ${await required("¿Qué prueba lo demuestra, o qué caso falta?: ")}`];
}

// ---------------------------------------------------------------- 3. reproducibility
async function reproduction() {
  console.log("\nEjecutando pruebas, tipos y métricas en este equipo...");
  const t = unitTests();
  const tsc = spawnSync(process.execPath, [path.join(ROOT, "node_modules/typescript/bin/tsc"), "--noEmit"], { cwd: ROOT, encoding: "utf8" });
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "quality", "metrics.json"), "utf8"));
  const src = fs.readdirSync(path.join(ROOT, "src"), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).length;
  const rows = [["Pruebas unitarias aprobadas", `${q.unit.passed} de ${q.unit.total}`, `${t.passed} de ${t.total}`],
    ["Errores de tipo", "0", String((tsc.stdout.match(/error TS/g) ?? []).length + (tsc.error ? 1 : 0))]];
  rows.forEach((r) => r.push(r[1] === r[2] ? "Sí" : "No"));
  rows.forEach((r) => console.log(`  ${r[0]}: informado ${r[1]}, obtenido ${r[2]}`));
  return ["| Resultado | Informado | Obtenido en este equipo | Coincide |", "|---|---|---|---|", ...rows.map((r) => `| ${r.join(" | ")} |`), "",
    `Archivos en src/: ${src}. Versión del reporte: ${q.version}; NCLOC informado: ${m.totals?.ncloc ?? q.metrics.ncloc}.`, "",
    `- ¿Qué permite repetir el resultado en otro equipo?: ${await required("\n¿Qué permite repetir este resultado en otro equipo?: ")}`];
}

// ---------------------------------------------------------------- 4. defect injection
async function injection() {
  const files = fs.readdirSync(path.join(ROOT, "src/domain"));
  const file = `src/domain/${files[await choose("Archivo donde inyectar un defecto", files)]}`;
  const all = mutantsOf(file);
  const source = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n");
  const m = all[await choose("Defecto", all.map((x) => `línea ${x.line}: ${x.from} → ${x.to}   en   ${source[x.line - 1].trim().slice(0, 90)}`))];
  const guess = await required("Predicción: ¿qué comportamiento fallará?: ");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-evidencia-"));
  try {
    for (const d of ["src", "test"]) fs.cpSync(path.join(ROOT, d), path.join(dir, d), { recursive: true });
    const before = unitTests(dir);
    if (!before.ok) throw new Error("Las pruebas deben pasar antes de inyectar el defecto");
    fs.writeFileSync(path.join(dir, m.file), m.code);
    const after = unitTests(dir);
    const detected = !after.ok;
    console.log(`\n${detected ? "DETECTADO" : "NO DETECTADO"}. Casos que fallaron: ${after.failed.length}`);
    after.failed.slice(0, 8).forEach((f) => console.log(`  ${f}`));
    return [`Defecto: \`${m.file}:${m.line}\`, \`${m.from}\` cambiado por \`${m.to}\`.`, "", "```ts", source[m.line - 1].trim(), "```", "",
      `- Predicción: ${guess}.`, `- Sin el defecto: ${before.passed} de ${before.total} pruebas aprobadas.`,
      `- Con el defecto: **${detected ? "detectado" : "no detectado"}**${after.failed.length ? `; fallaron ${after.failed.length}: ${after.failed.slice(0, 8).join("; ")}` : ""}.`,
      `- Interpretación: ${await required("¿Por qué ocurrió ese resultado?: ")}`];
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// ---------------------------------------------------------------- 5. manual measurement
async function measurement() {
  const m = q.metrics, mut = q.mutation;
  const weight = (n) => q.model.find((c) => c.name === n).weight;
  const EXERCISES = [
    ["Defectos inyectados detectados (%)", `Detectados: ${mut.killed}. Inyectados: ${mut.total}.`, (100 * mut.killed) / mut.total],
    ["Densidad de hallazgos por KNCLOC", `Hallazgos: ${q.defects.total}. NCLOC: ${m.ncloc}.`, (1000 * q.defects.total) / m.ncloc],
    ["Puntos de función", "UFC: 65. Suma de los 14 factores de complejidad: 38. TCF = 0,65 + 0,01 × suma.", 65 * (0.65 + 0.01 * 38)],
    ["Adherencia (%)", "Tomadas: 25. Omitidas: 3. Perdidas: 3. Pendientes: 157.", (100 * 25) / 31],
    ["Puntaje total si fallara SE-2 (una de las dos métricas de Seguridad vale 0)", `Peso de Seguridad: ${weight("Security")}. Las demás características valen 1.`, 100 - weight("Security") / 2],
  ];
  const rows = [];
  for (const [name, data, value] of EXERCISES) {
    console.log(`\n${name}\n  ${data}`);
    const mine = await number("  Tu resultado: ");
    const ok = Math.abs(mine - value) <= Math.max(0.5, value * 0.01);
    console.log(`  ${ok ? "Coincide" : "No coincide"}: ${num(+value.toFixed(1))}`);
    rows.push([name, data, num(mine), num(+value.toFixed(1)), ok ? "Sí" : "No"]);
  }
  return ["| Métrica | Datos | Cálculo manual | Herramienta | Coincide |", "|---|---|---|---|---|", ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`), "",
    `- Métrica que más informa sobre la calidad de la app, y motivo: ${await required("\n¿Qué métrica informa más sobre la calidad de la app, y por qué?: ")}`];
}

const ACTIVITIES = [
  ["aceptacion", "Prueba de aceptación, propia o con un usuario (RF-01 a RF-10)", acceptance],
  ["trazabilidad", "Revisión de un requisito y sus pruebas", traceability],
  ["reproduccion", "Reproducción de resultados en mi equipo", reproduction],
  ["inyeccion", "Inyección de un defecto y análisis de su detección", injection],
  ["medicion", "Cálculo manual de métricas y contraste con la herramienta", measurement],
];

console.log("MediFácil · Asistente de evidencias");
const people = [...TEAM, REFERENCE];
const member = people[await choose("Integrante que ejecuta", people)];
const [id, title, run] = ACTIVITIES[await choose("Verificación", ACTIVITIES.map((a) => a[1]))];
const started = new Date();
const body = await run();
const learned = await required("\nMejora que propones para la app o sus pruebas: ");
const stamp = (d) => d.toLocaleString("es-PE", { dateStyle: "short", timeStyle: "medium" });
const surname = member === REFERENCE ? "referencia" : member.split(" ")[0].toLowerCase();
const file = path.join(OUT, `${surname}-${id}-${started.toISOString().replace(/[-:]/g, "").slice(0, 15)}.md`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(file, [`# ${title}`, "", "| Dato | Valor |", "|---|---|", `| Ejecuta | ${member} |`, `| Inicio | ${stamp(started)} |`, `| Fin | ${stamp(new Date())} |`,
  `| Equipo | ${os.type()} ${os.release()}, Node.js ${process.version} |`, `| Versión de la app | ${q.version} |`, "", "## Resultado", "", ...body, "", "## Mejora propuesta", "", learned, ""].join("\n"));
console.log(`\nEvidencia guardada: ${path.relative(ROOT, file)}`);
process.exit(0);
