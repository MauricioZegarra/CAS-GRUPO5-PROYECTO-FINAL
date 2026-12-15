// Risk that the next doses are missed, learned only from the history on the device (RF-13).
// The model is a pure function of the doses: nothing is stored apart, undoing a dose also undoes what it taught,
// and the same history always gives the same estimate, which makes every prediction auditable.
import type { Dose } from "../domain/scheduler.ts";
import { DAY_MS, HOUR_MS } from "../domain/scheduler.ts";
import { viewStatus } from "../domain/tracking.ts";
import type { Belief } from "./bayes.ts";
import { learn, predict } from "./bayes.ts";
import { PRIOR } from "./prior.ts";

/** Inputs of the model, in the order of its weights. All are 0-1 or centred, so weights are comparable. */
export const FEATURES = ["base", "recentMisses", "slotMisses", "lastMissed", "night", "weekend", "load"] as const;
export type Feature = (typeof FEATURES)[number];

/** Below this number of due doses the app shows no estimate: there is not enough evidence about the patient. */
export const MIN_HISTORY = 14;
/** Estimated probability from which a dose gets a second reminder. */
export const HIGH_RISK = 0.35;
/** Evidence loses half of its weight after about 140 doses. */
export const MEMORY = 0.995;
/** Doses of the near future that are assessed. */
const HORIZON_MS = 7 * DAY_MS;

const BASE_RATE = 0.2;
/** Misses among the last `n` outcomes, pulled to the base rate when there are few. */
const smoothed = (outcomes: number[], n: number) => {
  const last = outcomes.slice(-n);
  return (last.reduce((a, b) => a + b, 0) + 2 * BASE_RATE) / (last.length + 2);
};
/** Six periods of four hours: doses of the same period share habits (breakfast, dinner, bedtime). */
const periodOf = (d: Date) => Math.floor(d.getHours() / 4);

interface Past { all: number[]; byPeriod: number[][] }
const emptyPast = (): Past => ({ all: [], byPeriod: Array.from({ length: 6 }, () => []) });

function describe(time: Date, past: Past, dosesThatDay: number): number[] {
  const hour = time.getHours();
  const day = time.getDay();
  return [
    1,
    smoothed(past.all, 10) - BASE_RATE,
    smoothed(past.byPeriod[periodOf(time)], 8) - BASE_RATE,
    past.all.at(-1) ?? 0,
    hour >= 22 || hour < 6 ? 1 : 0,
    day === 0 || day === 6 ? 1 : 0,
    Math.min(dosesThatDay, 12) / 12,
  ];
}

const dayKey = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const countByDay = (doses: Dose[]) => {
  const counts = new Map<number, number>();
  for (const d of doses) counts.set(dayKey(d.time), (counts.get(dayKey(d.time)) ?? 0) + 1);
  return counts;
};

export interface Observation { x: number[]; y: 0 | 1; p: number }

export interface RiskModel {
  belief: Belief;
  past: Past;
  /** Every due dose with the estimate made before knowing its outcome: the model is judged only on these. */
  observations: Observation[];
}

/** Replays the due doses in time order: first predict, then learn. A dose not taken (skipped or missed) is y = 1. */
export function trainRisk(doses: Dose[], now: Date, prior: Belief = PRIOR, memory = MEMORY): RiskModel {
  const perDay = countByDay(doses);
  const past = emptyPast();
  const observations: Observation[] = [];
  let belief = prior;
  const due = doses.filter((d) => viewStatus(d, now) !== "pending").sort((a, b) => a.time.getTime() - b.time.getTime());
  for (const d of due) {
    const x = describe(d.time, past, perDay.get(dayKey(d.time))!);
    const y = d.status === "taken" ? 0 : 1;
    observations.push({ x, y, p: predict(belief, x) });
    belief = learn(belief, x, y, memory);
    past.all.push(y);
    past.byPeriod[periodOf(d.time)].push(y);
  }
  return { belief, past, observations };
}

export interface RiskReason { feature: Exclude<Feature, "base">; weight: number }
export interface DoseRisk {
  doseId: string;
  risk: number;
  high: boolean;
  /** What raises this estimate, strongest first. Empty when nothing stands out. */
  reasons: RiskReason[];
}

/** Contribution of each input to the estimate, in log-odds. Exact for a linear model, so it needs no approximation. */
export function explain(belief: Belief, x: number[]): RiskReason[] {
  return FEATURES.slice(1)
    .map((feature, i) => ({ feature: feature as RiskReason["feature"], weight: belief.mean[i + 1] * x[i + 1] }))
    .filter((r) => r.weight > 0.1)
    .sort((a, b) => b.weight - a.weight);
}

export interface RiskReport {
  /** False until there are MIN_HISTORY due doses. */
  ready: boolean;
  learnedFrom: number;
  /** Assessed doses of the next 7 days, by id. */
  doses: Map<string, DoseRisk>;
  /** Mean squared error of the estimates already checked against reality (Brier score, 0 is perfect). */
  brier: number | null;
}

export function assessRisk(doses: Dose[], now: Date): RiskReport {
  const model = trainRisk(doses, now);
  const learnedFrom = model.observations.length;
  const ready = learnedFrom >= MIN_HISTORY;
  const perDay = countByDay(doses);
  const upcoming = !ready ? [] : doses.filter((d) => {
    const ahead = d.time.getTime() - now.getTime();
    return d.status === "pending" && ahead > -HOUR_MS && ahead <= HORIZON_MS;
  });
  return {
    ready, learnedFrom,
    doses: new Map(upcoming.map((d) => {
      const x = describe(d.time, model.past, perDay.get(dayKey(d.time))!);
      const risk = predict(model.belief, x);
      return [d.id, { doseId: d.id, risk, high: risk >= HIGH_RISK, reasons: explain(model.belief, x) }];
    })),
    brier: learnedFrom === 0 ? null : model.observations.reduce((s, o) => s + (o.p - o.y) ** 2, 0) / learnedFrom,
  };
}

/** Ids of the doses that get a second reminder. */
export const highRiskDoses = (report: RiskReport): Set<string> =>
  new Set([...report.doses.values()].filter((r) => r.high).map((r) => r.doseId));
