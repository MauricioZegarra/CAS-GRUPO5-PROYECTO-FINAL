// Serves the production web build (dist/) with the same security headers as the real deployment: both read vercel.json,
// so the E2E tests check the headers that users get. Local by default; the container sets HOST=0.0.0.0.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import { medicineHandler } from "../server/medicine.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "dist");
const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? "127.0.0.1";
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".png": "image/png", ".ttf": "font/ttf", ".gz": "application/gzip",
  ".wav": "audio/wav", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".webp": "image/webp",
};
const COMPRESSED = new Set([".html", ".js", ".css", ".json", ".webmanifest", ".ttf"]);
const config = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "..", "vercel.json"), "utf8"));
const rules = config.headers.map((r) => ({ test: new RegExp(`^${r.source}$`), headers: Object.fromEntries(r.headers.map((h) => [h.key, h.value])) }));

const compressed = new Map();
function gzip(file) {
  if (!compressed.has(file)) compressed.set(file, zlib.gzipSync(fs.readFileSync(file)));
  return compressed.get(file);
}

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch { res.writeHead(400).end(); return; }
  if (url === "/api/medicine") { void medicineHandler(req, res); return; }
  let file = path.join(ROOT, url);
  const inside = file === ROOT || file.startsWith(ROOT + path.sep);
  if (inside && fs.existsSync(path.join(file, "index.html"))) file = path.join(file, "index.html");
  const found = inside && fs.existsSync(file) && fs.statSync(file).isFile();
  if (!found) {
    // A missing file is an error; any other address opens the app
    if (path.extname(url)) { res.writeHead(404).end(); return; }
    file = path.join(ROOT, "index.html");
  }
  const type = path.extname(file);
  const headers = { "Content-Type": TYPES[type] ?? "application/octet-stream" };
  for (const r of rules) if (r.test.test(url)) Object.assign(headers, r.headers);
  const zip = COMPRESSED.has(type) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
  const body = zip ? gzip(file) : fs.readFileSync(file);
  res.writeHead(200, { ...headers, "Content-Length": body.length, Vary: "Accept-Encoding", ...(zip ? { "Content-Encoding": "gzip" } : {}) });
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(PORT, HOST, () => console.log(`MediFácil on http://localhost:${PORT}`));
