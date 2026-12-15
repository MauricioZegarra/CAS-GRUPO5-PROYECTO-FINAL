// Writes the result of the gate on the page of the GitHub Actions run, so nobody has to open a log to read it.
// Usage: node scripts/ci-summary.mjs            from quality/resultados/informe.json
//        node scripts/ci-summary.mjs <folder>   joins the results of the parts of "Probar las pruebas" and decides
import fs from "node:fs";
import path from "node:path";

const out = (text) => (process.env.GITHUB_STEP_SUMMARY ? fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`) : console.log(text));
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const n = (v) => (Number.isFinite(v) ? v.toLocaleString("es", { maximumFractionDigits: 1 }) : "sin medir");
const folder = process.argv[2];

if (!folder) {
  // In continuous integration, the fast gate leaves its own report.
  const r = read(fs.existsSync("reports/quality/informe.json") && process.env.CI ? "reports/quality/informe.json" : "quality/resultados/informe.json");
  out(`## ${r.aprobado ? "Puerta aprobada" : "Puerta rechazada"}\n`);
  out(`Requisitos aceptados: ${r.requisitos.filter((q) => q.aceptado).length} de ${r.requisitos.length}. Pruebas unitarias: ${r.unitarias.aprobadas} de ${r.unitarias.total}. De punta a punta: ${r.e2e.corridas.map((c) => `${c.aprobadas} de ${c.total}`).join(", ")}.\n`);
  out("| Medida | Característica | Qué mide | Meta | Resultado | |\n|---|---|---|---|---|---|");
  for (const m of r.modelo) out(`| ${m.id} | ${m.caracteristica} | ${m.nombre} | ${m.op === ">=" ? "≥" : "≤"} ${n(m.meta)} ${m.unidad} | ${n(m.valor)} | ${m.cumple ? "Cumple" : "**No cumple**"} |`);
  if (r.problemas.length > 0) out(`\n### Problemas\n\n${r.problemas.map((p) => `- ${p}`).join("\n")}`);
  if (r.modo === "rápido") out("\nLa puerta rápida no repite la inyección de defectos ni los fallos sembrados: los mide el flujo «Probar las pruebas».");
} else {
  const files = fs.readdirSync(folder, { recursive: true }).map((f) => path.join(folder, String(f))).filter((f) => f.endsWith(".json"));
  const layers = files.filter((f) => /mutacion-/.test(f)).flatMap((f) => read(f).byLayer).sort((a, b) => a.score - b.score);
  const faults = files.filter((f) => /sensibilidad-/.test(f)).flatMap((f) => read(f).resultados).sort((a, b) => a.id.localeCompare(b.id));
  let bad = layers.length === 0;
  if (layers.length > 0) {
    out("## Defectos inyectados que las pruebas notan\n\nMeta: 85 % en cada capa.\n\n| Capa | Inyectados | Notados | Porcentaje | |\n|---|---|---|---|---|");
    for (const l of layers) { const ok = l.score >= 85; bad ||= !ok; out(`| ${l.name} | ${l.total} | ${l.killed} | ${n(l.score)} % | ${ok ? "Cumple" : "**No cumple**"} |`); }
  }
  if (faults.length > 0) {
    const found = faults.filter((f) => f.detectado).length;
    bad ||= found < faults.length;
    out(`\n## Fallos graves que la puerta rechaza: ${found} de ${faults.length}\n\n| Fallo | Qué se rompió | Quién lo notó |\n|---|---|---|`);
    for (const f of faults) out(`| ${f.id} | ${f.fallo} | ${f.detectado ? `${f.etapa}: ${f.evidencia.replaceAll("|", "\\|")}` : "**Nadie**"} |`);
  }
  process.exit(bad ? 1 : 0);
}
