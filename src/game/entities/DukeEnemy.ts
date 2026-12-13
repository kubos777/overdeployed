import Phaser from 'phaser'
import {
  LEFT_BAY,
  PAD_POS,
  PLAYER_RADIUS,
  RIGHT_BAY,
  STORY_BANNER_RECT,
  WORLD,
  rectsIntersect,
  type MazeWallRect,
} from '../layout-engine'

type DukePhase = 'cooldown' | 'appearing' | 'active' | 'disappearing'

interface DukeUnit {
  id: number
  phase: DukePhase
  timerMs: number
  x: number
  y: number
  frame: 0 | 1
  frameTimerMs: number
  sprite: Phaser.GameObjects.Image | null
  ring: Phaser.GameObjects.Arc | null
}

const MAX_DUKES = 3
const DUKE_SPEED = 64
const APPEAR_DURATION_MS = 720
const DISAPPEAR_DURATION_MS = 720
const DUKE_RADIUS = 15

export class DukeEnemyManager {
  private scene: Phaser.Scene
  private mazeWalls: ReadonlyArray<MazeWallRect>
  private units: DukeUnit[] = []

  constructor(scene: Phaser.Scene, mazeWalls: ReadonlyArray<MazeWallRect> = []) {
    this.scene = scene
    this.mazeWalls = mazeWalls
    const initialDelays = [2_800, 7_500, 14_000]
    for (let i = 0; i < MAX_DUKES; i++) {
      this.units.push({
        id: i,
        phase: 'cooldown',
        timerMs: initialDelays[i]!,
        x: 720,
        y: 360,
        frame: 0,
        frameTimerMs: 0,
        sprite: null,
        ring: null,
      })
    }
  }

  update(delta: number, time: number, playerX: number, playerY: number): { x: number; y: number } | null {
    let hitPos: { x: number; y: number } | null = null

    for (const unit of this.units) {
      unit.timerMs -= delta

      if (unit.phase === 'cooldown') {
        if (unit.timerMs <= 0) {
          this.beginAppear(unit, playerX, playerY)
        }
        continue
      }

      if (unit.phase === 'appearing') {
        const progress = Math.max(0, Math.min(1, 1 - unit.timerMs / APPEAR_DURATION_MS))
        unit.sprite?.setAlpha(progress * 0.92).setScale(0.6 + progress * 0.85)
        unit.ring?.setAlpha(0.75 - progress * 0.35).setScale(0.7 + progress * 0.5)
        if (unit.timerMs <= 0) {
          unit.phase = 'active'
          unit.timerMs = 7_500 + Math.random() * 2_200
          unit.sprite?.setAlpha(1).setScale(1.45)
          unit.ring?.setAlpha(0.32).setScale(1)
        }
        continue
      }

      if (unit.phase === 'disappearing') {
        const remainingRatio = Math.max(0, Math.min(1, unit.timerMs / DISAPPEAR_DURATION_MS))
        const blink = Math.floor(time / 85) % 2 === 0
        unit.sprite?.setAlpha(blink ? remainingRatio : remainingRatio * 0.25)
        unit.ring?.setAlpha(remainingRatio * 0.6)
        if (unit.timerMs <= 0) {
          this.clearUnitVisuals(unit)
          unit.phase = 'cooldown'
          unit.timerMs = 2_400 + Math.random() * 2_000
        }
        continue
      }

      // Active: slow drift toward player + 2-frame leg shuffle
      const dx = playerX - unit.x
      const dy = playerY - unit.y
      const dist = Math.hypot(dx, dy)
      if (dist > 4) {
        const step = (DUKE_SPEED * delta) / 1000
        unit.x = Phaser.Math.Clamp(unit.x + (dx / dist) * step, 42, WORLD.width - 42)
        unit.y = Phaser.Math.Clamp(unit.y + (dy / dist) * step, 82, WORLD.height - 70)
      }

      unit.frameTimerMs += delta
      if (unit.frameTimerMs >= 210) {
        unit.frameTimerMs = 0
        unit.frame = unit.frame === 0 ? 1 : 0
        unit.sprite?.setTexture(`boss-duke-${unit.frame}`)
      }

      const bob = Math.sin(time * 0.008 + unit.id) * 2
      unit.sprite?.setPosition(unit.x, unit.y + bob).setFlipX(dx < 0)
      unit.ring?.setPosition(unit.x, unit.y + bob)

      if (!hitPos && dist <= PLAYER_RADIUS + DUKE_RADIUS) {
        hitPos = { x: unit.x, y: unit.y }
        unit.phase = 'disappearing'
        unit.timerMs = DISAPPEAR_DURATION_MS
      } else if (unit.timerMs <= 0) {
        unit.phase = 'disappearing'
        unit.timerMs = DISAPPEAR_DURATION_MS
      }
    }

    return hitPos
  }

  destroyAll(): void {
    for (const unit of this.units) {
      this.clearUnitVisuals(unit)
    }
    this.units = []
  }

  private beginAppear(unit: DukeUnit, playerX: number, playerY: number): void {
    if (!this.scene.add) return
    let sx = 720
    let sy = 360

    for (let attempt = 0; attempt < 25; attempt++) {
      const zone = Math.random()
      const cx =
        zone < 0.25
          ? LEFT_BAY.x + 36 + Math.random() * (LEFT_BAY.w - 72)
          : zone < 0.5
            ? RIGHT_BAY.x + 36 + Math.random() * (RIGHT_BAY.w - 72)
            : 320 + Math.random() * 800
      const cy = 128 + Math.random() * 540

      const farFromPlayer = Math.hypot(cx - playerX, cy - playerY) > 155
      const farFromPad = Math.hypot(cx - PAD_POS.x, cy - PAD_POS.y) > 120
      const box = { x: cx - 22, y: cy - 22, w: 44, h: 44 }
      const clearOfStory = !rectsIntersect(box, STORY_BANNER_RECT, 6)
      const clearOfWalls = this.mazeWalls.every((w) => !rectsIntersect(box, w.rect, 6))
      if (farFromPlayer && farFromPad && clearOfStory && clearOfWalls) {
        sx = Math.round(cx)
        sy = Math.round(cy)
        break
      }
    }

    unit.x = sx
    unit.y = sy
    unit.frame = 0
    unit.frameTimerMs = 0
    unit.phase = 'appearing'
    unit.timerMs = APPEAR_DURATION_MS

    unit.ring = this.scene.add.circle(sx, sy, 22, 0xef4444, 0.2).setStrokeStyle(2, 0xf7f0e1).setDepth(57)
    unit.sprite = this.scene.add.image(sx, sy, 'boss-duke-0').setAlpha(0.1).setScale(0.6).setDepth(58)
  }

  private clearUnitVisuals(unit: DukeUnit): void {
    unit.sprite?.destroy()
    unit.ring?.destroy()
    unit.sprite = null
    unit.ring = null
  }
}
