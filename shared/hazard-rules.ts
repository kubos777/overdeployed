export const HURRY_UP_ELAPSED_SEC = 90
export const HURRY_UP_SPEED_MULTIPLIER = 1.5
export const ANTI_CHAR_REMAINING_SEC = 60

export interface ArenaBounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

export function shouldTriggerHurryUp(elapsedSec: number, timeLimitSec: number): boolean {
  const threshold = Math.min(HURRY_UP_ELAPSED_SEC, Math.floor(timeLimitSec * 0.5))
  return elapsedSec >= threshold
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
  const hurryThreshold = Math.min(HURRY_UP_ELAPSED_SEC, Math.floor(timeLimitSec * 0.5))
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
