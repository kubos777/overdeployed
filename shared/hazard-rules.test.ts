import { describe, expect, it } from 'vitest'
import {
  ANTI_CHAR_REMAINING_SEC,
  HURRY_UP_ELAPSED_SEC,
  HURRY_UP_SPEED_MULTIPLIER,
  advanceClock,
  pickFurthestCorner,
  shouldSpawnAntiCharacter,
  shouldTriggerHurryUp,
} from './hazard-rules'

describe('hazard-rules', () => {
  it('activa HURRY UP a los 90 segundos en niveles estándar (180s y 360s)', () => {
    expect(HURRY_UP_ELAPSED_SEC).toBe(90)
    expect(shouldTriggerHurryUp(89.9, 180)).toBe(false)
    expect(shouldTriggerHurryUp(90, 180)).toBe(true)
    expect(shouldTriggerHurryUp(89.9, 360)).toBe(false)
    expect(shouldTriggerHurryUp(90, 360)).toBe(true)
    // En retos más cortos activa como máximo a la mitad del límite
    expect(shouldTriggerHurryUp(59, 120)).toBe(false)
    expect(shouldTriggerHurryUp(60, 120)).toBe(true)
  })

  it('acelera el reloj 1.5x una vez activo HURRY UP', () => {
    expect(HURRY_UP_SPEED_MULTIPLIER).toBe(1.5)
    expect(advanceClock(10, 1, false)).toBe(11)
    expect(advanceClock(90, 2, true)).toBe(93)
  })

  it('invoca al Anti-Piloto cuando resta <= 60s y HURRY UP ya está activo', () => {
    expect(ANTI_CHAR_REMAINING_SEC).toBe(60)
    expect(shouldSpawnAntiCharacter(61, true)).toBe(false)
    expect(shouldSpawnAntiCharacter(60, false)).toBe(false)
    expect(shouldSpawnAntiCharacter(60, true)).toBe(true)
    expect(shouldSpawnAntiCharacter(0, true)).toBe(false)
  })

  it('elige la esquina más lejana respecto al jugador', () => {
    const bounds = { minX: 110, maxX: 1330, minY: 130, maxY: 690 }
    expect(pickFurthestCorner(200, 200, bounds)).toEqual({ x: 1330, y: 690 })
    expect(pickFurthestCorner(1200, 620, bounds)).toEqual({ x: 110, y: 130 })
  })
})
