// Demonstration data: realistic medicines with some weeks of history. Never mixed with the medicines of the user.
import type { Lang } from "../i18n/texts.ts";
import { localizeUnit } from "../i18n/texts.ts";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { buildSchedule, DAY_MS, MINUTE_MS } from "../domain/scheduler.ts";
import { viewStatus } from "../domain/tracking.ts";

interface Sample {
  med: Omit<Medication, "id">;
  es: string;
  startedDaysAgo: number;
}

const SAMPLES: Sample[] = [
  { med: { name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 60, stock: 12 }, es: "Losartán 50 mg", startedDaysAgo: 27 },
  { med: { name: "Metformin 850 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 12, durationDays: 60, stock: 9 }, es: "Metformina 850 mg", startedDaysAgo: 27 },
  { med: { name: "Atorvastatin 20 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "22:00", everyHours: 24, durationDays: 60 }, es: "Atorvastatina 20 mg", startedDaysAgo: 20 },
  { med: { name: "Ibuprofen 400 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "06:00", everyHours: 8, durationDays: 5, stock: 15 }, es: "Ibuprofeno 400 mg", startedDaysAgo: 1 },
];

export const isSample = (med: Medication): boolean => med.id.startsWith("sample-");

/**
 * Medicines as shown on screen: common units and sample names follow the language.
 * Names typed by the user are never changed.
 */
export function localizeMedications(meds: Medication[], lang: Lang): Medication[] {
  return meds.map((m) => {
    const sample = isSample(m) ? SAMPLES.find((s) => s.med.name === m.name) : undefined;
    return { ...m, name: sample && lang === "es" ? sample.es : m.name, doseUnit: localizeUnit(m.doseUnit, lang) };
  });
}

/**
 * Fixed pattern of the history. The night dose is forgotten three times in five and one dose in thirteen is skipped:
 * enough structure for the risk estimate of the demonstration to have something to learn.
 */
function pastDose(d: Dose, index: number): Dose {
  if (d.time.getHours() >= 20 && index % 5 < 3) return d; // left unlogged: shown as missed
  if (index % 13 === 7) return { ...d, status: "skipped", loggedAt: d.time };
  return { ...d, status: "taken", loggedAt: new Date(d.time.getTime() + (index % 4) * 6 * MINUTE_MS) };
}

export function buildSampleData(now: Date): { medications: Medication[]; doses: Dose[] } {
  const medications = SAMPLES.map((s, i): Medication => ({ ...s.med, id: `sample-${i}`, color: i }));
  const doses = SAMPLES.flatMap((s, i) => {
    const first = new Date(now.getTime() - s.startedDaysAgo * DAY_MS);
    first.setHours(0, 0, 0, 0);
    return buildSchedule(medications[i], first).map((d, n) => (viewStatus(d, now) === "missed" ? pastDose(d, n) : d));
  });
  return { medications, doses };
}
