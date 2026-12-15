// A picture of the day for the family, inside a link (RF-34). Everything travels after the "#", a part that browsers never send
// to a server: who receives the link sees the day, and nobody else does. It is a moment, not a live connection.
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { adherenceAt, dosesForDay, viewStatus } from "../domain/tracking.ts";
import type { ViewStatus } from "../domain/tracking.ts";

export interface FamilyDay { name: string; at: Date; week: number | null; doses: { name: string; minute: number; status: ViewStatus }[] }

const VERSION = 1;
const STATUS: ViewStatus[] = ["pending", "taken", "skipped", "missed"];
const MAX_DOSES = 24, MAX_TEXT = 60;
export const FAMILY_HASH = "#familia=";

const toBase64Url = (text: string): string => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (code: string): string => new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function familyDay(name: string, meds: Medication[], doses: Dose[], now: Date): FamilyDay {
  const names = new Map(meds.map((m) => [m.id, m.name]));
  const week = doses.filter((d) => now.getTime() - d.time.getTime() < 7 * 86_400_000);
  return {
    name: name.trim(), at: now, week: adherenceAt(week, now),
    doses: dosesForDay(doses, now).slice(0, MAX_DOSES).map((d) => ({ name: names.get(d.medicationId) ?? "", minute: d.time.getHours() * 60 + d.time.getMinutes(), status: viewStatus(d, now) })),
  };
}

/** Short arrays instead of names of fields, so the code of the picture stays easy to read by a camera. */
export function familyLink(day: FamilyDay, origin: string): string {
  const meds = [...new Set(day.doses.map((d) => d.name))];
  const data = [VERSION, day.name, Math.round(day.at.getTime() / 60_000), day.week, meds, day.doses.map((d) => [meds.indexOf(d.name), d.minute, STATUS.indexOf(d.status)])];
  return `${origin}/${FAMILY_HASH}${toBase64Url(JSON.stringify(data))}`;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.length <= MAX_TEXT;
const isWhole = (v: unknown, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

type Row = [name: number, minute: number, status: number];
type Wire = [version: number, name: string, minutes: number, week: number | null, meds: string[], doses: Row[]];
const isRow = (d: unknown, meds: number): boolean => Array.isArray(d) && isWhole(d[0], meds - 1) && isWhole(d[1], 1439) && isWhole(d[2], STATUS.length - 1);
const hasHeader = ([version, name, minutes, week]: unknown[]): boolean => version === VERSION && isText(name) && isWhole(minutes, 1e9) && (week === null || isWhole(week, 100));
const hasDoses = ([, , , , meds, doses]: unknown[]): boolean =>
  Array.isArray(meds) && meds.every(isText) && Array.isArray(doses) && doses.length <= MAX_DOSES && doses.every((d) => isRow(d, meds.length));
const isWire = (raw: unknown): raw is Wire => Array.isArray(raw) && raw.length === 6 && hasHeader(raw) && hasDoses(raw);

/** Reads the part after the "#". Null when it is not a day of a family: the app then opens as always. */
export function readFamilyLink(hash: string): FamilyDay | null {
  if (!hash.startsWith(FAMILY_HASH) || hash.length > 6000) return null;
  let raw: unknown;
  try { raw = JSON.parse(fromBase64Url(hash.slice(FAMILY_HASH.length))); } catch { return null; }
  if (!isWire(raw)) return null;
  const [, name, minutes, week, meds, doses] = raw;
  return { name, at: new Date(minutes * 60_000), week, doses: doses.map(([m, minute, status]) => ({ name: meds[m], minute, status: STATUS[status] })) };
}
