import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import servicesJson from '../../content/services.json'
import { LevelSpecSchema, ServiceSchema, toPublicLevel, type LevelPublic } from '../../shared/level-spec'
import { generateProceduralLevel } from '../../shared/procedural-level'
import {
  DIAGRAM,
  LEFT_BAY,
  PAD_POS,
  PLAYER_SPAWN,
  RIGHT_BAY,
  STORY_BANNER_RECT,
  TITLE_PLAQUE_RECT,
  computeDiagramLayout,
  computeMazeLayout,
  computeWarehouseCardsLayout,
  rectContainedIn,
  rectsIntersect,
  verifyMazeReachability,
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

function assertMazeValid(level: LevelPublic): ReturnType<typeof computeMazeLayout> {
  const diagram = computeDiagramLayout(level)
  const cards = computeWarehouseCardsLayout(level.cards, level.id)
  const maze = computeMazeLayout(level, diagram, cards)

  expect(maze.walls.length, `${level.id}: debe generar muros de laberinto`).toBeGreaterThan(0)
  expect(maze.turboPads.length, `${level.id}: debe incluir zonas turbo`).toBeGreaterThanOrEqual(2)
  expect(maze.asteroids.length, `${level.id}: debe incluir al menos 1 asteroide móvil`).toBeGreaterThanOrEqual(1)

  const minPx = Math.min(...diagram.slots.map((s) => s.px))
  const maxPx = Math.max(...diagram.slots.map((s) => s.px))
  if (diagram.slots.length >= 4) {
    expect(maxPx - minPx, `${level.id}: debe distribuir el diagrama aprovechando el ancho`).toBeGreaterThanOrEqual(
      Math.round(DIAGRAM.w * 0.55),
    )
  }

  for (const pad of maze.turboPads) {
    expect(rectsIntersect(pad.rect, STORY_BANNER_RECT), `${level.id}: ${pad.id} vs story banner`).toBe(false)
    expect(rectsIntersect(pad.rect, TITLE_PLAQUE_RECT), `${level.id}: ${pad.id} vs title`).toBe(false)
  }

  for (const wall of maze.walls) {
    expect(rectsIntersect(wall.rect, STORY_BANNER_RECT), `${level.id}: ${wall.id} vs story banner`).toBe(false)
    expect(rectsIntersect(wall.rect, TITLE_PLAQUE_RECT), `${level.id}: ${wall.id} vs title`).toBe(false)
    expect(
      rectsIntersect(wall.rect, { x: PLAYER_SPAWN.x - 18, y: PLAYER_SPAWN.y - 18, w: 36, h: 36 }),
      `${level.id}: ${wall.id} vs spawn`,
    ).toBe(false)
    expect(
      rectsIntersect(wall.rect, { x: PAD_POS.x - 36, y: PAD_POS.y - 36, w: 72, h: 72 }),
      `${level.id}: ${wall.id} vs pad`,
    ).toBe(false)

    for (const card of cards) {
      expect(rectsIntersect(wall.rect, card.rect), `${level.id}: ${wall.id} vs card ${card.cardId}`).toBe(false)
    }
    for (const slot of diagram.slots) {
      expect(rectsIntersect(wall.rect, slot.socketRect), `${level.id}: ${wall.id} vs ${slot.slotId}`).toBe(false)
      expect(rectsIntersect(wall.rect, slot.roleRect), `${level.id}: ${wall.id} vs role ${slot.slotId}`).toBe(false)
    }
  }

  const bfs = verifyMazeReachability(maze, diagram, cards)
  expect(bfs, `${level.id}: BFS alcanzabilidad falló -> ${bfs.unreachableTargets.join(', ')}`).toEqual({
    ok: true,
    unreachableTargets: [],
  })
  return maze
}

describe('maze layout & BFS reachability invariants', () => {
  it('garantiza alcanzabilidad 100% por BFS incluso con láseres cerrados en los 10 niveles', () => {
    for (let n = 1; n <= 10; n++) {
      const file = resolve(__dirname, `../../content/levels/level-${String(n).padStart(2, '0')}.json`)
      const spec = LevelSpecSchema.parse(JSON.parse(readFileSync(file, 'utf8')) as unknown)
      const maze = assertMazeValid(toPublicLevel(spec))
      if (n === 1) {
        expect(maze.walls.some((w) => w.kind === 'laser')).toBe(false)
        expect(maze.asteroids.length).toBeGreaterThanOrEqual(1)
      }
      if (n >= 2) {
        expect(maze.walls.some((w) => w.kind === 'laser'), `level-0${n} debe tener compuerta láser`).toBe(true)
      }
      if (n >= 3) {
        expect(maze.asteroids.length, `level-${n} debe tener asteroides patrullando`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('garantiza alcanzabilidad 100% por BFS en niveles procedurales de IA (dif 1, 5, 9)', () => {
    const services = ServiceSchema.array().parse(servicesJson)
    for (const difficulty of [1, 5, 9]) {
      const proc = generateProceduralLevel({ topic: 'Amplify', difficulty, seed: 1000 + difficulty }, services)
      assertMazeValid(toPublicLevel(proc))
    }
  })
})
