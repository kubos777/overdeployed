import Phaser from 'phaser'
import { pickFurthestCorner } from '../../../shared/hazard-rules'
import { gameAudio } from '../audio'
import { WORLD } from '../layout-engine'

export type CaughtBySource = 'anti-character' | 'spirit'

interface SpiritState {
  container: Phaser.GameObjects.Container
  sprite: Phaser.GameObjects.Image
  aura: Phaser.GameObjects.Arc
  phase: 'pause' | 'lunge'
  phaseTimerMs: number
  dirX: number
  dirY: number
  remainingMs: number
  walkTimerMs: number
  walkFrame: number
}

const ANTI_SPEED = 88
const SPIRIT_SPAWN_INTERVAL_MS = 3_800
const SPIRIT_MAX_COUNT = 5
const SPIRIT_LIFETIME_MS = 14_000
const SPIRIT_PAUSE_MS = 750
const SPIRIT_LUNGE_MS = 1_350
const SPIRIT_PAUSE_SPEED = 24
const SPIRIT_LUNGE_SPEED = 108
const SPAWN_GRACE_MS = 1_000

export class AntiCharacterManager {
  private scene: Phaser.Scene
  private skin: string
  private active = false
  private spawnGraceMs = 0
  private spiritSpawnTimerMs = 1_400
  private walkTimerMs = 0
  private walkFrame = 0

  private antiContainer: Phaser.GameObjects.Container | null = null
  private antiSprite: Phaser.GameObjects.Image | null = null
  private antiAura: Phaser.GameObjects.Arc | null = null
  private spirits: SpiritState[] = []

  constructor(scene: Phaser.Scene, skin: string, nickname: string) {
    this.scene = scene
    this.skin = skin
    this.nickname = nickname
  }

  private nickname: string

  isActive(): boolean {
    return this.active
  }

  spawn(playerX: number, playerY: number): void {
    if (this.active) return
    this.active = true
    this.spawnGraceMs = SPAWN_GRACE_MS
    this.spiritSpawnTimerMs = 1_400

    const pos = pickFurthestCorner(playerX, playerY, {
      minX: 110,
      maxX: WORLD.width - 110,
      minY: 130,
      maxY: WORLD.height - 130,
    })

    const aura = this.scene.add
      .circle(0, 0, 56, 0x9b1de8, 0.14)
      .setStrokeStyle(2, 0xff1e56, 0.65)
    const ring = this.scene.add.image(0, 20, 'player-ring').setTint(0xff1e56)
    const sprite = this.scene.add.image(0, 0, `char-${this.skin}-0`).setScale(1.65).setTint(0xd946ef)
    const label = this.scene.add
      .text(0, -36, `💀 ANTI-${this.nickname.toUpperCase()}`, {
        fontFamily: '"Space Grotesk", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ff9eb5',
        backgroundColor: '#1a0614',
        padding: { x: 6, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 1)

    this.antiAura = aura
    this.antiSprite = sprite
    this.antiContainer = this.scene.add
      .container(pos.x, pos.y, [aura, ring, sprite, label])
      .setDepth(62)

    this.spawnBurst(pos.x, pos.y, [0xff1e56, 0x9b1de8, 0xf7f0e1])
    gameAudio.playAntiSpawn()
  }

  update(delta: number, elapsedTimeMs: number, playerX: number, playerY: number): CaughtBySource | null {
    if (!this.active || !this.antiContainer || !this.antiSprite || !this.antiAura) return null

    if (this.spawnGraceMs > 0) {
      this.spawnGraceMs -= delta
      this.antiContainer.setAlpha(Math.floor(this.spawnGraceMs / 110) % 2 === 0 ? 0.55 : 0.95)
    } else {
      this.antiContainer.setAlpha(1)
    }

    // Mover Anti-Piloto hacia el jugador con velocidad constante controlada
    const dx = playerX - this.antiContainer.x
    const dy = playerY - this.antiContainer.y
    const dist = Math.hypot(dx, dy)
    if (dist > 4) {
      const step = (ANTI_SPEED * delta) / 1000
      this.antiContainer.x += (dx / dist) * step
      this.antiContainer.y += (dy / dist) * step
      this.antiSprite.setFlipX(dx < 0)
    }

    // Animación 2-frame + flotado ominoso + aura pulsante
    this.walkTimerMs += delta
    if (this.walkTimerMs >= 180) {
      this.walkTimerMs = 0
      this.walkFrame = this.walkFrame === 0 ? 1 : 0
      this.antiSprite.setTexture(`char-${this.skin}-${this.walkFrame}`)
    }
    this.antiSprite.y = Math.sin(elapsedTimeMs * 0.005) * 3
    this.antiAura.setScale(0.95 + Math.sin(elapsedTimeMs * 0.008) * 0.1)

    // Liberación periódica de espíritus más transparentes
    this.spiritSpawnTimerMs -= delta
    if (this.spiritSpawnTimerMs <= 0) {
      this.spiritSpawnTimerMs = SPIRIT_SPAWN_INTERVAL_MS
      if (this.spirits.length < SPIRIT_MAX_COUNT) {
        this.spawnSpirit(this.antiContainer.x, this.antiContainer.y, playerX, playerY)
      }
    }

    // Actualizar espíritus (acecho pausado -> avance -> pausa...)
    for (let i = this.spirits.length - 1; i >= 0; i--) {
      const sp = this.spirits[i]!
      sp.remainingMs -= delta
      if (sp.remainingMs <= 0) {
        sp.container.destroy()
        this.spirits.splice(i, 1)
        continue
      }

      sp.phaseTimerMs -= delta
      if (sp.phaseTimerMs <= 0) {
        if (sp.phase === 'pause') {
          sp.phase = 'lunge'
          sp.phaseTimerMs = SPIRIT_LUNGE_MS
          const sdx = playerX - sp.container.x
          const sdy = playerY - sp.container.y
          const sd = Math.max(1, Math.hypot(sdx, sdy))
          sp.dirX = sdx / sd
          sp.dirY = sdy / sd
        } else {
          sp.phase = 'pause'
          sp.phaseTimerMs = SPIRIT_PAUSE_MS
        }
      }

      if (sp.phase === 'pause') {
        const sdx = playerX - sp.container.x
        const sdy = playerY - sp.container.y
        const sd = Math.max(1, Math.hypot(sdx, sdy))
        sp.dirX = sdx / sd
        sp.dirY = sdy / sd
        const step = (SPIRIT_PAUSE_SPEED * delta) / 1000
        sp.container.x += sp.dirX * step
        sp.container.y += sp.dirY * step
        sp.container.setAlpha(0.56 + Math.sin(elapsedTimeMs * 0.014 + i) * 0.08)
      } else {
        // Giro suave hacia el objetivo durante el avance pausado
        const sdx = playerX - sp.container.x
        const sdy = playerY - sp.container.y
        const sd = Math.max(1, Math.hypot(sdx, sdy))
        const steer = Math.min(1, (delta / 1000) * 1.4)
        sp.dirX += ((sdx / sd) - sp.dirX) * steer
        sp.dirY += ((sdy / sd) - sp.dirY) * steer
        const norm = Math.max(0.001, Math.hypot(sp.dirX, sp.dirY))
        sp.dirX /= norm
        sp.dirY /= norm

        const step = (SPIRIT_LUNGE_SPEED * delta) / 1000
        sp.container.x += sp.dirX * step
        sp.container.y += sp.dirY * step
        sp.container.setAlpha(0.38 + Math.sin(elapsedTimeMs * 0.009 + i) * 0.08)
      }

      sp.sprite.setFlipX(sp.dirX < 0)
      sp.sprite.y = Math.sin(elapsedTimeMs * 0.007 + i * 1.7) * 2.5

      sp.walkTimerMs += delta
      if (sp.walkTimerMs >= 220) {
        sp.walkTimerMs = 0
        sp.walkFrame = sp.walkFrame === 0 ? 1 : 0
        sp.sprite.setTexture(`char-${this.skin}-${sp.walkFrame}`)
      }

      // Desvanecimiento gradual al final de la vida del espíritu
      if (sp.remainingMs < 2_000) {
        sp.container.setAlpha((sp.remainingMs / 2_000) * 0.45)
      }
    }

    if (this.spawnGraceMs <= 0) {
      if (Math.hypot(playerX - this.antiContainer.x, playerY - this.antiContainer.y) <= 28) {
        return 'anti-character'
      }
      for (const sp of this.spirits) {
        if (Math.hypot(playerX - sp.container.x, playerY - sp.container.y) <= 22) {
          return 'spirit'
        }
      }
    }

    return null
  }

  private spawnSpirit(originX: number, originY: number, playerX: number, playerY: number): void {
    const aura = this.scene.add.circle(0, 0, 24, 0xc084fc, 0.16).setStrokeStyle(1.5, 0xe879f9, 0.55)
    const sprite = this.scene.add
      .image(0, 0, `char-${this.skin}-0`)
      .setScale(1.1)
      .setTint(0xc084fc)
    const container = this.scene.add.container(originX, originY, [aura, sprite]).setDepth(61).setAlpha(0.45)

    const sdx = playerX - originX
    const sdy = playerY - originY
    const sd = Math.max(1, Math.hypot(sdx, sdy))

    this.spirits.push({
      container,
      sprite,
      aura,
      phase: 'pause',
      phaseTimerMs: SPIRIT_PAUSE_MS,
      dirX: sdx / sd,
      dirY: sdy / sd,
      remainingMs: SPIRIT_LIFETIME_MS,
      walkTimerMs: 0,
      walkFrame: 0,
    })

    this.spawnBurst(originX, originY, [0xc084fc, 0xf7f0e1])
    gameAudio.playSpiritSpawn()
  }

  private spawnBurst(x: number, y: number, tint: number[]): void {
    if (!this.scene.add) return
    const emitter = this.scene.add.particles(x, y, 'pixel-dot', {
      speed: { min: 35, max: 110 },
      scale: { start: 1.8, end: 0 },
      lifespan: 420,
      tint,
      quantity: 12,
      emitting: false,
    })
    emitter.setDepth(94)
    emitter.explode(12)
    this.scene.time.delayedCall(480, () => emitter.destroy())
  }

  destroy(): void {
    this.active = false
    this.antiContainer?.destroy()
    this.antiContainer = null
    this.antiSprite = null
    this.antiAura = null
    for (const sp of this.spirits) {
      sp.container.destroy()
    }
    this.spirits = []
  }
}
