// Statistics shared by the experiments. Intervals resample whole clusters (patients, labels), not single rows.
import { random } from "./simulate.ts";

export interface Scored { p: number; y: number }

/** Area under the ROC curve from ranks; ties count half. NaN when only one class is present. */
export function auc(rows: Scored[]): number {
  const s = [...rows].sort((a, b) => a.p - b.p);
  const positives = s.reduce((n, r) => n + r.y, 0);
  const negatives = s.length - positives;
  if (positives === 0 || negatives === 0) return NaN;
  let rankSum = 0;
  for (let i = 0; i < s.length;) {
    let j = i;
    while (j < s.length && s[j].p === s[i].p) j++;
    for (let k = i; k < j; k++) if (s[k].y) rankSum += (i + j + 1) / 2;
    i = j;
  }
  return (rankSum - (positives * (positives + 1)) / 2) / (positives * negatives);
}
export const brier = (rows: Scored[]) => rows.reduce((s, r) => s + (r.p - r.y) ** 2, 0) / rows.length;

/** Expected calibration error with ten bins of equal size. */
export function ece(rows: Scored[]): number {
  const s = [...rows].sort((a, b) => a.p - b.p);
  const size = Math.ceil(s.length / 10);
  let total = 0;
  for (let i = 0; i < s.length; i += size) {
    const bin = s.slice(i, i + size);
    total += Math.abs(bin.reduce((a, r) => a + r.p - r.y, 0));
  }
  return total / s.length;
}
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** Value and 95 % percentile bootstrap interval of a statistic over clusters. */
export function bootstrap<T>(clusters: T[], statistic: (sample: T[]) => number, rounds = 1000, seed = 7) {
  const r = random(seed);
  const values = Array.from({ length: rounds }, () => statistic(clusters.map(() => clusters[Math.floor(r() * clusters.length)]))).sort((a, b) => a - b);
  return { value: statistic(clusters), low: values[Math.floor(rounds * 0.025)], high: values[Math.ceil(rounds * 0.975) - 1] };
}
/** Proportion whose rows are not independent (several photos or rounds of one pill): whole groups are resampled. */
export function grouped<T>(rows: T[], group: (row: T) => string, hit: (row: T) => boolean) {
  const clusters = [...Map.groupBy(rows, group).values()].map((v) => ({ k: v.filter(hit).length, n: v.length }));
  return { ...bootstrap(clusters, (c) => c.reduce((a, x) => a + x.k, 0) / c.reduce((a, x) => a + x.n, 0), 2000), groups: clusters.length };
}
/** Wilson 95 % interval of a proportion. */
export function wilson(k: number, n: number) {
  const z = 1.96, p = k / n, d = 1 + z ** 2 / n;
  const c = (p + z ** 2 / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + z ** 2 / (4 * n ** 2))) / d;
  return { value: p, low: c - h, high: c + h };
}
