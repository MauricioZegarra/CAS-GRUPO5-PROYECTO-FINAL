// Records the help video (public/media/how-es.mp4, how-en.mp4) from the real app and the GIF of the README (docs/img/demo.gif).
// The clock is simulated, so each frame is exact and the video can be repeated after a change of design.
// Usage: npm run build:web && npm run video. Needs ffmpeg in the PATH.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = 4190, FPS = 15, SIDE = 960;
const PHONE = { width: 390, height: 800 };
const TEXT = {
  es: { locale: "es-PE", name: "Losartán 50 mg", say: "Mi presión fue 130 con 85", steps: [
    ["1", "Agrega tu medicina", "Una pregunta por pantalla. Lo más común ya viene elegido."],
    ["2", "Toca cuando la tomes", "Un solo botón grande. Si te equivocas, se deshace."],
    ["3", "O díselo a Medi", "Habla o escribe. Medi repite lo que entendió y espera tu sí."],
    ["4", "Mira cómo vas", "Tu progreso, listo para mostrárselo a tu médico."]] },
  en: { locale: "en-US", name: "Losartan 50 mg", say: "My blood pressure was 130 over 85", steps: [
    ["1", "Add your medicine", "One question per screen. The usual answer is already chosen."],
    ["2", "Tap when you take it", "One large button. A wrong tap can be undone."],
    ["3", "Or just tell Medi", "Speak or type. Medi repeats what it understood and waits for your yes."],
    ["4", "See how you are doing", "Your progress, ready to show to your doctor."]] },
};
const ffmpeg = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
const font = (file) => fs.readFileSync(path.join(ROOT, "assets/fonts", file)).toString("base64");

const server = spawn(process.execPath, [path.join(ROOT, "scripts/serve-dist.mjs")], { env: { ...process.env, PORT: String(PORT) } });
await new Promise((ready, fail) => { server.stdout.once("data", ready); server.once("exit", () => fail(new Error("the server did not start"))); });
const browser = await chromium.launch();
try {
  for (const lang of ["es", "en"]) await record(lang);
  fs.mkdirSync(path.join(ROOT, "docs/img"), { recursive: true });
  ffmpeg("-i", path.join(ROOT, "public/media/how-es.mp4"), "-vf", "fps=8,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", path.join(ROOT, "docs/img/demo.gif"));
} finally {
  await browser.close();
  server.kill();
}

async function record(lang) {
  const text = TEXT[lang];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "medifacil-video-"));
  const context = await browser.newContext({ viewport: PHONE, deviceScaleFactor: 1.25, locale: text.locale, timezoneId: "America/Lima", serviceWorkers: "block" });
  // Without a window the browser always answers that notifications are blocked: the video shows the usual case
  await context.addInitScript(() => Object.defineProperty(Notification, "permission", { get: () => "granted" }));
  const page = await context.newPage();
  await page.clock.install({ time: new Date("2026-11-16T07:58:00-05:00") });
  await page.goto(`http://localhost:${PORT}/`);
  const at = (id) => page.getByTestId(id);
  const scenes = [0, 0, 0, 0];
  let scene = 0, frame = 0;
  const shoot = async (seconds) => {
    for (let i = 0; i < Math.round(seconds * FPS); i++) {
      await page.clock.runFor(Math.round(1000 / FPS));
      await page.screenshot({ path: path.join(dir, `app-${String(frame++).padStart(4, "0")}.jpg`), type: "jpeg", quality: 92 });
      scenes[scene]++;
    }
  };
  /** Shows where the finger goes, waits and taps. */
  const tap = async (id, wait = 0.5) => {
    const target = at(id);
    await target.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await shoot(0.2);
    const box = await target.boundingBox();
    await page.evaluate(([x, y]) => {
      const dot = document.createElement("div");
      dot.id = "finger";
      dot.setAttribute("style", `position:fixed;z-index:99;left:${x - 26}px;top:${y - 26}px;width:52px;height:52px;border-radius:50%;background:rgba(18,48,74,.28);border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none`);
      document.body.append(dot);
    }, [box.x + box.width / 2, box.y + box.height / 2]);
    await shoot(wait);
    await target.click();
    await page.evaluate(() => document.getElementById("finger")?.remove());
  };
  /** Moves the page slowly, as a finger would. */
  const scroll = async (pixels, seconds) => {
    const steps = Math.round(seconds * FPS);
    for (let i = 0; i < steps; i++) {
      await page.evaluate((y) => [...document.querySelectorAll("div")].find((d) => d.scrollHeight > d.clientHeight + 40 && getComputedStyle(d).overflowY === "auto")?.scrollBy(0, y), pixels / steps);
      await shoot(1 / FPS);
    }
  };

  const write = async (id, words) => {
    await at(id).click();
    for (const letter of words) { await page.keyboard.type(letter); await shoot(0.08); }
  };

  await at("intro").waitFor();
  await shoot(1.2);
  await tap("intro-add", 0.6);
  await shoot(0.5);
  await write("field-name", text.name);
  await shoot(0.3);
  for (let i = 0; i < 5; i++) { await tap("next", 0.4); await shoot(i === 4 ? 1.4 : 0.7); }
  await tap("save", 0.6);
  scene = 1;
  await shoot(1.8);
  await tap("take", 0.9);
  await shoot(3);
  scene = 2;
  await tap("nav-medi", 0.5);
  await shoot(0.8);
  await write("medi-text", text.say);
  await tap("medi-send", 0.4);
  await shoot(2.2);
  await tap("medi-yes", 0.6);
  await shoot(1.8);
  scene = 3;
  // From here, the sample history: a new medicine has no past to show
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await at("intro-explore").click();
  await at("tab-health").click();
  await shoot(1);
  await tap("open-progress", 0.5);
  await shoot(1.6);
  await scroll(620, 2.4);
  await shoot(1.6);
  await context.close();

  // Background of each step, with the caption
  const card = await browser.newPage({ viewport: { width: SIDE, height: SIDE } });
  const list = [];
  for (const [i, [number, title, line]] of text.steps.entries()) {
    await card.setContent(`<style>
      @font-face{font-family:N;src:url(data:font/ttf;base64,${font("Nunito-ExtraBold.ttf")})}@font-face{font-family:A;src:url(data:font/ttf;base64,${font("AtkinsonHyperlegibleNext-Regular.ttf")})}
      body{margin:0;width:${SIDE}px;height:${SIDE}px;background:linear-gradient(135deg,#005A55,#00807A);color:#fff;position:relative}
      .t{position:absolute;left:52px;top:0;width:390px;height:100%;display:flex;flex-direction:column;justify-content:center;gap:22px}
      b{font:400 34px/74px N;width:74px;text-align:center;border-radius:50%;background:#FF7A66;color:#12304A}h1{font:400 54px/62px N;margin:0}p{font:400 31px/43px A;margin:0;color:#E3F6F4}
      .p{position:absolute;right:46px;top:38px;width:432px;height:884px;border-radius:44px;background:#12304A}
      .d{display:flex;gap:12px;margin-top:14px}.d i{width:14px;height:14px;border-radius:7px;background:#fff;opacity:.35}.d i.on{width:40px;opacity:1}
    </style><div class="t"><b>${number}</b><h1>${title}</h1><p>${line}</p><div class="d">${text.steps.map((_, n) => `<i class="${n === i ? "on" : ""}"></i>`).join("")}</div></div><div class="p"></div>`);
    await card.evaluate(() => document.fonts.ready);
    await card.screenshot({ path: path.join(dir, `card-${i}.png`) });
    list.push(`file 'card-${i}.png'\nduration ${(scenes[i] / FPS).toFixed(4)}`);
  }
  await card.close();
  fs.writeFileSync(path.join(dir, "cards.txt"), `${list.join("\n")}\nfile 'card-3.png'\n`);
  const out = path.join(ROOT, `public/media/how-${lang}`);
  const wide = 412, high = Math.round((wide * PHONE.height) / PHONE.width / 2) * 2;
  ffmpeg("-f", "concat", "-safe", "0", "-i", path.join(dir, "cards.txt"), "-framerate", String(FPS), "-i", path.join(dir, "app-%04d.jpg"),
    "-filter_complex", `[0:v]fps=${FPS},format=yuv420p[b];[1:v]scale=${wide}:${high}:flags=lanczos[a];[b][a]overlay=${SIDE - 46 - 432 + 10}:${38 + Math.round((884 - high) / 2)}:shortest=1,format=yuv420p`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-movflags", "+faststart", "-an", `${out}.mp4`);
  ffmpeg("-ss", "2", "-i", `${out}.mp4`, "-frames:v", "1", "-q:v", "4", `${out}.jpg`);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`how-${lang}.mp4: ${(frame / FPS).toFixed(1)} s, ${Math.round(fs.statSync(`${out}.mp4`).size / 1024)} KB`);
}
