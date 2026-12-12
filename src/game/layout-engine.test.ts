import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import servicesJson from '../../content/services.json'
import { LevelSpecSchema, ServiceSchema, toPublicLevel, type LevelPublic } from '../../shared/level-spec'
import { generateProceduralLevel } from '../../shared/procedural-level'
import {
  LEFT_BAY,
  RIGHT_BAY,
  TITLE_PLAQUE_RECT,
  computeDiagramLayout,
  computeWarehouseCardsLayout,
  rectContainedIn,
  rectsIntersect,
} from './layout-engine'

function assertNoOverlaps(level: LevelPublic): void {
  const diagram = computeDiagramLayout(level)
  const cards = computeWarehouseCardsLayout(level.cards, level.id)

  // 1. Sockets entre sí y respecto a placas de rol / título
  for (let i = 0; i < diagram.slots.length; i++) {
    const a = diagram.slots[i]!
    expect(rectsIntersect(a.socketRect, TITLE_PLAQUE_RECT), `${level.id}:${a.slotId} vs title`).toBe(false)
    expect(rectsIntersect(a.socketRect, a.roleRect), `${level.id}:${a.slotId} vs own role`).toBe(false)
    expect(rectsIntersect(a.roleRect, TITLE_PLAQUE_RECT), `${level.id}:${a.slotId} role vs title`).toBe(false)

    for (let j = i + 1; j < diagram.slots.length; j++) {
      const b = diagram.slots[j]!
      expect(rectsIntersect(a.socketRect, b.socketRect), `${level.id}:${a.slotId} vs ${b.slotId} socket`).toBe(false)
      expect(rectsIntersect(a.socketRect, b.roleRect), `${level.id}:${a.slotId} socket vs ${b.slotId} role`).toBe(false)
      expect(rectsIntersect(b.socketRect, a.roleRect), `${level.id}:${b.slotId} socket vs ${a.slotId} role`).toBe(false)
      expect(rectsIntersect(a.roleRect, b.roleRect), `${level.id}:${a.slotId} vs ${b.slotId} role`).toBe(false)
    }
  }

  // 2. Etiquetas de aristas sin colisiones con sockets, roles, título u otras etiquetas
  const edgeRects = diagram.edges.map((e) => e.labelRect).filter((r): r is NonNullable<typeof r> => r !== null)
  for (let i = 0; i < edgeRects.length; i++) {
    const r = edgeRects[i]!
    expect(rectsIntersect(r, TITLE_PLAQUE_RECT), `${level.id}: edge[${i}] vs title`).toBe(false)
    for (const s of diagram.slots) {
      expect(rectsIntersect(r, s.socketRect), `${level.id}: edge[${i}] vs ${s.slotId} socket`).toBe(false)
      expect(rectsIntersect(r, s.roleRect), `${level.id}: edge[${i}] vs ${s.slotId} role`).toBe(false)
    }
    for (let j = i + 1; j < edgeRects.length; j++) {
      expect(rectsIntersect(r, edgeRects[j]!), `${level.id}: edge[${i}] vs edge[${j}]`).toBe(false)
    }
  }

  // 3. Tarjetas en almacén sin solapamientos y dentro de su bahía
  for (let i = 0; i < cards.length; i++) {
    const a = cards[i]!
    const bay = a.side === 'left' ? LEFT_BAY : RIGHT_BAY
    expect(rectContainedIn(a.rect, bay), `${level.id}: ${a.cardId} inside ${a.side} bay`).toBe(true)
    for (let j = i + 1; j < cards.length; j++) {
      const b = cards[j]!
      expect(rectsIntersect(a.rect, b.rect), `${level.id}: card ${a.cardId} vs ${b.cardId}`).toBe(false)
    }
  }
}

describe('layout-engine anti-overlap invariants', () => {
  it('mantiene 0 solapamientos en los 10 niveles fijos', () => {
    for (let n = 1; n <= 10; n++) {
      const file = resolve(__dirname, `../../content/levels/level-${String(n).padStart(2, '0')}.json`)
      const spec = LevelSpecSchema.parse(JSON.parse(readFileSync(file, 'utf8')) as unknown)
      assertNoOverlaps(toPublicLevel(spec))
    }
  })

  it('mantiene 0 solapamientos en niveles procedurales de IA', () => {
    const services = ServiceSchema.array().parse(servicesJson)
    const proc = generateProceduralLevel({ topic: 'Amplify', difficulty: 9, seed: 4242 }, services)
    assertNoOverlaps(toPublicLevel(proc))
  })
})
