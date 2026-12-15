// Demonstration data: realistic medicines with some weeks of history. Never mixed with the medicines of the user.
import type { Lang } from "../i18n/texts.ts";
import { localizeUnit } from "../i18n/texts.ts";
import type { Journal } from "../domain/journal.ts";
import { EMPTY_CARD } from "../domain/journal.ts";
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
  { med: { name: "Losartan 50 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, durationDays: 60, stock: 12, photo: "pill:00093736556", meal: "after" }, es: "Losartán 50 mg", startedDaysAgo: 27 },
  { med: { name: "Metformin 850 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 24, times: ["08:00", "20:00"], durationDays: 60, stock: 9, photo: "pill:00093104998", meal: "with" }, es: "Metformina 850 mg", startedDaysAgo: 27 },
  { med: { name: "Atorvastatin 20 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "22:00", everyHours: 24, durationDays: 60, stock: 25, photo: "pill:00071015623" }, es: "Atorvastatina 20 mg", startedDaysAgo: 20 },
  { med: { name: "Ibuprofen 400 mg", doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 8, durationDays: 365, stock: 15, asNeeded: { minHours: 8, maxPerDay: 3 }, photo: "pill:53746046405", meal: "after" }, es: "Ibuprofeno 400 mg", startedDaysAgo: 0 },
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

/** Diary of the demonstration. The pressure follows the pattern of the doses only to have something to draw: it is not real. */
function sampleJournal(now: Date): Journal {
  const at = (days: number, hour: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, 15).getTime();
  const readings = Array.from({ length: 12 }, (_, i) => {
    const days = -24 + i * 2;
    return { id: `sample-r${i}`, kind: "pressure" as const, at: at(days, 9), value: 142 - i + ((i * 7) % 5), lower: 88 - Math.round(i / 2) + (i % 3) };
  });
  return {
    readings: [...readings, ...[104, 112, 98, 121].map((value, i) => ({ id: `sample-g${i}`, kind: "glucose" as const, at: at(-12 + i * 4, 7), value }))],
    feelings: [3, 4, 4, 5].map((level, i) => ({ id: `sample-f${i}`, at: at(-4 + i, 20), level, symptoms: level === 3 ? ["tired" as const] : [] })),
    visits: [{ id: "sample-v", at: at(4, 10), doctor: "", place: "", questions: [] }], notes: [], card: EMPTY_CARD,
  };
}

export function buildSampleData(now: Date): { medications: Medication[]; doses: Dose[]; journal: Journal } {
  const medications = SAMPLES.map((s, i): Medication => ({ ...s.med, id: `sample-${i}`, color: i }));
  const doses = SAMPLES.flatMap((s, i) => {
    const first = new Date(now.getTime() - s.startedDaysAgo * DAY_MS);
    first.setHours(0, 0, 0, 0);
    return buildSchedule(medications[i], first).map((d, n) => (viewStatus(d, now) === "missed" ? pastDose(d, n) : d));
  });
  return { medications, doses, journal: sampleJournal(now) };
}
