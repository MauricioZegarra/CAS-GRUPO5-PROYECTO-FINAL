// Do the reminders ring on time on Android? Moves the clock of an emulator to some seconds before each programmed reminder
// and compares the moment of the notification with the hour of the dose, in five conditions of the phone.
// Usage: install the app, add a medicine every hour, allow notifications and exact alarms, and run
//        node scripts/android-reminders.mjs [--each=4] [--only=reiniciar] [--out=quality/resultados/avisos-android.json]
// The clock can only be moved in an emulator. With a real phone, follow the protocol of docs/calidad/05-plan-de-pruebas.md.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const APP = "pe.edu.unsa.medifacil", LEAD_MS = 15_000, WAIT_MS = 60_000;
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const EACH = Number(arg("each", 4)), OUT = arg("out", "quality/resultados/avisos-android.json");
const ADB = process.env.ANDROID_HOME ? path.join(process.env.ANDROID_HOME, "platform-tools/adb") : "adb";
const adb = (...args) => execFileSync(ADB, args, { encoding: "utf8", maxBuffer: 1 << 27 }).trim();
const shell = (command) => adb("shell", command);
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

const now = () => Number(shell("date +%s%3N"));
const open = () => shell(`am start -n ${APP}/.MainActivity`);
const home = () => shell("input keyevent 3");
const screenOff = () => shell("input keyevent 223");
const unplug = () => shell("dumpsys battery unplug");

/** Every reminder of the app that waits in the system, from the first one. */
function programmed() {
  const text = shell("dumpsys alarm");
  const times = [...text.matchAll(/Alarm\{\S+ type \d origWhen (\d+) [^}]*\}/g)].filter((m) => m[0].includes(APP)).map((m) => Number(m[1]));
  return [...new Set(times)].sort((a, b) => a - b);
}

/** Moment when the notification of one dose was shown, or null. The tag of the notification is the hour of the dose. */
function shown(dose) {
  const text = shell("dumpsys notification --noredact");
  const at = text.indexOf(`tag=dose-${dose} `);
  return at < 0 ? null : Number(/when=(\d{13})/.exec(text.slice(at))?.[1] ?? NaN);
}

const started = () => { try { return shell("cat /proc/sys/kernel/random/boot_id"); } catch { return ""; } };

/** Restarts the phone and waits until the app, without being opened, has programmed its reminders again. */
async function restart() {
  const before = started();
  adb("reboot");
  const limit = Date.now() + 4 * WAIT_MS;
  while ([before, ""].includes(started()) || shell("getprop sys.boot_completed") !== "1" || programmed().length === 0) {
    if (Date.now() > limit) throw new Error("After the restart there is no reminder programmed");
    await sleep(3000);
  }
}

const CONDITIONS = [
  { name: "App abierta", prepare: open },
  { name: "App cerrada y pantalla apagada", prepare: () => { home(); shell(`am kill ${APP}`); screenOff(); } },
  { name: "Reposo profundo (Doze)", prepare: () => { home(); screenOff(); unplug(); shell("dumpsys deviceidle force-idle"); } },
  { name: "Ahorro de batería", prepare: () => { home(); unplug(); shell("cmd power set-mode 1"); shell(`am kill ${APP}`); screenOff(); } },
  { name: "Después de reiniciar, sin abrir la app", before: restart, prepare: screenOff },
];
const reset = () => { shell("dumpsys deviceidle unforce"); shell("cmd power set-mode 0"); shell("dumpsys battery reset"); shell("input keyevent 224"); };

shell("settings put global auto_time 0"); // the network would move the clock back
const results = [];
for (const condition of CONDITIONS.filter((c) => c.name.includes(arg("only", "")))) {
  await condition.before?.();
  for (let i = 0; i < EACH; i++) {
    const dose = programmed().find((t) => t > now() + LEAD_MS);
    if (!dose) throw new Error("Not enough reminders programmed: add a medicine every hour");
    shell(`cmd alarm set-time ${dose - LEAD_MS}`);
    condition.prepare();
    let at = null;
    for (const limit = Date.now() + LEAD_MS + WAIT_MS; at === null && Date.now() < limit; await sleep(1000)) at = shown(dose);
    const delay = at === null ? null : at - dose;
    results.push({ condicion: condition.name, programado: new Date(dose).toISOString(), retrasoMs: delay });
    console.log(`${condition.name}: ${delay === null ? "NOT SHOWN" : `${delay} ms`}`);
    reset();
  }
}

const delays = results.map((r) => r.retrasoMs).filter((d) => d !== null).sort((a, b) => a - b);
const onTime = delays.filter((d) => Math.abs(d) < 60_000).length;
const summary = {
  equipo: `${shell("getprop ro.product.model")}, emulador, Android ${shell("getprop ro.build.version.release")}`,
  fecha: new Date().toISOString(), version: /versionName=(\S+)/.exec(shell(`dumpsys package ${APP}`))?.[1],
  total: results.length, aTiempo: onTime, medianaMs: delays[Math.floor(delays.length / 2)] ?? null, maximoMs: delays.at(-1) ?? null,
  nota: "Emulador con el sistema de Google. Los teléfonos de otras marcas agregan sus propios ahorros de batería: falta medirlos.",
  resultados: results,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `${JSON.stringify(summary, null, 2)}\n`);
console.log(`${onTime} of ${results.length} on time; median ${summary.medianaMs} ms, maximum ${summary.maximoMs} ms`);
process.exit(onTime === results.length ? 0 : 1);
