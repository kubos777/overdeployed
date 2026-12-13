import { describe, expect, it } from 'vitest'
import {
  ANTI_CHAR_REMAINING_SEC,
  HEAL_POTION_AMOUNT,
  HURRY_UP_REMAINING_SEC,
  HURRY_UP_SPEED_MULTIPLIER,
  PLAYER_MAX_HP,
  advanceClock,
  applyDamage,
  applyHeal,
  computeRoomClockFromStart,
  hurryUpTriggerElapsed,
  pickFurthestCorner,
  shouldSpawnAntiCharacter,
  shouldTriggerHurryUp,
} from './hazard-rules'

describe('hazard-rules', () => {
  it('activa HURRY UP cuando resta exactamente 01:30 (90s) en cualquier límite estándar', () => {
    expect(HURRY_UP_REMAINING_SEC).toBe(90)
    // Límite 180s (03:00): dispara en elapsed = 90s (resta 01:30)
    expect(shouldTriggerHurryUp(89.9, 180)).toBe(false)
    expect(shouldTriggerHurryUp(90, 180)).toBe(true)
    // Límite 300s (05:00, Nivel 9): NO dispara en 03:30 restante (90s transcurridos); dispara en 01:30 restante (210s)
    expect(hurryUpTriggerElapsed(300)).toBe(210)
    expect(shouldTriggerHurryUp(90, 300)).toBe(false)
    expect(shouldTriggerHurryUp(209.9, 300)).toBe(false)
    expect(shouldTriggerHurryUp(210, 300)).toBe(true)
    // Límite 360s (06:00, Nivel 10): dispara en 01:30 restante (270s)
    expect(hurryUpTriggerElapsed(360)).toBe(270)
    expect(shouldTriggerHurryUp(269, 360)).toBe(false)
    expect(shouldTriggerHurryUp(270, 360)).toBe(true)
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

    // Nivel 9 (300s): 90s reales todavía faltan 03:30 => NO hurryUp; 210s reales resta 01:30 => SÍ hurryUp
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 90_000, 300).hurryUp).toBe(false)
    expect(computeRoomClockFromStart('2026-12-13T00:00:00Z', startMs + 210_000, 300)).toEqual({
      elapsed: 210,
      remaining: 90,
      hurryUp: true,
      antiActive: false,
      expired: false,
    })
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
