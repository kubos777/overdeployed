export const HURRY_UP_REMAINING_SEC = 90
export const HURRY_UP_ELAPSED_SEC = 90
export const HURRY_UP_SPEED_MULTIPLIER = 1.5
export const ANTI_CHAR_REMAINING_SEC = 60

export const PLAYER_MAX_HP = 100
export const DAMAGE_LASER_GATE = 15
export const DAMAGE_ASTEROID = 25
export const DAMAGE_SHOOTING_STAR = 20
export const DAMAGE_DUKE = 18
export const DAMAGE_SNAKE = 15
export const HEAL_POTION_AMOUNT = 35
export const PLAYER_INVULN_MS = 1_200

export type DamageSource = 'laser' | 'asteroid' | 'shooting-star' | 'duke' | 'snake'

export function applyDamage(currentHp: number, amount: number): { hp: number; defeated: boolean } {
  const safeAmount = Math.max(0, amount)
  const hp = Math.max(0, Math.min(PLAYER_MAX_HP, Math.round(currentHp - safeAmount)))
  return { hp, defeated: hp <= 0 }
}

export function applyHeal(
  currentHp: number,
  amount: number,
  maxHp = PLAYER_MAX_HP,
): { hp: number; healed: number } {
  const safeCurrent = Math.max(0, Math.min(maxHp, currentHp))
  const safeAmount = Math.max(0, amount)
  const hp = Math.min(maxHp, Math.round(safeCurrent + safeAmount))
  return { hp, healed: Math.max(0, hp - safeCurrent) }
}

export interface ArenaBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

export function hurryUpTriggerElapsed(timeLimitSec: number): number {
  const remainingTrigger = Math.min(HURRY_UP_REMAINING_SEC, Math.floor(timeLimitSec * 0.5))
  return Math.max(0, timeLimitSec - remainingTrigger)
}

export function shouldTriggerHurryUp(elapsedSec: number, timeLimitSec: number): boolean {
  return elapsedSec >= hurryUpTriggerElapsed(timeLimitSec)
}

export function shouldSpawnAntiCharacter(remainingSec: number, hurryUpActive: boolean): boolean {
  return hurryUpActive && remainingSec <= ANTI_CHAR_REMAINING_SEC && remainingSec > 0
}

export function advanceClock(elapsedSec: number, deltaSec: number, hurryUpActive: boolean): number {
  const rate = hurryUpActive ? HURRY_UP_SPEED_MULTIPLIER : 1
  return elapsedSec + Math.max(0, deltaSec) * rate
}

export interface RoomClockSnapshot {
  elapsed: number
  remaining: number
  hurryUp: boolean
  antiActive: boolean
  expired: boolean
}

export function computeRoomClockFromStart(
  startedAtIso: string,
  nowMs: number,
  timeLimitSec: number,
): RoomClockSnapshot {
  const startMs = Date.parse(startedAtIso)
  if (!Number.isFinite(startMs) || timeLimitSec <= 0) {
    return {
      elapsed: 0,
      remaining: Math.max(0, timeLimitSec),
      hurryUp: false,
      antiActive: false,
      expired: timeLimitSec <= 0,
    }
  }

  const realElapsedSec = Math.max(0, (nowMs - startMs) / 1000)
  const hurryThreshold = hurryUpTriggerElapsed(timeLimitSec)
  const clockElapsed =
    realElapsedSec <= hurryThreshold
      ? realElapsedSec
      : hurryThreshold + (realElapsedSec - hurryThreshold) * HURRY_UP_SPEED_MULTIPLIER
  const clampedElapsed = Math.min(timeLimitSec, clockElapsed)
  const remaining = Math.max(0, timeLimitSec - Math.floor(clampedElapsed))
  const hurryUp = clampedElapsed >= hurryThreshold
  const antiActive = shouldSpawnAntiCharacter(remaining, hurryUp)

  return {
    elapsed: clampedElapsed,
    remaining,
    hurryUp,
    antiActive,
    expired: remaining <= 0,
  }
}

export function pickFurthestCorner(
  playerX: number,
  playerY: number,
  bounds: ArenaBounds,
): { x: number; y: number } {
  const corners = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.minX, y: bounds.maxY },
    { x: bounds.maxX, y: bounds.maxY },
  ]
  let best = corners[0]!
  let bestDist = -1
  for (const c of corners) {
    const d = Math.hypot(c.x - playerX, c.y - playerY)
    if (d > bestDist) {
      bestDist = d
      best = c
    }
  }
  return best
}
