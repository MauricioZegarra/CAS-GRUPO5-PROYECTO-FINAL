// Dos imágenes para el informe y las diapositivas: el menú de pruebas, con su texto real, y el tablero de calidad.
// Uso: node entregables/fuentes/pantallas.mjs   (en Windows, después de npm run quality:docs)
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const texto = execFileSync("cmd.exe", ["/c", path.join(raiz, "MediFacil.bat"), "menu"], { encoding: "utf8", cwd: raiz }).replace(/^\s*\n/, "").trimEnd();
const html = texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").split(/\r?\n/).map((l) =>
  /^ {2}\S/.test(l) ? `<b>${l}</b>` : l.replace(/^( +\d+ {2})(.*?)( {2,}.*)?$/, (_, n, t, r = "") => `<i>${n}</i>${t}<u>${r}</u>`)).join("\n");

const navegador = await chromium.launch();
const menu = await navegador.newPage({ viewport: { width: 980, height: 400 }, deviceScaleFactor: 2 });
await menu.setContent(`<style>body{margin:0;background:#0c2233;color:#f4f8fa;padding:26px 30px;width:max-content}pre{margin:0;font:15px/1.5 Consolas,monospace}b{color:#7be0d2}i{color:#ffd27a;font-style:normal}u{color:#a9c3d1;text-decoration:none}</style><pre>${html}</pre>`);
await menu.locator("body").screenshot({ path: path.join(raiz, "entregables/fuentes/figuras/menu.png") });
const tablero = await navegador.newPage({ viewport: { width: 1240, height: 860 }, deviceScaleFactor: 1.6 });
await tablero.goto(pathToFileURL(path.join(raiz, "public/calidad/index.html")).href, { waitUntil: "load" });
await tablero.screenshot({ path: path.join(raiz, "docs/img/capturas/tablero.png") });
await navegador.close();
console.log("figuras/menu.png y docs/img/capturas/tablero.png");
