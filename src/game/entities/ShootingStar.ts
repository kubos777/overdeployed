import Phaser from 'phaser'
import { gameAudio } from '../audio'
import { PLAYER_RADIUS, WORLD } from '../layout-engine'

interface ActiveMeteor {
  phase: 'telegraph' | 'flight'
  x: number
  y: number
  endX: number
  endY: number
  vx: number
  vy: number
  telegraphMs: number
  trailCooldownMs: number
  guideLine: Phaser.GameObjects.Graphics
  warningDot: Phaser.GameObjects.Arc
  sprite: Phaser.GameObjects.Image | null
}

export interface ShootingStarHit {
  x: number
  y: number
  vx: number
  vy: number
}

const TELEGRAPH_DURATION_MS = 780
const METEOR_SPEED = 560
const METEOR_RADIUS = 13

export class ShootingStarManager {
  private scene: Phaser.Scene
  private tier: number
  private spawnTimerMs: number
  private meteors: ActiveMeteor[] = []

  constructor(scene: Phaser.Scene, levelOrder: number, difficulty: number) {
    this.scene = scene
    this.tier = levelOrder >= 1 && levelOrder <= 10 ? levelOrder : Math.max(1, Math.min(10, difficulty))
    this.spawnTimerMs = 4_200
  }

  private nextIntervalMs(): number {
    const base = Math.max(4_600, 8_800 - this.tier * 360)
    return base + Math.random() * 2_400
  }

  update(delta: number, time: number, playerX: number, playerY: number): ShootingStarHit | null {
    this.spawnTimerMs -= delta
    if (this.spawnTimerMs <= 0 && this.meteors.length < 2) {
      this.spawnTimerMs = this.nextIntervalMs()
      this.spawnMeteor(playerX, playerY)
    }

    let hitResult: ShootingStarHit | null = null

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]!
      if (m.phase === 'telegraph') {
        m.telegraphMs -= delta
        const blink = Math.floor(time / 95) % 2 === 0
        m.guideLine.setAlpha(blink ? 0.55 : 0.16)
        m.warningDot.setScale(blink ? 1.25 : 0.85)
        if (m.telegraphMs <= 0) {
          m.phase = 'flight'
          m.guideLine.destroy()
          m.warningDot.destroy()
          m.sprite = this.scene.add.image(m.x, m.y, 'shooting-star').setScale(1.25).setDepth(74)
        }
        continue
      }

      const stepSec = delta / 1000
      m.x += m.vx * stepSec
      m.y += m.vy * stepSec
      if (m.sprite) {
        m.sprite.setPosition(m.x, m.y)
        m.sprite.rotation += delta * 0.011
      }

      m.trailCooldownMs -= delta
      if (m.trailCooldownMs <= 0 && this.scene.add) {
        m.trailCooldownMs = 36
        const trailDot = this.scene.add.circle(m.x, m.y, 4, 0xffd166, 0.72).setDepth(72)
        this.scene.tweens.add({
          targets: trailDot,
          scale: 0.1,
          alpha: 0,
          duration: 240,
          onComplete: () => trailDot.destroy(),
        })
      }

      if (m.x < -50 || m.x > WORLD.width + 50 || m.y < -50 || m.y > WORLD.height + 50) {
        this.destroyMeteor(i)
        continue
      }

      if (!hitResult && Math.hypot(playerX - m.x, playerY - m.y) <= PLAYER_RADIUS + METEOR_RADIUS) {
        hitResult = { x: m.x, y: m.y, vx: m.vx, vy: m.vy }
        this.destroyMeteor(i)
      }
    }

    return hitResult
  }

  destroyAll(): void {
    while (this.meteors.length > 0) {
      this.destroyMeteor(this.meteors.length - 1)
    }
  }

  private spawnMeteor(playerX: number, playerY: number): void {
    if (!this.scene.add) return
    const edge = Math.floor(Math.random() * 3)
    let sx = 0
    let sy = 0
    let tx = playerX + (Math.random() - 0.5) * 260
    let ty = playerY + (Math.random() - 0.5) * 220

    if (edge === 0) {
      // Desde borde superior
      sx = 220 + Math.random() * (WORLD.width - 440)
      sy = 24
      ty = WORLD.height + 40
      tx = sx + (Math.random() - 0.5) * 420
    } else if (edge === 1) {
      // Desde borde izquierdo
      sx = 18
      sy = 120 + Math.random() * (WORLD.height - 240)
      tx = WORLD.width + 40
      ty = sy + (Math.random() - 0.5) * 300
    } else {
      // Desde borde derecho
      sx = WORLD.width - 18
      sy = 120 + Math.random() * (WORLD.height - 240)
      tx = -40
      ty = sy + (Math.random() - 0.5) * 300
    }

    const dx = tx - sx
    const dy = ty - sy
    const len = Math.max(1, Math.hypot(dx, dy))
    const vx = (dx / len) * METEOR_SPEED
    const vy = (dy / len) * METEOR_SPEED
    const endX = sx + (dx / len) * 1650
    const endY = sy + (dy / len) * 1650

    const guideLine = this.scene.add.graphics().setDepth(71)
    guideLine.lineStyle(2, 0xffd166, 0.5)
    guideLine.lineBetween(sx, sy, endX, endY)

    const warningDot = this.scene.add
      .circle(Phaser.Math.Clamp(sx, 26, WORLD.width - 26), Phaser.Math.Clamp(sy, 46, WORLD.height - 26), 9, 0xff6b2b, 0.85)
      .setStrokeStyle(2, 0xf7f0e1)
      .setDepth(73)

    gameAudio.playMeteorWarn()

    this.meteors.push({
      phase: 'telegraph',
      x: sx,
      y: sy,
      endX,
      endY,
      vx,
      vy,
      telegraphMs: TELEGRAPH_DURATION_MS,
      trailCooldownMs: 0,
      guideLine,
      warningDot,
      sprite: null,
    })
  }

  private destroyMeteor(index: number): void {
    const m = this.meteors[index]
    if (!m) return
    m.guideLine.destroy()
    m.warningDot.destroy()
    m.sprite?.destroy()
    this.meteors.splice(index, 1)
  }
}
