// Simulated patients for the experiments. No public dataset of dose events was found, so behaviour is simulated
// from mechanisms the model does NOT know: a hidden "disruption" state, a personal weekend effect, a personal
// weak moment of the day, and a habit change in the middle of the treatment.
import type { Dose } from "../src/domain/scheduler.ts";
import { buildSchedule, DAY_MS } from "../src/domain/scheduler.ts";

/** Small seeded generator (mulberry32): the same seed gives the same cohort on every machine. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const pick = <T>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length)];
const logistic = (z: number) => 1 / (1 + Math.exp(-z));

export interface Scenario {
  /** Average log-odds of missing a dose. The reference scenario misses about 25 % of the doses. */
  base: number;
  /** Spread between patients. */
  spread: number;
  /** How strong the hidden and personal effects are. 0 = misses are pure chance. */
  structure: number;
  /** Size of the habit change at half of the treatment. */
  drift: number;
}
export const SCENARIOS: Record<string, Scenario> = {
  reference: { base: -2.1, spread: 0.8, structure: 1, drift: 0.8 },
  weakHabits: { base: -2.1, spread: 0.8, structure: 0.4, drift: 0.8 },
  strongDrift: { base: -2.1, spread: 0.8, structure: 1, drift: 2 },
  pureChance: { base: -1.6, spread: 0, structure: 0, drift: 0 },
};

/** One patient: 1-4 medicines during `days`, every due dose already taken or left unlogged. */
export function simulatePatient(seed: number, days: number, s: Scenario): { doses: Dose[]; end: Date } {
  const r = random(seed);
  const start = new Date(2026, 0, 5);
  const trait = s.base + s.spread * normal(r);
  const weekend = s.structure * (0.5 + 0.8 * normal(r));
  const weakPeriod = Math.floor(r() * 3);
  const weakEffect = s.structure * Math.abs(1.2 * normal(r));
  const drift = s.drift * (r() < 0.5 ? -1 : 1) * r();
  const doses = Array.from({ length: 1 + Math.floor(r() * 4) }, (_, i) => buildSchedule({
    id: `p${seed}-${i}`, name: "Sim", doseAmount: 1, doseUnit: "tablet", durationDays: days,
    firstDoseTime: pick(r, ["07:00", "08:00", "09:00", "13:00", "20:00", "21:00"]), everyHours: pick(r, [8, 12, 12, 24, 24, 24]),
  }, start)).flat().sort((a, b) => a.time.getTime() - b.time.getTime());

  let disrupted = false;
  let today = "";
  return {
    end: new Date(start.getTime() + (days + 2) * DAY_MS),
    doses: doses.map((d) => {
      if (d.time.toDateString() !== today) {
        today = d.time.toDateString();
        disrupted = r() < (disrupted ? 0.6 : 0.07); // bad days come in runs
      }
      const hour = d.time.getHours();
      const period = hour < 5 || hour >= 22 ? 2 : hour < 12 ? 0 : 1;
      const late = d.time.getTime() - start.getTime() > (days / 2) * DAY_MS;
      const z = trait + (late ? drift : 0) + s.structure * (disrupted ? 1.8 : 0)
        + (d.time.getDay() % 6 === 0 ? weekend : 0) + (period === weakPeriod ? weakEffect : 0) + (period === 2 ? 0.5 * s.structure : 0);
      return r() < logistic(z) ? d : { ...d, status: "taken" as const };
    }),
  };
}
