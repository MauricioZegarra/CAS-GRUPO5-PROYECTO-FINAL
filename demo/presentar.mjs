// Abre MediFácil dentro de un marco de celular, en una ventana sin barra de direcciones.
// Solo para exponer: sirve la compilación web (dist/) y no modifica la app.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const PROYECTO = path.resolve(import.meta.dirname, "..");
const DIST = path.join(PROYECTO, "dist");
const MARCO = path.join(import.meta.dirname, "presentacion.html");
const PUERTO = 4180;
const URL_MARCO = `http://localhost:${PUERTO}/celular`;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".ico": "image/x-icon", ".png": "image/png", ".ttf": "font/ttf" };

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.log("Preparando la app por primera vez (puede tardar un minuto)...");
  const r = spawnSync("npm run build:web", { cwd: PROYECTO, stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(1);
}

function navegador() {
  const bases = [process.env["ProgramFiles"], process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA].filter(Boolean);
  const rutas = ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"];
  return rutas.flatMap((r) => bases.map((b) => path.join(b, r))).find((r) => fs.existsSync(r));
}

const servidor = http.createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let archivo = ruta === "/celular" ? MARCO : path.join(DIST, ruta);
  const permitido = archivo === MARCO || archivo.startsWith(DIST + path.sep);
  if (!permitido || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) archivo = path.join(DIST, "index.html");
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(archivo)] ?? "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(archivo).pipe(res);
});

servidor.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? "La presentación ya está abierta. Cierra esa ventana y vuelve a intentar." : e.message);
  process.exit(1);
});

servidor.listen(PUERTO, "localhost", () => {
  const exe = navegador();
  if (!exe) {
    console.log(`No se encontró Chrome ni Edge. Abre esta dirección en tu navegador: ${URL_MARCO}`);
    return;
  }
  // Perfil propio: la ventana sale limpia, y los medicamentos registrados se conservan entre usos.
  const perfil = path.join(process.env.LOCALAPPDATA ?? os.homedir(), "MediFacilDemo");
  const ventana = spawn(exe, [
    `--app=${URL_MARCO}`, `--user-data-dir=${perfil}`, "--window-size=1280,800",
    "--no-first-run", "--no-default-browser-check", "--disable-features=Translate",
  ], { stdio: "ignore" });
  console.log("MediFácil abierto. En Google Meet: Presentar ahora > Una ventana > MediFácil.");
  console.log("Para terminar, cierra la ventana del celular.");
  ventana.on("exit", () => process.exit(0));
});
