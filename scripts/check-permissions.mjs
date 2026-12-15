// The final Android package may only ask for what the app explains to the person. A dependency can add a permission without notice.
// Usage: node scripts/check-permissions.mjs <output of "aapt2 dump badging">
import fs from "node:fs";

const text = fs.readFileSync(process.argv[2], "utf8");
/** Permission and the reason that is written in docs/publicacion-android.md. */
const ALLOWED = new Set([
  "INTERNET", "ACCESS_NETWORK_STATE", "ACCESS_WIFI_STATE", "VIBRATE", "WAKE_LOCK", "RECEIVE_BOOT_COMPLETED", "POST_NOTIFICATIONS",
  "SCHEDULE_EXACT_ALARM", "RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS", "CAMERA", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE",
]);
const asked = [...text.matchAll(/uses-permission[^:]*: name='([^']+)'/g)].map((m) => m[1]);
// Counters of notifications of each phone brand, and the private ones of the package itself
const extra = asked.filter((p) => p.startsWith("android.permission.") ? !ALLOWED.has(p.slice(19)) : !/launcher|badge|DYNAMIC_RECEIVER|c2dm|settings/i.test(p));
const target = Number(/targetSdkVersion:'(\d+)'/.exec(text)?.[1]);
const missing = ["POST_NOTIFICATIONS", "SCHEDULE_EXACT_ALARM", "RECORD_AUDIO"].filter((p) => !asked.includes(`android.permission.${p}`));
console.log(`${asked.length} permissions, target version ${target}`);
if (extra.length > 0) console.log(`Not expected: ${extra.join(", ")}`);
if (missing.length > 0) console.log(`Missing: ${missing.join(", ")}`);
process.exit(extra.length === 0 && missing.length === 0 && target >= 36 ? 0 : 1);
