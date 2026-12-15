// Demo data: realistic medicines with a few days of history, used to fill the database for demos.
import type { Lang } from "../i18n/texts.ts";
import { localizeUnit } from "../i18n/texts.ts";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { buildSchedule, DAY_MS } from "../domain/scheduler.ts";
import { DEFAULT_GRACE_MIN } from "../domain/tracking.ts";

interface Sample {
  med: Omit<Medication, "id">;
  startedDaysAgo: number;
}

export const SAMPLE_MEDICINES: Sample[] = [
  { med: { name: "Amoxicillin 500 mg", doseAmount: 1, doseUnit: "capsule", firstDoseTime: "08:00", everyHours: 8, durationDays: 7 }, startedDaysAgo: 2 },
  { med: { name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "07:00", everyHours: 24, durationDays: 30 }, startedDaysAgo: 6 },
  { med: { name: "Metformin 850 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "09:00", everyHours: 12, durationDays: 30 }, startedDaysAgo: 5 },
  { med: { name: "Ibuprofen 400 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "13:00", everyHours: 8, durationDays: 3 }, startedDaysAgo: 1 },
  { med: { name: "Vitamin D3", doseAmount: 1, doseUnit: "capsule", firstDoseTime: "20:00", everyHours: 24, durationDays: 60 }, startedDaysAgo: 3 },
  { med: { name: "Paracetamol syrup", doseAmount: 5, doseUnit: "ml", firstDoseTime: "10:00", everyHours: 6, durationDays: 2 }, startedDaysAgo: 0 },
];

/** Spanish names of SAMPLE_MEDICINES, in the same order. */
const SAMPLE_NAMES_ES = [
  "Amoxicilina 500 mg", "Losartán 50 mg", "Metformina 850 mg", "Ibuprofeno 400 mg", "Vitamina D3", "Paracetamol jarabe",
];

/**
 * Medicines as shown on screen: common units and sample names follow the language.
 * Names typed by the user are never changed.
 */
export function localizeMedications(meds: Medication[], lang: Lang): Medication[] {
  return meds.map((m) => {
    const sample = /^sample-(\d+)-/.exec(m.id);
    const name = sample && lang === "es" ? SAMPLE_NAMES_ES[Number(sample[1])] : m.name;
    return { ...m, name, doseUnit: localizeUnit(m.doseUnit, lang) };
  });
}

/**
 * Builds the sample medicines and their doses. Past doses get a fixed history pattern:
 * most are taken, about 1 in 7 is skipped and about 1 in 9 is left unlogged (shown as missed).
 * Medicines whose name is in `existingNames` are left out, so loading twice adds no copies.
 */
export function buildSampleData(now: Date, existingNames: string[] = []): { medications: Medication[]; doses: Dose[] } {
  const taken = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const medications: Medication[] = [];
  const doses: Dose[] = [];
  const stamp = now.getTime().toString(36);

  SAMPLE_MEDICINES.forEach((s, mi) => {
    if (taken.has(s.med.name.toLowerCase())) return;
    const med: Medication = { ...s.med, id: `sample-${mi}-${stamp}` };
    const start = new Date(now.getTime() - s.startedDaysAgo * DAY_MS);
    const schedule = buildSchedule(med, start).map((d, i): Dose => {
      const overdue = now.getTime() > d.time.getTime() + DEFAULT_GRACE_MIN * 60_000;
      if (!overdue) return d;
      if (i % 9 === 5) return d; // left unlogged -> missed
      return { ...d, status: i % 7 === 3 ? "skipped" : "taken" };
    });
    medications.push(med);
    doses.push(...schedule);
  });
  return { medications, doses };
}
