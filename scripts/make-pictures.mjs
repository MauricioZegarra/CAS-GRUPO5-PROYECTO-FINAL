// Takes the pictures of the documents from the real app, in both languages: docs/img/capturas/es-hoy.png ...
// and the group picture of the README, docs/img/pantallas.png. Same hour and same data, so they can be repeated.
// Usage: npm run build:web && npm run pictures
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "docs/img/capturas"), PORT = 4191;
const SAY = {
  es: { locale: "es-PE", plan: "Recuérdame tomar amoxicilina 500 mg cada 8 horas por 7 días", name: "Rosa Quispe", allergies: "Penicilina", contact: "Ana" },
  en: { locale: "en-US", plan: "Remind me to take amoxicillin 500 mg every 8 hours for 7 days", name: "Rosa Quispe", allergies: "Penicillin", contact: "Ana" },
};
fs.mkdirSync(OUT, { recursive: true });
const server = spawn(process.execPath, [path.join(ROOT, "scripts/serve-dist.mjs")], { env: { ...process.env, PORT: String(PORT) } });
await new Promise((ready, fail) => { server.stdout.once("data", ready); server.once("exit", () => fail(new Error("the server did not start"))); });
const browser = await chromium.launch();
try {
  for (const lang of ["es", "en"]) await take(lang);
  await group();
} finally {
  await browser.close();
  server.kill();
}

async function take(lang) {
  const say = SAY[lang];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: say.locale, timezoneId: "America/Lima", serviceWorkers: "block", reducedMotion: "reduce" });
  // Without a window the browser always answers that notifications are blocked: the pictures show the usual case
  await context.addInitScript(() => Object.defineProperty(Notification, "permission", { get: () => "granted" }));
  const page = await context.newPage();
  // The notice of the examples is hidden: with medicines of one's own it does not exist. The documents say that the data is an example
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "[data-testid=sample-banner]{display:none!important}" }))));
  await page.clock.install({ time: new Date("2026-12-15T12:35:00-05:00") });
  const at = (id) => page.getByTestId(id).first();
  const tap = (...ids) => ids.reduce((before, id) => before.then(() => at(id).click()), Promise.resolve());
  const shot = async (name) => {
    await page.waitForTimeout(400);
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => undefined))));
    await page.screenshot({ path: path.join(OUT, `${lang}-${name}.png`) });
  };
  const down = async (pixels) => { await page.waitForTimeout(300); await page.mouse.move(195, 420); await page.mouse.wheel(0, pixels); await page.waitForTimeout(300); };

  await page.goto(`http://localhost:${PORT}/`);
  await at("intro").waitFor();
  await shot("inicio");
  await tap("intro-explore");
  await at("next-time").waitFor();
  await shot("hoy");
  await tap("tab-medicines"); await shot("medicinas");
  await page.locator('[data-testid^="med-"]').first().click(); await shot("medicina");
  await tap("tab-medicines", "open-together"); await shot("juntas");
  await tap("tab-health"); await shot("salud");
  await tap("open-pressure"); await shot("presion");
  await tap("back", "open-progress"); await shot("progreso"); await down(560); await shot("calendario");
  await tap("tab-more"); await shot("mas");
  await tap("open-report"); await shot("reporte");
  await tap("tab-more", "open-finder"); await at("field-code").fill("E46"); await at("match").waitFor(); await down(330); await shot("pastillas");
  await tap("tab-more", "open-card");
  for (const [key, value] of [["name", say.name], ["allergies", say.allergies], ["contact", say.contact], ["phone", "999 888 777"]]) await at(`card-${key}`).fill(value);
  await tap("save-card"); await shot("ficha");
  await tap("tab-more", "open-family", "family-qr"); await shot("familia");
  await tap("tab-more", "open-box", "box-start"); await shot("pastillero");
  await tap("nav-medi"); await shot("medi");
  await at("medi-text").fill(say.plan); await tap("medi-send"); await at("medi-yes").waitFor(); await shot("medi-respuesta");
  await tap("tab-medicines", "add-medicine"); await at("field-name").fill(lang === "es" ? "Enalapril 10 mg" : "Lisinopril 10 mg"); await shot("paso-1");
  await tap("next"); await shot("paso-2");
  await tap("next", "next"); await shot("paso-4");
  await tap("next", "next"); await shot("paso-6");
  await tap("tab-more", "open-look", "theme-dark", "tab-today"); await shot("noche");
  await tap("tab-more", "open-look", "theme-light", "large-text", "tab-today"); await shot("grande");
  await context.close();
}

/** Seven phones side by side over the colours of the app. */
async function group() {
  const page = await browser.newPage({ viewport: { width: 1800, height: 860 } });
  const names = ["inicio", "hoy", "medi-respuesta", "pastillas", "progreso", "noche"];
  const img = (name) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(OUT, `es-${name}.png`)).toString("base64")}">`;
  await page.setContent(`<style>body{margin:0;width:1800px;height:860px;background:linear-gradient(120deg,#005A55,#00807A);display:flex;justify-content:center;align-items:center;gap:26px}
    img{width:258px;border-radius:30px;border:7px solid #12304A;box-shadow:0 18px 40px rgba(0,30,40,.35)}img:nth-child(even){margin-top:70px}img:nth-child(odd){margin-top:-70px}</style>${names.map(img).join("")}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(ROOT, "docs/img/pantallas.png") });
}
