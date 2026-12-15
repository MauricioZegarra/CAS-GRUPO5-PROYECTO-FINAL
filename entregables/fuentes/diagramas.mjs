// Diagramas del informe, el artículo y las diapositivas, dibujados con los colores y letras de la aplicación.
// Uso: node entregables/fuentes/diagramas.mjs   ->  entregables/fuentes/figuras/es-*.png y en-*.png
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT = path.join(import.meta.dirname, "figuras");
fs.mkdirSync(OUT, { recursive: true });
const font = (f) => fs.readFileSync(path.join(ROOT, "assets/fonts", f)).toString("base64");
const CSS = `
@font-face{font-family:N;src:url(data:font/ttf;base64,${font("Nunito-ExtraBold.ttf")})}
@font-face{font-family:A;src:url(data:font/ttf;base64,${font("AtkinsonHyperlegibleNext-Regular.ttf")})}
@font-face{font-family:A;font-weight:600;src:url(data:font/ttf;base64,${font("AtkinsonHyperlegibleNext-SemiBold.ttf")})}
*{box-sizing:border-box;margin:0}body{background:#fff;font:400 19px/1.35 A;color:#12304A}
#d{display:inline-block;padding:6px;background:#fff}b,h3{font:400 21px/1.25 N}small{font-size:16.5px;color:#45606E;display:block;line-height:1.3}
.row{display:flex;gap:16px;align-items:stretch}.col{display:flex;flex-direction:column;gap:14px}.box{border-radius:16px;padding:14px 16px;background:#E2F1EF;flex:1}
.dark{background:#00766F;color:#fff}.dark small{color:#D3F1EE}.coral{background:#FFE9E4}.line{background:#fff;border:2px solid #9FBDBB}.navy{background:#12304A;color:#fff}.navy small{color:#D3E2EA}
.arrow{align-self:center;flex:0 0 26px;height:26px}.arrow svg{display:block;width:26px;height:26px}.down svg{transform:rotate(90deg)}.mid{align-self:center}
.center{text-align:center}`;
const A = `<div class="arrow"><svg viewBox="0 0 26 26"><path d="M2 13h19M14 6l8 7-8 7" fill="none" stroke="#45606E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
const D = A.replace('class="arrow"', 'class="arrow down"');
const box = (title, text = "", kind = "", style = "") => `<div class="box ${kind}" style="${style}"><b>${title}</b>${text ? `<small>${text}</small>` : ""}</div>`;

const DIAGRAMS = {
  /** Capas del sistema. */
  arquitectura: (t) => `<div class="col" style="width:1080px;gap:10px">
    <div class="row">${box(t("Pantallas", "Screens"), t("React Native y navegador, español e inglés", "React Native and browser, Spanish and English"), "dark")}</div>${D}
    <div class="row">${box("Medi", t("Entiende frases y pregunta lo que falta", "Understands sentences and asks what is missing"))}${box(t("Imagen", "Vision"), t("Lee cajas y mide pastillas", "Reads boxes and measures pills"))}${box(t("Casos de uso", "Use cases"), t("Validar, guardar, reprogramar", "Validate, save, reschedule"))}${box(t("Archivos", "Files"), t("FHIR, calendario, copia, QR", "FHIR, calendar, backup, QR"))}</div>${D}
    <div class="row">${box(t("Reglas", "Rules"), t("Horarios, estados, adherencia. No conocen el teléfono", "Schedules, states, adherence. They do not know the phone"), "navy")}${box(t("Estimación de olvidos", "Forgetting estimate"), t("Regresión bayesiana en el teléfono", "Bayesian regression on the phone"), "navy")}${box(t("Catálogo", "Catalogue"), t("105 principios activos, 1 589 pastillas", "105 ingredients, 1,589 pills"), "navy")}</div>${D}
    <div class="row">${box(t("Almacenamiento", "Storage"), t("SQLite o navegador, un mismo contrato", "SQLite or browser, one contract"), "line")}${box(t("Avisos", "Reminders"), t("Alarma exacta del sistema", "Exact alarm of the system"), "line")}${box(t("Voz y cámara", "Voice and camera"), t("Con permiso, al usarlas", "With permission, when used"), "line")}${box(t("Función propia", "Own function"), t("Pregunta a RxNav y DailyMed, solo si se pide", "Asks RxNav and DailyMed, only on request"), "coral")}</div></div>`,

  /** La puerta de calidad, de un cambio a la decisión. */
  puerta: (t) => `<div class="col" style="width:1120px">
    <div class="row">${box(t("Cambio", "Change"), t("Código o datos", "Code or data"), "navy")}${A}${box(t("Estático", "Static"), t("Tipos, ESLint, complejidad, dependencias", "Types, ESLint, complexity, dependencies"))}${A}${box(t("Unitarias", "Unit"), t("Reglas, contratos, propiedades", "Rules, contracts, properties"))}${A}${box(t("Mutación", "Mutation"), t("¿Notan las pruebas un cambio?", "Do tests notice a change?"))}${A}${box(t("Punta a punta", "End to end"), t("Tres corridas en un navegador", "Three runs in a browser"))}</div>
    <div class="row" style="justify-content:flex-end;padding-right:74px">${D}</div>
    <div class="row">${box(t("Publicar", "Publish"), t("Solo si todo se cumple", "Only if everything is met"), "dark")}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("Decisión", "Decision"), t("Una meta incumplida rechaza la versión. Sin promedios", "One missed target rejects the version. No averages"), "coral")}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("Modelo ISO/IEC 25010", "ISO/IEC 25010 model"), t("Medida, meta y fuente por característica", "Measure, target and source for each characteristic"))}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("Trazabilidad", "Traceability"), t("Requisito, prueba, defecto y riesgo", "Requirement, test, defect and risk"))}</div>
    <div class="box line center" style="flex:none">${t("<b>¿Y quién prueba la puerta?</b><small>Se siembran fallos graves en una copia del producto y se cuenta cuántos rechaza</small>", "<b>And who tests the gate?</b><small>Severe faults are seeded in a copy of the product and the rejected ones are counted</small>")}</div></div>`,

  /** De una frase a un cambio guardado. */
  medi: (t) => `<div class="col" style="width:1120px">
    <div class="row">${box(t("1. Escucha", "1. Listens"), t("Voz del dispositivo o teclado. Varias versiones de lo oído", "Voice of the device or keyboard. Several versions of what was heard"))}${A}${box(t("2. Ordena", "2. Tidies up"), t("Números, horas, unidades y nombres mal oídos contra el catálogo", "Numbers, hours, units and misheard names against the catalogue"))}${A}${box(t("3. Entiende", "3. Understands"), t("Reglas comprobables en dos idiomas", "Verifiable rules in two languages"))}${A}${box(t("4. Valida", "4. Validates"), t("Los mismos límites del formulario", "The same limits as the form"))}</div>
    <div class="row" style="justify-content:flex-end;padding-right:110px">${D}</div>
    <div class="row">${box(t("Guarda y programa", "Saves and schedules"), t("Con opción de deshacer", "It can be undone"), "dark")}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("Espera el «sí»", "Waits for “yes”"), t("Nunca guarda antes", "It never saves before"), "coral")}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("5. Repite", "5. Repeats"), t("Medicina, dosis, horas y último día", "Medicine, dose, hours and last day"))}<div style="transform:scaleX(-1)" class="mid">${A}</div>${box(t("¿Falta algo o hay duda?", "Missing or in doubt?"), t("Pregunta solo eso", "It asks only that"), "line")}</div></div>`,

  /** Modelo en V: cada nivel y cómo se verifica. */
  uve: (t) => {
    const rows = [[t("Necesidad y requisitos", "Need and requirements"), t("43 requisitos con criterios", "43 requirements with criteria"), t("Aceptación", "Acceptance"), t("Cada criterio tiene una prueba. Con personas: pendiente", "Each criterion has a test. With people: pending")],
      [t("Diseño del sistema", "System design"), t("Capas, riesgos, amenazas", "Layers, risks, threats"), t("Pruebas de punta a punta", "End-to-end tests"), t("Recorridos, accesibilidad, seguridad, carga", "Journeys, accessibility, security, load")],
      [t("Diseño de componentes", "Component design"), t("Contratos de almacenamiento y avisos", "Storage and reminder contracts"), t("Pruebas de contrato", "Contract tests"), t("El mismo conjunto para cada adaptador", "The same set for each adapter")],
      [t("Reglas", "Rules"), t("Horarios, estados, adherencia", "Schedules, states, adherence"), t("Pruebas unitarias y mutación", "Unit tests and mutation"), t("Límites, propiedades, defectos inyectados", "Limits, properties, injected defects")]];
    return `<div class="col" style="width:1080px;gap:12px">${rows.map(([a, b, c, e], i) => `<div class="row" style="padding:0 ${i * 56}px;align-items:center">${box(a, b)}<div class="arrow"><svg viewBox="0 0 26 26"><path d="M2 13h22M8 7l-6 6 6 6M18 7l6 6-6 6" fill="none" stroke="#45606E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>${box(c, e, "coral")}</div>`).join("")}<div class="row" style="padding:0 330px">${box(t("Código", "Code"), "", "dark", "text-align:center")}</div></div>`;
  },

  /** Dónde corre cada parte y qué viaja. */
  despliegue: (t) => `<div class="row" style="width:1120px;align-items:center">
    <div class="box" style="flex:1.5"><b>${t("Dispositivo de la persona", "Device of the person")}</b><small>${t("Aplicación de Android o web instalable. Aquí viven las medicinas, las dosis, las fotos y la estimación", "Android app or installable web. Medicines, doses, photos and the estimate live here")}</small><div class="row" style="margin-top:12px;gap:10px">${box("SQLite", t("teléfono", "phone"), "line")}${box("localStorage", t("navegador", "browser"), "line")}</div></div>
    <div style="flex:0 0 190px;text-align:center"><small>${t("Solo al tocar «Buscar ahora»: el nombre de una medicina", "Only on tapping “Search now”: the name of one medicine")}</small><div style="display:flex;justify-content:center">${A}</div></div>
    <div class="col" style="flex:1.1">${box("Vercel", t("Página estática con política de seguridad y una función que no guarda nada", "Static page with a security policy and one function that keeps nothing"), "dark")}</div>${A}
    <div class="col" style="flex:.9">${box("RxNav", t("Nombres oficiales", "Official names"), "line")}${box("DailyMed", t("Etiquetas y fotos", "Labels and photos"), "line")}</div></div>`,

  /** Tablas principales. */
  datos: (t) => {
    const table = (name, fields, kind = "") => `<div class="box ${kind}" style="padding:0;overflow:hidden;border:2px solid #9FBDBB;background:#fff;flex:none;width:250px"><div style="background:#00766F;color:#fff;padding:8px 14px"><b>${name}</b></div><div style="padding:10px 14px">${fields.map((f) => `<small style="margin:2px 0">${f}</small>`).join("")}</div></div>`;
    const link = (a) => `<div class="mid" style="text-align:center;flex:0 0 84px"><small>${a}</small><svg width="84" height="10"><path d="M0 5h84" stroke="#45606E" stroke-width="2.4"/></svg></div>`;
    return `<div class="col" style="width:1010px"><div class="row" style="align-items:flex-start">${table(t("Medicina", "Medicine"), t(["Nombre y cantidad", "Horas o intervalo", "Días, comida, fin", "Color, forma, foto", "Unidades en casa"], ["Name and amount", "Hours or interval", "Days, food, end", "Colour, shape, photo", "Units at home"]))}${link("1 : N")}${table(t("Dosis", "Dose"), t(["Hora programada", "Estado: pendiente, tomada, omitida", "Hora en que se registró", "Veces pospuesta"], ["Scheduled hour", "State: pending, taken, skipped", "Hour when it was logged", "Times snoozed"]))}<div style="flex:1"></div>${table(t("Diario", "Journal"), t(["Presión, glucosa, peso", "Cómo se siente", "Citas y preguntas", "Recordatorios propios"], ["Pressure, glucose, weight", "How the person feels", "Visits and questions", "Own reminders"]))}</div>
    <div class="box center" style="flex:none"><small>${t("«Perdida» no se guarda: se calcula 60 minutos después de la hora. Así, cambiar la regla nunca corrompe el historial", "“Missed” is not stored: it is calculated 60 minutes after the hour. Changing the rule never corrupts the history")}</small></div></div>`;
  },

  /** Actores y lo que pueden hacer. */
  "casos-de-uso": (t) => {
    const oval = (x) => `<div style="border:2px solid #00766F;border-radius:40px;padding:9px 18px;background:#fff;text-align:center">${x}</div>`;
    const actor = (name) => `<div class="mid" style="width:150px;text-align:center"><svg width="58" height="84" viewBox="0 0 58 84"><circle cx="29" cy="14" r="11" fill="#FFE9E4" stroke="#12304A" stroke-width="2.6"/><path d="M29 25v30M8 37h42M29 55L12 80M29 55l17 25" fill="none" stroke="#12304A" stroke-width="2.6" stroke-linecap="round"/></svg><b style="display:block">${name}</b></div>`;
    const lines = (count) => `<svg class="mid" width="60" height="330" viewBox="0 0 60 330">${Array.from({ length: count }, (_, i) => `<path d="M0 165L60 ${30 + (i * 270) / (count - 1)}" stroke="#9FBDBB" stroke-width="2"/>`).join("")}</svg>`;
    const left = t(["Registrar una medicina", "Hablar con Medi", "Marcar o deshacer una dosis", "Reconocer una pastilla", "Anotar presión, glucosa o peso", "Llenar el pastillero", "Guardar, recuperar o borrar sus datos"], ["Register a medicine", "Talk to Medi", "Log or undo a dose", "Recognise a pill", "Note pressure, glucose or weight", "Fill the pillbox", "Save, restore or erase the data"]);
    const right = t(["Ver el día compartido", "Ver la ficha de emergencia", "Recibir el reporte de adherencia"], ["See the shared day", "See the emergency card", "Receive the adherence report"]);
    return `<div class="row" style="width:1120px;gap:6px">${actor(t("Persona", "Person"))}${lines(7)}<div class="box" style="flex:1;display:flex;gap:26px;align-items:center"><div class="col" style="flex:1;gap:9px">${left.map(oval).join("")}</div><div class="col" style="flex:1;gap:26px">${right.map(oval).join("")}</div></div>${lines(3).replace("<svg", '<svg style="transform:scaleX(-1)"').replace(/M0 165L60 (\d+)/g, (_, y) => `M0 165L60 ${Math.round(165 + (y - 165) * 0.55)}`)}${actor(t("Familiar o médico", "Relative or doctor"))}</div>`;
  },

  /** Ciclo de mejora. */
  pdca: (t) => `<div class="row" style="width:1120px">${[[t("Planear", "Plan"), t("Meta con número, fórmula y fuente", "Target with a number, formula and source")], [t("Hacer", "Do"), t("Cambiar el producto con su prueba", "Change the product with its test")], [t("Verificar", "Check"), t("Puerta completa y fallos sembrados", "Complete gate and seeded faults")], [t("Actuar", "Act"), t("Corregir la causa y, si hace falta, la propia puerta", "Fix the cause and, if needed, the gate itself")]].map(([a, b], i) => box(`${i + 1}. ${a}`, b, i === 3 ? "coral" : "")).join(A)}</div>`,
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
for (const lang of ["es", "en"]) {
  for (const [name, draw] of Object.entries(DIAGRAMS)) {
    await page.setContent(`<style>${CSS}</style><div id="d">${draw((es, en) => (lang === "es" ? es : en))}</div>`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#d").screenshot({ path: path.join(OUT, `${lang}-${name}.png`) });
  }
}
await browser.close();
console.log(Object.keys(DIAGRAMS).length * 2, "diagramas");
