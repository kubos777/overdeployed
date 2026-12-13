import { describe, expect, it } from "vitest";
import {
  MAX_DEPLOY_ATTEMPTS,
  hasAttemptsLeft,
  resolveDeployModalActions,
  scoreFor,
  starsFor,
  timeBonus,
  timeLimitFor,
  unlocksNext,
} from "./scoring";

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

describe("resolveDeployModalActions", () => {
  it("permite corregir y reintentar cuando falla Deploy pero quedan cohetes", () => {
    expect(
      resolveDeployModalActions({
        stars: 0,
        failedDeploys: 1,
        timedOut: false,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: false,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: true,
      mustRestart: false,
    });

    expect(
      resolveDeployModalActions({
        stars: 0,
        failedDeploys: 2,
        timedOut: false,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 1,
      passed: false,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: true,
      mustRestart: false,
    });
  });

  it("obliga a reiniciar cuando falla Deploy y no quedan cohetes (0/3)", () => {
    expect(
      resolveDeployModalActions({
        stars: 0,
        failedDeploys: 3,
        timedOut: false,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 0,
      passed: false,
      outOfAttempts: true,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: true,
    });
  });

  it("permite reintentar con otra nave cuando llega a 0 HP si aún quedan cohetes", () => {
    expect(
      resolveDeployModalActions({
        stars: null,
        failedDeploys: 1,
        timedOut: false,
        isCaught: false,
        isDefeated: true,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: false,
      outOfAttempts: false,
      canRevive: true,
      canRetryDeploy: false,
      mustRestart: false,
    });

    expect(
      resolveDeployModalActions({
        stars: null,
        failedDeploys: 2,
        timedOut: false,
        isCaught: false,
        isDefeated: true,
      }),
    ).toEqual({
      attemptsLeft: 1,
      passed: false,
      outOfAttempts: false,
      canRevive: true,
      canRetryDeploy: false,
      mustRestart: false,
    });
  });

  it("obliga a reiniciar tras derrota por 0 HP sin cohetes restantes", () => {
    expect(
      resolveDeployModalActions({
        stars: null,
        failedDeploys: 3,
        timedOut: false,
        isCaught: false,
        isDefeated: true,
      }),
    ).toEqual({
      attemptsLeft: 0,
      passed: false,
      outOfAttempts: true,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: true,
    });
  });

  it("obliga a reiniciar si fue atrapado por Anti-Piloto o se agotó el tiempo aunque queden cohetes", () => {
    expect(
      resolveDeployModalActions({
        stars: null,
        failedDeploys: 1,
        timedOut: false,
        isCaught: true,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: false,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: true,
    });

    expect(
      resolveDeployModalActions({
        stars: null,
        failedDeploys: 1,
        timedOut: true,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: false,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: true,
    });
  });

  it("marca aprobado con 1 o 3 estrellas aunque haya intentos previos fallidos", () => {
    expect(
      resolveDeployModalActions({
        stars: 1,
        failedDeploys: 1,
        timedOut: false,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: true,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: false,
    });

    expect(
      resolveDeployModalActions({
        stars: 3,
        failedDeploys: 1,
        timedOut: false,
        isCaught: false,
        isDefeated: false,
      }),
    ).toEqual({
      attemptsLeft: 2,
      passed: true,
      outOfAttempts: false,
      canRevive: false,
      canRetryDeploy: false,
      mustRestart: false,
    });
  });
});
