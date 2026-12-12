import Phaser from 'phaser'
import type { LevelPublic, Service } from '../../../shared/level-spec'
import { timeLimitFor } from '../../../shared/scoring'
import { gameAudio } from '../audio'
import { HintOrbManager } from '../entities/HintOrb'
import { gameEvents, type DeployResultPayload, type LoadLevelPayload } from '../events'

interface SlotState {
  slotId: string
  px: number
  py: number
  cardId: string | null
  box: Phaser.GameObjects.Rectangle
  emptyMark: Phaser.GameObjects.Text
  placedTile: Phaser.GameObjects.Rectangle | null
  placedIcon: Phaser.GameObjects.Image | null
  placedLabel: Phaser.GameObjects.Text | null
  roleText: Phaser.GameObjects.Text
  placeArc: Phaser.GameObjects.Arc
}

interface CardState {
  cardId: string
  serviceId: string
  serviceName: string
  category: string
  categoryColor: number
  x: number
  y: number
  placedIn: string | null
  container: Phaser.GameObjects.Container
  bg: Phaser.GameObjects.Rectangle
}

interface EdgePulse {
  points: ReadonlyArray<{ x: number; y: number }>
  dot: Phaser.GameObjects.Arc
  t: number
  speed: number
}

const CATEGORY_COLORS: Record<string, number> = {
  gestion: 0x38bdf8,
  seguridad: 0xff3b6b,
  costos: 0x38e59d,
  integracion: 0xd946ef,
  ia: 0x2dd4bf,
  computo: 0xff6b2b,
  almacenamiento: 0x38e59d,
  'base-de-datos': 0x60a5fa,
  redes: 0xa855f7,
  frontend: 0xf472b6,
  operaciones: 0xffd166,
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

const DIAGRAM = { x: 284, y: 92, w: 712, h: 454 }
const PAD_POS = { x: 640, y: 632 }
const SPEED = 215
const PICKUP_RADIUS = 56
const PLACE_HOLD_TIME = 0.6
const DEPLOY_HOLD_TIME = 1.0
const DEPLOY_RADIUS = 76

function parseHexColor(color: string): number {
  const cleaned = color.replace('#', '')
  const parsed = Number.parseInt(cleaned, 16)
  return Number.isFinite(parsed) ? parsed : 0x38e59d
}

function normalizeSkin(skin: string): string {
  return VALID_SKINS.has(skin) ? skin : 'cody'
}

export class LevelScene extends Phaser.Scene {
  private levelPublic!: LevelPublic
  private catalog: Map<string, Service> = new Map()
  private slotStates: SlotState[] = []
  private cardStates: CardState[] = []
  private edgePulses: EdgePulse[] = []

  private playerContainer!: Phaser.GameObjects.Container
  private playerSprite!: Phaser.GameObjects.Image
  private playerRing!: Phaser.GameObjects.Image
  private playerNameText!: Phaser.GameObjects.Text
  private playerAura!: Phaser.GameObjects.Arc
  private activeSkin = 'cody'

  private launchPad!: Phaser.GameObjects.Image
  private rocketSprite!: Phaser.GameObjects.Image
  private rocketFlame!: Phaser.GameObjects.Image
  private deployProgressArc!: Phaser.GameObjects.Arc
  private interactPromptText!: Phaser.GameObjects.Text

  private hintOrbManager: HintOrbManager | null = null

  private heldCard: CardState | null = null
  private placements: Record<string, string> = {}
  private placeProgress = 0
  private placeSoundTimer = 0
  private deployProgress = 0
  private deploySoundTimer = 0
  private isDeploying = false
  private inputPaused = false
  private timeExpiredEmitted = false
  private cleanedUp = false
  private timeLimit = 180
  private elapsed = 0
  private lastTickSecond = 0
  private walkTimer = 0
  private walkFrame = 0
  private activeNearSlot: SlotState | null = null
  private lastPrompt = ''
  private eWasDown = false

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

  private isAlive(): boolean {
    return !this.cleanedUp && Boolean(this.sys && this.add && this.cameras?.main && this.scene)
  }

  private onLoadLevel = (payload: LoadLevelPayload): void => {
    if (!this.isAlive()) return
    this.registry.set('levelPublic', payload.level)
    this.registry.set('unlockedHintIds', payload.unlockedHintIds)
    this.registry.set('playerProfile', {
      nickname: payload.nickname,
      color: payload.color,
      skin: payload.skin,
    })
    this.scene.restart()
  }

  private onProfileUpdated = (profile: { nickname: string; color: string; skin: string }): void => {
    if (!this.isAlive()) return
    this.registry.set('playerProfile', profile)
    this.applyPlayerAppearance(profile.nickname, profile.color, profile.skin)
  }

  private onColorChanged = ({ color }: { color: string }): void => {
    if (!this.isAlive()) return
    const existing = (this.registry.get('playerProfile') as { nickname: string; color: string; skin: string } | undefined) ?? {
      nickname: 'Arquitecto',
      color,
      skin: 'cody',
    }
    this.onProfileUpdated({ ...existing, color })
  }

  private onDeployResult = (result: DeployResultPayload): void => {
    if (!this.isAlive()) return
    this.isDeploying = false
    this.deployProgress = 0
    const wrongSet = new Set(result.wrongSlotIds)

    for (const slot of this.slotStates) {
      if (wrongSet.has(slot.slotId)) {
        slot.box.setFillStyle(0x4a1224)
        slot.box.setStrokeStyle(3, 0xff3b6b)
      } else {
        slot.box.setFillStyle(0x113d2e)
        slot.box.setStrokeStyle(3, 0x38e59d)
        this.spawnSparkles(slot.px, slot.py, 0x38e59d)
      }
    }

    if (result.stars >= 1) {
      this.inputPaused = true
    } else {
      this.cameras.main.shake(220, 0.005)
      this.respawnRocket()
    }
  }

  private onDeployError = (): void => {
    if (!this.isAlive()) return
    this.isDeploying = false
    this.deployProgress = 0
    this.respawnRocket()
    gameAudio.playError()
  }

  private onSetInputPaused = ({ paused }: { paused: boolean }): void => {
    if (!this.isAlive()) return
    this.inputPaused = paused
    if (this.input.keyboard) {
      this.input.keyboard.enabled = !paused
    }
  }

  private onShutdown = (): void => {
    if (this.cleanedUp) return
    this.cleanedUp = true
    gameEvents.off('LOAD_LEVEL', this.onLoadLevel)
    gameEvents.off('PLAYER_PROFILE_UPDATED', this.onProfileUpdated)
    gameEvents.off('PLAYER_COLOR_CHANGED', this.onColorChanged)
    gameEvents.off('DEPLOY_RESULT', this.onDeployResult)
    gameEvents.off('DEPLOY_ERROR', this.onDeployError)
    gameEvents.off('SET_INPUT_PAUSED', this.onSetInputPaused)
    this.hintOrbManager?.destroyAll()
    this.hintOrbManager = null
    if (this.input?.keyboard) {
      this.input.keyboard.enabled = true
    }
  }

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
    this.catalog = (this.registry.get('serviceCatalog') as Map<string, Service> | undefined) ?? new Map()

    this.cleanedUp = false
    this.slotStates = []
    this.cardStates = []
    this.edgePulses = []
    this.heldCard = null
    this.placements = {}
    this.placeProgress = 0
    this.deployProgress = 0
    this.isDeploying = false
    this.inputPaused = this.registry.get('startPaused') === true
    this.timeExpiredEmitted = false
    this.timeLimit = timeLimitFor(this.levelPublic.parTimeSec)
    this.elapsed = 0
    this.lastTickSecond = 0
    this.walkTimer = 0
    this.walkFrame = 0
    this.activeNearSlot = null
    this.lastPrompt = ''
    this.eWasDown = false

    this.drawFloorAndBays()
    this.drawDiagram()
    this.spawnCards()
    this.createLaunchPad()
    this.createPlayer()
    this.setupInput()
    if (this.input.keyboard) {
      this.input.keyboard.enabled = !this.inputPaused
    }

    const unlocked = (this.registry.get('unlockedHintIds') as string[] | undefined) ?? []
    this.hintOrbManager = new HintOrbManager(this, this.levelPublic, this.catalog, unlocked)

    gameEvents.emit('SLOTS_UPDATED', { filled: 0, total: this.levelPublic.slots.length })
    gameEvents.emit('LEVEL_TIMER_TICK', { elapsed: 0, remaining: this.timeLimit, limit: this.timeLimit })
    this.emitPrompt('Explora con WASD/Flechas · Recoge un cartucho [E] · Toca orbes dorados con tarjeta en mano')

    gameEvents.on('LOAD_LEVEL', this.onLoadLevel)
    gameEvents.on('PLAYER_PROFILE_UPDATED', this.onProfileUpdated)
    gameEvents.on('PLAYER_COLOR_CHANGED', this.onColorChanged)
    gameEvents.on('DEPLOY_RESULT', this.onDeployResult)
    gameEvents.on('DEPLOY_ERROR', this.onDeployError)
    gameEvents.on('SET_INPUT_PAUSED', this.onSetInputPaused)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown)
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown)
  }

  // ─── Drawing ───────────────────────────────────────────────────────────────

  private drawFloorAndBays(): void {
    this.add.tileSprite(640, 360, 1280, 720, 'floor-tile').setDepth(0)

    // Bahías laterales de almacén donde descansan los servicios AWS
    const bayStyle = { fill: 0x171226, stroke: 0x4c3f75 }
    this.add.rectangle(138, 355, 244, 558, bayStyle.fill, 0.85).setStrokeStyle(3, bayStyle.stroke).setDepth(2)
    this.add.rectangle(1142, 355, 244, 558, bayStyle.fill, 0.85).setStrokeStyle(3, bayStyle.stroke).setDepth(2)

    this.add
      .text(138, 86, 'ALMACÉN OESTE', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(4)

    this.add
      .text(1142, 86, 'ALMACÉN ESTE', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(4)

    // Franja de precaución espacial para la zona del cohete DEPLOY
    this.add.tileSprite(640, 566, 280, 10, 'hazard-stripe').setDepth(4)
  }

  private drawDiagram(): void {
    // Marco exterior latón/crema de la mesa Blueprint
    this.add
      .rectangle(DIAGRAM.x + DIAGRAM.w / 2, DIAGRAM.y + DIAGRAM.h / 2, DIAGRAM.w + 10, DIAGRAM.h + 10, 0x241e3b)
      .setStrokeStyle(3, 0xffd166)
      .setDepth(4)

    this.add
      .rectangle(DIAGRAM.x + DIAGRAM.w / 2, DIAGRAM.y + DIAGRAM.h / 2, DIAGRAM.w, DIAGRAM.h, 0x0e1c36, 0.96)
      .setStrokeStyle(2, 0x4c3f75)
      .setDepth(5)

    // Tornillos en las esquinas de la mesa Blueprint
    const rivets = [
      [DIAGRAM.x + 8, DIAGRAM.y + 8],
      [DIAGRAM.x + DIAGRAM.w - 8, DIAGRAM.y + 8],
      [DIAGRAM.x + 8, DIAGRAM.y + DIAGRAM.h - 8],
      [DIAGRAM.x + DIAGRAM.w - 8, DIAGRAM.y + DIAGRAM.h - 8],
    ]
    for (const [rx, ry] of rivets) {
      this.add.circle(rx, ry, 4, 0xffd166).setDepth(15)
    }

    // Cuadrícula blueprint técnica
    const grid = this.add.graphics().setDepth(6)
    grid.lineStyle(1, 0x1d355e, 0.65)
    for (let gx = DIAGRAM.x + 24; gx < DIAGRAM.x + DIAGRAM.w; gx += 24) {
      grid.lineBetween(gx, DIAGRAM.y, gx, DIAGRAM.y + DIAGRAM.h)
    }
    for (let gy = DIAGRAM.y + 24; gy < DIAGRAM.y + DIAGRAM.h; gy += 24) {
      grid.lineBetween(DIAGRAM.x, gy, DIAGRAM.x + DIAGRAM.w, gy)
    }

    // Placa metálica del blueprint
    this.add
      .rectangle(DIAGRAM.x + 138, DIAGRAM.y + 18, 232, 22, 0x241e3b, 0.98)
      .setStrokeStyle(2, 0xffd166)
      .setDepth(14)
    this.add
      .text(DIAGRAM.x + 30, DIAGRAM.y + 18, 'MISSION BLUEPRINT · US-EAST-1', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setDepth(15)

    // Historia/objetivo sobre el diagrama
    this.add
      .text(DIAGRAM.x + DIAGRAM.w / 2, DIAGRAM.y - 12, this.levelPublic.story, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#f7f0e1',
        wordWrap: { width: 700 },
        align: 'center',
      })
      .setOrigin(0.5, 1)
      .setDepth(15)

    const slotPositions: Record<string, { px: number; py: number }> = {}
    const innerPadX = 66
    const innerPadY = 58
    for (const slot of this.levelPublic.slots) {
      const px = Math.round(DIAGRAM.x + innerPadX + slot.x * (DIAGRAM.w - innerPadX * 2))
      const py = Math.round(DIAGRAM.y + innerPadY + slot.y * (DIAGRAM.h - innerPadY * 2))
      slotPositions[slot.id] = { px, py }
    }

    // Trazas PCB ortogonales entre nodos
    const edgeGraphics = this.add.graphics().setDepth(10)
    edgeGraphics.lineStyle(3, 0xffd166, 0.65)

    this.levelPublic.edges.forEach((edge, idx) => {
      const from = slotPositions[edge.from]
      const to = slotPositions[edge.to]
      if (!from || !to) return

      const midX = Math.round((from.px + to.px) / 2)
      const pts =
        Math.abs(from.px - to.px) < 12 || Math.abs(from.py - to.py) < 12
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

      edgeGraphics.beginPath()
      edgeGraphics.moveTo(pts[0]!.x, pts[0]!.y)
      for (let i = 1; i < pts.length; i++) {
        edgeGraphics.lineTo(pts[i]!.x, pts[i]!.y)
      }
      edgeGraphics.strokePath()

      const prevPt = pts[pts.length - 2]!
      const endPt = pts[pts.length - 1]!
      const angle = Math.atan2(endPt.y - prevPt.y, endPt.x - prevPt.x)
      const arrowBack = 38
      const ax = endPt.x - Math.cos(angle) * arrowBack
      const ay = endPt.y - Math.sin(angle) * arrowBack
      edgeGraphics.fillStyle(0x38e59d, 1)
      edgeGraphics.fillTriangle(
        ax,
        ay,
        ax - Math.cos(angle - 0.5) * 9,
        ay - Math.sin(angle - 0.5) * 9,
        ax - Math.cos(angle + 0.5) * 9,
        ay - Math.sin(angle + 0.5) * 9,
      )

      if (edge.label) {
        const lx = pts.length === 2 ? (from.px + to.px) / 2 : midX
        const ly = (from.py + to.py) / 2
        this.add
          .text(lx, ly, edge.label, {
            fontFamily: 'Space Mono, monospace',
            fontSize: '10px',
            color: '#ffd166',
            backgroundColor: '#1b162d',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(13)
      }

      const pulseDot = this.add.circle(from.px, from.py, 4, 0x38e59d).setDepth(11)
      this.edgePulses.push({
        points: pts,
        dot: pulseDot,
        t: (idx * 0.23) % 1,
        speed: 0.34,
      })
    })

    // Sockets de arquitectura AWS
    for (const slot of this.levelPublic.slots) {
      const { px, py } = slotPositions[slot.id]!

      const box = this.add.rectangle(px, py, 64, 64, 0x1b162d).setDepth(20)
      box.setStrokeStyle(3, 0xb8aacf)

      const emptyMark = this.add
        .text(px, py, '[ ? ]', {
          fontFamily: 'Space Mono, monospace',
          fontSize: '13px',
          color: '#ffd166',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(21)

      const roleText = this.add
        .text(px, py + 38, slot.role, {
          fontFamily: 'Space Mono, monospace',
          fontSize: '10px',
          color: '#f7f0e1',
          backgroundColor: 'rgba(18, 14, 30, 0.92)',
          padding: { x: 5, y: 2 },
          wordWrap: { width: 138 },
          align: 'center',
        })
        .setOrigin(0.5, 0)
        .setDepth(23)

      const placeArc = this.add.arc(px, py, 41, 270, 270, false, 0x38e59d, 0).setDepth(80)
      placeArc.setStrokeStyle(4, 0x38e59d)
      placeArc.setAlpha(0)

      this.slotStates.push({
        slotId: slot.id,
        px,
        py,
        cardId: null,
        box,
        emptyMark,
        placedTile: null,
        placedIcon: null,
        placedLabel: null,
        roleText,
        placeArc,
      })
    }
  }

  private spawnCards(): void {
    const cards = this.levelPublic.cards
    const leftCount = Math.ceil(cards.length / 2)
    const rightCount = cards.length - leftCount

    let seed = 0
    for (let i = 0; i < this.levelPublic.id.length; i++) {
      seed = (seed * 31 + this.levelPublic.id.charCodeAt(i)) >>> 0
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

    const computePos = (sideIndex: number, sideTotal: number, isLeft: boolean): { x: number; y: number } => {
      const cols = sideTotal > 6 ? 2 : 1
      const col = sideIndex % cols
      const row = Math.floor(sideIndex / cols)
      const rows = Math.ceil(sideTotal / cols)

      const baseX = isLeft ? (cols === 1 ? 138 : col === 0 ? 78 : 198) : cols === 1 ? 1142 : col === 0 ? 1082 : 1202
      const minY = 128
      const maxY = 588
      const stepY = rows > 1 ? (maxY - minY) / (rows - 1) : 0
      const baseY = rows > 1 ? minY + row * stepY : 345

      return {
        x: Math.round(baseX + (nextRand() - 0.5) * 6),
        y: Math.round(baseY + (nextRand() - 0.5) * 6),
      }
    }

    shuffled.forEach((card, idx) => {
      const isLeft = idx < leftCount
      const sideIndex = isLeft ? idx : idx - leftCount
      const sideTotal = isLeft ? leftCount : rightCount
      const { x, y } = computePos(sideIndex, sideTotal, isLeft)

      const service = this.catalog.get(card.serviceId)
      const serviceName = service?.name ?? card.serviceId
      const categoryColor = CATEGORY_COLORS[service?.category ?? 'computo'] ?? 0xff6b2b

      // Tarjeta estilo cartucho de hardware con fondo crema para contraste del SVG AWS
      const bg = this.add.rectangle(0, 0, 114, 48, 0x241e3b).setStrokeStyle(2, categoryColor)
      const topBar = this.add.rectangle(0, -20, 114, 7, categoryColor)
      const iconBacking = this.add.rectangle(-34, 3, 32, 32, 0xf7f0e1).setStrokeStyle(1, 0x090612)
      const label = this.add
        .text(-13, 3, serviceName, {
          fontFamily: 'Space Mono, monospace',
          fontSize: '9px',
          color: '#f7f0e1',
          fontStyle: 'bold',
          wordWrap: { width: 66 },
          align: 'left',
        })
        .setOrigin(0, 0.5)

      const children: Phaser.GameObjects.GameObject[] = [bg, topBar, iconBacking, label]
      const iconKey = `aws-${card.serviceId}`
      if (this.textures.exists(iconKey)) {
        const icon = this.add.image(-34, 3, iconKey).setDisplaySize(26, 26)
        children.push(icon)
      }

      const container = this.add.container(x, y, children).setDepth(30)

      this.cardStates.push({
        cardId: card.cardId,
        serviceId: card.serviceId,
        serviceName,
        category: service?.category ?? 'computo',
        categoryColor,
        x,
        y,
        placedIn: null,
        container,
        bg,
      })
    })
  }

  private createLaunchPad(): void {
    this.launchPad = this.add.image(PAD_POS.x, PAD_POS.y, 'launch-pad').setDepth(48)
    this.rocketFlame = this.add
      .image(PAD_POS.x, PAD_POS.y + 8, 'rocket-flame')
      .setDepth(50)
      .setVisible(false)
    this.rocketSprite = this.add.image(PAD_POS.x, PAD_POS.y - 16, 'rocket-idle').setDepth(51)

    this.add
      .text(PAD_POS.x, PAD_POS.y + 36, '🚀 DEPLOY [E]', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        color: '#ffd166',
        fontStyle: 'bold',
        backgroundColor: '#120e1e',
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(52)

    this.deployProgressArc = this.add.arc(PAD_POS.x, PAD_POS.y - 6, 62, 270, 270, false, 0xffd166, 0).setDepth(80)
    this.deployProgressArc.setStrokeStyle(4, 0xffd166)
    this.deployProgressArc.setAlpha(0)
  }

  private respawnRocket(): void {
    if (!this.isAlive()) return
    this.tweens.killTweensOf(this.rocketSprite)
    this.rocketSprite.setPosition(PAD_POS.x, PAD_POS.y - 16).setAlpha(1).setScale(1).setVisible(true)
    this.rocketFlame.setPosition(PAD_POS.x, PAD_POS.y + 8).setVisible(false)
  }

  private triggerRocketLiftoff(onComplete: () => void): void {
    gameAudio.playLaunch()
    this.rocketFlame.setVisible(true)
    this.spawnSparkles(PAD_POS.x, PAD_POS.y + 4, 0xff6b2b)

    this.tweens.add({
      targets: [this.rocketSprite, this.rocketFlame],
      y: '-=260',
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.isAlive()) return
        this.rocketSprite.setVisible(false)
        this.rocketFlame.setVisible(false)
        onComplete()
      },
    })
  }

  private createPlayer(): void {
    const profile = (this.registry.get('playerProfile') as { nickname: string; color: string; skin: string } | undefined) ?? {
      nickname: 'Arquitecto',
      color: '#38e59d',
      skin: 'cody',
    }
    this.activeSkin = normalizeSkin(profile.skin)

    this.playerAura = this.add.circle(0, 0, 52, 0xf7f0e1, 0.05).setStrokeStyle(1, 0xffd166, 0.25)
    this.playerRing = this.add.image(0, 18, 'player-ring')
    this.playerSprite = this.add.image(0, 0, `char-${this.activeSkin}-0`).setScale(1.55)
    this.playerNameText = this.add
      .text(0, -32, profile.nickname, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        color: '#f7f0e1',
        fontStyle: 'bold',
        stroke: '#120e1e',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)

    this.playerContainer = this.add
      .container(640, 520, [this.playerAura, this.playerRing, this.playerSprite, this.playerNameText])
      .setDepth(60)

    this.interactPromptText = this.add
      .text(640, 470, '', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#ffd166',
        backgroundColor: '#1b162d',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(85)
      .setVisible(false)

    this.applyPlayerAppearance(profile.nickname, profile.color, profile.skin)
  }

  private applyPlayerAppearance(nickname: string, color: string, skin: string): void {
    if (!this.playerSprite || !this.isAlive()) return
    this.activeSkin = normalizeSkin(skin)
    const tint = parseHexColor(color)
    this.playerRing.setTint(tint)
    this.playerNameText.setText(nickname)
    this.playerSprite.setTexture(`char-${this.activeSkin}-${this.walkFrame}`)
  }

  private setupInput(): void {
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,E,Q,UP,DOWN,LEFT,RIGHT') as typeof this.keys
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  update(time: number, delta: number): void {
    if (!this.isAlive()) return
    this.updateEdgePulses(delta)

    if (this.inputPaused) {
      this.eWasDown = false
      return
    }

    this.movePlayer(delta)
    this.updateTimer(delta)
    this.handleInteraction(delta)
    this.updateHeldCardPosition()
    this.updateDeployProgressVisual()
    this.updatePlaceProgressVisual(this.activeNearSlot)
    this.hintOrbManager?.update(
      delta,
      this.playerContainer.x,
      this.playerContainer.y,
      time,
      this.heldCard?.serviceId ?? null,
    )
  }

  private updateEdgePulses(delta: number): void {
    for (const pulse of this.edgePulses) {
      pulse.t = (pulse.t + (delta / 1000) * pulse.speed) % 1
      const segs = pulse.points.length - 1
      if (segs <= 0) continue
      const scaled = pulse.t * segs
      const idx = Math.min(segs - 1, Math.floor(scaled))
      const frac = scaled - idx
      const a = pulse.points[idx]!
      const b = pulse.points[idx + 1]!
      pulse.dot.setPosition(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac)
    }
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

    if (vx !== 0 || vy !== 0) {
      this.walkTimer += delta
      if (this.walkTimer >= 150) {
        this.walkTimer = 0
        this.walkFrame = this.walkFrame === 0 ? 1 : 0
        this.playerSprite.setTexture(`char-${this.activeSkin}-${this.walkFrame}`)
      }
      if (vx < 0) this.playerSprite.setFlipX(true)
      else if (vx > 0) this.playerSprite.setFlipX(false)
    } else if (this.walkFrame !== 0) {
      this.walkFrame = 0
      this.playerSprite.setTexture(`char-${this.activeSkin}-0`)
    }

    this.playerContainer.x = Phaser.Math.Clamp(this.playerContainer.x + (vx * SPEED * delta) / 1000, 28, 1252)
    this.playerContainer.y = Phaser.Math.Clamp(this.playerContainer.y + (vy * SPEED * delta) / 1000, 62, 658)
  }

  private updateTimer(delta: number): void {
    if (this.isDeploying || this.timeExpiredEmitted) return
    this.elapsed += delta / 1000
    const currentSecond = Math.floor(this.elapsed)
    if (currentSecond > this.lastTickSecond) {
      this.lastTickSecond = currentSecond
      const remaining = Math.max(0, this.timeLimit - currentSecond)
      gameEvents.emit('LEVEL_TIMER_TICK', {
        elapsed: currentSecond,
        remaining,
        limit: this.timeLimit,
      })

      if (remaining > 0 && remaining <= 15) {
        gameAudio.playCountdownTick()
      }

      if (remaining <= 0 && !this.timeExpiredEmitted) {
        this.timeExpiredEmitted = true
        this.inputPaused = true
        gameEvents.emit('TIME_EXPIRED', {
          levelId: this.levelPublic.id,
          elapsedSec: currentSecond,
        })
      }
    }
  }

  private handleInteraction(delta: number): void {
    const k = this.keys
    const eIsDown = k.E.isDown
    const eJustPressed = eIsDown && !this.eWasDown

    const px = this.playerContainer.x
    const py = this.playerContainer.y

    if (Phaser.Input.Keyboard.JustDown(k.Q) && this.heldCard) {
      this.dropCard(this.heldCard, px, py)
      this.heldCard = null
      this.placeProgress = 0
      gameAudio.playDrop()
    }

    const nearGroundCard = this.nearestCard(px, py, PICKUP_RADIUS)
    const nearSlot = this.nearestSlot(px, py, PICKUP_RADIUS)
    const nearDeploy = Math.hypot(px - this.launchPad.x, py - this.launchPad.y) < DEPLOY_RADIUS

    this.activeNearSlot = nearSlot

    if (!this.heldCard) {
      if (eJustPressed && nearGroundCard) {
        this.pickUpCard(nearGroundCard)
      } else if (eJustPressed && nearSlot && nearSlot.cardId) {
        const placedCard = this.cardStates.find((c) => c.cardId === nearSlot.cardId)
        if (placedCard) {
          this.unplaceCardFromSlot(placedCard, nearSlot)
          gameAudio.playUnplace()
          this.pickUpCard(placedCard, true)
        }
      }
    } else if (!nearDeploy && nearSlot) {
      if (eIsDown) {
        this.placeProgress += delta / 1000
        this.placeSoundTimer += delta / 1000
        if (eJustPressed || this.placeSoundTimer >= 0.15) {
          this.placeSoundTimer = 0
          gameAudio.playPlaceHoldTick(this.placeProgress / PLACE_HOLD_TIME)
        }
        if (this.placeProgress >= PLACE_HOLD_TIME) {
          this.placeCardInSlot(this.heldCard, nearSlot)
          this.heldCard = null
          this.placeProgress = 0
          this.placeSoundTimer = 0
        }
      } else {
        this.placeProgress = 0
        this.placeSoundTimer = 0
      }
    } else {
      this.placeProgress = 0
      this.placeSoundTimer = 0
    }

    if (nearDeploy && !this.isDeploying) {
      if (eIsDown) {
        this.deployProgress += delta / 1000
        this.deploySoundTimer += delta / 1000
        if (eJustPressed || this.deploySoundTimer >= 0.16) {
          this.deploySoundTimer = 0
          gameAudio.playDeployChargeTick(this.deployProgress / DEPLOY_HOLD_TIME)
        }
        this.rocketFlame.setVisible(true)
        this.rocketSprite.x = PAD_POS.x + (Math.random() - 0.5) * 3

        if (this.deployProgress >= DEPLOY_HOLD_TIME) {
          this.isDeploying = true
          this.deployProgress = 0
          this.deploySoundTimer = 0
          this.rocketSprite.x = PAD_POS.x
          gameAudio.playDeployTrigger()
          const snapshot = { ...this.placements }
          const elapsedSec = Math.floor(this.elapsed)
          this.triggerRocketLiftoff(() => {
            gameEvents.emit('DEPLOY_REQUEST', {
              levelId: this.levelPublic.id,
              placements: snapshot,
              elapsedSec,
            })
          })
        }
      } else {
        this.deployProgress = 0
        this.deploySoundTimer = 0
        this.rocketSprite.x = PAD_POS.x
        this.rocketFlame.setVisible(false)
      }
    } else if (!nearDeploy && !this.isDeploying) {
      this.deployProgress = 0
      this.deploySoundTimer = 0
      this.rocketSprite.x = PAD_POS.x
      this.rocketFlame.setVisible(false)
    }

    this.updateContextualPrompt(px, py, nearGroundCard, nearSlot, nearDeploy)
    this.eWasDown = eIsDown
  }

  private updateContextualPrompt(
    px: number,
    py: number,
    nearCard: CardState | null,
    nearSlot: SlotState | null,
    nearDeploy: boolean,
  ): void {
    let floating = ''
    let bar = ''

    if (this.isDeploying) {
      floating = '🚀 Despegando...'
      bar = '🚀 Lanzando cohete hacia la Luna · Validando arquitectura en servidor...'
    } else if (nearDeploy) {
      floating = 'Mantén [E] Lanzar'
      bar = `🚀 Plataforma DEPLOY · Mantén [E] para lanzar cohete (${Object.keys(this.placements).length}/${this.levelPublic.slots.length} nodos)`
    } else if (this.heldCard) {
      if (nearSlot) {
        floating = 'Mantén [E] Colocar'
        bar = `📦 Llevas ${this.heldCard.serviceName} · Mantén [E] para colocar en nodo · [Q] Soltar`
      } else {
        bar = `📦 Llevas ${this.heldCard.serviceName} · Toca un orbe dorado para pista de este servicio · [Q] Soltar`
      }
    } else if (nearCard) {
      floating = '[E] Recoger'
      bar = `🃏 ${nearCard.serviceName} · Presiona [E] para recoger`
    } else if (nearSlot && nearSlot.cardId) {
      floating = '[E] Retirar'
      bar = '🔄 Nodo ocupado · Presiona [E] para retirar el servicio'
    } else {
      bar = 'WASD/Flechas para moverte · Agarra un cartucho [E] y toca un orbe dorado para pista · [F] Fullscreen'
    }

    if (floating) {
      this.interactPromptText.setPosition(px, py - 52)
      this.interactPromptText.setText(floating)
      this.interactPromptText.setVisible(true)
    } else {
      this.interactPromptText.setVisible(false)
    }

    this.emitPrompt(bar)
  }

  private emitPrompt(text: string): void {
    if (text === this.lastPrompt) return
    this.lastPrompt = text
    gameEvents.emit('ACTION_PROMPT', { text })
  }

  private pickUpCard(card: CardState, silent = false): void {
    this.heldCard = card
    this.placeProgress = 0
    this.placeSoundTimer = 0
    card.container.setVisible(true)
    card.container.setDepth(70)
    card.container.setScale(0.92)
    if (!silent) {
      gameAudio.playPickup()
    }
  }

  private unplaceCardFromSlot(card: CardState, slot: SlotState): void {
    slot.cardId = null
    slot.box.setFillStyle(0x1b162d)
    slot.box.setStrokeStyle(3, 0xb8aacf)
    slot.emptyMark.setVisible(true)
    slot.placedTile?.destroy()
    slot.placedIcon?.destroy()
    slot.placedLabel?.destroy()
    slot.placedTile = null
    slot.placedIcon = null
    slot.placedLabel = null

    delete this.placements[slot.slotId]
    card.placedIn = null
    card.container.setVisible(true)
    card.bg.setStrokeStyle(2, card.categoryColor)

    gameEvents.emit('SLOTS_UPDATED', {
      filled: Object.keys(this.placements).length,
      total: this.levelPublic.slots.length,
    })
  }

  private placeCardInSlot(card: CardState, slot: SlotState): void {
    const wasSwap = slot.cardId !== null
    if (wasSwap) {
      const existing = this.cardStates.find((c) => c.cardId === slot.cardId)
      if (existing) {
        const dropX = Phaser.Math.Clamp(slot.px + 68, 68, 1212)
        const dropY = Phaser.Math.Clamp(slot.py + 28, 86, 620)
        this.unplaceCardFromSlot(existing, slot)
        this.dropCard(existing, dropX, dropY)
      }
    }

    card.x = slot.px
    card.y = slot.py
    card.placedIn = slot.slotId
    card.container.setVisible(false)

    slot.cardId = card.cardId
    slot.box.setFillStyle(0x241e3b)
    slot.box.setStrokeStyle(3, card.categoryColor)
    slot.emptyMark.setVisible(false)

    slot.placedTile = this.add.rectangle(slot.px, slot.py - 6, 40, 40, 0xf7f0e1).setDepth(21)
    const iconKey = `aws-${card.serviceId}`
    if (this.textures.exists(iconKey)) {
      slot.placedIcon = this.add.image(slot.px, slot.py - 6, iconKey).setDisplaySize(34, 34).setDepth(22)
    }
    slot.placedLabel = this.add
      .text(slot.px, slot.py + 22, card.serviceName.slice(0, 14), {
        fontFamily: 'Space Mono, monospace',
        fontSize: '8px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22)

    this.placements[slot.slotId] = card.cardId
    if (wasSwap) {
      gameAudio.playSlotSwap()
    } else {
      gameAudio.playPlaceSlot(card.category)
    }
    this.spawnSparkles(slot.px, slot.py, card.categoryColor)

    gameEvents.emit('SLOTS_UPDATED', {
      filled: Object.keys(this.placements).length,
      total: this.levelPublic.slots.length,
    })
  }

  private dropCard(card: CardState, x: number, y: number): void {
    const cx = Phaser.Math.Clamp(x, 68, 1212)
    const cy = Phaser.Math.Clamp(y, 86, 620)
    card.x = cx
    card.y = cy
    card.container.setVisible(true)
    card.container.setPosition(cx, cy)
    card.container.setScale(1)
    card.container.setDepth(30)
    if (card.placedIn !== null) {
      const slot = this.slotStates.find((s) => s.slotId === card.placedIn)
      if (slot) this.unplaceCardFromSlot(card, slot)
    }
  }

  private updateHeldCardPosition(): void {
    if (!this.heldCard) return
    const offsetY = -44
    this.heldCard.x = this.playerContainer.x
    this.heldCard.y = this.playerContainer.y + offsetY
    this.heldCard.container.setPosition(this.playerContainer.x, this.playerContainer.y + offsetY)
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

  private spawnSparkles(x: number, y: number, tint: number): void {
    if (!this.isAlive()) return
    const emitter = this.add.particles(x, y, 'pixel-dot', {
      speed: { min: 35, max: 95 },
      scale: { start: 1.6, end: 0 },
      lifespan: 340,
      tint,
      quantity: 10,
      emitting: false,
    })
    emitter.setDepth(92)
    emitter.explode(10)
    this.time.delayedCall(400, () => emitter.destroy())
  }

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
