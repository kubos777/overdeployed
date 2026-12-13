import type { CoopEvent, CoopMember, CoopSharedHint } from '../../shared/coop-protocol'
import type { DamageSource } from '../../shared/hazard-rules'
import type { LevelPublic } from '../../shared/level-spec'
import type { InteractionStatePayload } from './touch-input'

export interface CoopRegistryContext {
  roomCode: string
  localUserId: string
  isHost: boolean
  startedAt: string | null
  members: CoopMember[]
  initialPlacements: Record<string, string>
  initialHints: CoopSharedHint[]
}

export interface DeployResultPayload {
  stars: number
  score: number
  wrongSlotIds: string[]
  correct: number
  total: number
  isNewBest?: boolean
}

export interface LoadLevelPayload {
  level: LevelPublic
  unlockedHintIds: string[]
  nickname: string
  color: string
  skin: string
}

export type GameEventMap = {
  // React → Phaser
  LOAD_LEVEL: LoadLevelPayload
  PLAYER_PROFILE_UPDATED: { nickname: string; color: string; skin: string }
  PLAYER_COLOR_CHANGED: { color: string }
  DEPLOY_RESULT: DeployResultPayload
  DEPLOY_ERROR: { message: string }
  SET_INPUT_PAUSED: { paused: boolean }
  PLAYER_REVIVE: { resetHp: boolean }
  TOUCH_MOVE: { vx: number; vy: number }
  TOUCH_ACTION: { active: boolean }
  TOUCH_DROP: { triggered: true }
  TOUCH_PING: { index: 0 | 1 | 2 | 3 }
  COOP_REMOTE_EVENT: { senderId: string; event: CoopEvent }
  COOP_MEMBERS_UPDATED: { members: CoopMember[]; localUserId: string }
  // Phaser → React
  DEPLOY_REQUEST: { levelId: string; placements: Record<string, string>; elapsedSec: number }
  TIME_EXPIRED: { levelId: string; elapsedSec: number }
  LEVEL_TIMER_TICK: {
    elapsed: number
    remaining: number
    limit: number
    hurryUp?: boolean
    antiActive?: boolean
  }
  HURRY_UP_TRIGGERED: { levelId: string; speedMultiplier: number }
  ANTI_CHARACTER_SPAWNED: { levelId: string; skin: string }
  PLAYER_CAUGHT: { levelId: string; caughtBy: 'anti-character' | 'spirit'; elapsedSec: number }
  PLAYER_HEALTH_UPDATED: {
    hp: number
    maxHp: number
    delta?: number
    source?: DamageSource | 'potion' | 'reset'
    speedBootsActive: boolean
  }
  PLAYER_DEFEATED: { levelId: string; source: DamageSource; elapsedSec: number }
  SLOTS_UPDATED: { filled: number; total: number }
  HINT_COLLECTED: { hintId: string; serviceId: string; text: string }
  ACTION_PROMPT: { text: string }
  INTERACTION_STATE: InteractionStatePayload
  COOP_LOCAL_EVENT: { event: CoopEvent }
}

type GameEventListener<K extends keyof GameEventMap> = (data: GameEventMap[K]) => void

class TypedEventEmitter {
  private listeners: Partial<{ [K in keyof GameEventMap]: Array<GameEventListener<K>> }> = {}

  on<K extends keyof GameEventMap>(event: K, listener: GameEventListener<K>): void {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }
    ;(this.listeners[event] as Array<GameEventListener<K>>).push(listener)
  }

  off<K extends keyof GameEventMap>(event: K, listener: GameEventListener<K>): void {
    const arr = this.listeners[event] as Array<GameEventListener<K>> | undefined
    if (!arr) return
    // TS cannot narrow the intersection type here; cast through unknown is safe because we read with the same K
    const filtered = arr.filter((l) => l !== listener)
    this.listeners[event] = filtered as unknown as (typeof this.listeners)[K]
  }

  emit<K extends keyof GameEventMap>(event: K, data: GameEventMap[K]): void {
    const arr = this.listeners[event] as Array<GameEventListener<K>> | undefined
    if (!arr) return
    arr.slice().forEach((l) => l(data))
  }
}

export const gameEvents = new TypedEventEmitter()
