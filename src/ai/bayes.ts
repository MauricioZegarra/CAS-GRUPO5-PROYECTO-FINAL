// Bayesian logistic regression learned one observation at a time, small enough to run on any phone.
// The belief about the weights is a Gaussian N(mean, cov). Each logged dose updates it with one Laplace step,
// and predictions integrate over the uncertainty, so a patient with little history gets cautious estimates.

export interface Belief { mean: number[]; cov: number[][] }

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const times = (m: number[][], v: number[]) => m.map((row) => dot(row, v));

/** Probability of y = 1, averaged over the uncertainty of the weights (MacKay's approximation). */
export function predict(belief: Belief, x: number[]): number {
  const variance = dot(x, times(belief.cov, x));
  return sigmoid(dot(belief.mean, x) / Math.sqrt(1 + (Math.PI * variance) / 8));
}

/**
 * Belief after seeing the outcome `y` (0 or 1) of `x`. `memory` below 1 slowly forgets old evidence,
 * so the model follows a patient whose habits change.
 */
export function learn(belief: Belief, x: number[], y: 0 | 1, memory = 1): Belief {
  const cov = memory === 1 ? belief.cov : belief.cov.map((row) => row.map((v) => v / memory));
  const p = sigmoid(dot(belief.mean, x));
  const weight = p * (1 - p);
  const sx = times(cov, x);
  const scale = weight / (1 + weight * dot(x, sx));
  const nextCov = cov.map((row, i) => row.map((v, j) => v - scale * sx[i] * sx[j]));
  const step = times(nextCov, x);
  return { mean: belief.mean.map((m, i) => m + step[i] * (y - p)), cov: nextCov };
}
