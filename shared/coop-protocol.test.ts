import { describe, expect, it } from 'vitest'
import {
  COOP_MAX_MEMBERS,
  COOP_PINGS,
  CoopEventSchema,
  generateRoomCode,
  normalizeRoomCode,
  parseCoopHints,
  parseCoopMembers,
  parseCoopPlacements,
} from './coop-protocol'

describe('coop-protocol', () => {
  it('genera códigos de sala de 5 caracteres sin caracteres ambiguos', () => {
    for (let i = 0; i < 40; i++) {
      const code = generateRoomCode()
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{5}$/)
      expect(code).not.toMatch(/[0O1I]/)
    }
    expect(normalizeRoomCode(' ab-7k 9 ')).toBe('AB7K9')
    expect(COOP_MAX_MEMBERS).toBe(4)
    expect(COOP_PINGS).toHaveLength(4)
  })

  it('valida eventos discriminados Co-op con zod', () => {
    const move = CoopEventSchema.parse({
      kind: 'MOVE',
      x: 420,
      y: 310,
      vx: 1,
      vy: 0,
      skin: 'kiro',
      color: '#38e59d',
      nickname: 'kubito',
      heldCardId: 'card-1',
      heldServiceId: 'lambda',
    })
    expect(move.kind).toBe('MOVE')

    const hint = CoopEventSchema.parse({
      kind: 'HINT_SHARED',
      hintId: 'h-1',
      serviceId: 's3',
      text: 'Almacena objetos y estáticos',
      foundBy: 'Ana',
    })
    expect(hint.kind).toBe('HINT_SHARED')

    const clockSync = CoopEventSchema.parse({
      kind: 'CLOCK_SYNC',
      elapsedSec: 94.5,
      remainingSec: 86,
      hurryUp: true,
      antiActive: false,
    })
    expect(clockSync.kind).toBe('CLOCK_SYNC')

    const timeExpired = CoopEventSchema.parse({
      kind: 'TIME_SYNC_EXPIRED',
      levelId: 'level-02',
    })
    expect(timeExpired.kind).toBe('TIME_SYNC_EXPIRED')

    expect(() =>
      CoopEventSchema.parse({
        kind: 'UNKNOWN',
      }),
    ).toThrow()
  })

  it('parsea listas y mapas JSON de sala de forma segura ante entradas corruptas', () => {
    const members = parseCoopMembers(
      JSON.stringify([{ userId: 'u1', nickname: 'kubito', color: '#ffd166', skin: 'cody', joinedAt: '2026-12-12T00:00:00Z' }]),
    )
    expect(members).toHaveLength(1)
    expect(parseCoopMembers('{invalido')).toEqual([])

    expect(parseCoopPlacements('{"s1":"c1"}')).toEqual({ s1: 'c1' })
    expect(parseCoopPlacements('no-json')).toEqual({})

    const hints = parseCoopHints(
      JSON.stringify([{ hintId: 'h1', serviceId: 'iam', text: 'Permisos mínimos', foundBy: 'kubito' }]),
    )
    expect(hints).toHaveLength(1)
    expect(parseCoopHints('null')).toEqual([])
  })
})
