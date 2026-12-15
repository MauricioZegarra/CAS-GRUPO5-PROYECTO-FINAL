// Diapositivas de la exposición en español e inglés, con el guion en las notas del orador.
// Uso: npm install --prefix entregables/fuentes; node entregables/fuentes/diapositivas.mjs
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import pptxgen from "pptxgenjs";
import qrcode from "qrcode-generator";
import sharp from "sharp";
import { ROOT, REPO, URL_APP, android, first, gap, gate, number, pills, questions, reviews, script, v1 } from "./guion.mjs";

const at = (...p) => path.join(ROOT, ...p);
const FIG = at("entregables/fuentes/figuras"), CAP = at("docs/img/capturas");
const THEME = { name: "MediFacil", dk1: "12304A", lt1: "FFFFFF", dk2: "005A55", lt2: "EEF7F6", accent1: "00766F", accent2: "D9502F", accent3: "7C949C", accent4: "51459E", accent5: "D5F0EC", accent6: "FFE9E4", hlink: "00655F", folHlink: "51459E" };
const COLOR = { ink: "tx1", white: "bg1", deep: "tx2", soft: "bg2", teal: "accent1", coral: "accent2", gray: "accent3", violet: "accent4", mint: "accent5", blush: "accent6" };
const CARACTERISTICA = { "Adecuación funcional": "Functional suitability", "Fiabilidad": "Reliability", "Capacidad de interacción": "Interaction capability", "Seguridad": "Security", "Protección": "Safety", "Eficiencia de desempeño": "Performance efficiency", "Mantenibilidad": "Maintainability", "Compatibilidad": "Compatibility", "Flexibilidad": "Flexibility" };
const CAPA = { ai: ["Estimación", "Estimation"], application: ["Casos de uso", "Use cases"], assistant: ["Asistente", "Assistant"], domain: ["Reglas", "Rules"], interop: ["Archivos", "Files"], knowledge: ["Catálogo", "Catalogue"], notifications: ["Avisos", "Reminders"], storage: ["Almacenamiento", "Storage"], vision: ["Imagen", "Vision"] };
const CAUSA = { "Código": "Code", "Requisito": "Requirement", "Diseño": "Design", "Datos": "Data", "Pruebas": "Tests", "Configuración": "Configuration", "Dependencias": "Dependencies" };
const png = (b) => `image/png;base64,${b.toString("base64")}`;

/** Captura dentro de un teléfono con esquinas redondeadas. */
async function phone(lang, name) {
  const W = 780, H = 1688, b = 26, r = 96;
  const mask = Buffer.from(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="${r - b}" fill="#fff"/></svg>`);
  const screen = await sharp(`${CAP}/${lang}-${name}.png`).resize(W, H).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const body = Buffer.from(`<svg width="${W + 2 * b}" height="${H + 2 * b}"><rect width="100%" height="100%" rx="${r}" fill="#12304A"/></svg>`);
  const framed = await sharp(body).composite([{ input: screen, left: b, top: b }]).png().toBuffer(); // sharp resizes before it composites
  return png(await sharp(framed).resize({ width: 520 }).png().toBuffer());
}
async function qr(url) {
  const q = qrcode(0, "M"); q.addData(url); q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return png(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 4} ${n + 4}" width="900" height="900"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#12304A"/></svg>`)).png().toBuffer());
}
const ratio = async (file) => { const m = await sharp(file).metadata(); return m.width / m.height; };

async function deck(lang) {
  const t = (es, en) => (lang === "es" ? es : en);
  const n = number(lang), pct = (v, d = 1) => `${n(v, d)}${t(" %", "%")}`;
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13,33 x 7,5 pulgadas
  pres.theme = { headFontFace: "Calibri", bodyFontFace: "Calibri" };
  pres.title = t("MediFácil: aseguramiento de la calidad", "MediFácil: quality assurance");
  pres.author = t("Grupo 5, Calidad de Software, UNSA", "Group 5, Software Quality, UNSA");
  pres.lang = lang === "es" ? "es-PE" : "en-US";

  const title = { name: "title", type: "title", x: 0.6, y: 0.42, w: 12.1, h: 0.95, fontSize: 36, bold: true, color: COLOR.ink, align: "left", valign: "middle", margin: 0 };
  const foot = (color) => [{ text: { text: t("MediFácil, Grupo 5, Calidad de Software, UNSA", "MediFácil, Group 5, Software Quality, UNSA"), options: { x: 0.6, y: 7.02, w: 8, h: 0.28, fontSize: 11, color, margin: 0 } } }];
  pres.defineSlideMaster({ title: "CONTENIDO", background: { color: COLOR.white }, objects: [...foot(COLOR.gray), { placeholder: { options: title, text: "" } }], slideNumber: { x: 12.2, y: 7.02, w: 0.55, h: 0.28, fontSize: 11, color: COLOR.gray, align: "right" } });
  pres.defineSlideMaster({ title: "OSCURA", background: { color: COLOR.deep }, objects: [{ placeholder: { options: { ...title, color: COLOR.white }, text: "" } }], slideNumber: { x: 12.2, y: 7.02, w: 0.55, h: 0.28, fontSize: 11, color: COLOR.mint, align: "right" } });

  const talk = script(lang);
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  let elapsed = 0, count = 0;
  const sections = { portada: t("El problema", "The problem"), quejas: t("Modelo y proceso", "Model and process"), pruebas: t("Pruebas y medición", "Tests and measurement"), web: t("Demostración", "Demonstration"), limites: t("Límites y cierre", "Limits and closing") };
  let section = "";
  const open = (id, text, master = "CONTENIDO") => {
    while (talk[count].page) elapsed += talk[count++].seconds; // se explica en otra pantalla: no tiene diapositiva
    const item = talk[count++];
    if (item.id !== id) throw new Error(`${id}: the script expects ${item.id}`);
    if (sections[id]) { section = sections[id]; pres.addSection({ title: section }); }
    const s = pres.addSlide({ masterName: master, sectionTitle: section });
    s.addText(text, { placeholder: "title" });
    s.addNotes(`${item.who}. ${clock(elapsed)} ${t("a", "to")} ${clock(elapsed + item.seconds)}\n\n${item.say}\n\n${t("Qué hacer", "What to do")}: ${item.do}${lang === "en" ? `\n\nHow to say it: ${item.words.map(([w, how]) => `${w} = ${how}`).join("; ")}` : ""}`);
    elapsed += item.seconds;
    return s;
  };
  const box = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: COLOR.ink, fontSize: 18, valign: "top", ...o });
  const card = (s, x, y, w, h, fill = COLOR.soft) => s.addShape("roundRect", { x, y, w, h, rectRadius: 0.14, fill: { color: fill }, line: { color: fill } });
  const figure = async (s, name, alt, { x, y, w, h }) => {
    const file = `${FIG}/${lang}-${name}.png`, r = await ratio(file);
    const [a, b] = w / h > r ? [h * r, h] : [w, w / r];
    s.addImage({ path: file, x: x + (w - a) / 2, y: y + (h - b) / 2, w: a, h: b, altText: alt });
  };
  const PHONE = (780 + 52) / (1688 + 52);
  const phones = async (s, list, { x, y, h, gap: g }) => {
    for (const [i, [name, alt]] of list.entries()) s.addImage({ data: await phone(lang, name), x: x + i * (h * PHONE + g), y: y, w: h * PHONE, h, altText: alt });
  };
  const axis = { catAxisLabelColor: COLOR.ink, catAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 14, valAxisLabelColor: COLOR.gray, valAxisLabelFontFace: "+mn-lt", valAxisLabelFontSize: 12, dataLabelColor: COLOR.ink, dataLabelFontFace: "+mn-lt", dataLabelFontSize: 14, legendColor: COLOR.ink, legendFontFace: "+mn-lt", legendFontSize: 14, catGridLine: { style: "none" }, valGridLine: { style: "none" }, valAxisHidden: true, valAxisLineShow: false, catAxisLineShow: false, showValue: true, dataLabelPosition: "outEnd", lang: pres.lang };
  const bars = (s, data, o) => s.addChart(pres.ChartType.bar, data, { ...axis, barDir: "bar", catAxisOrientation: "maxMin", barGapWidthPct: 45, ...o });
  const FORMAT = lang === "es" ? '0.0" %"' : '0.0"%"';

  // 1. Portada
  let s = open("portada", "MediFácil", "OSCURA");
  box(s, t("Cuando una prueba dice que todo está bien, ¿podemos creerle?", "When a test says “all good”, can we trust it?"), { x: 0.6, y: 1.5, w: 6.6, h: 1.5, fontSize: 30, color: COLOR.white });
  box(s, t("Modelo ISO/IEC 25010, evidencia medida y camino a la certificación", "ISO/IEC 25010 model, measured evidence and a certification path"), { x: 0.6, y: 3.1, w: 6.2, h: 0.8, fontSize: 18, color: COLOR.mint });
  box(s, ["Cari Quispe, Juan Manuel", "Chura Monroy, Daniel Wilston", "Lopez Arela, Ower Frank", "Phocco Tapia, Alejandro Josue", "Zegarra Puma, Mauricio Eduardo"].map((x, i) => ({ text: x, options: { breakLine: i < 4 } })), { x: 0.6, y: 4.25, w: 6, h: 1.6, fontSize: 16, color: COLOR.white });
  box(s, [{ text: t("Profesor: Jesús Martín Silva Fernández", "Professor: Jesús Martín Silva Fernández"), options: { breakLine: true } }, { text: t("Calidad de Software, UNSA. Arequipa, diciembre de 2026", "Software Quality, UNSA. Arequipa, December 2026") }], { x: 0.6, y: 6.15, w: 6.4, h: 0.65, fontSize: 14, color: COLOR.mint });
  await phones(s, [["hoy", t("Pantalla de hoy", "Today screen")], ["medi-respuesta", t("El asistente Medi", "The assistant Medi")]], { x: 7.35, y: 0.95, h: 5.5, gap: 0.2 });

  // 2. Problema
  s = open("problema", t("Si la aplicación falla, una persona pierde una dosis", "If the app fails, a person misses a dose"));
  const hero = await sharp(`${CAP}/${lang}-inicio.png`).extract({ left: 36, top: 162, width: 708, height: 438 }).png().toBuffer();
  s.addImage({ data: png(hero), x: 0.6, y: 1.75, w: 5.1, h: 5.1 * 438 / 708, altText: t("Ilustración de una persona mayor con su médico", "Illustration of an older adult with their physician") });
  box(s, t("Aquí, calidad es seguridad: un aviso que no llega o una dosis registrada dos veces afecta a quien confía en ella.", "Here, quality is safety: a reminder that does not arrive or a dose logged twice affects the person who trusts it."), { x: 0.6, y: 5.2, w: 5.1, h: 1.3, fontSize: 18 });
  for (const [i, [big, small, src]] of [
    [t("≈ 50 %", "≈ 50%"), t("sigue su tratamiento largo, en países desarrollados", "follow their long-term treatment, in developed countries"), t("OMS, 2003", "WHO, 2003")],
    [pct(79.3), t("de las personas de 60 años a más tiene un problema crónico de salud, en el Perú", "of people aged 60 or over have a chronic health problem, in Peru"), "INEI, 2025"],
    [pct(51.2), t("de ese grupo usa internet", "of that group use the internet"), "INEI, 2025"],
  ].entries()) {
    const y = 1.75 + i * 1.65;
    box(s, big, { x: 6.3, y, w: 2.7, h: 1, fontSize: 48, bold: true, color: i === 0 ? COLOR.coral : COLOR.teal, valign: "middle" });
    box(s, [{ text: small, options: { fontSize: 18, breakLine: true } }, { text: src, options: { fontSize: 12, color: COLOR.gray } }], { x: 9.1, y, w: 3.65, h: 1.3, valign: "middle" });
  }

  // 3. Producto
  s = open("producto", t("El producto: una pregunta por pantalla", "The product: one question per screen"));
  await phones(s, [["hoy", t("Hoy", "Today")], ["medi-respuesta", "Medi"], ["pastillas", t("Buscar una pastilla", "Find a pill")], ["progreso", t("Progreso", "Progress")]], { x: 0.6, y: 1.6, h: 4.85, gap: 0.16 });
  const does = t(["Hablar y guardar con un «sí»", "Leer la caja y reconocer pastillas", "Avisar, y repetir si puede olvidarse", "Citar la etiqueta oficial", "Presión, glucosa, citas y pastillero", "Reporte para el médico (HL7 FHIR)", "Sin cuenta, sin internet, sin anuncios"],
    ["Talk, and save with a “yes”", "Read the box and identify pills", "Remind, and repeat if it may be forgotten", "Quote the official label", "Pressure, glucose, visits and pill box", "Report for the physician (HL7 FHIR)", "No account, no internet, no ads"]);
  box(s, does.map((x, i) => ({ text: x, options: { bullet: { indent: 16 }, paraSpaceAfter: 9, breakLine: i < does.length - 1 } })), { x: 10.6, y: 1.65, w: 2.15, h: 4.85, fontSize: 14 });

  // 4. De la queja al requisito
  s = open("quejas", t("La calidad empieza en lo que hoy falla", "Quality starts with what fails today"));
  const EN = { "Publicidad o cobro por lo básico": "Ads or payment for the basics", "Se cierra o falla": "Crashes or fails", "El aviso no llega o no suena": "The reminder does not arrive", "Horarios que no se adaptan": "Schedules that do not fit", "Pantallas difíciles o recargadas": "Difficult or crowded screens", "Datos perdidos o cuenta obligada": "Lost data or forced account" };
  bars(s, [{ name: t("Reseñas", "Reviews"), labels: reviews.subjects.map((x) => t(x.subject, EN[x.subject])), values: reviews.subjects.map((x) => x.percent) }], { x: 0.5, y: 1.5, w: 7.2, h: 4.9, chartColors: [COLOR.teal], dataLabelFormatCode: FORMAT, valAxisMaxVal: 32, valAxisMinVal: 0, altText: t("Motivos de las reseñas negativas", "Reasons of negative reviews") });
  box(s, t(`Motivo de ${n(reviews.lowRated, 0)} reseñas de 1 a 3 estrellas, de ${n(reviews.reviews, 0)} leídas en la App Store. Una reseña puede tener varios.`, `Reason of ${n(reviews.lowRated, 0)} reviews with 1 to 3 stars, out of ${n(reviews.reviews, 0)} read in the App Store. A review can have several.`), { x: 0.6, y: 6.4, w: 7, h: 0.5, fontSize: 12, color: COLOR.gray });
  for (const [i, [a, b]] of [
    [t("«Cobra por lo básico»", "“The basics are paid”"), t("Todas las funciones, gratis", "Every function is free")],
    [t("«Se cierra»", "“It crashes”"), t("0 fallas en 3 corridas completas", "0 failures in 3 complete runs")],
    [t("«No me avisa»", "“It does not remind me”"), t("Retraso medido en 5 condiciones", "Delay measured in 5 conditions")],
  ].entries()) {
    const y = 1.6 + i * 1.6;
    card(s, 8.1, y, 4.65, 1.4);
    box(s, [{ text: a, options: { fontSize: 16, color: COLOR.coral, bold: true, breakLine: true } }, { text: b, options: { fontSize: 18 } }], { x: 8.35, y, w: 4.2, h: 1.4, valign: "middle" });
  }

  // 5. Cien de cien
  s = open("cien", t(`Un puntaje de 100 escondía ${v1.total - v1.detectados} fallos graves`, `A score of 100 hid ${v1.total - v1.detectados} serious faults`), "OSCURA");
  for (const [x, big, small, color] of [
    [0.6, "100/100", t("lo que decía la puerta de calidad de la versión 1.1.0", "what the quality gate of version 1.1.0 said"), COLOR.mint],
    [7, `${v1.detectados}/${v1.total}`, t("fallos graves que esa misma puerta rechazó", "severe faults that the same gate rejected"), COLOR.blush],
  ]) {
    box(s, big, { x, y: 1.85, w: 5.8, h: 1.7, fontSize: 96, bold: true, color });
    box(s, small, { x, y: 3.6, w: 5.4, h: 0.9, fontSize: 20, color: COLOR.white });
  }
  box(s, t("¿Por qué?", "Why?"), { x: 0.6, y: 5, w: 1.9, h: 0.5, fontSize: 20, bold: true, color: COLOR.mint });
  box(s, t(["Era un promedio: una buena nota tapaba otra mala", "La cobertura solo miraba la carpeta de reglas", "Ninguna prueba cargaba los avisos ni la base de datos"], ["It was an average: a good score hid a bad one", "Coverage only looked at the folder of rules", "No test loaded the reminders or the database"]).map((x, i) => ({ text: x, options: { bullet: { indent: 18 }, breakLine: i < 2, paraSpaceAfter: 6 } })), { x: 2.5, y: 5, w: 10, h: 1.5, fontSize: 20, color: COLOR.white });

  // 6. Modelo
  const met = gate.modelo.filter((m) => m.cumple).length;
  s = open("modelo", t(`${gate.modelo.length} medidas con meta: se cumplen todas o no sale`, `${gate.modelo.length} measures with a target: all are met, or no release`));
  const pick = { "Adecuación funcional": "FS-1", "Fiabilidad": "RE-1", "Capacidad de interacción": "IC-2", "Seguridad": "SE-1", "Protección": "SA-2", "Eficiencia de desempeño": "PE-2", "Mantenibilidad": "MA-2", "Compatibilidad": "CO-1", "Flexibilidad": "FL-1" };
  const NAME = { "FS-1": ["Requisitos aceptados", "Accepted requirements"], "RE-1": ["Corridas de punta a punta sin fallas", "End-to-end runs without failures"], "IC-2": ["Pantallas sin hallazgos WCAG 2.2 AA", "Screens without WCAG 2.2 AA findings"], "SE-1": ["Datos enviados a otros servidores", "Data sent to other servers"], "SA-2": ["Mayor riesgo residual (NPR)", "Highest residual risk (RPN)"], "PE-2": ["Respuesta con un año de historial", "Response with one year of history"], "MA-2": ["Defectos inyectados detectados, peor capa", "Injected defects detected, worst layer"], "CO-1": ["Formatos estándar válidos", "Valid standard formats"], "FL-1": ["Formatos de pantalla con las mismas tareas", "Screen formats with the same tasks"] };
  const UNIT = { "%": t(" %", "%"), ms: " ms", NPR: "", peticiones: "", "": "" };
  const head = (x, o = {}) => ({ text: x, options: { bold: true, color: COLOR.white, fill: { color: COLOR.teal }, ...o } });
  const rows = Object.entries(pick).map(([c, id], i) => {
    const m = gate.modelo.find((x) => x.id === id), all = gate.modelo.filter((x) => x.caracteristica === c), fill = { color: i % 2 ? COLOR.soft : COLOR.white };
    return [{ text: t(c, CARACTERISTICA[c]), options: { bold: true, fill } }, { text: t(...NAME[id]), options: { fill } }, { text: `${m.op === ">=" ? "≥" : "≤"} ${n(m.meta)}${UNIT[m.unidad]}`, options: { align: "center", fill } }, { text: `${n(m.valor)}${UNIT[m.unidad]}`, options: { align: "center", bold: true, color: COLOR.teal, fill } }, { text: `${all.filter((x) => x.cumple).length}/${all.length}`, options: { align: "center", fill } }];
  });
  s.addTable([[head(t("Característica ISO/IEC 25010:2023", "ISO/IEC 25010:2023 characteristic")), head(t("Una de sus medidas", "One of its measures")), head(t("Meta", "Target"), { align: "center" }), head(t("Resultado", "Result"), { align: "center" }), head(t("Cumplen", "Met"), { align: "center" })], ...rows],
    { x: 0.6, y: 1.55, w: 12.13, colW: [3.5, 4.73, 1.3, 1.4, 1.2], rowH: 0.47, fontSize: 15, color: COLOR.ink, valign: "middle", border: { type: "none" }, margin: [0.03, 0.12, 0.03, 0.12] });
  box(s, t(`Se cumplen ${met} de ${gate.modelo.length}. Todas las cifras salen de ejecutar «npm run quality».`, `${met} of ${gate.modelo.length} are met. All the figures come from running “npm run quality”.`), { x: 0.6, y: 6.45, w: 12, h: 0.4, fontSize: 16 });

  // 7. Proceso
  s = open("proceso", t("Cada norma tiene un lugar en el proceso", "Each standard has its place in the process"));
  await figure(s, "pdca", t("Ciclo de planificar, hacer, verificar y actuar", "Plan, do, check, act cycle"), { x: 0.6, y: 1.5, w: 12.1, h: 2.35 });
  for (const [i, [a, b]] of [
    ["IEEE 730", t("Plan, roles y controles", "Plan, roles and controls")], ["ISO/IEC/IEEE 29148", t(`${gate.requisitos.length} requisitos con criterios`, `${gate.requisitos.length} requirements with criteria`)], ["ISO/IEC/IEEE 29119", t("Técnicas e informes de prueba", "Test techniques and reports")],
    ["IEEE 1044", t(`${gate.defectos.length} defectos clasificados`, `${gate.defectos.length} classified defects`)], ["ISO 14971", t(`${gate.riesgos.length} riesgos para la persona`, `${gate.riesgos.length} risks for the person`)], ["CMMI V3.0", t("Autoevaluación del proceso", "Self-assessment of the process")],
  ].entries()) {
    const x = 0.6 + (i % 3) * 4.11, y = 4.1 + Math.floor(i / 3) * 1.38;
    card(s, x, y, 3.91, 1.18);
    box(s, [{ text: a, options: { bold: true, fontSize: 18, color: COLOR.teal, breakLine: true } }, { text: b, options: { fontSize: 16 } }], { x: x + 0.22, y, w: 3.5, h: 1.18, valign: "middle" });
  }

  // 8. Pruebas
  const e2e = gate.e2e.corridas[0].total;
  s = open("pruebas", t("Cada requisito tiene pruebas que lo vigilan", "Each requirement has tests that watch it"));
  await figure(s, "uve", t("Modelo en V con la verificación de cada nivel", "V-model with the verification of each level"), { x: 0.5, y: 1.5, w: 8.6, h: 5.35 });
  for (const [i, [big, small]] of [[gate.requisitos.length, t("requisitos con criterios", "requirements with criteria")], [gate.unitarias.total, t("pruebas unitarias y de contrato", "unit and contract tests")], [`${e2e} × 3`, t("de punta a punta, sin reintentos", "end-to-end, without retries")], [n(gate.mutacion.total, 0), t("defectos inyectados", "injected defects")]].entries()) {
    const y = 1.55 + i * 1.33;
    box(s, String(big), { x: 9.45, y, w: 3.3, h: 0.68, fontSize: 38, bold: true, color: COLOR.teal });
    box(s, small, { x: 9.45, y: y + 0.68, w: 3.3, h: 0.4, fontSize: 16 });
  }

  // 9. Técnicas
  s = open("tecnicas", t("Cada técnica busca un tipo de error distinto", "Each technique finds a different error"));
  const TEC = t([
    ["Valores límite", "60 min exactos: pendiente; 1 ms después: perdida", "TC-108"], ["Partición de equivalencia", "Hora válida, mal escrita y fuera de rango", "TC-01 a 05"], ["Transición de estados", "Pendiente, tomada, deshecha, pendiente", "TC-63 a 66"],
    ["Tabla de decisión", "Permiso de avisos × alarma exacta × preguntar", "TC-163"], ["Basadas en propiedades", "Miles de textos al azar: nunca inventa un dato", "TC-314"], ["De contrato", "El mismo conjunto para SQLite y el navegador", "TC-139 a 157"],
    ["Fallos provocados", "Sin red, almacenamiento lleno, datos dañados", "E2E-46 a 48"], ["Seguridad y volumen", "Archivo malicioso; 8 760 dosis en un año", "E2E-49 a 53"],
  ], [
    ["Boundary values", "Exactly 60 min: pending; 1 ms later: missed", "TC-108"], ["Equivalence partitioning", "Valid, misspelled and out-of-range time", "TC-01 to 05"], ["State transition", "Pending, taken, undone, pending", "TC-63 to 66"],
    ["Decision table", "Reminder permission × exact alarm × ask", "TC-163"], ["Property-based", "Thousands of random texts: never invents a fact", "TC-314"], ["Contract", "The same set for SQLite and the browser", "TC-139 to 157"],
    ["Provoked failures", "No network, full storage, damaged data", "E2E-46 to 48"], ["Security and volume", "Malicious file; 8,760 doses in a year", "E2E-49 to 53"],
  ]);
  for (const [i, [a, b, c]] of TEC.entries()) {
    const x = 0.6 + (i % 2) * 6.17, y = 1.6 + Math.floor(i / 2) * 1.32;
    card(s, x, y, 5.96, 1.14, i === 0 ? COLOR.mint : COLOR.soft);
    box(s, [{ text: a, options: { bold: true, fontSize: 18, color: COLOR.teal, breakLine: true } }, { text: b, options: { fontSize: 16 } }], { x: x + 0.22, y, w: 4.25, h: 1.14, valign: "middle" });
    box(s, c, { x: x + 4.5, y, w: 1.28, h: 1.14, fontSize: 14, align: "right", valign: "middle" });
  }

  // 10. Puerta
  s = open("puerta", t("Si una sola meta falla, no se publica", "If a single target fails, there is no release"));
  await figure(s, "puerta", t("Puerta de calidad: del cambio a la decisión", "Quality gate: from the change to the decision"), { x: 0.6, y: 1.5, w: 12.1, h: 4.35 });
  box(s, t("Herramientas: TypeScript estricto, ESLint, node:test, fast-check, Playwright, axe-core, npm audit, GitHub Actions y un motor propio de mutación.", "Tools: strict TypeScript, ESLint, node:test, fast-check, Playwright, axe-core, npm audit, GitHub Actions and our own mutation engine."), { x: 0.6, y: 6.05, w: 12.1, h: 0.75, fontSize: 16 });

  // 11. Cobertura frente a mutación
  const layers = [...gap.capas].sort((a, b) => a.porcentaje - b.porcentaje);
  const worst = Math.min(...gate.mutacion.porCapa.map((l) => l.score));
  s = open("cobertura", t("La cobertura prometía más de lo que las pruebas notaban", "Coverage said more than the tests could see"));
  s.addChart(pres.ChartType.bar, [
    { name: t("Cobertura de ramas", "Branch coverage"), labels: layers.map((l) => t(...CAPA[l.capa])), values: layers.map((l) => l.ramas) },
    { name: t("Defectos inyectados que las pruebas notan", "Injected defects that the tests notice"), labels: layers.map((l) => t(...CAPA[l.capa])), values: layers.map((l) => l.porcentaje) },
  ], { ...axis, barDir: "col", barGapWidthPct: 40, barOverlapPct: -4, chartColors: [COLOR.gray, COLOR.coral], x: 0.4, y: 1.5, w: 9.1, h: 5.3, showLegend: true, legendPos: "t", dataLabelFormatCode: "0", valAxisMinVal: 0, valAxisMaxVal: 110, altText: t("Cobertura y detección por capa", "Coverage and detection per layer") });
  const asis = gap.capas.find((c) => c.capa === "assistant");
  card(s, 9.75, 1.6, 3, 2.35, COLOR.blush);
  box(s, [{ text: t("Asistente", "Assistant"), options: { bold: true, fontSize: 18, breakLine: true } }, { text: t(`${pct(asis.ramas)} de ramas, ${pct(asis.porcentaje)} de defectos notados`, `${pct(asis.ramas)} of branches, ${pct(asis.porcentaje)} of defects noticed`), options: { fontSize: 18 } }], { x: 9.95, y: 1.6, w: 2.65, h: 2.35, valign: "middle" });
  card(s, 9.75, 4.2, 3, 2.35, COLOR.mint);
  box(s, [{ text: t("Después de 38 pruebas de límites", "After 38 boundary tests"), options: { fontSize: 16, breakLine: true } }, { text: pct(worst), options: { bold: true, fontSize: 38, color: COLOR.teal, breakLine: true } }, { text: t("en la peor capa", "in the worst layer"), options: { fontSize: 16 } }], { x: 9.95, y: 4.2, w: 2.65, h: 2.35, valign: "middle" });

  // 12. Defectos
  const causes = Object.entries(Object.groupBy(gate.defectos, (d) => d.causa)).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]);
  s = open("defectos", t(`${gate.defectos.length} defectos, y cada uno dejó una prueba`, `${gate.defectos.length} defects, and each one left a test`));
  bars(s, [{ name: t("Defectos", "Defects"), labels: causes.map(([k]) => t(k, CAUSA[k] ?? k)), values: causes.map(([, v]) => v) }], { x: 0.5, y: 1.95, w: 5.4, h: 4.85, chartColors: [COLOR.teal], dataLabelFormatCode: "0", valAxisMinVal: 0, altText: t("Defectos por causa", "Defects by cause") });
  box(s, t("Defectos por causa (IEEE 1044)", "Defects by cause (IEEE 1044)"), { x: 0.6, y: 1.5, w: 5, h: 0.4, fontSize: 16, bold: true });
  for (const [i, [id, a, b, c]] of t([
    ["Requisito", "Una medicina registrada de noche nacía con dosis perdidas", "Nadie había escrito qué debía pasar", "Se corrigió el requisito y la regla"],
    ["Pruebas", "La puerta decía 100 de 100 con un producto roto", "Era un promedio y medía una carpeta", "Metas obligatorias y peor capa"],
    ["Código", "«8:00 p. m.» se partía en dos líneas con letra grande", "La prueba solo miraba el inglés", "Se mide en español y en cuatro anchos"],
  ], [
    ["Requirement", "A medicine registered at night was born with missed doses", "Nobody had written what should happen", "The requirement and the rule were fixed"],
    ["Tests", "The gate said 100 out of 100 with a broken product", "It was an average and measured one folder", "Mandatory targets and worst layer"],
    ["Code", "“8:00 p. m.” broke into two lines with large text", "The test only looked at English", "It is measured in Spanish and in four widths"],
  ]).entries()) {
    const y = 1.5 + i * 1.8;
    card(s, 6.3, y, 6.45, 1.62);
    box(s, [{ text: id, options: { bold: true, fontSize: 14, color: COLOR.coral, breakLine: true } }, { text: a, options: { bold: true, fontSize: 17, breakLine: true } }, { text: `${b}. `, options: { fontSize: 15 } }, { text: `${c}.`, options: { fontSize: 15, color: COLOR.teal, bold: true } }], { x: 6.55, y, w: 6, h: 1.62, valign: "middle" });
  }

  // 13. Riesgos
  const R = { "RI-01": ["El aviso no llega", "The reminder does not arrive"], "RI-12": ["Medi entiende otra cosa", "Medi understands something else"], "RI-11": ["La puerta aprueba algo roto", "The gate approves something broken"], "RI-03": ["Adherencia falsa al médico", "False adherence to the physician"], "RI-05": ["Creer que no hay interacción", "Believing there is no interaction"], "RI-13": ["Confundir una pastilla", "Mistaking a pill"], "RI-07": ["Se pierden registros", "Records are lost"] };
  const risks = gate.riesgos.filter((r) => R[r.id]).sort((a, b) => b.npr - a.npr || b.nprResidual - a.nprResidual);
  s = open("riesgos", t("Prevenir: el riesgo se mide antes y después", "Prevention: risk before and after"));
  bars(s, [{ name: t("Antes de los controles", "Before the controls"), labels: risks.map((r) => t(...R[r.id])), values: risks.map((r) => r.npr) }, { name: t("Después", "After"), labels: risks.map((r) => t(...R[r.id])), values: risks.map((r) => r.nprResidual) }],
    { x: 0.5, y: 1.45, w: 8, h: 5.4, chartColors: [COLOR.gray, COLOR.teal], showLegend: true, legendPos: "t", dataLabelFormatCode: "0", barGapWidthPct: 35, valAxisMinVal: 0, valAxisMaxVal: 90, altText: t("Prioridad de riesgo antes y después", "Risk priority before and after") });
  box(s, [{ text: t("Prioridad = severidad × ocurrencia × detección", "Priority = severity × occurrence × detection"), options: { bold: true, fontSize: 18, breakLine: true } }, { text: t("De 1 a 5 cada una, con el ciclo de ISO 14971. Son valores de juicio, no estadísticas.", "From 1 to 5 each, with the cycle of ISO 14971. They are judgment values, not statistics."), options: { fontSize: 16 } }], { x: 8.9, y: 1.6, w: 3.85, h: 2 });
  card(s, 8.9, 3.85, 3.85, 2.7, COLOR.mint);
  box(s, [{ text: "≤ 30", options: { bold: true, fontSize: 38, color: COLOR.teal, breakLine: true } }, { text: t("es el máximo aceptado. El aviso queda justo en 30: falta medirlo en teléfonos reales.", "is the highest accepted value. The reminder stays exactly at 30: it still has to be measured on real phones."), options: { fontSize: 16 } }], { x: 9.15, y: 3.85, w: 3.4, h: 2.7, valign: "middle" });

  // 14. Demostración en la web
  const steps = (s, list, x, w) => {
    for (const [i, [a, b]] of list.entries()) {
      const y = 1.75 + i * 1.22;
      s.addShape("ellipse", { x, y: y + 0.12, w: 0.72, h: 0.72, fill: { color: COLOR.mint }, line: { color: COLOR.mint } });
      box(s, String(i + 1), { x, y: y + 0.12, w: 0.72, h: 0.72, fontSize: 22, bold: true, align: "center", valign: "middle", color: COLOR.deep });
      box(s, [{ text: a, options: { bold: true, fontSize: 22, color: COLOR.white, breakLine: true } }, { text: b, options: { fontSize: 18, color: COLOR.mint } }], { x: x + 1, y, w, h: 0.96, valign: "middle" });
    }
  };
  s = open("web", t("En vivo: la web", "Live: the web app"), "OSCURA");
  s.addImage({ data: await qr(URL_APP), x: 0.6, y: 1.75, w: 3.9, h: 3.9, altText: t("Código QR de la aplicación", "QR code of the app"), hyperlink: { url: URL_APP } });
  box(s, [{ text: URL_APP.slice(8), options: { hyperlink: { url: URL_APP }, color: COLOR.white, bold: true } }], { x: 0.6, y: 5.85, w: 4.6, h: 0.45, fontSize: 20 });
  steps(s, t([
    ["Tomar una dosis y deshacer", "Protección contra errores"], ["Hablarle a Medi y decir «sí»", "Control del riesgo RI-12"], ["Abrir el tablero de calidad", "Cada medida, con su meta"], ["MediFacil.bat romper S-08", "La puerta rechaza un producto roto"],
  ], [
    ["Take a dose and undo it", "Protection against errors"], ["Talk to Medi and say “yes”", "Control of risk RI-12"], ["Open the quality dashboard", "Each measure with its goal"], ["MediFacil.bat romper S-08", "The gate says no to a broken app"],
  ]), 5.6, 6.1);

  // 15. Demostración en Android
  s = open("app", t("En vivo: la aplicación de Android", "Live: the Android app"), "OSCURA");
  steps(s, t([
    ["Modo avión", "Abre y registra sin internet"], ["Código de una pastilla: E46", "Foto oficial, y pregunta a tu farmacéutico"], ["La aplicación cerrada", "El aviso es una alarma del teléfono"],
  ], [
    ["Airplane mode", "It opens and saves with no internet"], ["Code of a pill: E46", "Official photo, and ask your pharmacist"], ["App closed", "The reminder is a real phone alarm"],
  ]), 0.6, 5.6);
  box(s, [{ text: t("Instalar: descargar el APK 2.0.0", "Install: download APK 2.0.0"), options: { hyperlink: { url: `${REPO}/releases/download/v2.0.0/MediFacil-2.0.0.apk` }, color: COLOR.white } }], { x: 0.6, y: 5.85, w: 6.4, h: 0.45, fontSize: 16 });
  await phones(s, [["hoy", t("Pantalla de hoy", "Today screen")], ["pastillas", t("Buscar una pastilla", "Find a pill")]], { x: 7.35, y: 0.95, h: 5.5, gap: 0.2 });

  // 16. Límites
  s = open("limites", t("También mostramos lo que no funciona", "We also show what does not work"));
  const P = [[t("Solo apariencia, la primera", "Look alone, first"), pills.byLook.top1], [t("Solo apariencia, entre cinco", "Look alone, in five"), pills.byLook.top5], [t("Con el código, la primera", "With the code, first"), pills.withCode.top1], [t("Con el código, entre cinco", "With the code, in five"), pills.withCode.top5]];
  box(s, t(`Reconocer una pastilla por su foto (${n(pills.photos, 0)} fotos de consumidores)`, `Recognizing a pill from its photo (${n(pills.photos, 0)} consumer photos)`), { x: 0.6, y: 1.5, w: 6.8, h: 0.4, fontSize: 16, bold: true });
  bars(s, [{ name: t("Acierto", "Accuracy"), labels: P.map((x) => x[0]), values: P.map((x) => 100 * x[1].value) }], { x: 0.5, y: 1.9, w: 6.9, h: 3.6, chartColors: [COLOR.teal], dataLabelFormatCode: FORMAT, valAxisMinVal: 0, valAxisMaxVal: 100, altText: t("Acierto al reconocer pastillas", "Accuracy recognizing pills") });
  box(s, t("Por eso la aplicación pide el código y nunca afirma que la pastilla es la tuya.", "That is why the app asks for the code and never states that the pill is yours."), { x: 0.6, y: 5.65, w: 6.7, h: 0.9, fontSize: 18 });
  for (const [i, [big, small]] of [[pct(87.5), t("de 48 frases nuevas, entendidas exactas la primera vez", "of 48 new sentences, understood exactly the first time")], [`${android.aTiempo}/${android.total}`, t("avisos a tiempo en un emulador con Android 16", "reminders on time on an emulator with Android 16")], ["0", t("pacientes y teléfonos reales: todavía no se prueba con ellos", "patients and real phones: not tested with them yet")]].entries()) {
    const y = 1.55 + i * 1.72;
    card(s, 7.9, y, 4.85, 1.52, i === 2 ? COLOR.blush : COLOR.soft);
    box(s, big, { x: 8.1, y, w: 1.85, h: 1.52, fontSize: big.length > 5 ? 30 : 36, bold: true, color: i === 2 ? COLOR.coral : COLOR.teal, valign: "middle" });
    box(s, small, { x: 10.0, y, w: 2.6, h: 1.52, fontSize: 16, valign: "middle" });
  }

  // 17. Certificación
  s = open("camino", t("No está certificada; el camino está escrito", "It is not certified; the path is written"));
  for (const [x, fill, color, name, list] of [
    [0.6, COLOR.mint, COLOR.teal, t("Listo para evaluar", "Ready to evaluate"), t(["Modelo ISO/IEC 25010 con evidencia repetible", "Mantenibilidad: capas, complejidad, mutación", "Requisitos, defectos y riesgos con rastro", "Paquete de Android y guía de publicación"], ["ISO/IEC 25010 model with repeatable evidence", "Maintainability: layers, complexity, mutation", "Traceable requirements, defects and risks", "Android package and publication guide"])],
    [6.82, COLOR.blush, COLOR.coral, t("Falta, y no es técnico", "Missing, and not technical"), t(["Prueba con 5 a 8 personas mayores", "Avisos en teléfonos reales", "Revisión de un químico farmacéutico", "Horas estimadas y revisión entre pares (CMMI)", "Laboratorio acreditado y certificado de AENOR"], ["Test with 5 to 8 older adults", "Reminders on real phones", "Review by a pharmacist", "Estimated hours and peer review (CMMI)", "Accredited laboratory and AENOR certificate"])],
  ]) {
    card(s, x, 1.6, 5.91, 4.35, fill);
    box(s, name, { x: x + 0.35, y: 1.85, w: 5.2, h: 0.5, fontSize: 24, bold: true, color });
    box(s, list.map((y, i) => ({ text: y, options: { bullet: { indent: 18 }, paraSpaceAfter: 10, breakLine: i < list.length - 1 } })), { x: x + 0.35, y: 2.55, w: 5.25, h: 3.25, fontSize: 18 });
  }
  box(s, t("Certificado que corresponde: calidad del producto software, ISO/IEC 25000.", "Certificate that applies: software product quality, ISO/IEC 25000."), { x: 0.6, y: 6.25, w: 12, h: 0.45, fontSize: 16 });

  // 18. Cierre
  s = open("cierre", t("El control también se prueba", "Test your tests"), "OSCURA");
  const S = gate.sensibilidad;
  for (const [i, [a, b]] of t([
    ["Un puntaje perfecto no prueba calidad", `La puerta de 100 rechazó ${v1.detectados} de ${v1.total} fallos graves`], ["Se mide la peor capa, no el promedio", `De ${pct(Math.min(...gap.capas.map((c) => c.porcentaje)))} a ${pct(worst)} de defectos notados`], ["La puerta se prueba a sí misma", `Hoy rechaza ${S.detectados} de ${S.total}; en su primera ronda, ${first.detectados}`],
  ], [
    ["A perfect score does not prove quality", `The gate of 100 rejected ${v1.detectados} of ${v1.total} severe faults`], ["Measure the worst layer, not the average", `From ${pct(Math.min(...gap.capas.map((c) => c.porcentaje)))} to ${pct(worst)} of defects noticed`], ["The gate tests itself", `Today it rejects ${S.detectados} of ${S.total}; in its first round, ${first.detectados}`],
  ]).entries()) {
    const y = 1.75 + i * 1.5;
    box(s, [{ text: a, options: { bold: true, fontSize: 26, color: COLOR.white, breakLine: true } }, { text: b, options: { fontSize: 18, color: COLOR.mint } }], { x: 0.6, y, w: 7.6, h: 1.2, valign: "middle" });
  }
  for (const [i, [name, url]] of [[t("Aplicación", "App"), URL_APP], [t("Código y evidencia", "Code and evidence"), REPO]].entries()) {
    const x = 8.6 + i * 2.2;
    s.addImage({ data: await qr(url), x, y: 2, w: 1.95, h: 1.95, altText: name, hyperlink: { url } });
    box(s, name, { x, y: 4.05, w: 2.1, h: 0.35, fontSize: 14, color: COLOR.white });
  }
  box(s, [{ text: `${URL_APP.slice(8)}/calidad`, options: { hyperlink: { url: `${URL_APP}/calidad/` }, color: COLOR.white } }], { x: 8.6, y: 4.65, w: 4.2, h: 0.4, fontSize: 16 });
  box(s, t("Gracias. ¿Preguntas?", "Thank you. Questions?"), { x: 0.6, y: 6.3, w: 8, h: 0.6, fontSize: 24, bold: true, color: COLOR.mint });

  if (count !== talk.length) throw new Error("The script has more slides");
  const out = at(`entregables/diapositivas/MediFacil-Expo-${lang.toUpperCase()}.pptx`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await pres.writeFile({ fileName: out });
  await paint(out);
  fs.mkdirSync(at("reports"), { recursive: true });
  fs.writeFileSync(at(`reports/guion-${lang}.json`), JSON.stringify({ slides: talk.map(({ id, page, who, seconds, say, do: act, key, words }) => ({ id, page, who, seconds, say, act, key, words })), questions: questions(lang) }, null, 1));
  console.log(path.relative(ROOT, out), count, clock(elapsed));
}

/** Escribe los colores del proyecto en el tema del archivo: pptxgenjs solo guarda las fuentes. */
async function paint(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const name of Object.keys(zip.files).filter((f) => /^ppt\/theme\/theme\d+\.xml$/.test(f))) {
    const keys = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
    const scheme = `<a:clrScheme name="${THEME.name}">${keys.map((k) => `<a:${k}><a:srgbClr val="${THEME[k]}"/></a:${k}>`).join("")}</a:clrScheme>`;
    zip.file(name, (await zip.file(name).async("string")).replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, scheme));
  }
  for (const name of Object.keys(zip.files)) if (zip.files[name].dir) delete zip.files[name]; // folder entries confuse some cloud editors
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

for (const lang of ["es", "en"]) await deck(lang);
