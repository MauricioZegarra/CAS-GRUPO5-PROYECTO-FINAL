// Weekly pillbox: what goes in each compartment and how much is needed (RF-33)
import type { Medication } from "./medication.ts";
import type { Dose } from "./scheduler.ts";
import type { DayPart } from "./tracking.ts";
import { partOfDay } from "./tracking.ts";

export interface BoxItem { med: Medication; units: number }
export interface Compartment { day: Date; part: DayPart; items: BoxItem[] }
export interface BoxNeed { med: Medication; units: number; /** Units that are missing at home; null when the stock is not tracked. */ missing: number | null }
export interface WeekBox { compartments: Compartment[]; needs: BoxNeed[] }

/** Only what fits in a box: a syrup, drops or an inhaler stays in its bottle. */
const FITS = /^(tabletas?|tablets?|c[aá]psulas?|capsules?|pastillas?|pills?|comprimidos?)$/i;
export const fitsInBox = (med: Medication): boolean => FITS.test(med.doseUnit.trim());

/** Pending doses of the next days, by day and part of the day. Empty compartments are left out. */
export function weekBox(meds: Medication[], doses: Dose[], now: Date, days = 7): WeekBox {
  const byId = new Map(meds.filter(fitsInBox).map((m) => [m.id, m]));
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const boxes = new Map<string, Compartment>();
  const pending = doses.filter((d) => d.status === "pending" && byId.has(d.medicationId) && d.time >= start && d.time < end && d.time.getTime() >= now.getTime() - 3_600_000);
  for (const d of pending.sort((a, b) => a.time.getTime() - b.time.getTime())) {
    const part = partOfDay(d.time), day = new Date(d.time.getFullYear(), d.time.getMonth(), d.time.getDate());
    const key = `${day.getTime()}-${part}-${d.time.getHours() < 5}`;
    const box = boxes.get(key) ?? { day, part, items: [] };
    const med = byId.get(d.medicationId)!, item = box.items.find((i) => i.med.id === med.id);
    if (item) item.units += med.doseAmount; else box.items.push({ med, units: med.doseAmount });
    boxes.set(key, box);
  }
  const compartments = [...boxes.values()];
  const needs = [...byId.values()].flatMap((med): BoxNeed[] => {
    const units = compartments.flatMap((c) => c.items).filter((i) => i.med.id === med.id).reduce((s, i) => s + i.units, 0);
    return units === 0 ? [] : [{ med, units, missing: med.stock === undefined ? null : Math.max(0, units - med.stock) }];
  });
  return { compartments, needs };
}
