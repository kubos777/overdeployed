export type Stars = 0 | 1 | 2 | 3

export const MAX_DEPLOY_ATTEMPTS = 3

export function timeLimitFor(parTimeSec: number): number {
  return parTimeSec * 2
}

export function hasAttemptsLeft(failedDeploys: number): boolean {
  return failedDeploys < MAX_DEPLOY_ATTEMPTS
}

export function starsFor(correct: number, total: number): Stars {
  if (total <= 0) return 0;
  const accuracy = correct / total;
  if (accuracy >= 1) return 3;
  if (accuracy >= 0.75) return 2;
  if (accuracy >= 0.5) return 1;
  return 0;
}

export interface ScoreInput {
  correct: number;
  total: number;
  elapsedSec: number;
  parTimeSec: number;
  failedDeploys: number; // Deploys fallidos previos en este intento
}

/** Bonus de tiempo: 300 si tarda ≤ par; baja linealmente a 0 en 3×par; proporcional a la accuracy. */
export function timeBonus({ correct, total, elapsedSec, parTimeSec }: ScoreInput): number {
  if (total <= 0) return 0;
  const accuracy = correct / total;
  const span = parTimeSec * 2;
  const factor = elapsedSec <= parTimeSec ? 1 : Math.max(0, 1 - (elapsedSec - parTimeSec) / span);
  return Math.round(300 * accuracy * factor);
}

export function scoreFor(input: ScoreInput): number {
  const raw = input.correct * 100 + timeBonus(input) - input.failedDeploys * 50;
  return Math.max(0, raw);
}

export function unlocksNext(stars: Stars): boolean {
  return stars >= 1;
}
