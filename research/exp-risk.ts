// Experiment 2: does learning on the device improve the estimate of missed doses? (simulated patients)
// Prequential evaluation: every estimate is made before its outcome is known. Usage: npm run research:risk
import fs from "node:fs";
import { predict } from "../src/ai/bayes.ts";
import { PRIOR } from "../src/ai/prior.ts";
import { HIGH_RISK, MIN_HISTORY, trainRisk } from "../src/ai/risk.ts";
import type { Scored } from "./stats.ts";
import { auc, bootstrap, brier, ece, mean } from "./stats.ts";
import { SCENARIOS, simulatePatient } from "./simulate.ts";

const PATIENTS = 400, DAYS = 90, SEED = 1_000_000; // seeds never used by train-prior.ts
const METHODS = ["cohortRate", "lastOutcome", "patientRate", "fixedModel", "onDevice"] as const;
type Method = (typeof METHODS)[number];
type Patient = Record<Method, Scored[]>;
const COHORT_RATE = 0.253; // missed rate of the training cohort

function evaluate(scenario: keyof typeof SCENARIOS): Patient[] {
  return Array.from({ length: PATIENTS }, (_, i) => {
    const { doses, end } = simulatePatient(SEED + i, DAYS, SCENARIOS[scenario]);
    const obs = trainRisk(doses, end).observations;
    const out = Object.fromEntries(METHODS.map((m) => [m, []])) as unknown as Patient;
    let missed = 0;
    obs.forEach((o, n) => {
      if (n >= MIN_HISTORY) {
        out.cohortRate.push({ p: COHORT_RATE, y: o.y });
        out.lastOutcome.push({ p: obs[n - 1].y, y: o.y });
        out.patientRate.push({ p: (missed + 1) / (n + 4), y: o.y });
        out.fixedModel.push({ p: predict(PRIOR, o.x), y: o.y });
        out.onDevice.push({ p: o.p, y: o.y });
      }
      missed += o.y;
    });
    return out;
  });
}

const r3 = (v: { value: number; low: number; high: number }) => ({ value: +v.value.toFixed(3), low: +v.low.toFixed(3), high: +v.high.toFixed(3) });
const within = (rows: Scored[][]) => mean(rows.map(auc).filter(Number.isFinite));
const results = Object.fromEntries(Object.keys(SCENARIOS).map((name) => {
  const patients = evaluate(name);
  const methods = Object.fromEntries(METHODS.map((m) => {
    const own = patients.map((p) => p[m]);
    return [m, {
      auc: r3(bootstrap(own, (s) => auc(s.flat()), 200)), aucWithinPatient: r3(bootstrap(own, within)),
      brier: r3(bootstrap(own, (s) => brier(s.flat()), 300)), ece: +ece(own.flat()).toFixed(3),
    }];
  }));
  const gain = bootstrap(patients, (s) => brier(s.flatMap((p) => p.fixedModel)) - brier(s.flatMap((p) => p.onDevice)), 300);
  const all = patients.flatMap((p) => p.onDevice);
  const flagged = all.filter((o) => o.p >= HIGH_RISK);
  const missed = all.filter((o) => o.y === 1).length;
  console.log(`\n${name}: ${all.length} doses, ${(100 * missed / all.length).toFixed(1)} % missed`);
  console.table(Object.fromEntries(Object.entries(methods).map(([m, v]) => [m, { AUC: v.auc.value, "AUC within": v.aucWithinPatient.value, Brier: v.brier.value, ECE: v.ece }])));
  const hits = flagged.filter((o) => o.y === 1).length;
  const alert = { threshold: HIGH_RISK, flaggedShare: +(flagged.length / all.length).toFixed(3), precision: +(hits / flagged.length).toFixed(3), recall: +(hits / missed).toFixed(3) };
  console.log("second reminder:", alert, "| Brier gain of learning:", { value: +gain.value.toFixed(4), low: +gain.low.toFixed(4), high: +gain.high.toFixed(4) });
  return [name, { doses: all.length, missedRate: +(missed / all.length).toFixed(3), methods, alert, brierGainOfLearning: gain }];
}));
fs.writeFileSync(new URL("./out/risk.json", import.meta.url), JSON.stringify({ patients: PATIENTS, days: DAYS, seed: SEED, data: "simulated", scenarios: results }, null, 2));
