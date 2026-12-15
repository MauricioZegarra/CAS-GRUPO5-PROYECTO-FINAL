// Risk estimate learned on the device (RF-13). The reference values of the model were computed by hand or with an independent method.
import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import type { Belief } from "../src/ai/bayes.ts";
import { learn, predict, sigmoid } from "../src/ai/bayes.ts";
import { PRIOR } from "../src/ai/prior.ts";
import { assessRisk, explain, FEATURES, HIGH_RISK, highRiskDoses, MEMORY, MIN_HISTORY, trainRisk } from "../src/ai/risk.ts";
import type { Dose } from "../src/domain/scheduler.ts";
import { DAY_MS, HOUR_MS } from "../src/domain/scheduler.ts";

const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const at = (day: number, h: number) => new Date(2026, 10, day, h);
/** `days` days from 1 Nov 2026 (a Sunday) at the given hours. `taken` decides each past dose; later doses are pending. */
const history = (hours: number[], days: number, past: number, taken: (hour: number, day: number) => boolean): Dose[] =>
  Array.from({ length: days }, (_, i) => i + 1).flatMap((day) => hours.map((h): Dose => ({
    id: `${day}-${h}`, medicationId: "m", time: at(day, h), status: day <= past && taken(h, day) ? "taken" : day <= past ? "skipped" : "pending",
  })));

// ---- Mathematics ----
test("TC-186 one step of learning equals the closed form with one weight", () => {
  const prior: Belief = { mean: [0], cov: [[1]] };
  // p = 0.5, weight 0.25: variance 1 / (1 + 0.25) = 0.8; mean 0.8 * (1 - 0.5) = 0.4
  const next = learn(prior, [1], 1);
  near(next.cov[0][0], 0.8);
  near(next.mean[0], 0.4);
  near(learn(prior, [1], 0).mean[0], -0.4);
  // With memory 0.5 the old variance is doubled first: 2 / (1 + 0.25 * 2) = 4/3
  near(learn(prior, [1], 1, 0.5).cov[0][0], 4 / 3);
});

test("TC-187 the covariance equals the inverse of the updated precision (independent 2x2 computation)", () => {
  const prior: Belief = { mean: [0.3, -0.2], cov: [[0.5, 0.1], [0.1, 0.4]] };
  const x = [1, 2];
  const inverse = ([[a, b], [c, d]]: number[][]) => { const k = a * d - b * c; return [[d / k, -b / k], [-c / k, a / k]]; };
  const p = 1 / (1 + Math.exp(-(0.3 - 0.4)));
  const precision = inverse(prior.cov).map((row, i) => row.map((v, j) => v + p * (1 - p) * x[i] * x[j]));
  const expected = inverse(precision);
  const next = learn(prior, x, 1);
  for (const i of [0, 1]) for (const j of [0, 1]) near(next.cov[i][j], expected[i][j], 1e-12);
  for (const i of [0, 1]) near(next.mean[i], prior.mean[i] + (expected[i][0] * x[0] + expected[i][1] * x[1]) * (1 - p), 1e-12);
});

test("TC-188 uncertainty pulls the estimate towards 50 %", () => {
  near(sigmoid(0), 0.5);
  near(predict({ mean: [2], cov: [[0]] }, [1]), 1 / (1 + Math.exp(-2)));
  near(predict({ mean: [2], cov: [[8 / Math.PI]] }, [1]), 1 / (1 + Math.exp(-2 / Math.SQRT2)));
});

test("TC-189 property: every estimate is a probability and the belief stays valid with any history", () => {
  fc.assert(fc.property(fc.array(fc.boolean(), { maxLength: 120 }), (outcomes) => {
    const doses = outcomes.map((ok, i): Dose => ({ id: `${i}`, medicationId: "m", time: new Date(at(1, 8).getTime() + i * 8 * HOUR_MS), status: ok ? "taken" : "skipped" }));
    const { observations, belief } = trainRisk(doses, new Date(at(1, 8).getTime() + 500 * DAY_MS));
    assert.equal(observations.length, outcomes.length);
    assert.ok(observations.every((o) => o.p > 0 && o.p < 1));
    belief.cov.forEach((row, i) => { assert.ok(row[i] > 0); row.forEach((v, j) => near(v, belief.cov[j][i], 1e-9)); });
  }), { numRuns: 60 });
});

// ---- Inputs of the model ----
test("TC-190 each input of the model has the value of its definition", () => {
  const doses: Dose[] = [
    { id: "a", medicationId: "m", time: at(6, 23), status: "skipped" },  // Friday night
    { id: "b", medicationId: "m", time: at(7, 6), status: "taken" },     // Saturday 06:00
    { id: "c", medicationId: "m", time: at(7, 21), status: "taken" },    // Saturday 21:00, same period as "a"
    { id: "d", medicationId: "m", time: at(8, 5), status: "pending" },   // Sunday 05:00, never logged
    { id: "e", medicationId: "m", time: at(9, 22), status: "taken" },    // Monday 22:00
  ];
  const { observations } = trainRisk([...doses].reverse(), at(12, 0));
  const expected = [
    // base, recent (k + 0.4) / (n + 2) - 0.2, same period, last missed, night, weekend, doses that day / 12
    [1, 0, 0, 0, 1, 0, 1 / 12],
    [1, 1.4 / 3 - 0.2, 0, 1, 0, 1, 2 / 12],
    [1, 1.4 / 4 - 0.2, 1.4 / 3 - 0.2, 0, 0, 1, 2 / 12],
    [1, 1.4 / 5 - 0.2, 0.4 / 3 - 0.2, 0, 1, 1, 1 / 12], // same period as "b"
    [1, 2.4 / 6 - 0.2, 1.4 / 4 - 0.2, 1, 1, 0, 1 / 12],
  ];
  observations.forEach((o, i) => o.x.forEach((v, j) => near(v, expected[i][j])));
  assert.deepEqual(observations.map((o) => o.y), [1, 0, 0, 1, 0]);
  assert.equal(FEATURES.length, PRIOR.mean.length);
});

test("TC-191 only the last 10 doses, and the last 8 of the same period, count as recent", () => {
  const doses = history([8], 13, 13, (_h, day) => day > 2); // two misses, then 11 taken
  const x = trainRisk(doses, at(20, 0)).observations.map((o) => o.x);
  near(x[10][1], 2.4 / 12 - 0.2);  // both misses are still in the window of 10
  near(x[11][1], 1.4 / 12 - 0.2);  // one
  near(x[12][1], 0.4 / 12 - 0.2);  // none
  near(x[8][2], 2.4 / 10 - 0.2);   // window of 8
  near(x[9][2], 1.4 / 10 - 0.2);
  near(x[10][2], 0.4 / 10 - 0.2);
});

test("TC-192 many doses in one day count at most as 12", () => {
  const doses = history(Array.from({ length: 24 }, (_, h) => h), 1, 1, () => true);
  near(trainRisk(doses, at(3, 0)).observations[0].x[6], 1);
});

// ---- Behaviour ----
test("TC-193 the estimate of a dose uses only what happened before it", () => {
  const doses = history([8, 22], 20, 20, (h) => h === 8);
  const all = trainRisk(doses, at(25, 0)).observations.map((o) => o.p);
  const half = trainRisk(doses.slice(0, 20), at(25, 0)).observations.map((o) => o.p);
  assert.deepEqual(all.slice(0, 20), half);
});

test("TC-194 no estimate is shown with less than 14 due doses (boundary)", () => {
  assert.equal(MIN_HISTORY, 14);
  const doses = history([8], 20, 13, () => true);
  const before = assessRisk(doses, at(13, 12));
  assert.deepEqual([before.ready, before.learnedFrom, before.doses.size], [false, 13, 0]);
  const after = assessRisk(history([8], 20, 14, () => true), at(14, 12));
  assert.deepEqual([after.ready, after.learnedFrom, after.doses.size], [true, 14, 6]);
  assert.equal(assessRisk([], at(1, 0)).brier, null);
});

test("TC-195 the estimate finds the forgotten time of the day and explains why", () => {
  const report = assessRisk(history([8, 22], 30, 20, (h) => h === 8), at(21, 1));
  const morning = report.doses.get("21-8")!, night = report.doses.get("21-22")!;
  assert.ok(morning.risk < HIGH_RISK && !morning.high, `morning ${morning.risk}`);
  assert.ok(night.risk > 0.6 && night.high, `night ${night.risk}`);
  assert.equal(night.reasons[0].feature, "slotMisses");
  assert.deepEqual([...highRiskDoses(report)].sort(), Array.from({ length: 7 }, (_, i) => `${21 + i}-22`).sort());
});

test("TC-196 only pending doses from 1 hour ago to 7 days ahead are assessed (boundaries)", () => {
  const now = at(21, 9);
  const base = history([8], 20, 20, () => true);
  const extra = (id: string, time: number): Dose => ({ id, medicationId: "m", time: new Date(time), status: "pending" });
  const t = now.getTime();
  const report = assessRisk([...base, extra("late", t - HOUR_MS + 1), extra("missed", t - HOUR_MS), extra("limit", t + 7 * DAY_MS), extra("far", t + 7 * DAY_MS + 1),
    { ...extra("early", t + HOUR_MS), status: "taken" }], now);
  assert.deepEqual([...report.doses.keys()], ["late", "limit"]);
});

test("TC-197 the score of past estimates is their mean squared error", () => {
  const doses = history([8], 15, 15, (_h, d) => d % 3 !== 0);
  const { observations } = trainRisk(doses, at(20, 0));
  const expected = observations.map((o, i) => ((i + 1) % 3 === 0 ? (1 - o.p) ** 2 : o.p ** 2)).reduce((a, b) => a + b) / 15;
  near(assessRisk(doses, at(20, 0)).brier!, expected, 1e-12);
});

test("TC-198 the reasons are the inputs that raise the risk, strongest first", () => {
  const belief: Belief = { ...PRIOR, mean: [-1, 1, 2, 0.05, 0.5, -3, 0.1] };
  assert.deepEqual(explain(belief, [1, 0.5, 0.6, 1, 1, 1, 1]), [
    { feature: "slotMisses", weight: 1.2 }, { feature: "recentMisses", weight: 0.5 }, { feature: "night", weight: 0.5 }]);
});

test("TC-199 undoing a dose undoes what it taught, and the same history gives the same estimate", () => {
  const doses = history([8, 22], 30, 20, (h) => h === 8);
  const first = assessRisk(doses, at(21, 1));
  const changed = doses.map((d) => (d.id === "20-22" ? { ...d, status: "taken" as const } : d));
  assert.notEqual(assessRisk(changed, at(21, 1)).doses.get("21-22")!.risk, first.doses.get("21-22")!.risk);
  assert.deepEqual(assessRisk(doses, at(21, 1)), first);
  assert.equal(MEMORY, 0.995);
});

test("TC-200 the estimate follows a patient whose habits change", () => {
  const doses = history([8], 60, 50, (_h, day) => day > 25);
  const bad = trainRisk(doses.slice(0, 25), at(26, 0)).observations.at(-1)!.p;
  const good = trainRisk(doses, at(51, 0)).observations.at(-1)!.p;
  assert.ok(bad > 0.6 && good < 0.2, `${bad} -> ${good}`);
});
