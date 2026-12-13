import type { LevelPublic } from '../../shared/level-spec'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Point {
  x: number
  y: number
}

export interface SlotLayoutItem {
  slotId: string
  index: number
  role: string
  px: number
  py: number
  socketRect: Rect
  roleRect: Rect
  rolePlacement: 'below' | 'above'
}

export interface EdgeLayoutItem {
  from: string
  to: string
  label?: string
  points: Point[]
  arrowTip: Point
  arrowAngle: number
  labelPos: Point | null
  labelRect: Rect | null
}

export interface DiagramLayout {
  slots: SlotLayoutItem[]
  slotMap: Record<string, SlotLayoutItem>
  edges: EdgeLayoutItem[]
}

export interface WarehouseCardLayoutItem {
  cardId: string
  serviceId: string
  side: 'left' | 'right'
  x: number
  y: number
  w: number
  h: number
  rect: Rect
}

export const WORLD = { width: 1440, height: 820 } as const
export const LEFT_BAY = { x: 18, y: 74, w: 236, h: 668, centerX: 136 } as const
export const RIGHT_BAY = { x: 1186, y: 74, w: 236, h: 668, centerX: 1304 } as const
export const DIAGRAM = { x: 274, y: 88, w: 892, h: 556 } as const
export const PAD_POS = { x: 720, y: 726 } as const
export const PLAYER_SPAWN: Point = { x: PAD_POS.x, y: PAD_POS.y - 108 }
export const PLAYER_RADIUS = 14
export const SOCKET_SIZE = { w: 74, h: 60 } as const
export const ROLE_BOX_SIZE = { w: 152, h: 34 } as const
export const TITLE_PLAQUE_RECT: Rect = {
  x: DIAGRAM.x + 12,
  y: DIAGRAM.y + 8,
  w: 248,
  h: 32,
}
export const STORY_BANNER_RECT: Rect = {
  x: DIAGRAM.x,
  y: DIAGRAM.y - 36,
  w: DIAGRAM.w,
  h: 36,
}

export function rectsIntersect(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  )
}

export function rectContainedIn(inner: Rect, outer: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.w <= outer.x + outer.w &&
    inner.y + inner.h <= outer.y + outer.h
  )
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function makeSocketRect(px: number, py: number): Rect {
  return {
    x: Math.round(px - SOCKET_SIZE.w / 2),
    y: Math.round(py - SOCKET_SIZE.h / 2),
    w: SOCKET_SIZE.w,
    h: SOCKET_SIZE.h,
  }
}

function makeRoleRect(px: number, py: number, placement: 'below' | 'above'): Rect {
  const x = Math.round(clamp(px - ROLE_BOX_SIZE.w / 2, DIAGRAM.x + 8, DIAGRAM.x + DIAGRAM.w - ROLE_BOX_SIZE.w - 8))
  const y =
    placement === 'below'
      ? Math.round(py + SOCKET_SIZE.h / 2 + 5)
      : Math.round(py - SOCKET_SIZE.h / 2 - ROLE_BOX_SIZE.h - 5)
  return {
    x,
    y,
    w: ROLE_BOX_SIZE.w,
    h: ROLE_BOX_SIZE.h,
  }
}

function clipSegmentToBorder(center: Point, target: Point): Point {
  const dx = target.x - center.x
  const dy = target.y - center.y
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { ...center }
  const halfW = SOCKET_SIZE.w / 2 + 4
  const halfH = SOCKET_SIZE.h / 2 + 4
  if (Math.abs(dx) >= Math.abs(dy)) {
    return {
      x: center.x + Math.sign(dx) * halfW,
      y: center.y,
    }
  }
  return {
    x: center.x,
    y: center.y + Math.sign(dy) * halfH,
  }
}

export function computeDiagramLayout(level: LevelPublic): DiagramLayout {
  const minX = DIAGRAM.x + 106
  const maxX = DIAGRAM.x + DIAGRAM.w - 106
  const minY = DIAGRAM.y + 66
  const maxY = DIAGRAM.y + DIAGRAM.h - 76

  // 1. Estirar y distribuir coordenadas normalizadas para aprovechar toda la mesa Blueprint
  let minRawX = Infinity
  let maxRawX = -Infinity
  let minRawY = Infinity
  let maxRawY = -Infinity
  for (const s of level.slots) {
    if (s.x < minRawX) minRawX = s.x
    if (s.x > maxRawX) maxRawX = s.x
    if (s.y < minRawY) minRawY = s.y
    if (s.y > maxRawY) maxRawY = s.y
  }
  const spanX = maxRawX - minRawX
  const spanY = maxRawY - minRawY

  const coords = level.slots.map((slot, index) => {
    const nx = spanX > 0.05 ? (slot.x - minRawX) / spanX : 0.5
    const ny = spanY > 0.05 ? (slot.y - minRawY) / spanY : 0.5
    return {
      slotId: slot.id,
      index,
      role: slot.role,
      px: Math.round(minX + nx * (maxX - minX)),
      py: Math.round(minY + ny * (maxY - minY)),
    }
  })

  // 2. Separación determinística anti-colisión (socket + espacio reservado para rol)
  const minDx = 170
  const minDy = 118
  for (let iter = 0; iter < 60; iter++) {
    let moved = false

    // Evitar la placa superior izquierda MISSION BLUEPRINT
    for (const item of coords) {
      const sRect = makeSocketRect(item.px, item.py)
      if (rectsIntersect(sRect, TITLE_PLAQUE_RECT, 10)) {
        item.py = Math.max(item.py, TITLE_PLAQUE_RECT.y + TITLE_PLAQUE_RECT.h + SOCKET_SIZE.h / 2 + 16)
        moved = true
      }
    }

    for (let i = 0; i < coords.length; i++) {
      for (let j = i + 1; j < coords.length; j++) {
        const a = coords[i]!
        const b = coords[j]!
        const dx = b.px - a.px
        const dy = b.py - a.py
        const absX = Math.abs(dx)
        const absY = Math.abs(dy)
        if (absX < minDx && absY < minDy) {
          const overlapX = minDx - absX
          const overlapY = minDy - absY
          if (overlapX <= overlapY) {
            const dir = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx)
            const shift = Math.ceil(overlapX / 2) + 1
            a.px = Math.round(clamp(a.px - dir * shift, minX, maxX))
            b.px = Math.round(clamp(b.px + dir * shift, minX, maxX))
          } else {
            const dir = dy === 0 ? 1 : Math.sign(dy)
            const shift = Math.ceil(overlapY / 2) + 1
            a.py = Math.round(clamp(a.py - dir * shift, minY, maxY))
            b.py = Math.round(clamp(b.py + dir * shift, minY, maxY))
          }
          moved = true
        }
      }
    }

    if (!moved) break
  }

  // Fallback de seguridad si aún hubiese pares muy cercanos
  const socketRectsPre = coords.map((c) => makeSocketRect(c.px, c.py))
  for (let i = 0; i < coords.length; i++) {
    for (let j = i + 1; j < coords.length; j++) {
      if (rectsIntersect(socketRectsPre[i]!, socketRectsPre[j]!, 24)) {
        const stepX = (maxX - minX) / 4
        const stepY = (maxY - minY) / 3
        let placed = false
        for (let row = 0; row <= 3 && !placed; row++) {
          for (let col = 0; col <= 4 && !placed; col++) {
            const cx = Math.round(minX + col * stepX)
            const cy = Math.round(minY + row * stepY)
            const testSocket = makeSocketRect(cx, cy)
            const testRole = makeRoleRect(cx, cy, 'below')
            if (rectsIntersect(testSocket, TITLE_PLAQUE_RECT, 8)) continue
            const hitsOther = coords.some((other, k) => {
              if (k === j) return false
              const oSocket = makeSocketRect(other.px, other.py)
              const oRole = makeRoleRect(other.px, other.py, 'below')
              return (
                rectsIntersect(testSocket, oSocket, 18) ||
                rectsIntersect(testSocket, oRole, 8) ||
                rectsIntersect(testRole, oSocket, 8) ||
                rectsIntersect(testRole, oRole, 6)
              )
            })
            if (!hitsOther) {
              coords[j]!.px = cx
              coords[j]!.py = cy
              socketRectsPre[j] = testSocket
              placed = true
            }
          }
        }
      }
    }
  }

  // 3. Ubicar placas de rol (debajo por defecto, arriba si hay cruce)
  const finalSockets = coords.map((c) => makeSocketRect(c.px, c.py))
  const placedRoleRects: Rect[] = []
  const slots: SlotLayoutItem[] = []
  const slotMap: Record<string, SlotLayoutItem> = {}

  for (let i = 0; i < coords.length; i++) {
    const c = coords[i]!
    const below = makeRoleRect(c.px, c.py, 'below')
    const above = makeRoleRect(c.px, c.py, 'above')

    const scoreCandidate = (cand: Rect): number => {
      if (!rectContainedIn(cand, DIAGRAM)) return 100
      let hits = 0
      if (rectsIntersect(cand, TITLE_PLAQUE_RECT, 4)) hits += 5
      for (let k = 0; k < finalSockets.length; k++) {
        if (rectsIntersect(cand, finalSockets[k]!, 3)) hits += 10
      }
      for (const prevRole of placedRoleRects) {
        if (rectsIntersect(cand, prevRole, 3)) hits += 10
      }
      return hits
    }

    const useAbove = scoreCandidate(above) < scoreCandidate(below)
    const chosenPlacement: 'below' | 'above' = useAbove ? 'above' : 'below'
    const roleRect = useAbove ? above : below
    placedRoleRects.push(roleRect)

    const item: SlotLayoutItem = {
      slotId: c.slotId,
      index: c.index,
      role: c.role,
      px: c.px,
      py: c.py,
      socketRect: finalSockets[i]!,
      roleRect,
      rolePlacement: chosenPlacement,
    }
    slots.push(item)
    slotMap[c.slotId] = item
  }

  // 4. Rutas PCB ortogonales y ubicación sin colisión de etiquetas de aristas
  const placedEdgeLabels: Rect[] = []
  const edges: EdgeLayoutItem[] = []

  for (const edge of level.edges) {
    const from = slotMap[edge.from]
    const to = slotMap[edge.to]
    if (!from || !to) continue

    const dx = to.px - from.px
    const dy = to.py - from.py
    const midX = Math.round((from.px + to.px) / 2)
    const rawPts: Point[] =
      Math.abs(dx) < 16 || Math.abs(dy) < 16
        ? [
            { x: from.px, y: from.py },
            { x: to.px, y: to.py },
          ]
        : [
            { x: from.px, y: from.py },
            { x: midX, y: from.py },
            { x: midX, y: to.py },
            { x: to.px, y: to.py },
          ]

    const startBorder = clipSegmentToBorder({ x: from.px, y: from.py }, rawPts[1]!)
    const endBorder = clipSegmentToBorder({ x: to.px, y: to.py }, rawPts[rawPts.length - 2]!)
    const points: Point[] =
      rawPts.length === 2 ? [startBorder, endBorder] : [startBorder, rawPts[1]!, rawPts[2]!, endBorder]

    const prevPt = points[points.length - 2]!
    const arrowTip = points[points.length - 1]!
    const arrowAngle = Math.atan2(arrowTip.y - prevPt.y, arrowTip.x - prevPt.x)

    let labelPos: Point | null = null
    let labelRect: Rect | null = null

    if (edge.label) {
      const labelW = clamp(Math.ceil(edge.label.length * 6.8 + 18), 58, 136)
      const labelH = 22
      const halfW = labelW / 2
      const halfH = labelH / 2

      // Segmentos ordenados del más largo al más corto
      const segs: Array<{ a: Point; b: Point; len: number }> = []
      for (let s = 0; s < points.length - 1; s++) {
        const a = points[s]!
        const b = points[s + 1]!
        segs.push({ a, b, len: Math.hypot(b.x - a.x, b.y - a.y) })
      }
      segs.sort((s1, s2) => s2.len - s1.len)

      const isClear = (cand: Rect): boolean => {
        if (!rectContainedIn(cand, { x: DIAGRAM.x + 8, y: DIAGRAM.y + 8, w: DIAGRAM.w - 16, h: DIAGRAM.h - 16 })) {
          return false
        }
        if (rectsIntersect(cand, TITLE_PLAQUE_RECT, 4)) return false
        for (const s of slots) {
          if (rectsIntersect(cand, s.socketRect, 4)) return false
          if (rectsIntersect(cand, s.roleRect, 4)) return false
        }
        for (const prev of placedEdgeLabels) {
          if (rectsIntersect(cand, prev, 4)) return false
        }
        return true
      }

      const candidates: Point[] = []
      const fracs = [0.5, 0.35, 0.65, 0.22, 0.78]
      const offsets: Array<[number, number]> = [
        [0, 0],
        [0, -18],
        [0, 18],
        [-28, 0],
        [28, 0],
        [0, -34],
        [0, 34],
        [-48, -18],
        [48, -18],
        [-48, 18],
        [48, 18],
      ]

      for (const seg of segs) {
        for (const f of fracs) {
          const bx = seg.a.x + (seg.b.x - seg.a.x) * f
          const by = seg.a.y + (seg.b.y - seg.a.y) * f
          for (const [ox, oy] of offsets) {
            candidates.push({
              x: Math.round(clamp(bx + ox, DIAGRAM.x + halfW + 10, DIAGRAM.x + DIAGRAM.w - halfW - 10)),
              y: Math.round(clamp(by + oy, DIAGRAM.y + halfH + 10, DIAGRAM.y + DIAGRAM.h - halfH - 10)),
            })
          }
        }
      }

      let chosen: Rect | null = null
      let chosenPos: Point | null = null
      for (const pt of candidates) {
        const rect: Rect = {
          x: Math.round(pt.x - halfW),
          y: Math.round(pt.y - halfH),
          w: labelW,
          h: labelH,
        }
        if (isClear(rect)) {
          chosen = rect
          chosenPos = pt
          break
        }
      }

      if (!chosen) {
        // Búsqueda en rejilla ordenada por distancia al punto medio del primer segmento
        const anchor = candidates[0] ?? { x: midX, y: Math.round((from.py + to.py) / 2) }
        const gridPts: Array<{ pt: Point; dist: number }> = []
        for (let gx = DIAGRAM.x + halfW + 12; gx <= DIAGRAM.x + DIAGRAM.w - halfW - 12; gx += 26) {
          for (let gy = DIAGRAM.y + halfH + 12; gy <= DIAGRAM.y + DIAGRAM.h - halfH - 12; gy += 22) {
            const pt = { x: Math.round(gx), y: Math.round(gy) }
            gridPts.push({ pt, dist: Math.hypot(pt.x - anchor.x, pt.y - anchor.y) })
          }
        }
        gridPts.sort((p1, p2) => p1.dist - p2.dist)
        for (const { pt } of gridPts) {
          const rect: Rect = {
            x: Math.round(pt.x - halfW),
            y: Math.round(pt.y - halfH),
            w: labelW,
            h: labelH,
          }
          if (isClear(rect)) {
            chosen = rect
            chosenPos = pt
            break
          }
        }
      }

      if (chosen && chosenPos) {
        labelRect = chosen
        labelPos = chosenPos
        placedEdgeLabels.push(chosen)
      }
    }

    edges.push({
      from: edge.from,
      to: edge.to,
      label: edge.label,
      points,
      arrowTip,
      arrowAngle,
      labelPos,
      labelRect,
    })
  }

  return { slots, slotMap, edges }
}

export function computeWarehouseCardsLayout(
  cards: ReadonlyArray<LevelPublic['cards'][number]>,
  levelId: string,
): WarehouseCardLayoutItem[] {
  let seed = 0
  for (let i = 0; i < levelId.length; i++) {
    seed = (seed * 31 + levelId.charCodeAt(i)) >>> 0
  }
  const nextRand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }

  const shuffled = [...cards]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1))
    const tmp = shuffled[i]!
    shuffled[i] = shuffled[j]!
    shuffled[j] = tmp
  }

  const leftCount = Math.ceil(shuffled.length / 2)
  const rightCount = shuffled.length - leftCount

  const layoutSide = (side: 'left' | 'right', sideCards: typeof shuffled): WarehouseCardLayoutItem[] => {
    const total = sideCards.length
    const bay = side === 'left' ? LEFT_BAY : RIGHT_BAY
    const cardW = 208
    const cardH = total <= 6 ? 56 : total <= 8 ? 50 : 46
    const topY = bay.y + 38 + Math.ceil(cardH / 2)
    const bottomY = bay.y + bay.h - 16 - Math.ceil(cardH / 2)

    return sideCards.map((card, idx) => {
      const y =
        total === 1 ? Math.round((topY + bottomY) / 2) : Math.round(topY + (idx * (bottomY - topY)) / (total - 1))
      const x = bay.centerX
      const rect: Rect = {
        x: Math.round(x - cardW / 2),
        y: Math.round(y - cardH / 2),
        w: cardW,
        h: cardH,
      }
      return {
        cardId: card.cardId,
        serviceId: card.serviceId,
        side,
        x,
        y,
        w: cardW,
        h: cardH,
        rect,
      }
    })
  }

  return [
    ...layoutSide('left', shuffled.slice(0, leftCount)),
    ...(rightCount > 0 ? layoutSide('right', shuffled.slice(leftCount)) : []),
  ]
}

export interface MazeWallRect {
  id: string
  rect: Rect
  kind: 'wall' | 'laser'
  orientation: 'h' | 'v'
  periodSec?: number
  openRatio?: number
  phaseOffsetSec?: number
}

export interface TurboPadItem {
  id: string
  rect: Rect
  dirX: number
  dirY: number
}

export interface PatrolAsteroidItem {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  speed: number
  phase: number
  radius: number
}

export interface MazeLayout {
  walls: MazeWallRect[]
  turboPads: TurboPadItem[]
  asteroids: PatrolAsteroidItem[]
  tierLabel: string
}

export type LaserGateState = 'open' | 'warning' | 'closed'

export function isLaserGateActive(wall: MazeWallRect, elapsedSec: number): LaserGateState {
  if (wall.kind !== 'laser') return 'closed'
  const period = wall.periodSec ?? 6.4
  const openRatio = wall.openRatio ?? 0.52
  const phase = wall.phaseOffsetSec ?? 0
  const t = (((elapsedSec + phase) % period) + period) % period
  const openDuration = period * openRatio
  if (t < openDuration - 0.75) return 'open'
  if (t < openDuration) return 'warning'
  return 'closed'
}

export function circleIntersectsRect(cx: number, cy: number, radius: number, r: Rect): boolean {
  const nearestX = clamp(cx, r.x, r.x + r.w)
  const nearestY = clamp(cy, r.y, r.y + r.h)
  const dx = cx - nearestX
  const dy = cy - nearestY
  return dx * dx + dy * dy < radius * radius
}

export function verifyMazeReachability(
  maze: MazeLayout,
  diagram: DiagramLayout,
  cards: ReadonlyArray<WarehouseCardLayoutItem>,
): { ok: boolean; unreachableTargets: string[] } {
  const step = 12
  const cols = Math.floor(WORLD.width / step)
  const rows = Math.floor(WORLD.height / step)
  const total = cols * rows
  const blocked = new Uint8Array(total)

  for (let r = 0; r < rows; r++) {
    const cy = r * step + step / 2
    for (let c = 0; c < cols; c++) {
      const cx = c * step + step / 2
      if (cx < 28 || cx > WORLD.width - 28 || cy < 62 || cy > WORLD.height - 62) {
        blocked[r * cols + c] = 1
        continue
      }
      for (const wall of maze.walls) {
        if (circleIntersectsRect(cx, cy, PLAYER_RADIUS, wall.rect)) {
          blocked[r * cols + c] = 1
          break
        }
      }
    }
  }

  const startCol = Math.floor(PLAYER_SPAWN.x / step)
  const startRow = Math.floor(PLAYER_SPAWN.y / step)
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0

  const startIdx = startRow * cols + startCol
  if (blocked[startIdx] === 0) {
    visited[startIdx] = 1
    queue[tail++] = startIdx
  }

  while (head < tail) {
    const curr = queue[head++]!
    const cr = Math.floor(curr / cols)
    const cc = curr % cols
    const neighbors = [
      cr > 0 ? curr - cols : -1,
      cr + 1 < rows ? curr + cols : -1,
      cc > 0 ? curr - 1 : -1,
      cc + 1 < cols ? curr + 1 : -1,
    ]
    for (const next of neighbors) {
      if (next >= 0 && blocked[next] === 0 && visited[next] === 0) {
        visited[next] = 1
        queue[tail++] = next
      }
    }
  }

  const canReachPoint = (tx: number, ty: number, radius: number): boolean => {
    const minC = Math.max(0, Math.floor((tx - radius) / step))
    const maxC = Math.min(cols - 1, Math.floor((tx + radius) / step))
    const minR = Math.max(0, Math.floor((ty - radius) / step))
    const maxR = Math.min(rows - 1, Math.floor((ty + radius) / step))
    for (let r = minR; r <= maxR; r++) {
      const cy = r * step + step / 2
      for (let c = minC; c <= maxC; c++) {
        if (visited[r * cols + c] !== 1) continue
        const cx = c * step + step / 2
        if (Math.hypot(cx - tx, cy - ty) <= radius) {
          return true
        }
      }
    }
    return false
  }

  const unreachableTargets: string[] = []
  for (const card of cards) {
    if (!canReachPoint(card.x, card.y, 46)) {
      unreachableTargets.push(`card:${card.cardId}`)
    }
  }
  for (const slot of diagram.slots) {
    if (!canReachPoint(slot.px, slot.py, 46)) {
      unreachableTargets.push(`slot:${slot.slotId}`)
    }
  }
  if (!canReachPoint(PAD_POS.x, PAD_POS.y, 60)) {
    unreachableTargets.push('pad:deploy')
  }

  return { ok: unreachableTargets.length === 0, unreachableTargets }
}

export function computeMazeLayout(
  level: LevelPublic,
  diagram: DiagramLayout,
  cards: ReadonlyArray<WarehouseCardLayoutItem>,
): MazeLayout {
  const tier = level.order >= 1 && level.order <= 10 ? level.order : Math.max(1, Math.min(10, level.difficulty))
  const walls: MazeWallRect[] = []

  const arenaBounds: Rect = { x: 24, y: 64, w: WORLD.width - 48, h: WORLD.height - 128 }
  const padKeepout: Rect = { x: PAD_POS.x - 68, y: PAD_POS.y - 44, w: 136, h: 88 }
  const spawnKeepout: Rect = { x: PLAYER_SPAWN.x - 36, y: PLAYER_SPAWN.y - 36, w: 72, h: 72 }

  const isWallSafe = (rect: Rect, slotPad = 14): boolean => {
    if (!rectContainedIn(rect, arenaBounds)) return false
    if (rectsIntersect(rect, STORY_BANNER_RECT, 4)) return false
    if (rectsIntersect(rect, TITLE_PLAQUE_RECT, 10)) return false
    if (rectsIntersect(rect, padKeepout, 4)) return false
    if (rectsIntersect(rect, spawnKeepout, 4)) return false
    for (const c of cards) {
      if (rectsIntersect(rect, c.rect, 2)) return false
    }
    for (const s of diagram.slots) {
      if (rectsIntersect(rect, s.socketRect, slotPad)) return false
      if (rectsIntersect(rect, s.roleRect, Math.max(10, slotPad - 4))) return false
    }
    for (const existing of walls) {
      if (rectsIntersect(rect, existing.rect, 0)) return false
    }
    return true
  }

  // 1. Mamparos divisores entre las bahías laterales y la arena central (siempre con 2-3 puertas amplias)
  const buildDivider = (
    side: 'left' | 'right',
    x: number,
    doors: Array<{ y: number; h: number; laser?: { periodSec: number; phaseOffsetSec: number } }>,
  ): void => {
    const sorted = [...doors].sort((a, b) => a.y - b.y)
    let cursor = 74
    const maxBottom = 742
    sorted.forEach((door, idx) => {
      if (door.y > cursor + 16) {
        const seg: MazeWallRect = {
          id: `div-${side}-seg-${idx}`,
          rect: { x, y: cursor, w: 12, h: door.y - cursor },
          kind: 'wall',
          orientation: 'v',
        }
        if (isWallSafe(seg.rect)) walls.push(seg)
      }
      if (door.laser) {
        const gate: MazeWallRect = {
          id: `div-${side}-laser-${idx}`,
          rect: { x: x + 1, y: door.y, w: 10, h: door.h },
          kind: 'laser',
          orientation: 'v',
          periodSec: door.laser.periodSec,
          openRatio: 0.54,
          phaseOffsetSec: door.laser.phaseOffsetSec,
        }
        if (isWallSafe(gate.rect)) walls.push(gate)
      }
      cursor = door.y + door.h
    })
    if (maxBottom > cursor + 16) {
      const tail: MazeWallRect = {
        id: `div-${side}-tail`,
        rect: { x, y: cursor, w: 12, h: maxBottom - cursor },
        kind: 'wall',
        orientation: 'v',
      }
      if (isWallSafe(tail.rect)) walls.push(tail)
    }
  }

  const leftPrimaryDoors: Array<{ y: number; h: number; laser?: { periodSec: number; phaseOffsetSec: number } }> =
    tier % 2 === 1
      ? [
          { y: 156, h: 96 },
          { y: 518, h: 96 },
        ]
      : [
          { y: 214, h: 96 },
          { y: 560, h: 96 },
        ]

  if (tier >= 2) {
    leftPrimaryDoors.push({
      y: 356,
      h: 92,
      laser: { periodSec: Math.max(5.2, 6.8 - tier * 0.14), phaseOffsetSec: 0 },
    })
  }

  const rightPrimaryDoors: Array<{ y: number; h: number; laser?: { periodSec: number; phaseOffsetSec: number } }> =
    tier % 2 === 1
      ? [
          { y: 204, h: 96 },
          { y: 554, h: 96 },
        ]
      : [
          { y: 152, h: 96 },
          { y: 506, h: 96 },
        ]

  if (tier >= 6) {
    rightPrimaryDoors.push({
      y: 364,
      h: 92,
      laser: { periodSec: Math.max(5.2, 6.8 - tier * 0.14), phaseOffsetSec: 3.0 },
    })
  }

  buildDivider('left', 252, leftPrimaryDoors)
  buildDivider('right', 1176, rightPrimaryDoors)

  // 2. Estantes / deflectores alternados dentro de las bahías entre tarjetas
  const addBayBaffles = (side: 'left' | 'right'): void => {
    const bay = side === 'left' ? LEFT_BAY : RIGHT_BAY
    const sideCards = cards.filter((c) => c.side === side).sort((a, b) => a.y - b.y)
    const maxBaffles = tier === 1 ? 1 : tier <= 3 ? 2 : tier <= 6 ? 3 : 4
    let placed = 0
    for (let i = 0; i < sideCards.length - 1 && placed < maxBaffles; i++) {
      const a = sideCards[i]!
      const b = sideCards[i + 1]!
      const gap = b.rect.y - (a.rect.y + a.rect.h)
      if (gap < 22) continue
      const midY = Math.round(a.rect.y + a.rect.h + gap / 2 - 5)
      const anchorInner = (i + (side === 'right' ? 1 : 0) + tier) % 2 === 1
      const wallW = 126
      const wallX =
        side === 'left'
          ? anchorInner
            ? bay.x + bay.w - wallW - 6
            : bay.x + 6
          : anchorInner
            ? bay.x + 6
            : bay.x + bay.w - wallW - 6
      const cand: MazeWallRect = {
        id: `baffle-${side}-${i}`,
        rect: { x: wallX, y: midY, w: wallW, h: 10 },
        kind: 'wall',
        orientation: 'h',
      }
      if (isWallSafe(cand.rect)) {
        walls.push(cand)
        placed++
      }
    }
  }

  addBayBaffles('left')
  addBayBaffles('right')

  // 3. Escudos inferiores en el corredor hacia DEPLOY (desde nivel 2)
  if (tier >= 2) {
    const southShields: Rect[] =
      tier % 2 === 0
        ? [
            { x: 400, y: 656, w: 120, h: 12 },
            { x: 920, y: 656, w: 120, h: 12 },
          ]
        : [
            { x: 356, y: 656, w: 104, h: 12 },
            { x: 980, y: 656, w: 104, h: 12 },
          ]
    southShields.forEach((r, idx) => {
      if (isWallSafe(r)) {
        walls.push({ id: `south-shield-${idx}`, rect: r, kind: 'wall', orientation: 'h' })
      }
    })
  }

  // 4. Pilares tácticos dentro del diagrama (desde nivel 4), sólo si mantienen BFS al 100%
  if (tier >= 4) {
    const interiorCandidates: Array<{ rect: Rect; orientation: 'h' | 'v' }> = [
      { rect: { x: 470, y: 344, w: 12, h: 74 }, orientation: 'v' },
      { rect: { x: 958, y: 344, w: 12, h: 74 }, orientation: 'v' },
      { rect: { x: 676, y: 230, w: 88, h: 12 }, orientation: 'h' },
      { rect: { x: 676, y: 470, w: 88, h: 12 }, orientation: 'h' },
    ]
    const maxInterior = tier >= 8 ? 3 : 2
    let addedInterior = 0
    for (let i = 0; i < interiorCandidates.length && addedInterior < maxInterior; i++) {
      const idx = (i + tier) % interiorCandidates.length
      const cand = interiorCandidates[idx]!
      if (!isWallSafe(cand.rect, 28)) continue
      const trialWall: MazeWallRect = {
        id: `interior-${idx}`,
        rect: cand.rect,
        kind: 'wall',
        orientation: cand.orientation,
      }
      walls.push(trialWall)
      const check = verifyMazeReachability(
        { walls, turboPads: [], asteroids: [], tierLabel: '' },
        diagram,
        cards,
      )
      if (!check.ok) {
        walls.pop()
      } else {
        addedInterior++
      }
    }
  }

  // 5. Zonas Turbo (neón arcade, siempre libres de texto e historia)
  const turboCandidates: TurboPadItem[] = [
    { id: 'turbo-south-w', rect: { x: 506, y: 710, w: 78, h: 28 }, dirX: -1, dirY: 0 },
    { id: 'turbo-south-e', rect: { x: 856, y: 710, w: 78, h: 28 }, dirX: 1, dirY: 0 },
    { id: 'turbo-west-lane', rect: { x: 274, y: 374, w: 28, h: 66 }, dirX: 0, dirY: -1 },
    { id: 'turbo-east-lane', rect: { x: 1138, y: 374, w: 28, h: 66 }, dirX: 0, dirY: 1 },
  ]

  const turboPads = turboCandidates.filter((pad) => {
    if (!rectContainedIn(pad.rect, arenaBounds)) return false
    if (rectsIntersect(pad.rect, STORY_BANNER_RECT, 6)) return false
    if (rectsIntersect(pad.rect, TITLE_PLAQUE_RECT, 6)) return false
    for (const w of walls) {
      if (rectsIntersect(pad.rect, w.rect, 4)) return false
    }
    for (const s of diagram.slots) {
      if (rectsIntersect(pad.rect, s.socketRect, 6) || rectsIntersect(pad.rect, s.roleRect, 4)) return false
    }
    return true
  })

  // 6. Asteroides patrullando corredores (empujan fuerte y restan vida al chocar)
  const asteroids: PatrolAsteroidItem[] = []
  const isAsteroidLaneClear = (x1: number, y1: number, x2: number, y2: number, radius: number): boolean => {
    const minLx = Math.min(x1, x2)
    const maxLx = Math.max(x1, x2)
    const minLy = Math.min(y1, y2)
    const maxLy = Math.max(y1, y2)
    const sweep: Rect = {
      x: minLx - radius,
      y: minLy - radius,
      w: maxLx - minLx + radius * 2,
      h: maxLy - minLy + radius * 2,
    }
    if (rectsIntersect(sweep, TITLE_PLAQUE_RECT, 6)) return false
    if (rectsIntersect(sweep, STORY_BANNER_RECT, 4)) return false
    if (rectsIntersect(sweep, padKeepout, 4)) return false
    if (rectsIntersect(sweep, spawnKeepout, 4)) return false
    for (const w of walls) {
      if (rectsIntersect(sweep, w.rect, 4)) return false
    }
    for (const s of diagram.slots) {
      if (rectsIntersect(sweep, s.socketRect, 6)) return false
    }
    return true
  }

  // Asteroide flanco este (presente desde Sector 1)
  for (const candX of [1150, 1158]) {
    if (isAsteroidLaneClear(candX, 148, candX, 602, 15)) {
      asteroids.push({
        id: 'ast-east',
        x1: candX,
        y1: 148,
        x2: candX,
        y2: 602,
        speed: 0.8 + tier * 0.06,
        phase: 0,
        radius: 15,
      })
      break
    }
  }

  // Asteroide flanco oeste (desde Sector 3, o fallback si el este no cupo)
  if (tier >= 3 || asteroids.length === 0) {
    for (const candX of [290, 282]) {
      if (isAsteroidLaneClear(candX, 166, candX, 602, 15)) {
        asteroids.push({
          id: 'ast-west',
          x1: candX,
          y1: 166,
          x2: candX,
          y2: 602,
          speed: 0.84 + tier * 0.06,
          phase: Math.PI,
          radius: 15,
        })
        break
      }
    }
  }

  // Asteroide corredor sur (sectores 6–10)
  if ((tier >= 6 || asteroids.length === 0) && isAsteroidLaneClear(350, 686, 610, 686, 14)) {
    asteroids.push({
      id: 'ast-south',
      x1: 350,
      y1: 686,
      x2: 610,
      y2: 686,
      speed: 0.95 + Math.max(0, tier - 6) * 0.07,
      phase: Math.PI * 0.5,
      radius: 14,
    })
  }

  const tierLabel =
    tier <= 2 ? 'Órbita con Asteroides' : tier <= 5 ? 'Laberinto Láser' : tier <= 8 ? 'Cinturón Denso' : 'Fortaleza Lunar'

  return { walls, turboPads, asteroids, tierLabel }
}
