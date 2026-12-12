// Tipos de eventos tipados para comunicación React ↔ Phaser
export type GameEventMap = {
  'level:load': { levelId: string }
  'level:complete': { levelId: string; stars: number; score: number }
  'card:picked': { cardId: string; serviceId: string }
  'card:placed': { cardId: string; slotId: string }
  'deploy:request': Record<string, never>
  'deploy:result': { correct: string[]; incorrect: string[]; stars: number; score: number }
  'player:move': { x: number; y: number }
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
