import Phaser from 'phaser'
import type { LevelPublic, Service } from '../../../shared/level-spec'
import { gameAudio } from '../audio'
import { gameEvents } from '../events'
import { LEFT_BAY, PAD_POS, RIGHT_BAY, STORY_BANNER_RECT, WORLD, rectsIntersect, type MazeWallRect } from '../layout-engine'

interface ActiveOrb {
  sprite: Phaser.GameObjects.Image
  ring: Phaser.GameObjects.Arc
  outerRing: Phaser.GameObjects.Arc
  tag: Phaser.GameObjects.Text
  baseY: number
  remainingMs: number
}

const SPAWN_INTERVAL_MS = 12_000
const ORB_LIFETIME_MS = 6_000
const BLINK_WINDOW_MS = 2_000
const MAX_ACTIVE_ORBS = 3
const COLLECT_RADIUS = 38
const EMPTY_HAND_WARN_COOLDOWN_MS = 1_600

export class HintOrbManager {
  private scene: Phaser.Scene
  private levelPublic: LevelPublic
  private catalog: Map<string, Service>
  private unlockedHintIds: Set<string>
  private mazeWalls: ReadonlyArray<MazeWallRect>
  private activeOrbs: ActiveOrb[] = []
  private spawnTimerMs = 4_000
  private warnCooldownMs = 0
  private bubbleBg: Phaser.GameObjects.Rectangle | null = null
  private bubbleText: Phaser.GameObjects.Text | null = null
  private bubbleTimerMs = 0

  constructor(
    scene: Phaser.Scene,
    levelPublic: LevelPublic,
    catalog: Map<string, Service>,
    unlockedHintIds: readonly string[],
    mazeWalls: ReadonlyArray<MazeWallRect> = [],
  ) {
    this.scene = scene
    this.levelPublic = levelPublic
    this.catalog = catalog
    this.unlockedHintIds = new Set(unlockedHintIds)
    this.mazeWalls = mazeWalls
  }

  private resolveHintForService(serviceId: string): { hintId: string; text: string } | null {
    const levelHint = this.levelPublic.hints.find((h) => h.serviceId === serviceId)
    if (levelHint) {
      return { hintId: levelHint.id, text: levelHint.text }
    }
    const svc = this.catalog.get(serviceId)
    if (svc) {
      return { hintId: `h-svc-${serviceId}`, text: svc.oneLiner }
    }
    return null
  }

  private hasPendingLevelHints(): boolean {
    return this.levelPublic.cards.some((card) => {
      const resolved = this.resolveHintForService(card.serviceId)
      return resolved !== null && !this.unlockedHintIds.has(resolved.hintId)
    })
  }

  update(
    delta: number,
    playerX: number,
    playerY: number,
    elapsedTimeMs: number,
    heldServiceId: string | null,
  ): void {
    if (this.warnCooldownMs > 0) {
      this.warnCooldownMs -= delta
    }

    if (this.bubbleTimerMs > 0) {
      this.bubbleTimerMs -= delta
      if (this.bubbleTimerMs <= 0) {
        this.clearBubble()
      }
    }

    if (this.hasPendingLevelHints() && this.activeOrbs.length < MAX_ACTIVE_ORBS) {
      this.spawnTimerMs += delta
      if (this.spawnTimerMs >= SPAWN_INTERVAL_MS) {
        this.spawnTimerMs = 0
        this.spawnOrb(playerX, playerY)
      }
    }

    for (let i = this.activeOrbs.length - 1; i >= 0; i--) {
      const orb = this.activeOrbs[i]!
      orb.remainingMs -= delta

      if (orb.remainingMs <= 0) {
        this.destroyOrb(i)
        continue
      }

      const bob = Math.sin(elapsedTimeMs * 0.006 + i) * 4
      const pulse = 1 + Math.sin(elapsedTimeMs * 0.01 + i) * 0.14
      orb.sprite.y = orb.baseY + bob
      orb.ring.y = orb.baseY + bob
      orb.outerRing.y = orb.baseY + bob
      orb.outerRing.setScale(pulse)
      orb.tag.y = orb.baseY + bob + 22

      if (orb.remainingMs <= BLINK_WINDOW_MS) {
        const visible = Math.floor(orb.remainingMs / 130) % 2 === 0
        orb.sprite.setAlpha(visible ? 1 : 0.2)
        orb.ring.setAlpha(visible ? 0.85 : 0.1)
        orb.outerRing.setAlpha(visible ? 0.75 : 0.1)
        orb.tag.setAlpha(visible ? 1 : 0.2)
      }

      if (Math.hypot(playerX - orb.sprite.x, playerY - orb.baseY) <= COLLECT_RADIUS) {
        if (!heldServiceId) {
          if (this.warnCooldownMs <= 0) {
            this.warnCooldownMs = EMPTY_HAND_WARN_COOLDOWN_MS
            gameAudio.playEmptyHandWarn()
            this.showBubble(
              '⚠ No llevas ninguna tarjeta. Agarra un servicio [E] y toca un orbe para recibir su pista.',
              0xff6b2b,
              '#ffd166',
              3_200,
            )
          }
        } else {
          this.collectOrb(i, heldServiceId)
        }
      }
    }
  }

  destroyAll(): void {
    while (this.activeOrbs.length > 0) {
      this.destroyOrb(this.activeOrbs.length - 1)
    }
    this.clearBubble()
  }

  receiveSharedHint(hintId: string, serviceId: string, text: string, foundBy: string): void {
    const isNew = !this.unlockedHintIds.has(hintId)
    this.unlockedHintIds.add(hintId)
    const svc = this.catalog.get(serviceId)
    const svcName = svc?.name ?? serviceId
    if (isNew) {
      gameAudio.playHintForService(serviceId, svc?.category)
    }
    this.showBubble(`🤝 ${foundBy} compartió pista (${svcName}): ${text}`, 0x38e59d, '#f7f0e1', 5_000)
  }

  private spawnOrb(playerX: number, playerY: number): void {
    let ox = 360
    let oy = 180

    for (let attempt = 0; attempt < 25; attempt++) {
      const zone = Math.random()
      const cx =
        zone < 0.35
          ? LEFT_BAY.x + 28 + Math.random() * (LEFT_BAY.w - 56)
          : zone < 0.7
            ? RIGHT_BAY.x + 28 + Math.random() * (RIGHT_BAY.w - 56)
            : 340 + Math.random() * 760
      const cy = 126 + Math.random() * 520

      const farFromPlayer = Math.hypot(cx - playerX, cy - playerY) > 100
      const farFromPad = Math.hypot(cx - PAD_POS.x, cy - PAD_POS.y) > 125
      const farFromOthers = this.activeOrbs.every((o) => Math.hypot(cx - o.sprite.x, cy - o.baseY) > 95)
      const orbBox = { x: cx - 22, y: cy - 22, w: 44, h: 44 }
      const clearOfStory = !rectsIntersect(orbBox, STORY_BANNER_RECT, 6)
      const clearOfWalls = this.mazeWalls.every((w) => !rectsIntersect(orbBox, w.rect, 4))
      if (farFromPlayer && farFromPad && farFromOthers && clearOfStory && clearOfWalls) {
        ox = Math.round(cx)
        oy = Math.round(cy)
        break
      }
    }

    const outerRing = this.scene.add.circle(ox, oy, 23, 0x38bdf8, 0.12).setStrokeStyle(1.5, 0x38bdf8, 0.85).setDepth(38)
    const ring = this.scene.add.circle(ox, oy, 17, 0xffd166, 0.28).setStrokeStyle(2, 0xffd166).setDepth(39)

    const sprite = this.scene.add.image(ox, oy, 'hint-orb').setScale(1.42).setDepth(40)
    const tag = this.scene.add
      .text(ox, oy + 22, 'PISTA', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: '#120e1e',
        padding: { x: 4, y: 1 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setDepth(40)

    this.activeOrbs.push({
      sprite,
      ring,
      outerRing,
      tag,
      baseY: oy,
      remainingMs: ORB_LIFETIME_MS,
    })
  }

  private collectOrb(index: number, heldServiceId: string): void {
    const orb = this.activeOrbs[index]!
    const x = orb.sprite.x
    const y = orb.sprite.y

    this.destroyOrb(index)
    const svc = this.catalog.get(heldServiceId)
    gameAudio.playHintForService(heldServiceId, svc?.category)
    this.spawnBurst(x, y)

    const resolved = this.resolveHintForService(heldServiceId)
    if (!resolved) {
      this.showBubble('💡 No hay pista registrada para la tarjeta en mano.', 0xffd166, '#f7f0e1', 3_000)
      return
    }

    const svcName = this.catalog.get(heldServiceId)?.name ?? heldServiceId
    this.showBubble(`💡 Pista (${svcName}): ${resolved.text}`, 0xffd166, '#f7f0e1', 5_000)

    if (!this.unlockedHintIds.has(resolved.hintId)) {
      this.unlockedHintIds.add(resolved.hintId)
      gameEvents.emit('HINT_COLLECTED', {
        hintId: resolved.hintId,
        serviceId: heldServiceId,
        text: resolved.text,
      })
    }
  }

  private spawnBurst(x: number, y: number): void {
    if (!this.scene.add) return
    const emitter = this.scene.add.particles(x, y, 'pixel-dot', {
      speed: { min: 40, max: 110 },
      scale: { start: 1.8, end: 0 },
      lifespan: 420,
      tint: [0xffd166, 0xff6b2b, 0xf7f0e1],
      quantity: 12,
      emitting: false,
    })
    emitter.setDepth(95)
    emitter.explode(12)
    this.scene.time.delayedCall(480, () => emitter.destroy())
  }

  private showBubble(text: string, borderColor: number, textColor: string, durationMs: number): void {
    this.clearBubble()
    if (!this.scene.add) return
    const bx = WORLD.width / 2
    const by = PAD_POS.y - 60
    this.bubbleBg = this.scene.add
      .rectangle(bx, by, 820, 42, 0x1b162d, 0.96)
      .setStrokeStyle(3, borderColor)
      .setDepth(95)

    this.bubbleText = this.scene.add
      .text(bx, by, text, {
        fontFamily: '"Space Grotesk", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: textColor,
        wordWrap: { width: 790 },
        align: 'center',
      })
      .setResolution(2)
      .setOrigin(0.5, 0.5)
      .setDepth(96)

    this.bubbleTimerMs = durationMs
  }

  private clearBubble(): void {
    this.bubbleBg?.destroy()
    this.bubbleText?.destroy()
    this.bubbleBg = null
    this.bubbleText = null
    this.bubbleTimerMs = 0
  }

  private destroyOrb(index: number): void {
    const orb = this.activeOrbs[index]
    if (!orb) return
    orb.sprite.destroy()
    orb.ring.destroy()
    orb.outerRing.destroy()
    orb.tag.destroy()
    this.activeOrbs.splice(index, 1)
  }
}
