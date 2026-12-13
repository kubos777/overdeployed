import Phaser from 'phaser'
import { PAD_POS, PLAYER_RADIUS, WORLD, type Point } from '../layout-engine'

export interface SpaceSnakeTickResult {
  stolenSlotId: string | null
  stolenColor: number
  playerHit: { x: number; y: number } | null
}

interface NeonPalette {
  outer: number
  core: number
  eye: number
}

interface SnakeUnit {
  id: 'blue' | 'gold'
  palette: NeonPalette
  x: number
  y: number
  angle: number
  speed: number
  segmentCount: number
  growthTimerMs: number
  stealCooldownMs: number
  trail: Point[]
  graphics: Phaser.GameObjects.Graphics
  targetX: number
  targetY: number
  retargetTimerMs: number
}

const INITIAL_SEGMENTS = 6
const MAX_SEGMENTS = 24
const SEGMENT_SPACING = 14
const GROWTH_INTERVAL_MS = 6_500
const STEAL_COOLDOWN_MS = 9_500
const SLOT_STEAL_RADIUS = 32
const BODY_HIT_RADIUS = 11

export class SpaceSnakeManager {
  private scene: Phaser.Scene
  private snakes: SnakeUnit[] = []

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    this.snakes = [
      this.createSnake('blue', { outer: 0x38bdf8, core: 0x1d4ed8, eye: 0xe0f2fe }, 330, 175, 0.4),
      this.createSnake('gold', { outer: 0xffd166, core: 0xff6b2b, eye: 0xfef9c3 }, 1110, 560, Math.PI + 0.3),
    ]
  }

  private createSnake(
    id: 'blue' | 'gold',
    palette: NeonPalette,
    startX: number,
    startY: number,
    startAngle: number,
  ): SnakeUnit {
    const trail: Point[] = []
    for (let i = 0; i < MAX_SEGMENTS * 3; i++) {
      trail.push({
        x: startX - Math.cos(startAngle) * i * 5,
        y: startY - Math.sin(startAngle) * i * 5,
      })
    }
    return {
      id,
      palette,
      x: startX,
      y: startY,
      angle: startAngle,
      speed: id === 'blue' ? 96 : 104,
      segmentCount: INITIAL_SEGMENTS,
      growthTimerMs: GROWTH_INTERVAL_MS,
      stealCooldownMs: 4_000 + (id === 'gold' ? 2_500 : 0),
      trail,
      graphics: this.scene.add.graphics().setDepth(58),
      targetX: id === 'blue' ? 920 : 520,
      targetY: id === 'blue' ? 460 : 240,
      retargetTimerMs: 2_500,
    }
  }

  update(
    delta: number,
    time: number,
    playerX: number,
    playerY: number,
    filledSlots: ReadonlyArray<{ slotId: string; px: number; py: number }>,
  ): SpaceSnakeTickResult {
    let stolenSlotId: string | null = null
    let stolenColor = 0x38bdf8
    let playerHit: { x: number; y: number } | null = null

    const dtSec = delta / 1000

    for (const snake of this.snakes) {
      if (snake.stealCooldownMs > 0) {
        snake.stealCooldownMs -= delta
      }

      snake.growthTimerMs -= delta
      if (snake.growthTimerMs <= 0 && snake.segmentCount < MAX_SEGMENTS) {
        snake.growthTimerMs = GROWTH_INTERVAL_MS
        snake.segmentCount += 1
      }

      // Elegir nuevo objetivo: prioriza algún slot ocupado cuando el cooldown de robo está listo
      snake.retargetTimerMs -= delta
      if (snake.retargetTimerMs <= 0 || Math.hypot(snake.targetX - snake.x, snake.targetY - snake.y) < 42) {
        snake.retargetTimerMs = 2_600 + Math.random() * 1_600
        if (snake.stealCooldownMs <= 1_200 && filledSlots.length > 0 && Math.random() < 0.72) {
          const pickedSlot = filledSlots[Math.floor(Math.random() * filledSlots.length)]!
          snake.targetX = pickedSlot.px
          snake.targetY = pickedSlot.py
        } else {
          snake.targetX = 120 + Math.random() * (WORLD.width - 240)
          snake.targetY = 115 + Math.random() * (WORLD.height - 230)
        }
      }

      // Giro suave con ondulación serpenteante estilo neon
      const desiredAngle = Math.atan2(snake.targetY - snake.y, snake.targetX - snake.x)
      let diff = desiredAngle - snake.angle
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      const turnRate = 2.4 * dtSec
      snake.angle += Phaser.Math.Clamp(diff, -turnRate, turnRate) + Math.sin(time * 0.005 + (snake.id === 'blue' ? 0 : 2)) * 0.03

      snake.x += Math.cos(snake.angle) * snake.speed * dtSec
      snake.y += Math.sin(snake.angle) * snake.speed * dtSec

      // Rebote suave en bordes de la arena y evitar cubrir DEPLOY
      if (snake.x < 70 || snake.x > WORLD.width - 70) {
        snake.angle = Math.PI - snake.angle
        snake.x = Phaser.Math.Clamp(snake.x, 70, WORLD.width - 70)
      }
      if (snake.y < 105 || snake.y > WORLD.height - 95) {
        snake.angle = -snake.angle
        snake.y = Phaser.Math.Clamp(snake.y, 105, WORLD.height - 95)
      }
      if (Math.hypot(snake.x - PAD_POS.x, snake.y - PAD_POS.y) < 88) {
        snake.angle = Math.atan2(snake.y - PAD_POS.y, snake.x - PAD_POS.x)
      }

      // Actualizar estela espacial para los segmentos crecientes
      const lastPt = snake.trail[0]
      if (!lastPt || Math.hypot(snake.x - lastPt.x, snake.y - lastPt.y) >= 5) {
        snake.trail.unshift({ x: snake.x, y: snake.y })
        const maxHistory = MAX_SEGMENTS * 4 + 8
        if (snake.trail.length > maxHistory) {
          snake.trail.length = maxHistory
        }
      }

      // Dibujar cuerpo neón (glow exterior + núcleo vivo + ojos Python)
      const g = snake.graphics
      g.clear()

      const points: Point[] = [{ x: snake.x, y: snake.y }]
      let targetDist = SEGMENT_SPACING
      let accum = 0
      for (let t = 0; t < snake.trail.length - 1 && points.length < snake.segmentCount; t++) {
        const a = snake.trail[t]!
        const b = snake.trail[t + 1]!
        const segLen = Math.hypot(b.x - a.x, b.y - a.y)
        accum += segLen
        if (accum >= targetDist) {
          points.push(b)
          targetDist += SEGMENT_SPACING
        }
      }

      // Cuerpo desde cola hasta cabeza
      for (let i = points.length - 1; i >= 1; i--) {
        const pt = points[i]!
        const ratio = 1 - i / Math.max(2, points.length)
        const rOuter = 7 + ratio * 5
        const rInner = Math.max(3, rOuter - 3.5)
        g.fillStyle(snake.palette.outer, 0.34)
        g.fillCircle(pt.x, pt.y, rOuter + 3)
        g.fillStyle(snake.palette.core, 0.95)
        g.fillCircle(pt.x, pt.y, rOuter)
        g.lineStyle(2, snake.palette.outer, 0.95)
        g.strokeCircle(pt.x, pt.y, rOuter)
        g.fillStyle(0x090612, 0.72)
        g.fillCircle(pt.x, pt.y, rInner * 0.55)
      }

      // Cabeza luminosa con ojos estilo Python neón
      g.fillStyle(snake.palette.outer, 0.42)
      g.fillCircle(snake.x, snake.y, 17)
      g.fillStyle(snake.palette.core, 1)
      g.fillCircle(snake.x, snake.y, 13)
      g.lineStyle(2.5, snake.palette.outer, 1)
      g.strokeCircle(snake.x, snake.y, 13)

      const perpX = -Math.sin(snake.angle) * 5
      const perpY = Math.cos(snake.angle) * 5
      const fwdX = Math.cos(snake.angle) * 4
      const fwdY = Math.sin(snake.angle) * 4
      g.fillStyle(snake.palette.eye, 1)
      g.fillCircle(snake.x + fwdX + perpX, snake.y + fwdY + perpY, 3)
      g.fillCircle(snake.x + fwdX - perpX, snake.y + fwdY - perpY, 3)

      // Comprobar robo de servicio colocado en algún slot
      if (!stolenSlotId && snake.stealCooldownMs <= 0 && filledSlots.length > 0) {
        for (const slot of filledSlots) {
          if (Math.hypot(snake.x - slot.px, snake.y - slot.py) <= SLOT_STEAL_RADIUS) {
            stolenSlotId = slot.slotId
            stolenColor = snake.palette.outer
            snake.stealCooldownMs = STEAL_COOLDOWN_MS
            snake.segmentCount = Math.min(MAX_SEGMENTS, snake.segmentCount + 2)
            snake.angle += Math.PI * 0.65
            snake.targetX = 140 + Math.random() * (WORLD.width - 280)
            snake.targetY = 120 + Math.random() * (WORLD.height - 240)
            break
          }
        }
      }

      // Comprobar colisión de cualquier parte de la serpiente contra el piloto
      if (!playerHit) {
        for (const pt of points) {
          if (Math.hypot(playerX - pt.x, playerY - pt.y) <= PLAYER_RADIUS + BODY_HIT_RADIUS) {
            playerHit = { x: pt.x, y: pt.y }
            break
          }
        }
      }
    }

    return { stolenSlotId, stolenColor, playerHit }
  }

  destroyAll(): void {
    for (const snake of this.snakes) {
      snake.graphics.destroy()
    }
    this.snakes = []
  }
}
