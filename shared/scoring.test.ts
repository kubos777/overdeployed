import { describe, expect, it } from "vitest";
import { MAX_DEPLOY_ATTEMPTS, hasAttemptsLeft, scoreFor, starsFor, timeBonus, timeLimitFor, unlocksNext } from "./scoring";

describe("starsFor", () => {
  it("aplica los umbrales", () => {
    expect(starsFor(0, 5)).toBe(0);
    expect(starsFor(2, 5)).toBe(0); // 40 %
    expect(starsFor(3, 6)).toBe(1); // 50 %
    expect(starsFor(3, 4)).toBe(2); // 75 %
    expect(starsFor(5, 5)).toBe(3);
    expect(starsFor(0, 0)).toBe(0);
  });
});

describe("timeBonus / scoreFor", () => {
  const base = { correct: 5, total: 5, parTimeSec: 100, failedDeploys: 0 };
  it("máximo bonus si tarda ≤ par", () => {
    expect(timeBonus({ ...base, elapsedSec: 60 })).toBe(300);
    expect(timeBonus({ ...base, elapsedSec: 100 })).toBe(300);
  });
  it("cero bonus a partir de 3×par", () => {
    expect(timeBonus({ ...base, elapsedSec: 300 })).toBe(0);
    expect(timeBonus({ ...base, elapsedSec: 999 })).toBe(0);
  });
  it("es proporcional a la accuracy", () => {
    expect(timeBonus({ ...base, correct: 3, elapsedSec: 50 })).toBe(180);
  });
  it("penaliza Deploys fallidos y nunca baja de 0", () => {
    expect(scoreFor({ ...base, elapsedSec: 50, failedDeploys: 2 })).toBe(500 + 300 - 100);
    expect(scoreFor({ correct: 0, total: 5, elapsedSec: 999, parTimeSec: 100, failedDeploys: 3 })).toBe(0);
  });
});

describe("unlocksNext", () => {
  it("requiere al menos 1 estrella", () => {
    expect(unlocksNext(0)).toBe(false);
    expect(unlocksNext(1)).toBe(true);
  });
});

describe("límites de tiempo e intentos", () => {
  it("timeLimitFor es 2×parTimeSec", () => {
    expect(timeLimitFor(90)).toBe(180);
    expect(timeLimitFor(180)).toBe(360);
  });

  it("hasAttemptsLeft permite hasta MAX_DEPLOY_ATTEMPTS (3)", () => {
    expect(MAX_DEPLOY_ATTEMPTS).toBe(3);
    expect(hasAttemptsLeft(0)).toBe(true);
    expect(hasAttemptsLeft(1)).toBe(true);
    expect(hasAttemptsLeft(2)).toBe(true);
    expect(hasAttemptsLeft(3)).toBe(false);
    expect(hasAttemptsLeft(4)).toBe(false);
  });
});
