import type { LevelPublic } from '../../shared/level-spec'

export interface DeployResultPayload {
  stars: number
  score: number
  wrongSlotIds: string[]
  correct: number
  total: number
}

export type GameEventMap = {
  // React → Phaser
  LOAD_LEVEL: LevelPublic
  PLAYER_COLOR_CHANGED: { color: string }
  // Phaser → React
  DEPLOY_REQUEST: { placements: Record<string, string> }
  DEPLOY_RESULT: DeployResultPayload
  LEVEL_TIMER_TICK: { elapsed: number }
  SLOTS_UPDATED: { filled: number; total: number }
  HINT_COLLECTED: { hintId: string }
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
    arr.forEach((l) => l(data))
  }
}

export const gameEvents = new TypedEventEmitter()
