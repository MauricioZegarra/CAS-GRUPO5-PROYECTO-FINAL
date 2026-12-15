// MediFácil - Writes the quality model and the findings log as readable documents.
// Source: quality/quality-report.json and quality/defects.json. Run: npm run quality:docs
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "quality", f), "utf8"));
const write = (f, lines) => fs.writeFileSync(path.join(ROOT, "docs", f), lines.join("\n") + "\n");
const q = read("quality-report.json");
const findings = read("defects.json").findings;
const num = (v) => v.toLocaleString("es-ES", { useGrouping: false });

const CHARACTERISTIC = { ...Object.fromEntries(q.model.map((c) => [c.name, c.es])), Safety: "Protección (Safety)" };
const SEVERITY = { High: "Alta", Medium: "Media", Low: "Baja" };
const GOAL = {
  "Functional suitability": ["La app hace lo que pide cada requisito, sin errores", "Una hora o una adherencia equivocada afecta el tratamiento"],
  Reliability: ["Cada recordatorio sale a su hora y los datos no se pierden", "El paciente depende del aviso para no olvidar la dosis"],
  Security: ["Los datos de salud no salen del dispositivo", "Son datos personales sensibles"],
  "Interaction capability": ["Un adulto mayor la usa sin ayuda y corrige sus errores", "Es el usuario principal"],
  Maintainability: ["Un cambio no rompe lo que ya funciona", "Permite corregir rápido y con seguridad"],
  Safety: ["La app no induce a una decisión riesgosa", "Es una app de salud que no diagnostica ni receta"],
  "Performance efficiency": ["La app responde sin esperas", "Afecta la comodidad, no el tratamiento"],
  Flexibility: ["El mismo código funciona en celular y navegador", "Reduce el costo de llegar a más equipos"],
  Compatibility: ["El reporte se abre en cualquier app de mensajes", "El médico lo recibe sin instalar nada"],
};
const METRIC = {
  "FS-1": ["Requisitos implementados", "RF aceptados / RF definidos"],
  "FS-2": ["Corrección funcional", "pruebas aprobadas / pruebas ejecutadas"],
  "PE-1": ["Respuesta más lenta", "mayor tiempo del toque a la pantalla lista"],
  "PE-2": ["Tamaño del paquete web", "tamaño del archivo JavaScript"],
  "CO-1": ["Reporte interoperable", "reportes entregados como texto plano UTF-8 / reportes"],
  "IC-1": ["Toques para registrar una medicina", "toques contados en E2E-01"],
  "IC-2": ["Protección ante errores del usuario", "acciones riesgosas protegidas / acciones riesgosas"],
  "IC-3": ["Botones accesibles", "botones con nombre y ≥ 44 px / botones"],
  "IC-4": ["Contraste de texto", "modos con todo texto ≥ 4,5:1 / modos"],
  "RE-1": ["Exactitud del calendario", "recordatorios correctos / recordatorios generados"],
  "RE-2": ["Repetibilidad de las pruebas E2E", "ejecuciones aprobadas / ejecuciones (3 corridas, 0 reintentos)"],
  "RE-3": ["Recuperación de datos", "escenarios con datos conservados / escenarios (cerrar, actualizar)"],
  "SE-1": ["Datos enviados fuera del dispositivo", "peticiones a otros servidores"],
  "SE-2": ["Vulnerabilidades conocidas", "hallazgos de npm audit"],
  "MA-1": ["Cobertura de líneas", "líneas ejecutadas / líneas"],
  "MA-2": ["Cobertura de ramas", "ramas ejecutadas / ramas"],
  "MA-3": ["Complejidad ciclomática máxima", "mayor valor de McCabe por función"],
  "MA-4": ["Anidamiento máximo", "mayor anidamiento por función"],
  "MA-5": ["Densidad de comentarios del dominio", "CLOC / LOC"],
  "MA-6": ["Errores de tipo", "errores de tsc --noEmit"],
  "MA-7": ["Defectos inyectados detectados", "defectos detectados / defectos inyectados"],
  "FL-1": ["Código dependiente de plataforma", "NCLOC de adaptadores / NCLOC"],
  "SA-1": ["Controles de riesgo verificados", "controles verificados / controles"],
};
const unit = (u) => ({ "%": " %", ms: " ms", KB: " KB" })[u] ?? "";
const target = (m) => `${m.higherIsBetter ? "≥" : "≤"} ${num(m.target)}${unit(m.unit)}`;

const model = [...q.model].sort((a, b) => b.weight - a.weight);
const metrics = model.flatMap((c) => c.metrics);
write("modelo-de-calidad.md", [
  "# MediFácil — Modelo de calidad del producto", "",
  `Versión ${q.version} · ISO/IEC 25010:2023, evaluado según ISO/IEC 25040 · medición del ${q.generatedAt.slice(0, 10)}`, "",
  `**Resultado: ${num(q.overallScore)} / 100 · ${metrics.filter((m) => m.met).length} de ${metrics.length} metas alcanzadas.**`, "",
  "## 1. Características, objetivo y peso", "",
  "El peso depende del daño que causaría una falla en una app de salud.", "",
  "| Característica | Peso | Objetivo | Motivo del peso |", "|---|---|---|---|",
  ...model.map((c) => `| ${c.es} | ${c.weight} | ${GOAL[c.name].join(" | ")} |`), "",
  "## 2. Métricas", "",
  "| ID | Característica | Métrica | Fórmula | Meta | Valor | Cumple |", "|---|---|---|---|---|---|---|",
  ...model.flatMap((c) => c.metrics.map((m) => `| ${m.id} | ${c.es} | ${METRIC[m.id][0]} | ${METRIC[m.id][1]} | ${target(m)} | ${num(m.value)}${unit(m.unit)} | ${m.met ? "Sí" : "No"} |`)), "",
  "## 3. Cómo se calcula el puntaje", "",
  "1. Una métrica que alcanza su meta vale 1; si no la alcanza, vale la proporción lograda.",
  "2. La característica puntúa el promedio de sus métricas.",
  "3. El total es el promedio de las características, ponderado por su peso: Excelente ≥ 90, Bueno ≥ 75, Aceptable ≥ 50.", "",
  "Las metas y los pesos están en `scripts/quality-gate.mjs`. Se repite con `npm run quality`.",
]);

const closed = findings.filter((f) => f.status === "Closed").length;
write("registro-de-defectos.md", [
  "# MediFácil — Registro de defectos", "",
  `Versión ${q.version} · IEEE 730 · ${findings.length} hallazgos, ${closed} cerrados · densidad: ${num(q.defects.densityPerKloc)} por KNCLOC`, "",
  "| ID | Versión | Severidad | Característica | Origen | Hallazgo | Corrección | Verificado por | Estado |", "|---|---|---|---|---|---|---|---|---|",
  ...findings.map((f) => `| ${f.id} | ${f.version} | ${SEVERITY[f.severity]} | ${CHARACTERISTIC[f.characteristic]} | ${f.es.origin} | ${f.es.finding} | ${f.es.action} | ${f.verifiedBy.join(", ")} | ${f.status === "Closed" ? "Cerrado" : "Abierto"} |`), "",
  "## Distribución", "",
  "| Severidad | Cantidad |", "|---|---|",
  ...Object.entries(SEVERITY).map(([k, v]) => `| ${v} | ${findings.filter((f) => f.severity === k).length} |`), "",
  "Fuente: `quality/defects.json`. Un hallazgo se cierra cuando pasan las pruebas que lo verifican.",
]);
console.log("docs/modelo-de-calidad.md y docs/registro-de-defectos.md actualizados");
