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
