import Phaser from 'phaser'
import { COOP_PINGS, type CoopEvent, type CoopMember } from '../../../shared/coop-protocol'
import {
  DAMAGE_ASTEROID,
  DAMAGE_DUKE,
  DAMAGE_LASER_GATE,
  DAMAGE_SHOOTING_STAR,
  DAMAGE_SNAKE,
  HEAL_POTION_AMOUNT,
  HURRY_UP_SPEED_MULTIPLIER,
  PLAYER_INVULN_MS,
  PLAYER_MAX_HP,
  advanceClock,
  applyDamage,
  applyHeal,
  computeRoomClockFromStart,
  shouldSpawnAntiCharacter,
  shouldTriggerHurryUp,
  type DamageSource,
} from '../../../shared/hazard-rules'
import type { LevelPublic, Service } from '../../../shared/level-spec'
import { timeLimitFor } from '../../../shared/scoring'
import { gameAudio } from '../audio'
import { AntiCharacterManager } from '../entities/AntiCharacter'
import { DukeEnemyManager } from '../entities/DukeEnemy'
import { HintOrbManager } from '../entities/HintOrb'
import { PowerUpManager } from '../entities/PowerUpManager'
import { ShootingStarManager } from '../entities/ShootingStar'
import { SpaceSnakeManager } from '../entities/SpaceSnake'
import { gameEvents, type CoopRegistryContext, type DeployResultPayload, type LoadLevelPayload } from '../events'
import {
  DIAGRAM,
  LEFT_BAY,
  PAD_POS,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  RIGHT_BAY,
  SOCKET_SIZE,
  WORLD,
  circleIntersectsRect,
  computeDiagramLayout,
  computeMazeLayout,
  computeWarehouseCardsLayout,
  isLaserGateActive,
  type DiagramLayout,
  type MazeLayout,
  type MazeWallRect,
  type PatrolAsteroidItem,
  type TurboPadItem,
  type WarehouseCardLayoutItem,
} from '../layout-engine'
import { getSectorSoundtrack, toDualVoiceFromAiTrack } from '../soundtracks'
import type { InteractionMode } from '../touch-input'

interface SlotState {
  slotId: string
  px: number
  py: number
  cardId: string | null
  box: Phaser.GameObjects.Rectangle
  led: Phaser.GameObjects.Arc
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
  homeX: number
  homeY: number
  placedIn: string | null
  heldByUserId: string | null
  container: Phaser.GameObjects.Container
  bg: Phaser.GameObjects.Rectangle
}

interface RemotePlayerState {
  userId: string
  nickname: string
  color: string
  skin: string
  x: number
  y: number
  targetX: number
  targetY: number
  vx: number
  vy: number
  heldCardId: string | null
  heldServiceId: string | null
  walkTimer: number
  walkFrame: number
  pingTimerMs: number
  container: Phaser.GameObjects.Container
  ring: Phaser.GameObjects.Image
  sprite: Phaser.GameObjects.Image
  nameText: Phaser.GameObjects.Text
  heldBadge: Phaser.GameObjects.Text
  pingBubble: Phaser.GameObjects.Text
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

const SPEED = 225
const PICKUP_RADIUS = 58
const PLACE_HOLD_TIME = 0.6
const DEPLOY_HOLD_TIME = 1.0
const DEPLOY_RADIUS = 80
const FONT_UI = '"Space Grotesk", system-ui, sans-serif'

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
  private diagramLayout!: DiagramLayout
  private warehouseLayout: WarehouseCardLayoutItem[] = []
  private mazeLayout: MazeLayout = { walls: [], turboPads: [], asteroids: [], tierLabel: '' }
  private laserVisuals: Array<{
    wall: MazeWallRect
    beam: Phaser.GameObjects.Rectangle
    core: Phaser.GameObjects.Rectangle
  }> = []
  private turboVisuals: Array<{ pad: TurboPadItem; chevrons: Phaser.GameObjects.Graphics[] }> = []
  private asteroidVisuals: Array<{
    def: PatrolAsteroidItem
    sprite: Phaser.GameObjects.Image
    ring: Phaser.GameObjects.Arc
    x: number
    y: number
  }> = []
  private turboTimerMs = 0
  private laserBlockedCooldownMs = 0
  private asteroidHitCooldownMs = 0
  private knockbackVx = 0
  private knockbackVy = 0
  private knockbackTimerMs = 0
  private knockbackDurationMs = 430

  private playerHp = PLAYER_MAX_HP
  private invulnTimerMs = 0
  private speedBootsActive = false
  private bootTrailTimerMs = 0
  private defeatedEmitted = false
  private hpBarFill!: Phaser.GameObjects.Rectangle
  private bootBadge!: Phaser.GameObjects.Image

  private playerContainer!: Phaser.GameObjects.Container
  private playerSprite!: Phaser.GameObjects.Image
  private playerRing!: Phaser.GameObjects.Image
  private playerNameText!: Phaser.GameObjects.Text
  private playerAura!: Phaser.GameObjects.Arc
  private localPingBubble!: Phaser.GameObjects.Text
  private localPingTimerMs = 0
  private activeSkin = 'cody'
  private activeNickname = 'Arquitecto'
  private activeColor = '#38e59d'
  private localVx = 0
  private localVy = 0

  private coopContext: CoopRegistryContext | null = null
  private remotePlayers: Map<string, RemotePlayerState> = new Map()
  private moveSyncTimerMs = 0
  private clockSyncTimerSec = 0
  private lastSentX = -999
  private lastSentY = -999
  private lastSentVx = 0
  private lastSentVy = 0
  private lastSentHeldCardId: string | null = null

  private launchPad!: Phaser.GameObjects.Image
  private rocketSprite!: Phaser.GameObjects.Image
  private rocketFlame!: Phaser.GameObjects.Image
  private deployProgressArc!: Phaser.GameObjects.Arc
  private interactPromptText!: Phaser.GameObjects.Text

  private hintOrbManager: HintOrbManager | null = null
  private antiManager: AntiCharacterManager | null = null
  private shootingStarManager: ShootingStarManager | null = null
  private powerUpManager: PowerUpManager | null = null
  private dukeManager: DukeEnemyManager | null = null
  private snakeManager: SpaceSnakeManager | null = null

  private heldCard: CardState | null = null
  private placements: Record<string, string> = {}
  private placeProgress = 0
  private placeSoundTimer = 0
  private deployProgress = 0
  private deploySoundTimer = 0
  private isDeploying = false
  private inputPaused = false
  private timeExpiredEmitted = false
  private hurryUpTriggered = false
  private antiSpawned = false
  private playerCaughtEmitted = false
  private cleanedUp = false
  private timeLimit = 180
  private elapsed = 0
  private lastTickSecond = 0
  private walkTimer = 0
  private walkFrame = 0
  private activeNearSlot: SlotState | null = null
  private lastPrompt = ''
  private lastInteractionKey = ''
  private eWasDown = false
  private touchVx = 0
  private touchVy = 0
  private touchActionDown = false
  private touchDropQueued = false
  private touchPingQueued: 0 | 1 | 2 | 3 | null = null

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
    ONE: Phaser.Input.Keyboard.Key
    TWO: Phaser.Input.Keyboard.Key
    THREE: Phaser.Input.Keyboard.Key
    FOUR: Phaser.Input.Keyboard.Key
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
        slot.led.setFillStyle(0xff3b6b)
      } else {
        slot.box.setFillStyle(0x113d2e)
        slot.box.setStrokeStyle(3, 0x38e59d)
        slot.led.setFillStyle(0x38e59d)
        this.spawnSparkles(slot.px, slot.py, 0x38e59d)
      }
    }

    if (result.stars >= 1) {
      this.inputPaused = true
      gameAudio.setMusicSpeed(1)
      gameAudio.stopLevelMusic()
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
    if (paused) {
      this.touchVx = 0
      this.touchVy = 0
      this.touchActionDown = false
      this.touchDropQueued = false
    }
    if (this.input.keyboard) {
      this.input.keyboard.resetKeys()
      this.input.keyboard.enabled = !paused
    }
    if (!paused && !this.isDeploying && !this.timeExpiredEmitted && !this.playerCaughtEmitted && !this.defeatedEmitted) {
      gameAudio.startLevelMusicIfAllowed()
    }
  }

  private onTouchMove = ({ vx, vy }: { vx: number; vy: number }): void => {
    if (!this.isAlive()) return
    const safeVx = Number.isFinite(vx) ? vx : 0
    const safeVy = Number.isFinite(vy) ? vy : 0
    const len = Math.hypot(safeVx, safeVy)
    if (len > 1) {
      this.touchVx = safeVx / len
      this.touchVy = safeVy / len
    } else {
      this.touchVx = safeVx
      this.touchVy = safeVy
    }
  }

  private onTouchAction = ({ active }: { active: boolean }): void => {
    if (!this.isAlive()) return
    this.touchActionDown = Boolean(active)
  }

  private onTouchDrop = (): void => {
    if (!this.isAlive() || this.inputPaused) return
    this.touchDropQueued = true
  }

  private onTouchPing = ({ index }: { index: 0 | 1 | 2 | 3 }): void => {
    if (!this.isAlive() || this.inputPaused) return
    this.touchPingQueued = index
  }

  private onPlayerRevive = ({ resetHp }: { resetHp: boolean }): void => {
    if (!this.isAlive()) return
    this.defeatedEmitted = false
    if (resetHp) {
      this.playerHp = PLAYER_MAX_HP
    }
    this.invulnTimerMs = 2_600
    this.knockbackVx = 0
    this.knockbackVy = 0
    this.knockbackTimerMs = 0
    this.asteroidHitCooldownMs = 1_400
    this.laserBlockedCooldownMs = 1_200
    this.eWasDown = false
    this.touchVx = 0
    this.touchVy = 0
    this.touchActionDown = false
    this.touchDropQueued = false
    this.touchPingQueued = null
    this.placeProgress = 0
    this.deployProgress = 0
    this.inputPaused = false
    if (this.input.keyboard) {
      this.input.keyboard.resetKeys()
      this.input.keyboard.enabled = true
    }
    this.playerContainer.setPosition(PLAYER_SPAWN.x, PLAYER_SPAWN.y)
    this.playerSprite.setAlpha(1)
    if (this.heldCard) {
      this.updateHeldCardPosition()
    }
    this.syncPlayerHealthVisuals(PLAYER_MAX_HP, 'reset')
    this.spawnSparkles(PLAYER_SPAWN.x, PLAYER_SPAWN.y, 0x38e59d)
    this.showFloatingText(PLAYER_SPAWN.x, PLAYER_SPAWN.y, '🚀 NUEVA NAVE · 100 HP', '#38e59d')
    this.emitPrompt('🚀 ¡Nueva nave lista! Energía al 100% y tus nodos colocados se conservan')
    gameAudio.playPotionHeal()
    gameAudio.setMusicSpeed(this.hurryUpTriggered ? HURRY_UP_SPEED_MULTIPLIER : 1)
    if (!this.timeExpiredEmitted && !this.playerCaughtEmitted) {
      gameAudio.startLevelMusicIfAllowed()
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
    gameEvents.off('PLAYER_REVIVE', this.onPlayerRevive)
    gameEvents.off('TOUCH_MOVE', this.onTouchMove)
    gameEvents.off('TOUCH_ACTION', this.onTouchAction)
    gameEvents.off('TOUCH_DROP', this.onTouchDrop)
    gameEvents.off('TOUCH_PING', this.onTouchPing)
    gameEvents.off('COOP_REMOTE_EVENT', this.onCoopRemoteEvent)
    gameEvents.off('COOP_MEMBERS_UPDATED', this.onCoopMembersUpdated)
    this.remotePlayers.clear()
    this.laserVisuals = []
    this.turboVisuals = []
    this.asteroidVisuals = []
    this.antiManager?.destroy()
    this.antiManager = null
    this.hintOrbManager?.destroyAll()
    this.hintOrbManager = null
    this.shootingStarManager?.destroyAll()
    this.shootingStarManager = null
    this.powerUpManager?.destroyAll()
    this.powerUpManager = null
    this.dukeManager?.destroyAll()
    this.dukeManager = null
    this.snakeManager?.destroyAll()
    this.snakeManager = null
    gameAudio.stopLevelMusic()
    gameAudio.setMusicSpeed(1)
    gameAudio.setLevelTrack(null)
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
    this.laserVisuals = []
    this.turboVisuals = []
    this.asteroidVisuals = []
    this.turboTimerMs = 0
    this.laserBlockedCooldownMs = 0
    this.asteroidHitCooldownMs = 0
    this.knockbackVx = 0
    this.knockbackVy = 0
    this.knockbackTimerMs = 0
    this.knockbackDurationMs = 430
    this.playerHp = PLAYER_MAX_HP
    this.invulnTimerMs = 0
    this.speedBootsActive = false
    this.bootTrailTimerMs = 0
    this.defeatedEmitted = false
    this.heldCard = null
    this.placements = {}
    this.placeProgress = 0
    this.deployProgress = 0
    this.isDeploying = false
    this.inputPaused = this.registry.get('startPaused') === true
    this.timeExpiredEmitted = false
    this.hurryUpTriggered = false
    this.antiSpawned = false
    this.playerCaughtEmitted = false
    this.antiManager?.destroy()
    this.antiManager = null
    this.shootingStarManager?.destroyAll()
    this.shootingStarManager = null
    this.powerUpManager?.destroyAll()
    this.powerUpManager = null
    this.dukeManager?.destroyAll()
    this.dukeManager = null
    this.snakeManager?.destroyAll()
    this.snakeManager = null
    gameAudio.stopTitleAmbience()
    gameAudio.stopMapAdventureMusic()
    gameAudio.setMusicSpeed(1)
    const activeTrack = this.levelPublic.soundtrack
      ? toDualVoiceFromAiTrack(this.levelPublic.soundtrack)
      : getSectorSoundtrack(this.levelPublic.id)
    gameAudio.setLevelTrack(activeTrack)
    if (!this.inputPaused) {
      gameAudio.startLevelMusicIfAllowed()
    }
    this.timeLimit = timeLimitFor(this.levelPublic.parTimeSec)
    this.elapsed = 0
    this.lastTickSecond = 0
    this.clockSyncTimerSec = 0
    this.walkTimer = 0
    this.walkFrame = 0
    this.activeNearSlot = null
    this.lastPrompt = ''
    this.lastInteractionKey = ''
    this.eWasDown = false
    this.touchVx = 0
    this.touchVy = 0
    this.touchActionDown = false
    this.touchDropQueued = false
    this.touchPingQueued = null
    this.localPingTimerMs = 0
    this.localVx = 0
    this.localVy = 0
    this.moveSyncTimerMs = 0
    this.lastSentX = -999
    this.lastSentY = -999
    this.lastSentHeldCardId = null
    this.remotePlayers.clear()
    this.coopContext = (this.registry.get('coopContext') as CoopRegistryContext | null | undefined) ?? null

    this.drawFloorAndBays()
    this.drawDiagram()
    this.spawnCards()
    this.drawMaze()
    this.createLaunchPad()
    this.createPlayer()
    this.setupInput()
    if (this.input.keyboard) {
      this.input.keyboard.enabled = !this.inputPaused
    }

    const unlocked = (this.registry.get('unlockedHintIds') as string[] | undefined) ?? []
    this.hintOrbManager = new HintOrbManager(
      this,
      this.levelPublic,
      this.catalog,
      unlocked,
      this.mazeLayout.walls,
    )
    this.shootingStarManager = new ShootingStarManager(this, this.levelPublic.order, this.levelPublic.difficulty)
    this.powerUpManager = new PowerUpManager(this, this.mazeLayout.walls)
    if (this.levelPublic.id === 'level-09') {
      this.dukeManager = new DukeEnemyManager(this, this.mazeLayout.walls)
    }
    if (this.levelPublic.id === 'level-10') {
      this.snakeManager = new SpaceSnakeManager(this)
    }

    if (this.coopContext) {
      for (const hint of this.coopContext.initialHints) {
        if (!unlocked.includes(hint.hintId)) {
          unlocked.push(hint.hintId)
        }
      }
      for (const [slotId, cardId] of Object.entries(this.coopContext.initialPlacements)) {
        const card = this.cardStates.find((c) => c.cardId === cardId)
        const slot = this.slotStates.find((s) => s.slotId === slotId)
        if (card && slot) {
          this.placeCardInSlot(card, slot, true)
        }
      }
      this.syncRemoteMembers(this.coopContext.members, this.coopContext.localUserId)
    }

    let initialElapsedSec = 0
    let initialRemainingSec = this.timeLimit
    if (this.coopContext?.startedAt) {
      const synced = computeRoomClockFromStart(this.coopContext.startedAt, Date.now(), this.timeLimit)
      this.elapsed = synced.elapsed
      this.lastTickSecond = Math.floor(synced.elapsed)
      this.hurryUpTriggered = synced.hurryUp
      initialElapsedSec = this.lastTickSecond
      initialRemainingSec = synced.remaining

      if (synced.hurryUp) {
        gameAudio.setMusicSpeed(HURRY_UP_SPEED_MULTIPLIER)
      }
      if (synced.antiActive && !synced.expired) {
        this.antiSpawned = true
        this.antiManager = new AntiCharacterManager(this, this.activeSkin, this.activeNickname)
        this.antiManager.spawn(this.playerContainer.x, this.playerContainer.y)
      }
      if (synced.expired) {
        this.timeExpiredEmitted = true
        this.inputPaused = true
        gameAudio.setMusicSpeed(1)
        gameAudio.stopLevelMusic()
        gameEvents.emit('TIME_EXPIRED', {
          levelId: this.levelPublic.id,
          elapsedSec: this.lastTickSecond,
        })
      }
    }

    gameEvents.emit('SLOTS_UPDATED', { filled: Object.keys(this.placements).length, total: this.levelPublic.slots.length })
    gameEvents.emit('PLAYER_HEALTH_UPDATED', {
      hp: this.playerHp,
      maxHp: PLAYER_MAX_HP,
      source: 'reset',
      speedBootsActive: this.speedBootsActive,
    })
    gameEvents.emit('LEVEL_TIMER_TICK', {
      elapsed: initialElapsedSec,
      remaining: initialRemainingSec,
      limit: this.timeLimit,
      hurryUp: this.hurryUpTriggered,
      antiActive: this.antiSpawned,
    })
    this.emitPrompt(
      this.coopContext
        ? 'Co-op activo: WASD moverse · [E] recoger/colocar · [1-4] Ping rápido · Pistas compartidas'
        : 'Explora con WASD/Flechas · Recoge un cartucho [E] · Toca orbes dorados con tarjeta en mano',
    )

    gameEvents.on('LOAD_LEVEL', this.onLoadLevel)
    gameEvents.on('PLAYER_PROFILE_UPDATED', this.onProfileUpdated)
    gameEvents.on('PLAYER_COLOR_CHANGED', this.onColorChanged)
    gameEvents.on('DEPLOY_RESULT', this.onDeployResult)
    gameEvents.on('DEPLOY_ERROR', this.onDeployError)
    gameEvents.on('SET_INPUT_PAUSED', this.onSetInputPaused)
    gameEvents.on('PLAYER_REVIVE', this.onPlayerRevive)
    gameEvents.on('TOUCH_MOVE', this.onTouchMove)
    gameEvents.on('TOUCH_ACTION', this.onTouchAction)
    gameEvents.on('TOUCH_DROP', this.onTouchDrop)
    gameEvents.on('TOUCH_PING', this.onTouchPing)
    gameEvents.on('COOP_REMOTE_EVENT', this.onCoopRemoteEvent)
    gameEvents.on('COOP_MEMBERS_UPDATED', this.onCoopMembersUpdated)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown)
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown)
  }

  // ─── Drawing ───────────────────────────────────────────────────────────────

  private drawFloorAndBays(): void {
    this.add.tileSprite(WORLD.width / 2, WORLD.height / 2, WORLD.width, WORLD.height, 'floor-tile').setDepth(0)

    // Bahías laterales de almacén donde descansan los servicios AWS (1 columna ancha, 0% encimado)
    const bayStyle = { fill: 0x171226, stroke: 0x4c3f75 }
    this.add
      .rectangle(LEFT_BAY.x + LEFT_BAY.w / 2, LEFT_BAY.y + LEFT_BAY.h / 2, LEFT_BAY.w, LEFT_BAY.h, bayStyle.fill, 0.88)
      .setStrokeStyle(3, bayStyle.stroke)
      .setDepth(2)
    this.add
      .rectangle(
        RIGHT_BAY.x + RIGHT_BAY.w / 2,
        RIGHT_BAY.y + RIGHT_BAY.h / 2,
        RIGHT_BAY.w,
        RIGHT_BAY.h,
        bayStyle.fill,
        0.88,
      )
      .setStrokeStyle(3, bayStyle.stroke)
      .setDepth(2)

    this.add
      .text(LEFT_BAY.centerX, LEFT_BAY.y + 18, 'ALMACÉN OESTE', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setResolution(2)
      .setOrigin(0.5, 0.5)
      .setDepth(4)

    this.add
      .text(RIGHT_BAY.centerX, RIGHT_BAY.y + 18, 'ALMACÉN ESTE', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setResolution(2)
      .setOrigin(0.5, 0.5)
      .setDepth(4)

    // Franja de precaución espacial para la zona del cohete DEPLOY
    this.add.tileSprite(PAD_POS.x, DIAGRAM.y + DIAGRAM.h + 18, 300, 10, 'hazard-stripe').setDepth(4)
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
    grid.lineStyle(1, 0x1d355e, 0.6)
    for (let gx = DIAGRAM.x + 28; gx < DIAGRAM.x + DIAGRAM.w; gx += 28) {
      grid.lineBetween(gx, DIAGRAM.y, gx, DIAGRAM.y + DIAGRAM.h)
    }
    for (let gy = DIAGRAM.y + 28; gy < DIAGRAM.y + DIAGRAM.h; gy += 28) {
      grid.lineBetween(DIAGRAM.x, gy, DIAGRAM.x + DIAGRAM.w, gy)
    }

    // Placa metálica del blueprint (superior izquierda)
    this.add
      .rectangle(DIAGRAM.x + 136, DIAGRAM.y + 24, 244, 26, 0x241e3b, 0.98)
      .setStrokeStyle(2, 0xffd166)
      .setDepth(14)
    this.add
      .text(DIAGRAM.x + 24, DIAGRAM.y + 24, 'MISSION BLUEPRINT · US-EAST-1', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10.5px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setResolution(2)
      .setOrigin(0, 0.5)
      .setDepth(15)

    // Historia/objetivo sobre el diagrama
    this.add
      .text(DIAGRAM.x + DIAGRAM.w / 2, DIAGRAM.y - 10, this.levelPublic.story, {
        fontFamily: FONT_UI,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f7f0e1',
        wordWrap: { width: DIAGRAM.w - 20 },
        align: 'center',
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setDepth(15)

    const layout = computeDiagramLayout(this.levelPublic)
    this.diagramLayout = layout

    // Trazas PCB ortogonales entre nodos + vías en esquinas + etiquetas sin colisión
    const edgeGraphics = this.add.graphics().setDepth(10)

    layout.edges.forEach((edge, idx) => {
      const pts = edge.points
      if (pts.length < 2) return

      edgeGraphics.lineStyle(2.5, 0xffd166, 0.68)
      edgeGraphics.beginPath()
      edgeGraphics.moveTo(pts[0]!.x, pts[0]!.y)
      for (let i = 1; i < pts.length; i++) {
        edgeGraphics.lineTo(pts[i]!.x, pts[i]!.y)
      }
      edgeGraphics.strokePath()

      // Pads circulares tipo PCB en quiebres intermedios
      edgeGraphics.fillStyle(0xffd166, 0.85)
      for (let i = 1; i < pts.length - 1; i++) {
        edgeGraphics.fillCircle(pts[i]!.x, pts[i]!.y, 3)
      }

      const ax = edge.arrowTip.x - Math.cos(edge.arrowAngle) * 3
      const ay = edge.arrowTip.y - Math.sin(edge.arrowAngle) * 3
      edgeGraphics.fillStyle(0x38e59d, 1)
      edgeGraphics.fillTriangle(
        ax,
        ay,
        ax - Math.cos(edge.arrowAngle - 0.52) * 9,
        ay - Math.sin(edge.arrowAngle - 0.52) * 9,
        ax - Math.cos(edge.arrowAngle + 0.52) * 9,
        ay - Math.sin(edge.arrowAngle + 0.52) * 9,
      )

      if (edge.label && edge.labelPos && edge.labelRect) {
        this.add
          .rectangle(edge.labelPos.x, edge.labelPos.y, edge.labelRect.w, edge.labelRect.h, 0x130e24, 0.96)
          .setStrokeStyle(1.5, 0x4c3f75)
          .setDepth(12)
        this.add
          .text(edge.labelPos.x, edge.labelPos.y, edge.label, {
            fontFamily: FONT_UI,
            fontSize: '10.5px',
            fontStyle: 'bold',
            color: '#ffd166',
          })
          .setResolution(2)
          .setOrigin(0.5, 0.5)
          .setDepth(13)
      }

      const pulseDot = this.add.circle(pts[0]!.x, pts[0]!.y, 3.5, 0x38e59d).setDepth(11)
      this.edgePulses.push({
        points: pts,
        dot: pulseDot,
        t: (idx * 0.23) % 1,
        speed: 0.34,
      })
    })

    // Sockets hardware estilizados AWS (0% solapamiento)
    const cornerGfx = this.add.graphics().setDepth(21)

    for (const slotLayout of layout.slots) {
      const { px, py, slotId, index, role, roleRect } = slotLayout
      const w = SOCKET_SIZE.w
      const h = SOCKET_SIZE.h

      // Sombra proyectada y chasis exterior
      this.add.rectangle(px + 3, py + 4, w, h, 0x070510, 0.85).setDepth(19)
      const box = this.add.rectangle(px, py, w, h, 0x17122b).setDepth(20)
      box.setStrokeStyle(2.5, 0x625299)

      // Bahía interior hundida + barra superior técnica
      this.add.rectangle(px, py + 4, w - 12, h - 18, 0x0b152b).setStrokeStyle(1, 0x324670).setDepth(20)
      this.add.rectangle(px, py - h / 2 + 7, w - 6, 11, 0x241e3b).setDepth(20)

      // 4 escuadras técnicas doradas en las esquinas
      const left = px - w / 2
      const right = px + w / 2
      const top = py - h / 2
      const bottom = py + h / 2
      const arm = 7
      cornerGfx.lineStyle(2, 0xffd166, 0.95)
      // sup-izq
      cornerGfx.lineBetween(left, top + arm, left, top)
      cornerGfx.lineBetween(left, top, left + arm, top)
      // sup-der
      cornerGfx.lineBetween(right - arm, top, right, top)
      cornerGfx.lineBetween(right, top, right, top + arm)
      // inf-izq
      cornerGfx.lineBetween(left, bottom - arm, left, bottom)
      cornerGfx.lineBetween(left, bottom, left + arm, bottom)
      // inf-der
      cornerGfx.lineBetween(right - arm, bottom, right, bottom)
      cornerGfx.lineBetween(right, bottom, right, bottom - arm)

      // Badge numérico N-01 + LED de estado
      this.add
        .text(px - w / 2 + 7, py - h / 2 + 7, `N-${String(index + 1).padStart(2, '0')}`, {
          fontFamily: 'Space Mono, monospace',
          fontSize: '8.5px',
          color: '#b8aacf',
          fontStyle: 'bold',
        })
        .setResolution(2)
        .setOrigin(0, 0.5)
        .setDepth(21)

      const led = this.add.circle(px + w / 2 - 9, py - h / 2 + 7, 3, 0xffd166).setDepth(21)

      const emptyMark = this.add
        .text(px, py + 5, '+', {
          fontFamily: 'Space Mono, monospace',
          fontSize: '18px',
          color: '#ffd166',
          fontStyle: 'bold',
        })
        .setResolution(2)
        .setOrigin(0.5, 0.5)
        .setDepth(21)

      // Placa de rol con posición libre calculada por layout-engine
      const roleCenterX = roleRect.x + roleRect.w / 2
      const roleCenterY = roleRect.y + roleRect.h / 2
      this.add
        .rectangle(roleCenterX, roleCenterY, roleRect.w, roleRect.h, 0x120d22, 0.96)
        .setStrokeStyle(1.5, 0x4c3f75)
        .setDepth(22)

      const roleText = this.add
        .text(roleCenterX, roleCenterY, role, {
          fontFamily: FONT_UI,
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: '#f7f0e1',
          wordWrap: { width: roleRect.w - 10 },
          align: 'center',
          lineSpacing: 1,
        })
        .setResolution(2)
        .setOrigin(0.5, 0.5)
        .setDepth(23)

      const placeArc = this.add.arc(px, py, 43, 270, 270, false, 0x38e59d, 0).setDepth(80)
      placeArc.setStrokeStyle(4, 0x38e59d)
      placeArc.setAlpha(0)

      this.slotStates.push({
        slotId,
        px,
        py,
        cardId: null,
        box,
        led,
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
    const warehouseItems = computeWarehouseCardsLayout(this.levelPublic.cards, this.levelPublic.id)
    this.warehouseLayout = warehouseItems

    for (const item of warehouseItems) {
      const { cardId, serviceId, x, y, w, h } = item
      const service = this.catalog.get(serviceId)
      const serviceName = service?.name ?? serviceId
      const category = service?.category ?? 'computo'
      const categoryColor = CATEGORY_COLORS[category] ?? 0xff6b2b

      // Tarjeta cartucho hardware ancha con icono AWS limpio y texto legible Space Grotesk
      const shadow = this.add.rectangle(2, 3, w, h, 0x070510, 0.85)
      const bg = this.add.rectangle(0, 0, w, h, 0x1d1734).setStrokeStyle(2, categoryColor)
      const accentBar = this.add.rectangle(-w / 2 + 4, 0, 6, h - 4, categoryColor)
      const iconBoxSize = h >= 52 ? 36 : 32
      const iconX = -w / 2 + 30
      const iconBacking = this.add
        .rectangle(iconX, 0, iconBoxSize, iconBoxSize, 0xf7f0e1)
        .setStrokeStyle(1.5, 0x090612)

      const labelX = iconX + iconBoxSize / 2 + 10
      const labelY = h >= 54 ? -6 : 0
      const label = this.add
        .text(labelX, labelY, serviceName, {
          fontFamily: FONT_UI,
          fontSize: h >= 52 ? '12.5px' : '11.5px',
          color: '#f7f0e1',
          fontStyle: 'bold',
          wordWrap: { width: w - 68 },
          align: 'left',
          lineSpacing: 1,
        })
        .setResolution(2)
        .setOrigin(0, 0.5)

      const children: Phaser.GameObjects.GameObject[] = [shadow, bg, accentBar, iconBacking, label]
      if (h >= 54) {
        const catTag = this.add
          .text(labelX, 14, category.toUpperCase(), {
            fontFamily: 'Space Mono, monospace',
            fontSize: '8.5px',
            color: '#b8aacf',
          })
          .setResolution(2)
          .setOrigin(0, 0.5)
        children.push(catTag)
      }

      const iconKey = `aws-${serviceId}`
      if (this.textures.exists(iconKey)) {
        const iconSize = h >= 52 ? 30 : 26
        const icon = this.add.image(iconX, 0, iconKey).setDisplaySize(iconSize, iconSize)
        children.push(icon)
      }

      const container = this.add.container(x, y, children).setDepth(30)

      this.cardStates.push({
        cardId,
        serviceId,
        serviceName,
        category,
        categoryColor,
        x,
        y,
        homeX: x,
        homeY: y,
        placedIn: null,
        heldByUserId: null,
        container,
        bg,
      })
    }
  }

  private drawMaze(): void {
    this.mazeLayout = computeMazeLayout(this.levelPublic, this.diagramLayout, this.warehouseLayout)

    // Zonas Turbo neón arcade (pistas con chevrones luminosos animados)
    for (const pad of this.mazeLayout.turboPads) {
      const cx = pad.rect.x + pad.rect.w / 2
      const cy = pad.rect.y + pad.rect.h / 2
      const isHoriz = pad.dirX !== 0

      // Marco metálico + rieles laterales cian + pista oscura interna
      this.add.rectangle(cx + 1, cy + 2, pad.rect.w + 4, pad.rect.h + 4, 0x06040d, 0.85).setDepth(11)
      this.add
        .rectangle(cx, cy, pad.rect.w, pad.rect.h, 0x0b1729, 0.96)
        .setStrokeStyle(2, 0x38bdf8)
        .setDepth(12)
      this.add
        .rectangle(cx, cy, pad.rect.w - 6, pad.rect.h - 6, 0x0e332c, 0.9)
        .setStrokeStyle(1, 0x38e59d, 0.55)
        .setDepth(12)

      // 3 chevrones vectoriales orientados en la dirección exacta del impulso
      const chevrons: Phaser.GameObjects.Graphics[] = []
      const angle = Math.atan2(pad.dirY, pad.dirX)
      const spacing = isHoriz ? Math.min(18, Math.floor(pad.rect.w / 3.6)) : Math.min(16, Math.floor(pad.rect.h / 3.6))

      for (let idx = -1; idx <= 1; idx++) {
        const g = this.add.graphics().setDepth(13)
        const ox = cx + pad.dirX * idx * spacing
        const oy = cy + pad.dirY * idx * spacing
        g.setPosition(ox, oy)
        g.setRotation(angle)
        g.lineStyle(3, 0x38e59d, 1)
        g.beginPath()
        g.moveTo(-5, -7)
        g.lineTo(4, 0)
        g.lineTo(-5, 7)
        g.strokePath()
        chevrons.push(g)
      }
      this.turboVisuals.push({ pad, chevrons })
    }

    // Muros mamparo y compuertas láser temporizadas
    for (const wall of this.mazeLayout.walls) {
      const cx = wall.rect.x + wall.rect.w / 2
      const cy = wall.rect.y + wall.rect.h / 2
      if (wall.kind === 'wall') {
        this.add
          .rectangle(cx + 2, cy + 3, wall.rect.w, wall.rect.h, 0x070510, 0.85)
          .setDepth(17)
        this.add
          .rectangle(cx, cy, wall.rect.w, wall.rect.h, 0x261f3d, 0.98)
          .setStrokeStyle(2, 0x6c5aa8)
          .setDepth(18)

        // Detalle retro metálico (remaches o tira LED sutil)
        if (wall.orientation === 'v' && wall.rect.h >= 36) {
          this.add.rectangle(cx, cy, 4, wall.rect.h - 14, 0x3e3263).setDepth(18)
          this.add.circle(cx, wall.rect.y + 8, 2, 0xffd166).setDepth(19)
          this.add.circle(cx, wall.rect.y + wall.rect.h - 8, 2, 0xffd166).setDepth(19)
        } else if (wall.orientation === 'h' && wall.rect.w >= 36) {
          this.add.rectangle(cx, cy, wall.rect.w - 14, 3, 0x3e3263).setDepth(18)
          this.add.circle(wall.rect.x + 8, cy, 2, 0x38bdf8).setDepth(19)
          this.add.circle(wall.rect.x + wall.rect.w - 8, cy, 2, 0x38bdf8).setDepth(19)
        }
      } else {
        // Compuerta láser con emisores en los extremos
        const beam = this.add.rectangle(cx, cy, wall.rect.w, wall.rect.h, 0xff3b6b, 0.72).setDepth(19)
        const core = this.add
          .rectangle(
            cx,
            cy,
            wall.orientation === 'v' ? 3 : wall.rect.w,
            wall.orientation === 'v' ? wall.rect.h : 3,
            0xf7f0e1,
            0.85,
          )
          .setDepth(20)

        if (wall.orientation === 'v') {
          this.add
            .rectangle(cx, wall.rect.y + 4, wall.rect.w + 4, 8, 0x1e1933)
            .setStrokeStyle(1.5, 0xffd166)
            .setDepth(21)
          this.add
            .rectangle(cx, wall.rect.y + wall.rect.h - 4, wall.rect.w + 4, 8, 0x1e1933)
            .setStrokeStyle(1.5, 0xffd166)
            .setDepth(21)
        } else {
          this.add
            .rectangle(wall.rect.x + 4, cy, 8, wall.rect.h + 4, 0x1e1933)
            .setStrokeStyle(1.5, 0xffd166)
            .setDepth(21)
          this.add
            .rectangle(wall.rect.x + wall.rect.w - 4, cy, 8, wall.rect.h + 4, 0x1e1933)
            .setStrokeStyle(1.5, 0xffd166)
            .setDepth(21)
        }
        this.laserVisuals.push({ wall, beam, core })
      }
    }

    // Asteroides móviles rotatorios (bajan vida y empujan lejos al colisionar)
    for (const def of this.mazeLayout.asteroids) {
      const startX = (def.x1 + def.x2) / 2
      const startY = (def.y1 + def.y2) / 2
      const guide = this.add.graphics().setDepth(10)
      guide.lineStyle(1, 0xff6b2b, 0.2)
      guide.lineBetween(def.x1, def.y1, def.x2, def.y2)

      const ring = this.add
        .circle(startX, startY, def.radius + 5, 0xff6b2b, 0.1)
        .setStrokeStyle(1.5, 0xff6b2b, 0.55)
        .setDepth(55)
      const sprite = this.add.image(startX, startY, 'asteroid').setScale(1.25).setDepth(57)
      this.asteroidVisuals.push({ def, sprite, ring, x: startX, y: startY })
    }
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
    this.bootBadge = this.add.image(20, 14, 'powerup-boot').setScale(0.75).setVisible(false)

    // Micro barra de vida sobre el nombre del piloto
    const hpBg = this.add.rectangle(0, -54, 44, 6, 0x090612, 0.95).setStrokeStyle(1, 0x4c3f75)
    this.hpBarFill = this.add.rectangle(-21, -54, 42, 4, 0x38e59d).setOrigin(0, 0.5)

    this.playerNameText = this.add
      .text(0, -32, profile.nickname, {
        fontFamily: FONT_UI,
        fontSize: '13px',
        color: '#f7f0e1',
        fontStyle: 'bold',
        stroke: '#120e1e',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setOrigin(0.5, 1)

    this.localPingBubble = this.add
      .text(0, -64, '', {
        fontFamily: FONT_UI,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#120e1e',
        backgroundColor: '#ffd166',
        padding: { x: 8, y: 3 },
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setVisible(false)

    this.playerContainer = this.add
      .container(PLAYER_SPAWN.x, PLAYER_SPAWN.y, [
        this.playerAura,
        this.playerRing,
        this.playerSprite,
        this.bootBadge,
        hpBg,
        this.hpBarFill,
        this.playerNameText,
        this.localPingBubble,
      ])
      .setDepth(60)

    this.interactPromptText = this.add
      .text(PAD_POS.x, PAD_POS.y - 154, '', {
        fontFamily: FONT_UI,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: '#1b162d',
        padding: { x: 8, y: 3 },
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setDepth(85)
      .setVisible(false)

    this.applyPlayerAppearance(profile.nickname, profile.color, profile.skin)
  }

  private applyPlayerAppearance(nickname: string, color: string, skin: string): void {
    if (!this.playerSprite || !this.isAlive()) return
    this.activeSkin = normalizeSkin(skin)
    this.activeNickname = nickname
    this.activeColor = color
    const tint = parseHexColor(color)
    this.playerRing.setTint(tint)
    this.playerNameText.setText(nickname)
    this.playerSprite.setTexture(`char-${this.activeSkin}-${this.walkFrame}`)
  }

  private setupInput(): void {
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,E,Q,UP,DOWN,LEFT,RIGHT,ONE,TWO,THREE,FOUR') as typeof this.keys
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  update(time: number, delta: number): void {
    if (!this.isAlive()) return
    this.updateEdgePulses(delta)
    this.updateRemotePlayers(delta)

    if (this.localPingTimerMs > 0) {
      this.localPingTimerMs -= delta
      if (this.localPingTimerMs <= 0) {
        this.localPingBubble.setVisible(false)
      }
    }

    if (this.inputPaused) {
      this.eWasDown = false
      if (this.coopContext) {
        this.updateTimer(delta)
      }
      return
    }

    this.movePlayer(delta)
    this.updateMazeElements(delta, time)
    this.updateDynamicEntities(delta, time)
    this.updateTimer(delta)
    this.handleInteraction(delta)
    this.handleCoopPings()
    this.emitThrottledMove(delta)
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

    if (!this.isDeploying && !this.playerCaughtEmitted && !this.defeatedEmitted && this.antiManager?.isActive()) {
      const caughtBy = this.antiManager.update(delta, time, this.playerContainer.x, this.playerContainer.y)
      if (caughtBy) {
        this.playerCaughtEmitted = true
        this.inputPaused = true
        gameAudio.setMusicSpeed(1)
        gameAudio.stopLevelMusic()
        gameAudio.playPlayerCaught()
        this.cameras.main.shake(280, 0.01)
        this.spawnSparkles(this.playerContainer.x, this.playerContainer.y, 0xff1e56)
        gameEvents.emit('PLAYER_CAUGHT', {
          levelId: this.levelPublic.id,
          caughtBy,
          elapsedSec: Math.floor(this.elapsed),
        })
      }
    }
  }

  private showFloatingText(x: number, y: number, label: string, color: string): void {
    if (!this.isAlive()) return
    const txt = this.add
      .text(x, y - 22, label, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color,
        stroke: '#090612',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setDepth(97)
    this.tweens.add({
      targets: txt,
      y: y - 58,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    })
  }

  private syncPlayerHealthVisuals(delta?: number, source?: DamageSource | 'potion' | 'reset'): void {
    const ratio = Math.max(0, Math.min(1, this.playerHp / PLAYER_MAX_HP))
    const barColor = ratio > 0.6 ? 0x38e59d : ratio > 0.3 ? 0xffd166 : 0xff3b6b
    this.hpBarFill.setDisplaySize(Math.max(0, Math.round(42 * ratio)), 4)
    this.hpBarFill.setFillStyle(barColor)
    this.bootBadge.setVisible(this.speedBootsActive)
    gameEvents.emit('PLAYER_HEALTH_UPDATED', {
      hp: this.playerHp,
      maxHp: PLAYER_MAX_HP,
      delta,
      source,
      speedBootsActive: this.speedBootsActive,
    })
  }

  private damagePlayer(amount: number, source: DamageSource, knockVx: number, knockVy: number, knockMs: number): void {
    if (this.invulnTimerMs > 0 || this.defeatedEmitted || this.isDeploying) return

    this.invulnTimerMs = PLAYER_INVULN_MS
    this.knockbackVx = knockVx
    this.knockbackVy = knockVy
    this.knockbackDurationMs = knockMs
    this.knockbackTimerMs = knockMs

    const res = applyDamage(this.playerHp, amount)
    const taken = this.playerHp - res.hp
    this.playerHp = res.hp

    if (source === 'asteroid' && this.speedBootsActive) {
      this.speedBootsActive = false
      this.emitPrompt(`☄️ ¡Asteroide! −${taken} HP y perdiste las Botas Veloces`)
    } else if (source === 'asteroid') {
      this.emitPrompt(`☄️ ¡Impacto de asteroide! −${taken} HP`)
    } else if (source === 'shooting-star') {
      this.emitPrompt(`🌠 ¡Estrella fugaz! −${taken} HP`)
    } else if (source === 'duke') {
      this.emitPrompt(`☕ ¡Java Duke te golpeó! −${taken} HP`)
    } else if (source === 'snake') {
      this.emitPrompt(`🐍 ¡Serpiente espacial! −${taken} HP`)
    } else {
      this.emitPrompt(`⚡ ¡Compuerta láser cerrada! −${taken} HP`)
    }

    if (source === 'asteroid') gameAudio.playAsteroidHit()
    else if (source === 'shooting-star') gameAudio.playMeteorHit()
    else if (source === 'duke') gameAudio.playDukeHit()
    else if (source === 'snake') gameAudio.playSnakeSteal()
    else gameAudio.playLaserBlocked()

    this.cameras.main.shake(source === 'asteroid' ? 180 : 120, source === 'asteroid' ? 0.006 : 0.004)
    this.spawnSparkles(this.playerContainer.x, this.playerContainer.y, source === 'shooting-star' ? 0xffd166 : 0xff3b6b)
    this.showFloatingText(this.playerContainer.x, this.playerContainer.y, `-${taken} HP`, '#ff3b6b')
    this.syncPlayerHealthVisuals(-taken, source)

    if (res.defeated) {
      this.defeatedEmitted = true
      this.inputPaused = true
      gameAudio.setMusicSpeed(1)
      gameAudio.stopLevelMusic()
      gameAudio.playPlayerCaught()
      gameEvents.emit('PLAYER_DEFEATED', {
        levelId: this.levelPublic.id,
        source,
        elapsedSec: Math.floor(this.elapsed),
      })
    }
  }

  private updateDynamicEntities(delta: number, time: number): void {
    if (this.invulnTimerMs > 0) {
      this.invulnTimerMs = Math.max(0, this.invulnTimerMs - delta)
      const visible = Math.floor(time / 85) % 2 === 0
      this.playerSprite.setAlpha(visible ? 1 : 0.38)
    } else if (this.playerSprite.alpha !== 1) {
      this.playerSprite.setAlpha(1)
    }

    const px = this.playerContainer.x
    const py = this.playerContainer.y

    if (!this.isDeploying && !this.defeatedEmitted) {
      const starHit = this.shootingStarManager?.update(delta, time, px, py) ?? null
      if (starHit) {
        const len = Math.max(1, Math.hypot(starHit.vx, starHit.vy))
        this.damagePlayer(
          DAMAGE_SHOOTING_STAR,
          'shooting-star',
          (starHit.vx / len) * 460,
          (starHit.vy / len) * 460,
          290,
        )
      }

      const dukeHit = this.dukeManager?.update(delta, time, px, py) ?? null
      if (dukeHit) {
        const dx = px - dukeHit.x
        const dy = py - dukeHit.y
        const len = Math.max(1, Math.hypot(dx, dy))
        this.damagePlayer(DAMAGE_DUKE, 'duke', (dx / len) * 430, (dy / len) * 430, 270)
      }

      if (this.snakeManager) {
        const filledSlots = this.slotStates
          .filter((s) => s.cardId !== null)
          .map((s) => ({ slotId: s.slotId, px: s.px, py: s.py }))
        const snakeRes = this.snakeManager.update(delta, time, px, py, filledSlots)
        if (snakeRes.stolenSlotId) {
          this.handleSnakeStealSlot(snakeRes.stolenSlotId, snakeRes.stolenColor)
        }
        if (snakeRes.playerHit) {
          const dx = px - snakeRes.playerHit.x
          const dy = py - snakeRes.playerHit.y
          const len = Math.max(1, Math.hypot(dx, dy))
          this.damagePlayer(DAMAGE_SNAKE, 'snake', (dx / len) * 450, (dy / len) * 450, 280)
        }
      }
    }

    const pickedPowerUp = this.powerUpManager?.update(delta, time, px, py, this.playerHp, this.speedBootsActive) ?? null
    if (pickedPowerUp === 'boot') {
      this.speedBootsActive = true
      gameAudio.playBootPickup()
      this.showFloatingText(px, py, '¡BOTAS VELOCES!', '#38bdf8')
      this.emitPrompt('👟 ¡Botas Veloces activadas! Mantienes velocidad extra hasta chocar con un asteroide')
      this.syncPlayerHealthVisuals(0, 'reset')
    } else if (pickedPowerUp === 'potion') {
      const healRes = applyHeal(this.playerHp, HEAL_POTION_AMOUNT)
      this.playerHp = healRes.hp
      gameAudio.playPotionHeal()
      this.showFloatingText(px, py, healRes.healed > 0 ? `+${healRes.healed} HP` : 'ENERGÍA MAX', '#38e59d')
      this.emitPrompt(
        healRes.healed > 0
          ? `🧪 ¡Pócima de vida! +${healRes.healed} HP recuperados`
          : '🧪 ¡Pócima recogida! Barra de energía al 100%',
      )
      this.syncPlayerHealthVisuals(healRes.healed, 'potion')
    }
  }

  private handleSnakeStealSlot(slotId: string, neonColor: number): void {
    const slot = this.slotStates.find((s) => s.slotId === slotId)
    if (!slot || !slot.cardId) return
    const card = this.cardStates.find((c) => c.cardId === slot.cardId)
    if (!card) return

    this.unplaceCardFromSlot(card, slot)
    const candX = Phaser.Math.Clamp(slot.px + 68, 72, WORLD.width - 72)
    const candY = Phaser.Math.Clamp(slot.py + 30, 86, WORLD.height - 96)
    const blocked = this.collidesWithMaze(candX, candY).hit
    const dropX = blocked ? card.homeX : candX
    const dropY = blocked ? card.homeY : candY

    this.dropCard(card, dropX, dropY)
    gameAudio.playSnakeSteal()
    this.cameras.main.shake(120, 0.003)
    this.spawnSparkles(slot.px, slot.py, neonColor)
    this.showFloatingText(slot.px, slot.py, '🐍 ¡DESCONECTADO!', '#ffd166')
    this.emitPrompt(`🐍 ¡Una serpiente espacial quitó ${card.serviceName} de un nodo! Recógelo y vuelve a conectarlo`)
    this.emitCoopEvent({ kind: 'CARD_UNPLACE', slotId: slot.slotId, cardId: card.cardId })
    this.emitCoopEvent({ kind: 'CARD_DROP', cardId: card.cardId, x: dropX, y: dropY })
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

  private collidesWithMaze(cx: number, cy: number): { hit: boolean; hitLaser: boolean } {
    for (const wall of this.mazeLayout.walls) {
      if (wall.kind === 'laser' && isLaserGateActive(wall, this.elapsed) !== 'closed') {
        continue
      }
      if (circleIntersectsRect(cx, cy, PLAYER_RADIUS, wall.rect)) {
        return { hit: true, hitLaser: wall.kind === 'laser' }
      }
    }
    return { hit: false, hitLaser: false }
  }

  private updateMazeElements(delta: number, time: number): void {
    if (this.laserBlockedCooldownMs > 0) this.laserBlockedCooldownMs -= delta
    if (this.asteroidHitCooldownMs > 0) this.asteroidHitCooldownMs -= delta

    const px = this.playerContainer.x
    const py = this.playerContainer.y

    // Estado visual de compuertas láser (sincronizado por reloj de misión)
    for (const lv of this.laserVisuals) {
      const state = isLaserGateActive(lv.wall, this.elapsed)
      if (state === 'open') {
        lv.beam.setFillStyle(0x38e59d, 0.14)
        lv.core.setFillStyle(0x38e59d, 0.25)
      } else if (state === 'warning') {
        const blink = Math.floor(time / 95) % 2 === 0
        lv.beam.setFillStyle(0xffd166, blink ? 0.55 : 0.15)
        lv.core.setFillStyle(0xffd166, blink ? 0.9 : 0.2)
      } else {
        const pulse = 0.72 + Math.sin(time * 0.025) * 0.16
        lv.beam.setFillStyle(0xff3b6b, pulse)
        lv.core.setFillStyle(0xf7f0e1, 0.9)

        // Si el láser se cierra sobre el jugador, expulsarlo y descontar vida
        if (!this.isDeploying && circleIntersectsRect(px, py, PLAYER_RADIUS, lv.wall.rect)) {
          const wallCenterX = lv.wall.rect.x + lv.wall.rect.w / 2
          const pushDirX = px < wallCenterX ? -1 : 1
          this.playerContainer.x = Phaser.Math.Clamp(
            wallCenterX + pushDirX * (lv.wall.rect.w / 2 + PLAYER_RADIUS + 8),
            28,
            WORLD.width - 28,
          )
          this.damagePlayer(DAMAGE_LASER_GATE, 'laser', pushDirX * 440, 0, 260)
        }
      }
    }

    // Onda secuencial neón en Zonas Turbo arcade
    const waveIdx = Math.floor(time / 135) % 3
    for (const tv of this.turboVisuals) {
      tv.chevrons.forEach((g, idx) => {
        const active = idx === waveIdx
        const next = idx === (waveIdx + 1) % 3
        g.setAlpha(active ? 1 : next ? 0.62 : 0.28)
        g.setScale(active ? 1.18 : 1.0)
      })
    }

    // Asteroides móviles rotatorios
    for (const av of this.asteroidVisuals) {
      const t = 0.5 + 0.5 * Math.sin(this.elapsed * av.def.speed + av.def.phase)
      av.x = av.def.x1 + (av.def.x2 - av.def.x1) * t
      av.y = av.def.y1 + (av.def.y2 - av.def.y1) * t
      av.sprite.setPosition(av.x, av.y)
      av.sprite.rotation += delta * 0.0024
      av.ring.setPosition(av.x, av.y)

      if (this.asteroidHitCooldownMs <= 0 && !this.isDeploying && !this.defeatedEmitted) {
        const dist = Math.hypot(px - av.x, py - av.y)
        if (dist <= PLAYER_RADIUS + av.def.radius + 2) {
          this.asteroidHitCooldownMs = 950
          const nx = dist > 0.1 ? (px - av.x) / dist : -1
          const ny = dist > 0.1 ? (py - av.y) / dist : 0
          this.damagePlayer(DAMAGE_ASTEROID, 'asteroid', nx * 690, ny * 690, 430)
        }
      }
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

    if (vx === 0 && vy === 0 && (this.touchVx !== 0 || this.touchVy !== 0)) {
      vx = this.touchVx
      vy = this.touchVy
    }

    const vecLen = Math.hypot(vx, vy)
    if (vecLen > 1) {
      vx /= vecLen
      vy /= vecLen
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

    if (this.turboTimerMs > 0) {
      this.turboTimerMs = Math.max(0, this.turboTimerMs - delta)
      this.playerAura.setStrokeStyle(2, 0x38e59d, 0.72)
    } else if (this.speedBootsActive) {
      this.playerAura.setStrokeStyle(2, 0x38bdf8, 0.65)
    } else {
      this.playerAura.setStrokeStyle(1, 0xffd166, 0.25)
    }

    const bootMult = this.speedBootsActive ? 1.4 : 1
    const padMult = this.turboTimerMs > 0 ? 1.32 : 1
    const activeSpeed = SPEED * Math.min(1.75, bootMult * padMult)
    let moveStepX = (vx * activeSpeed * delta) / 1000
    let moveStepY = (vy * activeSpeed * delta) / 1000

    if (this.speedBootsActive && (vx !== 0 || vy !== 0)) {
      this.bootTrailTimerMs -= delta
      if (this.bootTrailTimerMs <= 0) {
        this.bootTrailTimerMs = 115
        const dot = this.add.circle(this.playerContainer.x, this.playerContainer.y + 14, 3, 0x38bdf8, 0.65).setDepth(54)
        this.tweens.add({
          targets: dot,
          alpha: 0,
          scale: 0.2,
          duration: 240,
          onComplete: () => dot.destroy(),
        })
      }
    }

    if (this.knockbackTimerMs > 0) {
      this.knockbackTimerMs = Math.max(0, this.knockbackTimerMs - delta)
      const decay = Math.max(0.25, this.knockbackTimerMs / Math.max(1, this.knockbackDurationMs))
      moveStepX = (this.knockbackVx * decay * delta) / 1000 + moveStepX * 0.2
      moveStepY = (this.knockbackVy * decay * delta) / 1000 + moveStepY * 0.2
    }

    this.localVx = vx
    this.localVy = vy

    let curX = this.playerContainer.x
    let curY = this.playerContainer.y
    const targetX = Phaser.Math.Clamp(curX + moveStepX, 28, WORLD.width - 28)
    const targetY = Phaser.Math.Clamp(curY + moveStepY, 62, WORLD.height - 62)

    const colX = this.collidesWithMaze(targetX, curY)
    if (!colX.hit) {
      curX = targetX
    } else if (colX.hitLaser && this.laserBlockedCooldownMs <= 0) {
      this.laserBlockedCooldownMs = 650
      const dirX = Math.sign(curX - targetX) || -1
      this.damagePlayer(DAMAGE_LASER_GATE, 'laser', dirX * 420, 0, 240)
    }

    const colY = this.collidesWithMaze(curX, targetY)
    if (!colY.hit) {
      curY = targetY
    } else if (colY.hitLaser && this.laserBlockedCooldownMs <= 0) {
      this.laserBlockedCooldownMs = 650
      const dirY = Math.sign(curY - targetY) || -1
      this.damagePlayer(DAMAGE_LASER_GATE, 'laser', 0, dirY * 420, 240)
    }

    this.playerContainer.x = curX
    this.playerContainer.y = curY

    // Activación de zonas Turbo al pasar por encima
    for (const pad of this.mazeLayout.turboPads) {
      if (circleIntersectsRect(curX, curY, 10, pad.rect)) {
        if (this.turboTimerMs < 400) {
          gameAudio.playTurboBoost()
          this.spawnSparkles(curX, curY, 0x38e59d)
        }
        this.turboTimerMs = 1_800
        break
      }
    }
  }

  private updateTimer(delta: number): void {
    if (this.isDeploying || this.timeExpiredEmitted || this.playerCaughtEmitted || this.defeatedEmitted) return
    this.elapsed = advanceClock(this.elapsed, delta / 1000, this.hurryUpTriggered)

    if (!this.hurryUpTriggered && shouldTriggerHurryUp(this.elapsed, this.timeLimit)) {
      this.hurryUpTriggered = true
      gameAudio.playHurryUp()
      gameAudio.setMusicSpeed(HURRY_UP_SPEED_MULTIPLIER)
      this.cameras.main.shake(150, 0.003)
      gameEvents.emit('HURRY_UP_TRIGGERED', {
        levelId: this.levelPublic.id,
        speedMultiplier: HURRY_UP_SPEED_MULTIPLIER,
      })
    }

    const currentSecond = Math.floor(this.elapsed)
    if (currentSecond > this.lastTickSecond) {
      this.lastTickSecond = currentSecond
      const remaining = Math.max(0, this.timeLimit - currentSecond)

      if (!this.antiSpawned && shouldSpawnAntiCharacter(remaining, this.hurryUpTriggered)) {
        this.antiSpawned = true
        this.antiManager = new AntiCharacterManager(this, this.activeSkin, this.activeNickname)
        this.antiManager.spawn(this.playerContainer.x, this.playerContainer.y)
        gameEvents.emit('ANTI_CHARACTER_SPAWNED', {
          levelId: this.levelPublic.id,
          skin: this.activeSkin,
        })
      }

      gameEvents.emit('LEVEL_TIMER_TICK', {
        elapsed: currentSecond,
        remaining,
        limit: this.timeLimit,
        hurryUp: this.hurryUpTriggered,
        antiActive: this.antiSpawned,
      })

      if (remaining > 0 && remaining <= 15) {
        gameAudio.playCountdownTick()
      }

      if (this.coopContext?.isHost && remaining > 0) {
        this.clockSyncTimerSec += 1
        if (this.clockSyncTimerSec >= 4) {
          this.clockSyncTimerSec = 0
          this.emitCoopEvent({
            kind: 'CLOCK_SYNC',
            elapsedSec: this.elapsed,
            remainingSec: remaining,
            hurryUp: this.hurryUpTriggered,
            antiActive: this.antiSpawned,
          })
        }
      }

      if (remaining <= 0 && !this.timeExpiredEmitted) {
        this.timeExpiredEmitted = true
        this.inputPaused = true
        gameAudio.setMusicSpeed(1)
        gameAudio.stopLevelMusic()
        if (this.coopContext?.isHost) {
          this.emitCoopEvent({
            kind: 'TIME_SYNC_EXPIRED',
            levelId: this.levelPublic.id,
          })
        }
        gameEvents.emit('TIME_EXPIRED', {
          levelId: this.levelPublic.id,
          elapsedSec: currentSecond,
        })
      }
    }
  }

  private handleInteraction(delta: number): void {
    const k = this.keys
    const eIsDown = k.E.isDown || this.touchActionDown
    const eJustPressed = eIsDown && !this.eWasDown
    const qJustPressed = Phaser.Input.Keyboard.JustDown(k.Q) || this.touchDropQueued
    this.touchDropQueued = false

    const px = this.playerContainer.x
    const py = this.playerContainer.y

    if (qJustPressed && this.heldCard) {
      const dropped = this.heldCard
      this.dropCard(dropped, px, py)
      this.heldCard = null
      this.placeProgress = 0
      gameAudio.playDrop()
      this.emitCoopEvent({ kind: 'CARD_DROP', cardId: dropped.cardId, x: dropped.x, y: dropped.y })
    }

    const nearGroundCard = this.nearestCard(px, py, PICKUP_RADIUS)
    const nearSlot = this.nearestSlot(px, py, PICKUP_RADIUS)
    const nearDeploy = Math.hypot(px - this.launchPad.x, py - this.launchPad.y) < DEPLOY_RADIUS

    this.activeNearSlot = nearSlot

    if (!this.heldCard) {
      if (eJustPressed && nearGroundCard) {
        this.pickUpCard(nearGroundCard)
        this.emitCoopEvent({
          kind: 'CARD_PICK',
          cardId: nearGroundCard.cardId,
          serviceId: nearGroundCard.serviceId,
          nickname: this.activeNickname,
        })
      } else if (eJustPressed && nearSlot && nearSlot.cardId) {
        const placedCard = this.cardStates.find((c) => c.cardId === nearSlot.cardId)
        if (placedCard) {
          this.unplaceCardFromSlot(placedCard, nearSlot)
          gameAudio.playUnplace()
          this.pickUpCard(placedCard, true)
          this.emitCoopEvent({ kind: 'CARD_UNPLACE', cardId: placedCard.cardId, slotId: nearSlot.slotId })
          this.emitCoopEvent({
            kind: 'CARD_PICK',
            cardId: placedCard.cardId,
            serviceId: placedCard.serviceId,
            nickname: this.activeNickname,
          })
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
          const card = this.heldCard
          const swapped = this.placeCardInSlot(card, nearSlot)
          this.heldCard = null
          this.placeProgress = 0
          this.placeSoundTimer = 0
          this.emitCoopEvent({
            kind: 'CARD_PLACE',
            cardId: card.cardId,
            slotId: nearSlot.slotId,
            ...(swapped ? { swappedCardId: swapped.cardId, swapX: swapped.x, swapY: swapped.y } : {}),
          })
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
          this.emitCoopEvent({ kind: 'DEPLOY_START', triggeredBy: this.activeNickname })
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
    this.emitInteractionState(nearCard, nearSlot, nearDeploy)
  }

  private emitInteractionState(nearCard: CardState | null, nearSlot: SlotState | null, nearDeploy: boolean): void {
    let mode: InteractionMode = 'idle'
    let targetLabel: string | null = null
    let holdProgress = 0

    if (this.isDeploying) {
      mode = 'deploying'
      holdProgress = 1
    } else if (nearDeploy) {
      mode = 'deploy'
      holdProgress = Math.max(0, Math.min(1, this.deployProgress / DEPLOY_HOLD_TIME))
    } else if (this.heldCard && nearSlot) {
      mode = 'place'
      targetLabel = this.heldCard.serviceName
      holdProgress = Math.max(0, Math.min(1, this.placeProgress / PLACE_HOLD_TIME))
    } else if (!this.heldCard && nearCard) {
      mode = 'pickup'
      targetLabel = nearCard.serviceName
    } else if (!this.heldCard && nearSlot && nearSlot.cardId) {
      mode = 'unplace'
    }

    const canDrop = Boolean(this.heldCard)
    const heldServiceName = this.heldCard?.serviceName ?? null
    const quantizedHold = Math.round(holdProgress * 20)
    const key = `${mode}|${canDrop}|${heldServiceName ?? ''}|${targetLabel ?? ''}|${quantizedHold}`
    if (key === this.lastInteractionKey) return
    this.lastInteractionKey = key
    gameEvents.emit('INTERACTION_STATE', {
      mode,
      canDrop,
      heldServiceName,
      targetLabel,
      holdProgress,
    })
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
    card.heldByUserId = this.coopContext?.localUserId ?? 'local'
    card.container.setVisible(true)
    card.container.setDepth(70)
    card.container.setScale(0.92)
    if (!silent) {
      gameAudio.playPickup()
    }
  }

  private unplaceCardFromSlot(card: CardState, slot: SlotState): void {
    slot.cardId = null
    slot.box.setFillStyle(0x17122b)
    slot.box.setStrokeStyle(2.5, 0x625299)
    slot.led.setFillStyle(0xffd166)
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

  private placeCardInSlot(card: CardState, slot: SlotState, silent = false): CardState | null {
    let swapped: CardState | null = null
    const wasSwap = slot.cardId !== null
    if (wasSwap) {
      const existing = this.cardStates.find((c) => c.cardId === slot.cardId)
      if (existing) {
        const dropX = Phaser.Math.Clamp(slot.px + 68, 72, WORLD.width - 72)
        const dropY = Phaser.Math.Clamp(slot.py + 28, 86, WORLD.height - 96)
        this.unplaceCardFromSlot(existing, slot)
        this.dropCard(existing, dropX, dropY)
        swapped = existing
      }
    }

    card.x = slot.px
    card.y = slot.py
    card.placedIn = slot.slotId
    card.heldByUserId = null
    card.container.setVisible(false)

    slot.cardId = card.cardId
    slot.box.setFillStyle(0x211b3b)
    slot.box.setStrokeStyle(3, card.categoryColor)
    slot.led.setFillStyle(card.categoryColor)
    slot.emptyMark.setVisible(false)

    slot.placedTile = this.add.rectangle(slot.px, slot.py + 2, 34, 34, 0xf7f0e1).setStrokeStyle(1.5, 0x090612).setDepth(21)
    const iconKey = `aws-${card.serviceId}`
    if (this.textures.exists(iconKey)) {
      slot.placedIcon = this.add.image(slot.px, slot.py + 2, iconKey).setDisplaySize(28, 28).setDepth(22)
    }
    slot.placedLabel = this.add
      .text(slot.px, slot.py + 24, card.serviceName.slice(0, 15), {
        fontFamily: FONT_UI,
        fontSize: '9px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setResolution(2)
      .setOrigin(0.5, 0.5)
      .setDepth(22)

    this.placements[slot.slotId] = card.cardId
    if (!silent) {
      if (wasSwap) {
        gameAudio.playSlotSwap()
      } else {
        gameAudio.playPlaceSlot(card.category)
      }
      this.spawnSparkles(slot.px, slot.py, card.categoryColor)
    }

    gameEvents.emit('SLOTS_UPDATED', {
      filled: Object.keys(this.placements).length,
      total: this.levelPublic.slots.length,
    })
    return swapped
  }

  private dropCard(card: CardState, x: number, y: number): void {
    const cx = Phaser.Math.Clamp(x, 76, WORLD.width - 76)
    const cy = Phaser.Math.Clamp(y, 92, WORLD.height - 96)
    card.x = cx
    card.y = cy
    card.heldByUserId = null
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
      if (card.heldByUserId !== null) continue
      if (this.heldCard && card.cardId === this.heldCard.cardId) continue
      const dx = Math.max(0, Math.abs(px - card.x) - 64)
      const dy = Math.max(0, Math.abs(py - card.y) - 10)
      const dist = Math.hypot(dx, dy)
      if (dist < bestDist) {
        bestDist = dist
        best = card
      }
    }
    return best
  }

  // ─── Co-op Multiplayer ────────────────────────────────────────────────────

  private emitCoopEvent(event: CoopEvent): void {
    if (!this.coopContext) return
    gameEvents.emit('COOP_LOCAL_EVENT', { event })
  }

  private handleCoopPings(): void {
    if (!this.coopContext) {
      this.touchPingQueued = null
      return
    }
    const k = this.keys
    let pingText: string | null = null
    if (this.touchPingQueued !== null) {
      pingText = COOP_PINGS[this.touchPingQueued] ?? null
      this.touchPingQueued = null
    } else if (Phaser.Input.Keyboard.JustDown(k.ONE)) pingText = COOP_PINGS[0]
    else if (Phaser.Input.Keyboard.JustDown(k.TWO)) pingText = COOP_PINGS[1]
    else if (Phaser.Input.Keyboard.JustDown(k.THREE)) pingText = COOP_PINGS[2]
    else if (Phaser.Input.Keyboard.JustDown(k.FOUR)) pingText = COOP_PINGS[3]

    if (!pingText) return
    this.localPingBubble.setText(pingText).setVisible(true)
    this.localPingTimerMs = 2_600
    gameAudio.playMenuMove()
    this.emitCoopEvent({
      kind: 'PING',
      text: pingText,
      x: Math.round(this.playerContainer.x),
      y: Math.round(this.playerContainer.y),
      nickname: this.activeNickname,
    })
  }

  private emitThrottledMove(delta: number): void {
    if (!this.coopContext) return
    this.moveSyncTimerMs += delta
    if (this.moveSyncTimerMs < 100) return
    this.moveSyncTimerMs = 0

    const x = Math.round(this.playerContainer.x)
    const y = Math.round(this.playerContainer.y)
    const heldCardId = this.heldCard?.cardId ?? null
    const heldServiceId = this.heldCard?.serviceId ?? null

    const changedPos = Math.hypot(x - this.lastSentX, y - this.lastSentY) > 1.5
    const changedVel =
      (this.localVx === 0 && this.lastSentVx !== 0) || (this.localVy === 0 && this.lastSentVy !== 0)
    const changedCard = heldCardId !== this.lastSentHeldCardId

    if (!changedPos && !changedVel && !changedCard) return

    this.lastSentX = x
    this.lastSentY = y
    this.lastSentVx = this.localVx
    this.lastSentVy = this.localVy
    this.lastSentHeldCardId = heldCardId

    this.emitCoopEvent({
      kind: 'MOVE',
      x,
      y,
      vx: this.localVx,
      vy: this.localVy,
      skin: this.activeSkin,
      color: this.activeColor,
      nickname: this.activeNickname,
      heldCardId,
      heldServiceId,
    })
  }

  private onCoopMembersUpdated = ({ members, localUserId }: { members: CoopMember[]; localUserId: string }): void => {
    if (!this.isAlive()) return
    this.syncRemoteMembers(members, localUserId)
    if (this.coopContext?.isHost && !this.timeExpiredEmitted && !this.isDeploying) {
      const currentSecond = Math.floor(this.elapsed)
      const remaining = Math.max(0, this.timeLimit - currentSecond)
      this.emitCoopEvent({
        kind: 'CLOCK_SYNC',
        elapsedSec: this.elapsed,
        remainingSec: remaining,
        hurryUp: this.hurryUpTriggered,
        antiActive: this.antiSpawned,
      })
    }
  }

  private syncRemoteMembers(members: CoopMember[], localUserId: string): void {
    const activeRemoteIds = new Set<string>()
    let spawnOffset = 0
    for (const member of members) {
      if (member.userId === localUserId) continue
      activeRemoteIds.add(member.userId)
      const existing = this.remotePlayers.get(member.userId)
      if (!existing) {
        spawnOffset += 1
        this.createRemotePlayer(member, PAD_POS.x + spawnOffset * 48, PAD_POS.y - 108)
      } else {
        existing.nickname = member.nickname
        existing.color = member.color
        existing.skin = normalizeSkin(member.skin)
        existing.ring.setTint(parseHexColor(member.color))
        existing.nameText.setText(member.nickname)
      }
    }

    for (const [uid, rp] of this.remotePlayers.entries()) {
      if (!activeRemoteIds.has(uid)) {
        for (const card of this.cardStates) {
          if (card.heldByUserId === uid) {
            this.dropCard(card, rp.x, rp.y)
          }
        }
        rp.container.destroy()
        this.remotePlayers.delete(uid)
      }
    }
  }

  private createRemotePlayer(member: CoopMember, x: number, y: number): RemotePlayerState {
    const skin = normalizeSkin(member.skin)
    const ring = this.add.image(0, 18, 'player-ring').setTint(parseHexColor(member.color))
    const sprite = this.add.image(0, 0, `char-${skin}-0`).setScale(1.45)
    const nameText = this.add
      .text(0, -30, member.nickname, {
        fontFamily: FONT_UI,
        fontSize: '12px',
        color: '#f7f0e1',
        fontStyle: 'bold',
        stroke: '#120e1e',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setOrigin(0.5, 1)

    const heldBadge = this.add
      .text(0, -48, '', {
        fontFamily: FONT_UI,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: '#1b162d',
        padding: { x: 6, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setVisible(false)

    const pingBubble = this.add
      .text(0, -68, '', {
        fontFamily: FONT_UI,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#120e1e',
        backgroundColor: '#38e59d',
        padding: { x: 8, y: 3 },
      })
      .setResolution(2)
      .setOrigin(0.5, 1)
      .setVisible(false)

    const container = this.add.container(x, y, [ring, sprite, nameText, heldBadge, pingBubble]).setDepth(58)
    const state: RemotePlayerState = {
      userId: member.userId,
      nickname: member.nickname,
      color: member.color,
      skin,
      x,
      y,
      targetX: x,
      targetY: y,
      vx: 0,
      vy: 0,
      heldCardId: null,
      heldServiceId: null,
      walkTimer: 0,
      walkFrame: 0,
      pingTimerMs: 0,
      container,
      ring,
      sprite,
      nameText,
      heldBadge,
      pingBubble,
    }
    this.remotePlayers.set(member.userId, state)
    return state
  }

  private setRemoteHeldBadge(rp: RemotePlayerState, serviceId: string | null): void {
    if (!serviceId) {
      rp.heldBadge.setVisible(false)
      return
    }
    const name = this.catalog.get(serviceId)?.name ?? serviceId
    rp.heldBadge.setText(`📦 ${name.slice(0, 18)}`).setVisible(true)
  }

  private updateRemotePlayers(delta: number): void {
    const blend = Math.min(1, delta / 95)
    for (const rp of this.remotePlayers.values()) {
      rp.x += (rp.targetX - rp.x) * blend
      rp.y += (rp.targetY - rp.y) * blend
      rp.container.setPosition(rp.x, rp.y)

      const moving = Math.hypot(rp.targetX - rp.x, rp.targetY - rp.y) > 2 || rp.vx !== 0 || rp.vy !== 0
      if (moving) {
        rp.walkTimer += delta
        if (rp.walkTimer >= 150) {
          rp.walkTimer = 0
          rp.walkFrame = rp.walkFrame === 0 ? 1 : 0
          rp.sprite.setTexture(`char-${rp.skin}-${rp.walkFrame}`)
        }
        if (rp.vx < 0) rp.sprite.setFlipX(true)
        else if (rp.vx > 0) rp.sprite.setFlipX(false)
      } else if (rp.walkFrame !== 0) {
        rp.walkFrame = 0
        rp.sprite.setTexture(`char-${rp.skin}-0`)
      }

      if (rp.pingTimerMs > 0) {
        rp.pingTimerMs -= delta
        if (rp.pingTimerMs <= 0) {
          rp.pingBubble.setVisible(false)
        }
      }
    }
  }

  private onCoopRemoteEvent = ({ senderId, event }: { senderId: string; event: CoopEvent }): void => {
    if (!this.isAlive()) return
    if (this.coopContext && senderId === this.coopContext.localUserId) return

    let rp = this.remotePlayers.get(senderId)

    switch (event.kind) {
      case 'MOVE': {
        if (!rp) {
          rp = this.createRemotePlayer(
            {
              userId: senderId,
              nickname: event.nickname,
              color: event.color,
              skin: event.skin,
              joinedAt: new Date().toISOString(),
            },
            event.x,
            event.y,
          )
        }
        rp.targetX = event.x
        rp.targetY = event.y
        rp.vx = event.vx
        rp.vy = event.vy
        rp.skin = normalizeSkin(event.skin)
        rp.ring.setTint(parseHexColor(event.color))
        rp.nameText.setText(event.nickname)

        if (rp.heldCardId !== event.heldCardId) {
          if (rp.heldCardId) {
            const prevCard = this.cardStates.find((c) => c.cardId === rp?.heldCardId)
            if (prevCard && prevCard.heldByUserId === senderId && prevCard.placedIn === null) {
              prevCard.heldByUserId = null
              prevCard.container.setVisible(true)
            }
          }
          rp.heldCardId = event.heldCardId
          rp.heldServiceId = event.heldServiceId
          if (event.heldCardId) {
            const picked = this.cardStates.find((c) => c.cardId === event.heldCardId)
            if (picked) {
              picked.heldByUserId = senderId
              picked.container.setVisible(false)
            }
          }
          this.setRemoteHeldBadge(rp, event.heldServiceId)
        }
        break
      }

      case 'CARD_PICK': {
        const card = this.cardStates.find((c) => c.cardId === event.cardId)
        if (card) {
          if (this.heldCard?.cardId === card.cardId) {
            this.heldCard = null
          }
          card.heldByUserId = senderId
          card.container.setVisible(false)
        }
        if (rp) {
          rp.heldCardId = event.cardId
          rp.heldServiceId = event.serviceId
          this.setRemoteHeldBadge(rp, event.serviceId)
        }
        break
      }

      case 'CARD_DROP': {
        const card = this.cardStates.find((c) => c.cardId === event.cardId)
        if (card) {
          this.dropCard(card, event.x, event.y)
        }
        if (rp && rp.heldCardId === event.cardId) {
          rp.heldCardId = null
          rp.heldServiceId = null
          this.setRemoteHeldBadge(rp, null)
        }
        break
      }

      case 'CARD_PLACE': {
        const card = this.cardStates.find((c) => c.cardId === event.cardId)
        const slot = this.slotStates.find((s) => s.slotId === event.slotId)
        if (card && slot) {
          const swapped = this.placeCardInSlot(card, slot)
          if (swapped && event.swapX !== undefined && event.swapY !== undefined) {
            this.dropCard(swapped, event.swapX, event.swapY)
          }
        }
        if (rp && rp.heldCardId === event.cardId) {
          rp.heldCardId = null
          rp.heldServiceId = null
          this.setRemoteHeldBadge(rp, null)
        }
        break
      }

      case 'CARD_UNPLACE': {
        const card = this.cardStates.find((c) => c.cardId === event.cardId)
        const slot = this.slotStates.find((s) => s.slotId === event.slotId)
        if (card && slot && slot.cardId === card.cardId) {
          this.unplaceCardFromSlot(card, slot)
          gameAudio.playUnplace()
        }
        break
      }

      case 'HINT_SHARED': {
        this.hintOrbManager?.receiveSharedHint(event.hintId, event.serviceId, event.text, event.foundBy)
        break
      }

      case 'PING': {
        if (rp) {
          rp.pingBubble.setText(event.text).setVisible(true)
          rp.pingTimerMs = 2_600
        }
        this.spawnSparkles(event.x, event.y, 0x38e59d)
        gameAudio.playMenuMove()
        break
      }

      case 'DEPLOY_START': {
        if (!this.isDeploying) {
          this.isDeploying = true
          gameAudio.playDeployTrigger()
          this.triggerRocketLiftoff(() => undefined)
        }
        break
      }

      case 'CLOCK_SYNC': {
        if (!this.coopContext?.isHost && !this.timeExpiredEmitted) {
          if (Math.abs(this.elapsed - event.elapsedSec) > 1.2) {
            this.elapsed = event.elapsedSec
            this.lastTickSecond = Math.floor(event.elapsedSec)
          }
          if (event.hurryUp && !this.hurryUpTriggered) {
            this.hurryUpTriggered = true
            gameAudio.playHurryUp()
            gameAudio.setMusicSpeed(HURRY_UP_SPEED_MULTIPLIER)
            gameEvents.emit('HURRY_UP_TRIGGERED', {
              levelId: this.levelPublic.id,
              speedMultiplier: HURRY_UP_SPEED_MULTIPLIER,
            })
          }
          if (event.antiActive && !this.antiSpawned) {
            this.antiSpawned = true
            this.antiManager = new AntiCharacterManager(this, this.activeSkin, this.activeNickname)
            this.antiManager.spawn(this.playerContainer.x, this.playerContainer.y)
            gameEvents.emit('ANTI_CHARACTER_SPAWNED', {
              levelId: this.levelPublic.id,
              skin: this.activeSkin,
            })
          }
          gameEvents.emit('LEVEL_TIMER_TICK', {
            elapsed: Math.floor(this.elapsed),
            remaining: event.remainingSec,
            limit: this.timeLimit,
            hurryUp: this.hurryUpTriggered,
            antiActive: this.antiSpawned,
          })
        }
        break
      }

      case 'TIME_SYNC_EXPIRED': {
        if (event.levelId === this.levelPublic.id && !this.timeExpiredEmitted) {
          this.timeExpiredEmitted = true
          this.inputPaused = true
          gameAudio.setMusicSpeed(1)
          gameEvents.emit('TIME_EXPIRED', {
            levelId: this.levelPublic.id,
            elapsedSec: Math.floor(this.elapsed),
          })
        }
        break
      }

      default:
        break
    }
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
