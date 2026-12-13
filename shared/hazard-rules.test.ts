import { describe, expect, it } from 'vitest'
import {
  ANTI_CHAR_REMAINING_SEC,
  HEAL_POTION_AMOUNT,
  HURRY_UP_ELAPSED_SEC,
  HURRY_UP_SPEED_MULTIPLIER,
  PLAYER_MAX_HP,
  advanceClock,
  applyDamage,
  applyHeal,
  computeRoomClockFromStart,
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

  it('sincroniza reloj de sala Co-op desde startedAt contemplando 1.5x y Anti-Piloto', () => {
    const startMs = Date.parse('2026-12-13T00:00:00Z')
    // A los 40s reales en límite 180s
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 40_000, 180)).toEqual({
      elapsed: 40,
      remaining: 140,
      hurryUp: false,
      antiActive: false,
      expired: false,
    })
    // A los 90s reales activa HURRY UP exacto
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 90_000, 180)).toEqual({
      elapsed: 90,
      remaining: 90,
      hurryUp: true,
      antiActive: false,
      expired: false,
    })
    // A los 110s reales = 90 + 20*1.5 = 120s de reloj => 60s restantes => Anti-Piloto activo
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 110_000, 180)).toEqual({
      elapsed: 120,
      remaining: 60,
      hurryUp: true,
      antiActive: true,
      expired: false,
    })
    // A los 150s reales = 90 + 60*1.5 = 180s => expirado
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 150_000, 180)).toEqual({
      elapsed: 180,
      remaining: 0,
      hurryUp: true,
      antiActive: false,
      expired: true,
    })
    // Fecha inválida / futura
    expect(computeRoomClockFromStart('not-a-date', startMs, 180).elapsed).toBe(0)
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs - 5_000, 180).elapsed).toBe(0)
  })

  it('aplica daño y curación respetando límites de salud [0..100]', () => {
    expect(applyDamage(PLAYER_MAX_HP, 25)).toEqual({ hp: 75, defeated: false })
    expect(applyDamage(15, 25)).toEqual({ hp: 0, defeated: true })
    expect(applyDamage(50, -10)).toEqual({ hp: 50, defeated: false })

    expect(applyHeal(40, HEAL_POTION_AMOUNT)).toEqual({ hp: 75, healed: 35 })
    expect(applyHeal(85, HEAL_POTION_AMOUNT)).toEqual({ hp: 100, healed: 15 })
    expect(applyHeal(100, HEAL_POTION_AMOUNT)).toEqual({ hp: 100, healed: 0 })
  })
})
