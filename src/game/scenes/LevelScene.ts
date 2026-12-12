import Phaser from 'phaser'
import type { LevelPublic } from '../../../shared/level-spec'
import { gameEvents } from '../events'

interface SlotState {
  slotId: string
  px: number
  py: number
  cardId: string | null
  circle: Phaser.GameObjects.Arc
  text: Phaser.GameObjects.Text
  placeArc: Phaser.GameObjects.Arc
}

interface CardState {
  cardId: string
  serviceId: string
  x: number
  y: number
  heldBy: string | null
  placedIn: string | null
  rect: Phaser.GameObjects.Rectangle
  label: Phaser.GameObjects.Text
}

/** Deterministic color from a string — produces a Phaser-friendly 0xRRGGBB number */
function hashColor(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  // Keep hue-ish range: mid-saturation colors
  const r = ((hash >> 16) & 0xff) | 0x40
  const g = ((hash >> 8) & 0xff) | 0x40
  const b = (hash & 0xff) | 0x40
  return (Math.min(r, 0xff) << 16) | (Math.min(g, 0xff) << 8) | Math.min(b, 0xff)
}

const DIAGRAM = { x: 240, y: 80, w: 480, h: 400 }
const SPEED = 160
const PICKUP_RADIUS = 48
const PLACE_HOLD_TIME = 0.6
const DEPLOY_HOLD_TIME = 1.0
const DEPLOY_RADIUS = 64

export class LevelScene extends Phaser.Scene {
  private levelPublic!: LevelPublic
  private slotStates: SlotState[] = []
  private cardStates: CardState[] = []
  private player!: Phaser.GameObjects.Rectangle
  private deployStation!: Phaser.GameObjects.Rectangle
  private deployProgressArc!: Phaser.GameObjects.Arc

  private heldCard: CardState | null = null
  private placements: Record<string, string> = {}
  private placeProgress = 0
  private deployProgress = 0
  private elapsed = 0
  private lastTickSecond = 0
  private activeNearSlot: SlotState | null = null

  // Bound listener stored so it can be removed on shutdown
  private onLoadLevel = (newLevel: LevelPublic): void => {
    this.registry.set('levelPublic', newLevel)
    this.scene.restart()
  }

  // Input keys
  private keys!: {
    W: Phaser.Input.Keyboard.Key
    A: Phaser.Input.Keyboard.Key
    S: Phaser.Input.Keyboard.Key
    D: Phaser.Input.Keyboard.Key
    E: Phaser.Input.Keyboard.Key
    Q: Phaser.Input.Keyboard.Key
    UP: Phaser.Input.Keyboard.Key
    DOWN: Phaser.Input.Keyboard.Key
    LEFT: Phaser.Input.Keyboard.Key
    RIGHT: Phaser.Input.Keyboard.Key
  }

  private eWasDown = false

  constructor() {
    super({ key: 'LevelScene' })
  }

  create(): void {
    const lp = this.registry.get('levelPublic') as LevelPublic | null
    if (!lp) {
      console.error('LevelScene: no levelPublic in registry')
      return
    }
    this.levelPublic = lp
    this.slotStates = []
    this.cardStates = []
    this.heldCard = null
    this.placements = {}
    this.placeProgress = 0
    this.deployProgress = 0
    this.elapsed = 0
    this.lastTickSecond = 0
    this.eWasDown = false
    this.activeNearSlot = null

    this.drawDiagram()
    this.spawnCards()
    this.createPlayer()
    this.createDeployStation()
    this.setupInput()

    // Emit initial slots state
    gameEvents.emit('SLOTS_UPDATED', { filled: 0, total: this.levelPublic.slots.length })

    // LOAD_LEVEL stub: when the lobby sends a new level, restart this scene with that level.
    // This channel is wired here so the event is never silently swallowed during backend integration.
    gameEvents.on('LOAD_LEVEL', this.onLoadLevel)
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  shutdown(): void {
    // Remove the LOAD_LEVEL listener so it isn't duplicated if the scene restarts
    gameEvents.off('LOAD_LEVEL', this.onLoadLevel)
  }

  // ─── Drawing ───────────────────────────────────────────────────────────────

  private drawDiagram(): void {
    // Diagram area background
    this.add
      .rectangle(
        DIAGRAM.x + DIAGRAM.w / 2,
        DIAGRAM.y + DIAGRAM.h / 2,
        DIAGRAM.w,
        DIAGRAM.h,
        0x0d0d1a,
        180,
      )
      .setStrokeStyle(1, 0x303060)

    // Compute pixel positions for all slots first (needed for edges)
    const slotPositions: Record<string, { px: number; py: number }> = {}
    for (const slot of this.levelPublic.slots) {
      const px = DIAGRAM.x + slot.x * DIAGRAM.w
      const py = DIAGRAM.y + slot.y * DIAGRAM.h
      slotPositions[slot.id] = { px, py }
    }

    // Edges (drawn before slots so slots appear on top)
    for (const edge of this.levelPublic.edges) {
      const from = slotPositions[edge.from]
      const to = slotPositions[edge.to]
      if (!from || !to) continue

      const line = this.add.line(0, 0, from.px, from.py, to.px, to.py, 0x4040a0)
      line.setOrigin(0, 0)

      if (edge.label) {
        const mx = (from.px + to.px) / 2
        const my = (from.py + to.py) / 2
        this.add
          .text(mx, my, edge.label, {
            fontSize: '10px',
            color: '#8080cc',
            backgroundColor: '#1a1a2e',
            padding: { x: 2, y: 1 },
          })
          .setOrigin(0.5, 0.5)
      }
    }

    // Slots
    for (const slot of this.levelPublic.slots) {
      const { px, py } = slotPositions[slot.id]!

      const circle = this.add.circle(px, py, 32, 0x2a2a4a)
      circle.setStrokeStyle(2, 0x6060ff)

      const text = this.add
        .text(px, py + 40, slot.role, {
          fontSize: '11px',
          color: '#aaaaff',
          wordWrap: { width: 90 },
          align: 'center',
        })
        .setOrigin(0.5, 0)

      // Progress arc for the 0.6 s placement hold — hidden until the player holds [E] near this slot
      const placeArc = this.add.arc(px, py, 36, 270, 270, false, 0x00ffcc, 0)
      placeArc.setStrokeStyle(3, 0x00ffcc)
      placeArc.setAlpha(0)

      this.slotStates.push({ slotId: slot.id, px, py, cardId: null, circle, text, placeArc })
    }

    // Title
    this.add.text(DIAGRAM.x + DIAGRAM.w / 2, DIAGRAM.y - 20, this.levelPublic.title, {
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5, 1)
  }

  private spawnCards(): void {
    // Seed pseudo-random placement so it's deterministic per level but spread out
    let seed = 0
    for (let i = 0; i < this.levelPublic.id.length; i++) {
      seed = (seed * 31 + this.levelPublic.id.charCodeAt(i)) >>> 0
    }

    const usedPositions: Array<{ x: number; y: number }> = []
    const MIN_DIST = 90

    const nextRand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0xffffffff
    }

    for (const card of this.levelPublic.cards) {
      let cx = 0
      let cy = 0
      let attempts = 0

      do {
        const side = nextRand() < 0.5 ? 'left' : 'right'
        cx = side === 'left'
          ? 20 + Math.floor(nextRand() * 180)
          : 760 + Math.floor(nextRand() * 180)
        cy = 60 + Math.floor(nextRand() * 520)
        attempts++
      } while (
        attempts < 50 &&
        usedPositions.some((p) => Math.hypot(p.x - cx, p.y - cy) < MIN_DIST)
      )

      usedPositions.push({ x: cx, y: cy })

      const color = hashColor(card.serviceId)
      const rect = this.add.rectangle(cx, cy, 80, 40, color)
      rect.setStrokeStyle(1, 0xffffff)

      const label = this.add
        .text(cx, cy, card.serviceId.slice(0, 10), {
          fontSize: '10px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0.5)

      this.cardStates.push({
        cardId: card.cardId,
        serviceId: card.serviceId,
        x: cx,
        y: cy,
        heldBy: null,
        placedIn: null,
        rect,
        label,
      })
    }
  }

  private createPlayer(): void {
    this.player = this.add.rectangle(480, 480, 32, 32, 0x00ff88)
    this.player.setStrokeStyle(2, 0x00aa55)
  }

  private createDeployStation(): void {
    this.deployStation = this.add.rectangle(480, 615, 80, 24, 0xff8800)
    this.add
      .text(480, 615, 'DEPLOY', { fontSize: '11px', color: '#000', fontStyle: 'bold' })
      .setOrigin(0.5, 0.5)

    this.deployProgressArc = this.add.arc(480, 615, 44, 270, 270, false, 0xffcc00, 0)
    this.deployProgressArc.setStrokeStyle(3, 0xffcc00)
  }

  private setupInput(): void {
    this.keys = this.input.keyboard!.addKeys(
      'W,A,S,D,E,Q,UP,DOWN,LEFT,RIGHT',
    ) as typeof this.keys
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  update(_time: number, delta: number): void {
    this.movePlayer(delta)
    this.updateTimer(delta)
    this.handleInteraction(delta)
    this.updateHeldCardPosition()
    this.updateDeployProgressVisual()
    this.updatePlaceProgressVisual(this.activeNearSlot)
  }

  private movePlayer(delta: number): void {
    const k = this.keys
    let vx = 0
    let vy = 0

    if (k.LEFT.isDown || k.A.isDown) vx = -1
    else if (k.RIGHT.isDown || k.D.isDown) vx = 1

    if (k.UP.isDown || k.W.isDown) vy = -1
    else if (k.DOWN.isDown || k.S.isDown) vy = 1

    if (vx !== 0 && vy !== 0) {
      const inv = 1 / Math.sqrt(2)
      vx *= inv
      vy *= inv
    }

    this.player.x = Phaser.Math.Clamp(
      this.player.x + vx * SPEED * delta / 1000,
      16,
      944,
    )
    this.player.y = Phaser.Math.Clamp(
      this.player.y + vy * SPEED * delta / 1000,
      16,
      624,
    )
  }

  private updateTimer(delta: number): void {
    this.elapsed += delta / 1000
    const currentSecond = Math.floor(this.elapsed)
    if (currentSecond > this.lastTickSecond) {
      this.lastTickSecond = currentSecond
      gameEvents.emit('LEVEL_TIMER_TICK', { elapsed: currentSecond })
    }
  }

  private handleInteraction(delta: number): void {
    const k = this.keys
    const eIsDown = k.E.isDown
    const eJustPressed = eIsDown && !this.eWasDown

    const px = this.player.x
    const py = this.player.y

    // [Q] — drop held card
    if (Phaser.Input.Keyboard.JustDown(k.Q) && this.heldCard) {
      this.dropCard(this.heldCard, px, py)
      this.heldCard = null
      this.placeProgress = 0
    }

    // Find nearest card in range (not placed)
    const nearCard = this.nearestCard(px, py, PICKUP_RADIUS)
    // Find nearest slot in range
    const nearSlot = this.nearestSlot(px, py, PICKUP_RADIUS)
    // Check deploy station proximity
    const nearDeploy =
      Math.hypot(px - this.deployStation.x, py - this.deployStation.y) < DEPLOY_RADIUS

    // Track active slot for place-progress arc
    this.activeNearSlot = nearSlot

    if (!this.heldCard) {
      // Pickup
      if (eJustPressed && nearCard) {
        this.heldCard = nearCard
        this.placeProgress = 0
      }
    } else {
      // Near deploy station
      if (nearDeploy) {
        if (eIsDown) {
          this.deployProgress += delta / 1000
          if (this.deployProgress >= DEPLOY_HOLD_TIME) {
            gameEvents.emit('DEPLOY_REQUEST', { placements: { ...this.placements } })
            this.deployProgress = 0
          }
        } else {
          this.deployProgress = 0
        }
      } else if (nearSlot) {
        // Place card into slot
        if (eIsDown) {
          this.placeProgress += delta / 1000
          if (this.placeProgress >= PLACE_HOLD_TIME) {
            this.placeCardInSlot(this.heldCard, nearSlot)
            this.heldCard = null
            this.placeProgress = 0
          }
        } else {
          this.placeProgress = 0
        }
      } else {
        this.placeProgress = 0
        if (!nearDeploy) {
          this.deployProgress = 0
        }
      }
    }

    // Also allow deploy when NOT holding a card (player walks to deploy without card)
    if (!this.heldCard && nearDeploy) {
      if (eIsDown) {
        this.deployProgress += delta / 1000
        if (this.deployProgress >= DEPLOY_HOLD_TIME) {
          gameEvents.emit('DEPLOY_REQUEST', { placements: { ...this.placements } })
          this.deployProgress = 0
        }
      } else {
        this.deployProgress = 0
      }
    }

    this.eWasDown = eIsDown
  }

  private placeCardInSlot(card: CardState, slot: SlotState): void {
    // If slot already has a card, return it to ground
    if (slot.cardId !== null) {
      const existing = this.cardStates.find((c) => c.cardId === slot.cardId)
      if (existing) {
        const dropX = Phaser.Math.Clamp(slot.px + 50, 20, 940)
        const dropY = Phaser.Math.Clamp(slot.py + 20, 20, 620)
        this.dropCard(existing, dropX, dropY)
        // Remove from placements
        delete this.placements[slot.slotId]
      }
    }

    // Move card visually to slot center
    card.x = slot.px
    card.y = slot.py
    card.rect.setPosition(slot.px, slot.py)
    card.label.setPosition(slot.px, slot.py)
    card.placedIn = slot.slotId
    card.heldBy = null

    slot.cardId = card.cardId
    this.placements[slot.slotId] = card.cardId

    gameEvents.emit('SLOTS_UPDATED', {
      filled: Object.keys(this.placements).length,
      total: this.levelPublic.slots.length,
    })
  }

  private dropCard(card: CardState, x: number, y: number): void {
    card.x = x
    card.y = y
    card.rect.setPosition(x, y)
    card.label.setPosition(x, y)
    card.heldBy = null
    if (card.placedIn !== null) {
      const slot = this.slotStates.find((s) => s.slotId === card.placedIn)
      if (slot) slot.cardId = null
      delete this.placements[card.placedIn]
      card.placedIn = null
      gameEvents.emit('SLOTS_UPDATED', {
        filled: Object.keys(this.placements).length,
        total: this.levelPublic.slots.length,
      })
    }
  }

  private updateHeldCardPosition(): void {
    if (!this.heldCard) return
    const offsetY = -30
    this.heldCard.x = this.player.x
    this.heldCard.y = this.player.y + offsetY
    this.heldCard.rect.setPosition(this.player.x, this.player.y + offsetY)
    this.heldCard.label.setPosition(this.player.x, this.player.y + offsetY)
  }

  private updateDeployProgressVisual(): void {
    if (this.deployProgress > 0) {
      const angle = (this.deployProgress / DEPLOY_HOLD_TIME) * 360
      this.deployProgressArc.setEndAngle(270 + angle)
      this.deployProgressArc.setAlpha(1)
    } else {
      this.deployProgressArc.setAlpha(0)
    }
  }

  /** Show/hide the progress ring on whichever slot the player is currently filling. */
  private updatePlaceProgressVisual(nearSlot: SlotState | null): void {
    for (const slot of this.slotStates) {
      if (slot === nearSlot && this.heldCard && this.placeProgress > 0) {
        const angle = (this.placeProgress / PLACE_HOLD_TIME) * 360
        slot.placeArc.setEndAngle(270 + angle)
        slot.placeArc.setAlpha(1)
      } else {
        slot.placeArc.setAlpha(0)
      }
    }
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private nearestCard(px: number, py: number, radius: number): CardState | null {
    let best: CardState | null = null
    let bestDist = radius

    for (const card of this.cardStates) {
      if (card.placedIn !== null) continue
      if (this.heldCard && card.cardId === this.heldCard.cardId) continue
      const dist = Math.hypot(px - card.x, py - card.y)
      if (dist < bestDist) {
        bestDist = dist
        best = card
      }
    }
    return best
  }

  private nearestSlot(px: number, py: number, radius: number): SlotState | null {
    let best: SlotState | null = null
    let bestDist = radius

    for (const slot of this.slotStates) {
      const dist = Math.hypot(px - slot.px, py - slot.py)
      if (dist < bestDist) {
        bestDist = dist
        best = slot
      }
    }
    return best
  }
}
