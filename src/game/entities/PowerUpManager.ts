import Phaser from 'phaser'
import {
  LEFT_BAY,
  PAD_POS,
  PLAYER_SPAWN,
  RIGHT_BAY,
  STORY_BANNER_RECT,
  rectsIntersect,
  type MazeWallRect,
} from '../layout-engine'

export type PowerUpKind = 'boot' | 'potion'

interface ActivePowerUp {
  kind: PowerUpKind
  sprite: Phaser.GameObjects.Image
  ring: Phaser.GameObjects.Arc
  tag: Phaser.GameObjects.Text
  baseY: number
  remainingMs: number
}

const BOOT_INTERVAL_MS = 26_000
const POTION_INTERVAL_NORMAL_MS = 20_000
const POTION_INTERVAL_URGENT_MS = 12_500
const POWERUP_LIFETIME_MS = 10_000
const BLINK_WINDOW_MS = 2_200
const PICKUP_RADIUS = 36

export class PowerUpManager {
  private scene: Phaser.Scene
  private mazeWalls: ReadonlyArray<MazeWallRect>
  private items: ActivePowerUp[] = []
  private bootTimerMs = 12_500
  private potionTimerMs = 16_000

  constructor(scene: Phaser.Scene, mazeWalls: ReadonlyArray<MazeWallRect> = []) {
    this.scene = scene
    this.mazeWalls = mazeWalls
  }

  update(
    delta: number,
    elapsedTimeMs: number,
    playerX: number,
    playerY: number,
    playerHp: number,
    speedBootsActive: boolean,
  ): PowerUpKind | null {
    const hasBoot = this.items.some((item) => item.kind === 'boot')
    if (!speedBootsActive && !hasBoot) {
      this.bootTimerMs -= delta
      if (this.bootTimerMs <= 0) {
        this.bootTimerMs = BOOT_INTERVAL_MS + Math.random() * 5_000
        this.spawnPowerUp('boot', playerX, playerY)
      }
    }

    const hasPotion = this.items.some((item) => item.kind === 'potion')
    if (!hasPotion) {
      this.potionTimerMs -= delta
      if (this.potionTimerMs <= 0) {
        this.potionTimerMs =
          (playerHp <= 65 ? POTION_INTERVAL_URGENT_MS : POTION_INTERVAL_NORMAL_MS) + Math.random() * 3_500
        this.spawnPowerUp('potion', playerX, playerY)
      }
    }

    let picked: PowerUpKind | null = null

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i]!
      item.remainingMs -= delta
      if (item.remainingMs <= 0) {
        this.destroyItem(i)
        continue
      }

      const bob = Math.sin(elapsedTimeMs * 0.0065 + i * 1.4) * 4
      item.sprite.y = item.baseY + bob
      item.ring.y = item.baseY + bob
      item.tag.y = item.baseY + bob + 20

      if (item.remainingMs <= BLINK_WINDOW_MS) {
        const visible = Math.floor(item.remainingMs / 130) % 2 === 0
        item.sprite.setAlpha(visible ? 1 : 0.25)
        item.ring.setAlpha(visible ? 0.85 : 0.15)
        item.tag.setAlpha(visible ? 1 : 0.25)
      }

      if (!picked && Math.hypot(playerX - item.sprite.x, playerY - item.baseY) <= PICKUP_RADIUS) {
        picked = item.kind
        this.spawnBurst(item.sprite.x, item.baseY, picked === 'boot' ? 0x38bdf8 : 0xff3b6b)
        this.destroyItem(i)
      }
    }

    return picked
  }

  destroyAll(): void {
    while (this.items.length > 0) {
      this.destroyItem(this.items.length - 1)
    }
  }

  private spawnPowerUp(kind: PowerUpKind, playerX: number, playerY: number): void {
    if (!this.scene.add) return
    let px = 720
    let py = 360

    for (let attempt = 0; attempt < 28; attempt++) {
      const zone = Math.random()
      const cx =
        zone < 0.3
          ? LEFT_BAY.x + 30 + Math.random() * (LEFT_BAY.w - 60)
          : zone < 0.6
            ? RIGHT_BAY.x + 30 + Math.random() * (RIGHT_BAY.w - 60)
            : 330 + Math.random() * 780
      const cy = 128 + Math.random() * 540

      const farFromPlayer = Math.hypot(cx - playerX, cy - playerY) > 110
      const farFromPad = Math.hypot(cx - PAD_POS.x, cy - PAD_POS.y) > 115
      const farFromSpawn = Math.hypot(cx - PLAYER_SPAWN.x, cy - PLAYER_SPAWN.y) > 85
      const farFromOthers = this.items.every((o) => Math.hypot(cx - o.sprite.x, cy - o.baseY) > 105)
      const box = { x: cx - 20, y: cy - 20, w: 40, h: 40 }
      const clearOfStory = !rectsIntersect(box, STORY_BANNER_RECT, 6)
      const clearOfWalls = this.mazeWalls.every((w) => !rectsIntersect(box, w.rect, 6))

      if (farFromPlayer && farFromPad && farFromSpawn && farFromOthers && clearOfStory && clearOfWalls) {
        px = Math.round(cx)
        py = Math.round(cy)
        break
      }
    }

    const isBoot = kind === 'boot'
    const ringColor = isBoot ? 0x38bdf8 : 0xff3b6b
    const ring = this.scene.add.circle(px, py, 19, ringColor, 0.22).setStrokeStyle(2, isBoot ? 0xffd166 : 0x38e59d).setDepth(41)
    const sprite = this.scene.add
      .image(px, py, isBoot ? 'powerup-boot' : 'powerup-potion')
      .setScale(1.35)
      .setDepth(42)

    const tag = this.scene.add
      .text(px, py + 20, isBoot ? 'VELOZ' : '+VIDA', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: isBoot ? '#38bdf8' : '#ff9eb5',
        backgroundColor: '#120e1e',
        padding: { x: 4, y: 1 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setDepth(43)

    this.items.push({
      kind,
      sprite,
      ring,
      tag,
      baseY: py,
      remainingMs: POWERUP_LIFETIME_MS,
    })
  }

  private spawnBurst(x: number, y: number, color: number): void {
    if (!this.scene.add) return
    const emitter = this.scene.add.particles(x, y, 'pixel-dot', {
      speed: { min: 45, max: 130 },
      scale: { start: 1.9, end: 0 },
      lifespan: 420,
      tint: [color, 0xffd166, 0xf7f0e1],
      quantity: 14,
      emitting: false,
    })
    emitter.setDepth(95)
    emitter.explode(14)
    this.scene.time.delayedCall(480, () => emitter.destroy())
  }

  private destroyItem(index: number): void {
    const item = this.items[index]
    if (!item) return
    item.sprite.destroy()
    item.ring.destroy()
    item.tag.destroy()
    this.items.splice(index, 1)
  }
}
