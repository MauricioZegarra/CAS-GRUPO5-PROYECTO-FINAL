// Graba tramos de la aplicación real para el video, cuadro por cuadro y con el reloj simulado.
// El micrófono se reemplaza por uno que "oye" siempre la misma frase; la aplicación que responde es la verdadera.
// Uso: npm run build:web && node entregables/video/fuentes/grabar.mjs
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const AQUI = import.meta.dirname, RAIZ = path.resolve(AQUI, "../../.."), PORT = 4193, FPS = 30;
const DI = {
  es: { locale: "es-PE", frase: "Recuérdame tomar amoxicilina 500 cada 8 horas por 7 días" },
  en: { locale: "en-US", frase: "Remind me to take amoxicillin 500 every 8 hours for 7 days" },
};
/** Deja que la pantalla se acomode a su nuevo tamaño. */
const toma0 = async (page) => { for (let i = 0; i < 20; i++) await page.clock.runFor(50); };

const servidor = spawn(process.execPath, [path.join(RAIZ, "scripts/serve-dist.mjs")], { env: { ...process.env, PORT: String(PORT) } });
await new Promise((listo, falla) => { servidor.stdout.once("data", listo); servidor.once("exit", () => falla(new Error("el servidor no arrancó"))); });
const navegador = await chromium.launch();
try { for (const L of ["es", "en"]) await grabar(L); } finally { await navegador.close(); servidor.kill(); }

async function grabar(L) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: DI[L].locale, timezoneId: "America/Lima", serviceWorkers: "block" });
  await contexto.addInitScript((frase) => {
    Object.defineProperty(Notification, "permission", { get: () => "granted" });
    const palabras = frase.split(" ");
    class Oido extends EventTarget {
      static available = () => Promise.resolve("available");
      start() {
        palabras.forEach((_, i) => setTimeout(() => this.onresult?.({ results: [Object.assign([{ transcript: palabras.slice(0, i + 1).join(" ") }], { isFinal: i === palabras.length - 1 })] }), 350 + 210 * i));
        setTimeout(() => this.onend?.(), 350 + 210 * palabras.length + 250);
      }
      stop() { /* termina solo */ }
    }
    Object.assign(window, { SpeechRecognition: Oido, webkitSpeechRecognition: undefined });
    document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "[data-testid=sample-banner]{display:none!important}" })));
  }, DI[L].frase);
  const page = await contexto.newPage();
  await page.clock.install({ time: new Date("2026-12-15T12:35:00-05:00") });
  const en = (id) => page.getByTestId(id).first();
  let dir, cuadro;
  const toma = async (segundos) => {
    for (let i = 0; i < Math.round(segundos * FPS); i++) {
      await page.clock.runFor(i % 3 === 0 ? 34 : 33);
      await page.screenshot({ path: path.join(dir, `${String(cuadro++).padStart(4, "0")}.jpg`), type: "jpeg", quality: 93 });
    }
  };
  const tocar = async (id, antes = 0.35) => {
    const caja = await en(id).boundingBox();
    await page.evaluate(([x, y]) => {
      const d = Object.assign(document.createElement("div"), { id: "dedo" });
      d.setAttribute("style", `position:fixed;z-index:99;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;background:rgba(18,48,74,.25);border:3px solid #fff;box-shadow:0 2px 12px rgba(0,0,0,.35);pointer-events:none`);
      document.body.append(d);
    }, [caja.x + caja.width / 2, caja.y + caja.height / 2]);
    await toma(antes);
    await en(id).click();
    await page.evaluate(() => document.getElementById("dedo")?.remove());
  };
  const tramo = async (nombre, accion) => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-tramo-")); cuadro = 0;
    await accion();
    const salida = path.join(AQUI, `assets/${L}-${nombre}.mp4`);
    fs.mkdirSync(path.dirname(salida), { recursive: true });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%04d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-g", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(path.basename(salida), (cuadro / FPS).toFixed(2), "s");
  };

  await page.goto(`http://localhost:${PORT}/`);
  await en("intro").waitFor();
  await en("intro-explore").click();
  await en("next-time").waitFor();
  await page.screenshot({ path: path.join(AQUI, `assets/${L}-telefono.png`) });
  await page.setViewportSize({ width: 1180, height: 780 });
  await toma0(page);
  await page.screenshot({ path: path.join(AQUI, `assets/${L}-web.png`) });
  await page.setViewportSize({ width: 390, height: 844 });
  await toma0(page);
  await tramo("dosis", async () => { await toma(0.8); await tocar("take"); await toma(2.6); });
  await tramo("voz", async () => { await tocar("nav-medi", 0.3); await toma(0.5); await tocar("listen-button"); await toma(4.2); await tocar("medi-yes", 0.8); await toma(1.8); });
  await en("tab-more").click();
  await en("open-finder").click();
  await en("field-code").scrollIntoViewIfNeeded();
  await tramo("pastilla", async () => {
    await toma(0.4);
    await en("field-code").click();
    for (const letra of "E46") { await page.keyboard.type(letra); await toma(0.22); }
    await en("match").waitFor();
    const pasos = 24;
    await page.mouse.move(195, 420);
    for (let i = 0; i < pasos; i++) { await page.mouse.wheel(0, 14); await toma(1 / FPS); }
    await toma(2);
  });
  await contexto.close();
}
