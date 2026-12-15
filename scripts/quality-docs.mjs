// Writes the quality documents and the dashboard from quality/resultados/informe.json, so no figure is typed by hand.
// Usage: npm run quality:docs            (add --check to fail when a document is not up to date)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const r = JSON.parse(fs.readFileSync(path.join(ROOT, "quality/resultados/informe.json"), "utf8"));
const CHECK = process.argv.includes("--check");
const stale = [];
function write(file, text) {
  const full = path.join(ROOT, file);
  const content = `${text.trim()}\n`;
  if (CHECK) {
    if (!fs.existsSync(full) || fs.readFileSync(full, "utf8").replaceAll("\r", "") !== content) stale.push(file);
    return;
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  console.log(`  ${file}`);
}

const n = (v) => (Number.isFinite(v) ? v.toLocaleString("es-PE", { maximumFractionDigits: 1 }) : "sin medir");
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(r.fecha));
const unit = (x) => (x.unidad ? (x.unidad === "%" ? " %" : ` ${x.unidad}`) : "");
const target = (x) => `${x.op === ">=" ? "≥" : "≤"} ${n(x.meta)}${unit(x)}`;
const cell = (s) => String(s).replaceAll("|", "\\|").replaceAll("<", "&lt;");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((c) => `| ${c.map(cell).join(" | ")} |`)].join("\n");
const source = `Generado por \`npm run quality:docs\` con los resultados del ${date} (versión ${r.version}, Node ${r.node}). No editar a mano.`;
const groups = (list, key) => [...Map.groupBy(list, key)];
/** TC-01, TC-02, TC-03 -> TC-01 a TC-03 */
function ranges(ids) {
  const out = [];
  for (const id of ids) {
    const [prefix, num] = id.split("-");
    const last = out.at(-1);
    if (last && last.prefix === prefix && Number(num) === last.to + 1) { last.to = Number(num); last.end = id; } else out.push({ prefix, to: Number(num), start: id, end: id });
  }
  return out.map((x) => (x.start === x.end ? x.start : `${x.start} a ${x.end}`)).join(", ");
}
const met = r.modelo.filter((x) => x.cumple).length;
const accepted = r.requisitos.filter((x) => x.aceptado).length;

// ---------------------------------------------------------------- Quality model
write("docs/calidad/02-modelo-de-calidad.md", `
# Modelo de calidad del producto

${source}

**Metas alcanzadas: ${met} de ${r.modelo.length}.** Requisitos aceptados: ${accepted} de ${r.requisitos.length}. Puerta de calidad: ${r.aprobado ? "aprobada" : "rechazada"}.

El modelo usa las nueve características de ISO/IEC 25010:2023 y sigue los pasos de evaluación de ISO/IEC 25040: definir metas, medir y decidir.
No hay un puntaje único. Un promedio ponderado permite que una característica excelente tape a otra insuficiente; aquí basta una meta incumplida para rechazar la versión.

## Medidas

${groups(r.modelo, (x) => x.caracteristica).map(([name, list]) => `### ${name}

${table(["ID", "Subcaracterística", "Medida", "Cómo se calcula", "Meta", "Valor", "Cumple", "Fuente"], list.map((x) => [x.id, x.sub, x.nombre, x.formula, target(x), `${n(x.valor)}${unit(x)}`, x.cumple ? "Sí" : "No", x.fuente]))}`).join("\n\n")}

## Lo que esta medición no puede afirmar

${table(["Aspecto", "Motivo", "Cómo se medirá"], r.sinMedir.map((x) => [x.que, x.por, x.como]))}

## Por qué estas metas

- **100 %** donde un solo fallo llega al paciente: calendario, controles de riesgo, datos conservados, formatos.
- **2 000 ms** viene del requisito RNF-03, fijado al inicio del proyecto.
- **90 % de ramas y 85 % de defectos detectados** se exigen a la *peor* capa, no al promedio: en la versión 1.1.0 el promedio era 99,3 % porque solo se medía el dominio (DEF-18).
- **NPR residual ≤ 30** equivale a severidad máxima con ocurrencia y detección bajas; sobre ese valor el riesgo exige otro control.
`);

// ---------------------------------------------------------------- Requirements and acceptance
const PRIORITY = { M: "Debe", S: "Debería", C: "Podría" };
write("docs/calidad/03-requisitos-y-criterios.md", `
# Requisitos y criterios de aceptación

${source}

**${accepted} de ${r.requisitos.length} requisitos aceptados.** Un requisito se acepta cuando pasan todas sus pruebas en todas las corridas. La fuente es [requisitos.json](../../quality/requisitos.json).

${r.requisitos.map((q) => `## ${q.id}. ${q.nombre}

${table(["Prioridad", "Característica", "Origen", "Verificación", "Resultado"], [[PRIORITY[q.prioridad], q.caracteristica, q.origen, q.pruebas.length ? ranges(q.pruebas) : `Medidas ${q.metricas.join(", ")}`, q.aceptado ? "Aceptado" : "No aceptado"]])}

${q.criterios.map((c) => `- ${c}`).join("\n")}`).join("\n\n")}
`);

// ---------------------------------------------------------------- Traceability
const owners = (id) => [...r.requisitos.filter((q) => q.pruebas.includes(id)).map((q) => q.id), ...r.defectos.filter((d) => d.verificadoPor.includes(id)).map((d) => d.id), ...r.riesgos.filter((k) => k.evidencia.includes(id)).map((k) => k.id)];
write("docs/calidad/04-matriz-de-trazabilidad.md", `
# Matriz de trazabilidad

${source}

Va en los dos sentidos. La puerta de calidad falla si un requisito cita una prueba que no existe, o si una prueba no responde a ningún requisito ni defecto.

## De requisito a riesgo, defecto y prueba

${table(["Requisito", "Unitarias", "Punta a punta", "Defectos que lo tocaron", "Riesgos que controla", "Resultado"], r.requisitos.map((q) => {
  const related = (list, key) => list.filter((x) => x[key].some((id) => q.pruebas.includes(id))).map((x) => x.id).join(", ") || "Ninguno";
  return [`${q.id} ${q.nombre}`, ranges(q.pruebas.filter((x) => x.startsWith("TC"))) || "No aplica", ranges(q.pruebas.filter((x) => x.startsWith("E2E"))) || "No aplica", related(r.defectos, "verificadoPor"), related(r.riesgos, "evidencia"), q.aceptado ? "Aceptado" : "No aceptado"];
}))}

## De prueba a requisito

${table(["Prueba", "Qué comprueba", "Responde a", "Resultado"], r.pruebas.map((t) => [t.id, t.titulo, owners(t.id).join(", "), t.aprobada ? "Aprobada" : "Fallida"]))}
`);

// ---------------------------------------------------------------- Test report
const ms = (o) => Object.entries(o ?? {}).filter(([k]) => k !== "doses").map(([k, v]) => [k, `${n(v)} ms`]);
const NAMES = { "first start": "Primera apertura", samples: "Cargar la muestra", today: "Ir a Hoy", medicines: "Ir a Medicinas", progress: "Ir a Progreso", settings: "Ir a Ajustes", "log a dose": "Registrar una dosis", open: "Abrir con un año de historial", log: "Registrar con un año de historial" };
const e2e = r.pruebas.filter((t) => t.id.startsWith("E2E"));
write("docs/calidad/06-informe-de-pruebas.md", `
# Informe de pruebas

${source} Estructura según ISO/IEC/IEEE 29119-3.

## Resumen

${table(["Nivel", "Pruebas", "Aprobadas", "Detalle"], [
  ["Unitarias, de contrato y de propiedades", r.unitarias.total, r.unitarias.aprobadas, "node:test y fast-check, sin dependencias simuladas en el dominio"],
  ...r.e2e.corridas.map((c, i) => [`Punta a punta, corrida ${i + 1}`, c.total, c.aprobadas, `${c.segundos} s sobre la compilación de producción, sin reintentos`]),
  ["Defectos inyectados", r.mutacion?.total ?? "sin medir", r.mutacion?.detectados ?? "", `${n(r.mutacion?.porcentaje)} % detectados`],
  ["Fallos graves sembrados", r.sensibilidad?.total ?? "sin medir", r.sensibilidad?.detectados ?? "", "¿La puerta rechaza un producto roto?"],
])}

**Veredicto:** ${r.aprobado ? "todos los criterios de salida del plan se cumplen." : `no se puede publicar. ${r.problemas.join("; ")}.`}

## Fuerza de las pruebas por capa

La cobertura dice qué código se ejecuta; la inyección de defectos dice si alguna prueba se daría cuenta de un cambio.

${table(["Capa", "Líneas", "Ramas", "Defectos inyectados", "Detectados"], r.cobertura.map((c) => {
  const k = r.mutacion?.porCapa.find((x) => x.name === c.capa);
  return [c.capa, `${n(c.lineas)} %`, `${n(c.ramas)} %`, k?.total ?? "sin medir", k ? `${k.killed} (${n(k.score)} %)` : "sin medir"];
}))}

${r.mutacion ? table(["Tipo de defecto", "Inyectados", "Detectados"], r.mutacion.porOperador.map((o) => [{ equality: "Igualdad invertida", relational: "Límite corrido", arithmetic: "Operación aritmética", constant: "Número cambiado", logical: "Y por O", call: "Instrucción eliminada", boolean: "Verdadero por falso", negation: "Negación eliminada" }[o.name] ?? o.name, o.total, `${o.killed} (${n(o.score)} %)`])) : ""}

Los defectos no detectados están uno por uno en [mutacion.json](../../quality/resultados/mutacion.json).

## La puerta de calidad puesta a prueba

Se sembró un fallo grave a la vez en una copia del proyecto y se ejecutaron las mismas comprobaciones.

${r.sensibilidad ? table(["Fallo", "Capa", "Resultado", "Qué lo detectó"], r.sensibilidad.resultados.map((x) => [`${x.id} ${x.fallo}`, x.capa, x.detectado ? "Rechazado" : "**No detectado**", x.detectado ? `${x.etapa}: ${x.evidencia}` : ""])) : "Sin medir."}

## Tiempos

${table(["Acción", "Última corrida"], [...ms(r.e2e.tiempos["E2E-52"]), ...ms(r.e2e.tiempos["E2E-53"])].map(([k, v]) => [NAMES[k] ?? k, v]))}

Medidos en Chromium con perfil Pixel 7 sobre una computadora de escritorio; un teléfono económico será más lento.

## Pruebas de punta a punta

${table(["Prueba", "Qué comprueba", "Resultado"], e2e.map((t) => [t.id, t.titulo, t.aprobada ? "Aprobada" : "Fallida"]))}

Las unitarias están en la [matriz de trazabilidad](04-matriz-de-trazabilidad.md).
`);

// ---------------------------------------------------------------- Defects
const tally = (key) => groups(r.defectos, (d) => d[key]).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]);
const SEVERITIES = ["Crítica", "Alta", "Media", "Baja"];
const severity = SEVERITIES.map((s) => [s, r.defectos.filter((d) => d.severidad === s).length]);
const density = (r.defectos.length / r.codigo.ncloc) * 1000;
const open = r.defectos.filter((d) => d.estado !== "Cerrado").length;
write("docs/calidad/07-registro-de-defectos.md", `
# Registro de defectos

${source} Campos según IEEE 1044. La fuente es [defectos.json](../../quality/defectos.json).

**${r.defectos.length} defectos registrados, ${open} abiertos.** Densidad: ${n(density)} por cada mil líneas de código.

${table(["ID", "Severidad", "Característica", "Cómo se encontró", "Causa", "Hallazgo", "Corrección", "Prueba que lo vigila", "Versión"], r.defectos.map((d) => [d.id, d.severidad, d.caracteristica, d.origen, d.causa, d.hallazgo, d.correccion, ranges(d.verificadoPor), d.corregidoEn]))}

## Análisis

${table(["Severidad", "Defectos"], severity)}

${table(["Causa", "Defectos"], tally("causa"))}

- Los defectos críticos no venían de código mal escrito. Venían de reglas que nadie había definido, como qué pasa al registrar una medicina por la noche, o de suponer que guardar siempre funciona.
- Todos ellos pasaban la puerta de calidad de la versión 1.1.0, que marcaba 100 de 100. Por eso la puerta actual también se prueba a sí misma (DEF-18).
- Cada defecto cerrado tiene una prueba que falla si vuelve. La puerta comprueba que esa prueba existe y pasa.

## Cómo se gestiona

1. Se registra con su origen, causa, severidad y característica afectada.
2. Se escribe la prueba que falla por ese defecto, y después se corrige.
3. Se cierra cuando la prueba pasa en la puerta completa.

| Severidad | Significado | Plazo |
|---|---|---|
| Crítica | Dato de salud falso, pérdida de datos o aviso que no llega | Detiene la publicación |
| Alta | Una función principal falla, o hay un riesgo de seguridad | Antes de publicar |
| Media | Función secundaria o dificultad de uso | En la versión siguiente |
| Baja | Detalle sin efecto en la tarea | Cuando se toque ese código |
`);

// ---------------------------------------------------------------- Risks
write("docs/calidad/08-riesgos.md", `
# Riesgos del producto

${source} Método: análisis de modos de falla, con el ciclo de ISO 14971 (identificar, controlar, verificar, aceptar lo que queda).

NPR = severidad × ocurrencia × detección, cada una de 1 a 5, donde 5 es lo peor. Los valores son un juicio propuesto, sin datos de campo. MediFácil no es un dispositivo médico certificado y este análisis no equivale a una certificación.

${table(["ID", "Riesgo", "Causas", "NPR inicial", "Control", "Evidencia", "NPR residual", "Lo que queda"], r.riesgos.map((k) => [k.id, k.riesgo, k.causa, `${k.severidad}×${k.ocurrencia}×${k.deteccion} = ${k.npr}`, k.control, ranges(k.evidencia), `${k.severidad}×${k.ocurrenciaResidual}×${k.deteccionResidual} = ${k.nprResidual}`, k.residual]))}
`);

// ---------------------------------------------------------------- Dashboard: one page without scripts, served with the app at /calidad/
const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const DOCS = "https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/blob/main/docs/calidad";
const mark = (ok, yes, no) => `<span class="mark ${ok ? "good" : "bad"}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ok ? "M3 8.5l3.2 3.2L13 5" : "M4 4l8 8M12 4l-8 8"}"/></svg>${ok ? yes : no}</span>`;

/** Horizontal bars, one hue, with the value written at the end of each one. */
function bars(rows, { max = 100, suffix = " %", line, label }) {
  const H = 30, LEFT = 150, W = 560, TRACK = W - LEFT - 70;
  const x = (v) => LEFT + (v / max) * TRACK;
  return `<svg class="chart" viewBox="0 0 ${W} ${rows.length * H + (line ? 24 : 6)}" role="img" aria-label="${esc(label)}">
${rows.map(([name, v, tip], i) => `<g><title>${esc(tip ?? `${name}: ${n(v)}${suffix}`)}</title><rect class="hit" x="0" y="${i * H}" width="${W}" height="${H}"/><text class="name" x="${LEFT - 10}" y="${i * H + 20}" text-anchor="end">${esc(name)}</text><path class="bar" d="M${LEFT} ${i * H + 7}H${Math.max(LEFT + 4, x(v)) - 4}a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H${LEFT}z"/><text class="value" x="${x(v) + 8}" y="${i * H + 20}">${n(v)}${suffix}</text></g>`).join("\n")}
${line ? `<line class="goal" x1="${x(line)}" x2="${x(line)}" y1="0" y2="${rows.length * H + 4}"/><text class="goal-text" x="${x(line)}" y="${rows.length * H + 19}" text-anchor="middle">meta ${n(line)}${suffix}</text>` : ""}
</svg>`;
}
/** Risk before and after its controls. */
function dumbbell(rows) {
  const H = 32, LEFT = 290, W = 760, TRACK = W - LEFT - 40, max = Math.max(...rows.map((k) => k.npr));
  const x = (v) => LEFT + (v / max) * TRACK;
  return `<svg class="chart" viewBox="0 0 ${W} ${rows.length * H + 6}" role="img" aria-label="Nivel de cada riesgo antes y después de sus controles">
${rows.map((k, i) => { const y = i * H + 16; return `<g><title>${esc(`${k.id} ${k.riesgo}: de ${k.npr} a ${k.nprResidual}. ${k.residual}`)}</title><rect class="hit" x="0" y="${i * H}" width="${W}" height="${H}"/><text class="name" x="${LEFT - 12}" y="${y + 4}" text-anchor="end">${esc(k.riesgo.length > 43 ? `${k.riesgo.slice(0, 41).trim()}…` : k.riesgo)}</text><line class="link" x1="${x(k.nprResidual)}" x2="${x(k.npr)}" y1="${y}" y2="${y}"/><circle class="before" cx="${x(k.npr)}" cy="${y}" r="6"/><circle class="after" cx="${x(k.nprResidual)}" cy="${y}" r="6"/><text class="value" x="${x(k.npr) + 11}" y="${y + 4}">${k.npr}</text><text class="value" x="${x(k.nprResidual) - 11}" y="${y + 4}" text-anchor="end">${k.nprResidual}</text></g>`; }).join("\n")}
</svg>`;
}

const LAYERS = { domain: "Reglas", ai: "Estimación", application: "Casos de uso", interop: "Archivos", knowledge: "Catálogo", notifications: "Avisos", storage: "Almacenamiento", vision: "Lectura de cajas" };
write("public/calidad/index.html", `
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Tablero de calidad - MediFácil</title>
<link rel="icon" href="/icon-192.png">
<style>
:root { --page: #F2F8F7; --card: #FFFFFF; --ink: #12304A; --soft: #4A6274; --line: #D7E4E4; --bar: #007A73; --before: #8A9BA8; --good: #0B6B3A; --good-bg: #DDF3E6; --bad: #A3261B; --bad-bg: #FBE3E0; --goal: #B3402E; }
@media (prefers-color-scheme: dark) { :root { --page: #0B1B22; --card: #142A32; --ink: #F0F8F8; --soft: #B3C8CD; --line: #2C4A54; --bar: #2FA69C; --before: #7E939C; --good: #8BE0AE; --good-bg: #12402A; --bad: #FFB3A8; --bad-bg: #4A2822; --goal: #FF9C8A; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--page); color: var(--ink); font: 17px/1.55 system-ui, "Segoe UI", Roboto, sans-serif; }
main { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { font-size: clamp(30px, 5vw, 44px); line-height: 1.1; margin: 0 0 8px; letter-spacing: -.02em; }
h2 { font-size: 23px; line-height: 1.25; margin: 0 0 6px; }
h3 { font-size: 18px; margin: 22px 0 6px; }
p { margin: 0 0 12px; max-width: 72ch; } .soft { color: var(--soft); }
a { color: var(--bar); } a:focus-visible { outline: 3px solid var(--bar); outline-offset: 3px; border-radius: 4px; }
.verdict { display: grid; grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr)); gap: 24px; padding: 26px 0 30px; border-bottom: 2px solid var(--line); margin-bottom: 34px; }
.verdict > div > b { display: block; font-size: 40px; line-height: 1.1; letter-spacing: -.02em; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; margin: 22px 0; }
section.card { background: var(--card); border-radius: 18px; padding: 22px 24px; min-width: 0; } .wide { grid-column: 1 / -1; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 16px; } th { text-align: left; font-weight: 600; color: var(--soft); }
td, th { padding: 9px 12px 9px 0; border-bottom: 1px solid var(--line); vertical-align: top; } td.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.mark { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px 2px 8px; border-radius: 99px; font-weight: 600; font-size: 15px; white-space: nowrap; }
.mark svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.good { color: var(--good); background: var(--good-bg); } .bad { color: var(--bad); background: var(--bad-bg); }
.chart { width: 100%; height: auto; display: block; margin-top: 10px; } .chart text { font-size: 14px; fill: var(--ink); } .chart .name { fill: var(--soft); } .chart .value { font-variant-numeric: tabular-nums; font-weight: 600; }
.bar, .after { fill: var(--bar); } .before { fill: var(--before); } .hit { fill: transparent; } g:hover .hit { fill: var(--line); opacity: .45; }
.after, .before { stroke: var(--card); stroke-width: 2; } .link { stroke: var(--line); stroke-width: 3; } .goal { stroke: var(--goal); stroke-width: 2; stroke-dasharray: 5 4; } .chart .goal-text { fill: var(--goal); font-weight: 600; }
.legend { display: flex; gap: 20px; font-size: 15px; color: var(--soft); } .legend i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 7px; }
@media (max-width: 800px) { .verdict, .grid { grid-template-columns: minmax(0, 1fr); } .verdict { gap: 14px; } section.card { padding: 18px 16px; } .risk { min-width: 660px; } }
@media print { body { background: #fff; } section.card { break-inside: avoid; border: 1px solid var(--line); } }
</style>
</head>
<body>
<main>
<h1>Tablero de calidad de MediFácil</h1>
<p class="soft">Versión ${esc(r.version)}, medida el ${esc(date)}. Cada cifra sale de una ejecución real; ninguna se escribe a mano.</p>

<div class="verdict">
<div>${mark(r.aprobado, "Puerta aprobada", "Puerta rechazada")}<p style="margin-top:10px">${r.aprobado ? "Todas las metas se cumplen. Basta una sin cumplir para que la versión no se publique." : esc(r.problemas.join(". "))}</p></div>
<div><b>${accepted} de ${r.requisitos.length}</b>requisitos aceptados</div>
<div><b>${met} de ${r.modelo.length}</b>metas de calidad alcanzadas</div>
<div><b>${r.unitarias.aprobadas + e2e.filter((t) => t.aprobada).length} de ${r.pruebas.length}</b>pruebas aprobadas, sin reintentos</div>
</div>

<div class="grid">
<section class="card"><h2>¿Las pruebas notarían un defecto?</h2><p class="soft">Se cambió el código en ${n(r.mutacion?.total)} puntos, uno a la vez. Porcentaje de cambios que hizo fallar alguna prueba, por capa.</p>
${r.mutacion ? bars(r.mutacion.porCapa.toSorted((a, b) => b.score - a.score).map((l) => [LAYERS[l.name] ?? l.name, l.score, `${LAYERS[l.name] ?? l.name}: ${l.killed} de ${l.total} defectos detectados`]), { line: 85, label: "Defectos inyectados detectados por capa" }) : "Sin medir."}</section>

<section class="card"><h2>¿Cuánto código recorren?</h2><p class="soft">Ramas ejecutadas por las pruebas unitarias, por capa. Las pantallas se comprueban con las ${e2e.length} pruebas de punta a punta.</p>
${bars(r.cobertura.toSorted((a, b) => b.ramas - a.ramas).map((c) => [LAYERS[c.capa] ?? c.capa, c.ramas, `${LAYERS[c.capa] ?? c.capa}: ${c.ramas} % de las ramas y ${c.lineas} % de las líneas`]), { line: 90, label: "Cobertura de ramas por capa" })}</section>

<section class="card wide"><h2>¿La puerta rechaza un producto roto?</h2><p class="soft">Se sembró un fallo grave a la vez en una copia. ${r.sensibilidad ? `Rechazados: ${r.sensibilidad.detectados} de ${r.sensibilidad.total}.` : "Sin medir."}</p>
<div class="scroll" tabindex="0" role="region" aria-label="Fallos sembrados"><table><thead><tr><th>Fallo sembrado</th><th>Capa</th><th>Resultado</th><th>Lo detectó</th></tr></thead><tbody>
${(r.sensibilidad?.resultados ?? []).map((x) => `<tr><td>${esc(x.fallo)}</td><td>${esc(x.capa)}</td><td>${mark(x.detectado, "Rechazado", "Pasó")}</td><td>${esc(x.etapa ?? "Nada")}</td></tr>`).join("\n")}
</tbody></table></div></section>

<section class="card wide"><h2>Riesgos para la persona, antes y después de los controles</h2><p class="soft">Severidad × ocurrencia × detección. Menos es mejor. Son valores de juicio, sin datos de campo.</p>
<div class="legend"><span><i style="background:var(--before)"></i>Sin controles</span><span><i style="background:var(--bar)"></i>Con controles</span></div>
<div class="scroll" tabindex="0" role="region" aria-label="Riesgos para la persona"><div class="risk">${dumbbell(r.riesgos.toSorted((a, b) => b.npr - a.npr))}</div></div></section>

<section class="card"><h2>Defectos por causa</h2><p class="soft">${r.defectos.length} registrados, ${open} abiertos.</p>
${bars(tally("causa"), { max: Math.max(...tally("causa").map((c) => c[1])), suffix: "", label: "Defectos por causa" })}</section>

<section class="card"><h2>Defectos por severidad</h2><p class="soft">Los críticos eran datos falsos, pérdida de registros o avisos que no llegaban.</p>
${bars(severity, { max: Math.max(...severity.map((c) => c[1])), suffix: "", label: "Defectos por severidad" })}</section>

<section class="card wide"><h2>Metas del modelo ISO/IEC 25010:2023</h2>
<div class="scroll" tabindex="0" role="region" aria-label="Medidas del modelo"><table><thead><tr><th>Característica</th><th>Medida</th><th>Meta</th><th>Valor</th><th>Resultado</th></tr></thead><tbody>
${r.modelo.map((x) => `<tr><td>${esc(x.caracteristica)}</td><td>${esc(x.nombre)}</td><td class="num">${target(x)}</td><td class="num">${n(x.valor)}${unit(x)}</td><td>${mark(x.cumple, "Cumple", "No cumple")}</td></tr>`).join("\n")}
</tbody></table></div></section>

<section class="card wide"><h2>Lo que este tablero no puede afirmar</h2><p class="soft">Estas preguntas necesitan personas, teléfonos o especialistas. Están planificadas, no medidas.</p>
<div class="scroll" tabindex="0" role="region" aria-label="Lo que falta medir"><table><thead><tr><th>Pregunta</th><th>Por qué falta</th><th>Cómo se medirá</th></tr></thead><tbody>
${r.sinMedir.map((x) => `<tr><td>${esc(x.que)}</td><td>${esc(x.por)}</td><td>${esc(x.como)}</td></tr>`).join("\n")}
</tbody></table></div></section>
</div>

<h2>Documentos</h2>
<p><a href="${DOCS}/03-requisitos-y-criterios.md">Requisitos y criterios de aceptación</a>, <a href="${DOCS}/04-matriz-de-trazabilidad.md">matriz de trazabilidad</a>, <a href="${DOCS}/05-plan-de-pruebas.md">plan de pruebas</a>, <a href="${DOCS}/06-informe-de-pruebas.md">informe de pruebas</a>, <a href="${DOCS}/07-registro-de-defectos.md">registro de defectos</a> y <a href="${DOCS}/08-riesgos.md">riesgos</a>.</p>
<p><a href="/">Abrir MediFácil</a></p>
</main>
</body>
</html>
`);

// ---------------------------------------------------------------- Figures of the README
const byId = Object.fromEntries(r.modelo.map((x) => [x.id, x]));
// The README writes 2 563 and 97,4, like its text and the report.
const es = (v) => v.toLocaleString("en", { maximumFractionDigits: 1 }).replaceAll(",", " ").replace(".", ",");
const shown = (x) => `${es(x.valor)}${unit(x)}`;
const goal = (x) => `${x.op === ">=" ? "≥" : "≤"} ${es(x.meta)}${unit(x)}`;
const runs = r.e2e.corridas;
const before = JSON.parse(fs.readFileSync(path.join(ROOT, "research/out/rq1-sensitivity-v1.1.0.json"), "utf8"));
const firstRound = JSON.parse(fs.readFileSync(path.join(ROOT, "research/out/rq1-sensitivity-v2-first.json"), "utf8"));
const day = new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "America/Lima" }).format(new Date(r.fecha));
const EXAMPLE = { "Adecuación funcional": "FS-1", Fiabilidad: "RE-1", "Capacidad de interacción": "IC-2", Seguridad: "SE-1", "Protección": "SA-2", "Eficiencia de desempeño": "PE-2", Mantenibilidad: "MA-2", Compatibilidad: "CO-1", Flexibilidad: "FL-1" };
const techniques = fs.readFileSync(path.join(ROOT, "docs/calidad/12-tecnicas-del-curso.md"), "utf8").split("## 4.")[0].split("\n")
  .filter((l) => l.startsWith("| ") && !l.startsWith("| Técnica")).map((l) => l.trim().split("|").at(-2).trim());
const done = techniques.filter((t) => t === "Hecho").length;
const pending = techniques.filter((t) => t.startsWith("Pendiente")).length;
const blocks = {
  resumen: table([`Medido el ${day}`, "Resultado"], [
    ["Metas de calidad cumplidas", `**${met} de ${r.modelo.length}**`],
    ["Requisitos aceptados", `**${accepted} de ${r.requisitos.length}**`],
    ["Pruebas unitarias y de contrato", `**${r.unitarias.aprobadas} de ${r.unitarias.total}**`],
    [`Pruebas de punta a punta, ${runs.length} corridas sin reintentos`, runs.every((c) => c.aprobadas === c.total) ? `**${runs[0].total} de ${runs[0].total}** en cada corrida` : runs.map((c) => `${c.aprobadas} de ${c.total}`).join(", ")],
    ["Defectos inyectados que las pruebas notan", `**${es(r.mutacion.porcentaje)} %** de ${es(r.mutacion.total)}; la capa más baja, ${shown(byId["MA-2"])}`],
    ["Fallos graves que la puerta rechaza", `**${r.sensibilidad.detectados} de ${r.sensibilidad.total}**; la puerta anterior, ${before.detectados} de ${before.total}`],
    ["Defectos registrados", `**${r.defectos.length}**, ${open === 0 ? "todos cerrados y con su prueba" : `${open} abiertos`}`],
  ]),
  modelo: table(["Característica", "Medidas cumplidas", "Una de ellas", "Meta", "Resultado"], groups(r.modelo, (x) => x.caracteristica).map(([name, list]) => {
    const x = byId[EXAMPLE[name]];
    return [`**${name}**`, `${list.filter((y) => y.cumple).length} de ${list.length}`, x.nombre, goal(x), shown(x)];
  })),
  tecnicas: `De las **${techniques.length} técnicas del curso** revisadas, ${done} están completas, ${techniques.length - done - pending} en parte y ${pending} pendientes del equipo. [Todas, con su evidencia](docs/calidad/12-tecnicas-del-curso.md).`,
  defectos: `Se registraron **${r.defectos.length} defectos**: ${["Crítica", "Alta", "Media", "Baja"].map((s) => `${r.defectos.filter((d) => d.severidad === s).length} de severidad ${s.toLowerCase()}`).join(", ")}. ${open === 0 ? "Todos están cerrados y cada uno dejó una prueba." : `Quedan ${open} abiertos.`}`,
  juicio: table(["Medida", "Valor", "Con qué se compara", "Lectura"], [
    ["Cobertura de ramas, capa más baja", shown(byId["MA-1"]), "Google llama ejemplar a una [cobertura de 90 %](https://testing.googleblog.com/2020/08/code-coverage-best-practices.html)", "**Muy buena**, pero sola no prueba nada: ver la sección 5"],
    ["Defectos inyectados detectados", `${es(r.mutacion.porcentaje)} %; capa más baja, ${shown(byId["MA-2"])}`, "Stryker, herramienta conocida de mutación, marca en verde [desde 80 %](https://stryker-mutator.io/docs/stryker-js/configuration/#thresholds-object)", "**Muy buena.** El motor es propio: no se contrastó con otra herramienta"],
    ["Complejidad máxima", `${es(byId["MA-4"].valor)} en la lógica; ${r.codigo.maxCC} en pantallas`, "McCabe propuso [un límite de 10](https://www.mccabe.com/pdf/mccabe-nist235r.pdf); se ha usado hasta 15", "**Buena, en el límite.** Las pantallas más complejas se pueden dividir"],
    ["Fallos graves rechazados", `${r.sensibilidad.detectados} de ${r.sensibilidad.total}`, `La puerta anterior: ${before.detectados} de ${before.total}. La primera ronda de esta: ${firstRound.detectados} de ${firstRound.total}`, "**Muy buena**, con reserva: los fallos los eligió quien conoce el código"],
    ["Pruebas unitarias por cada una de punta a punta", es(r.unitarias.total / runs[0].total), "Conviene tener muchas más pruebas rápidas que lentas", "**Buena** proporción"],
    ["Defectos hallados por cada mil líneas", `${es(density)} (${r.defectos.length} en ${es(r.codigo.ncloc)} líneas)`, "No hay una referencia comparable: depende de cuánto se busca", "**Ni buena ni mala.** Importa que todos tengan causa y prueba"],
    ["Mayor riesgo residual", `${es(byId["SA-2"].valor)}, con un máximo de ${es(byId["SA-2"].meta)}`, "Meta propia", "**Justa.** Podría bajar si los avisos se miden en teléfonos reales"],
    ["Personas, teléfonos reales y revisiones de otra persona", "0", "El plan pide 5 a 8 personas, 3 teléfonos y una revisión", "**Insuficiente.** Es la mayor debilidad del proyecto"],
  ]),
};
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8").replaceAll("\r", "");
write("README.md", readme.replace(/(<!-- medido:(\w+) -->\n)[\s\S]*?(<!-- \/medido:\2 -->)/g, (_, start, name, end) => `${start}${blocks[name]}\n${end}`));

if (stale.length > 0) {
  console.log(`Not up to date: ${stale.join(", ")}. Run npm run quality:docs`);
  process.exit(1);
}
