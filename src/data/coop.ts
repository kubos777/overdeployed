import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import {
  COOP_MAX_MEMBERS,
  CoopEventSchema,
  CoopRoomStatusSchema,
  generateRoomCode,
  normalizeRoomCode,
  parseCoopHints,
  parseCoopMembers,
  parseCoopPlacements,
  type CoopEvent,
  type CoopMember,
  type CoopRoomState,
  type CoopRoomStatus,
  type CoopSharedHint,
} from '../../shared/coop-protocol'
import { isAmplifyConfigured } from './amplify-init'

export interface CoopRoomPatch {
  levelId?: string
  status?: CoopRoomStatus
  placements?: Record<string, string>
  hints?: CoopSharedHint[]
  startedAt?: string | null
}

export interface CoopService {
  getRoom(code: string): Promise<CoopRoomState | null>
  createRoom(host: CoopMember, levelId: string): Promise<CoopRoomState>
  joinRoom(code: string, member: CoopMember): Promise<CoopRoomState>
  leaveRoom(code: string, userId: string): Promise<void>
  updateRoom(code: string, patch: CoopRoomPatch): Promise<CoopRoomState>
  publishEvent(code: string, senderId: string, event: CoopEvent): Promise<void>
  subscribeRoom(
    code: string,
    localUserId: string,
    handlers: {
      onRoomUpdate: (room: CoopRoomState) => void
      onEvent: (senderId: string, event: CoopEvent) => void
    },
  ): () => void
}

const LOCAL_ROOM_PREFIX = 'overdeployed_coop_room_v1:'
const LOCAL_CHANNEL = 'overdeployed_coop_v1'

type LocalBroadcastMessage =
  | { type: 'ROOM_UPDATE'; room: CoopRoomState }
  | { type: 'ROOM_EVENT'; roomCode: string; senderId: string; event: CoopEvent }

function createLocalCoopService(): CoopService {
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(LOCAL_CHANNEL) : null

  const readRoom = (code: string): CoopRoomState | null => {
    try {
      const raw = window.localStorage.getItem(`${LOCAL_ROOM_PREFIX}${normalizeRoomCode(code)}`)
      return raw ? (JSON.parse(raw) as CoopRoomState) : null
    } catch {
      return null
    }
  }

  const writeRoom = (room: CoopRoomState): void => {
    try {
      window.localStorage.setItem(`${LOCAL_ROOM_PREFIX}${room.code}`, JSON.stringify(room))
    } catch {
      // Ignorar errores de almacenamiento
    }
    channel?.postMessage({ type: 'ROOM_UPDATE', room } satisfies LocalBroadcastMessage)
  }

  return {
    async getRoom(code) {
      return readRoom(code)
    },

    async createRoom(host, levelId) {
      const code = generateRoomCode()
      const room: CoopRoomState = {
        code,
        hostUserId: host.userId,
        levelId,
        status: 'LOBBY',
        members: [host],
        placements: {},
        hints: [],
        startedAt: null,
      }
      writeRoom(room)
      return room
    },

    async joinRoom(rawCode, member) {
      const code = normalizeRoomCode(rawCode)
      const existing = readRoom(code)
      if (!existing) {
        throw new Error(`No existe ninguna sala con código ${code}.`)
      }
      const alreadyIn = existing.members.some((m) => m.userId === member.userId)
      if (!alreadyIn && existing.members.length >= COOP_MAX_MEMBERS) {
        throw new Error(`La sala ${code} ya alcanzó el máximo de ${COOP_MAX_MEMBERS} pilotos.`)
      }
      const members = alreadyIn
        ? existing.members.map((m) => (m.userId === member.userId ? member : m))
        : [...existing.members, member]
      const updated: CoopRoomState = { ...existing, members }
      writeRoom(updated)
      return updated
    },

    async leaveRoom(rawCode, userId) {
      const code = normalizeRoomCode(rawCode)
      const existing = readRoom(code)
      if (!existing) return
      const remaining = existing.members.filter((m) => m.userId !== userId)
      const nextHost =
        existing.hostUserId === userId ? (remaining[0]?.userId ?? existing.hostUserId) : existing.hostUserId
      writeRoom({ ...existing, hostUserId: nextHost, members: remaining })
    },

    async updateRoom(rawCode, patch) {
      const code = normalizeRoomCode(rawCode)
      const existing = readRoom(code)
      if (!existing) {
        throw new Error(`Sala no encontrada: ${code}`)
      }
      const next: CoopRoomState = {
        ...existing,
        ...(patch.levelId !== undefined ? { levelId: patch.levelId } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.placements !== undefined ? { placements: patch.placements } : {}),
        ...(patch.hints !== undefined ? { hints: patch.hints } : {}),
        ...(patch.startedAt !== undefined ? { startedAt: patch.startedAt } : {}),
      }
      writeRoom(next)
      return next
    },

    async publishEvent(rawCode, senderId, event) {
      const roomCode = normalizeRoomCode(rawCode)
      channel?.postMessage({ type: 'ROOM_EVENT', roomCode, senderId, event } satisfies LocalBroadcastMessage)
    },

    subscribeRoom(rawCode, localUserId, handlers) {
      const code = normalizeRoomCode(rawCode)
      const onMsg = (ev: MessageEvent<LocalBroadcastMessage>) => {
        const msg = ev.data
        if (!msg) return
        if (msg.type === 'ROOM_UPDATE' && msg.room.code === code) {
          handlers.onRoomUpdate(msg.room)
        } else if (msg.type === 'ROOM_EVENT' && msg.roomCode === code && msg.senderId !== localUserId) {
          const parsed = CoopEventSchema.safeParse(msg.event)
          if (parsed.success) {
            handlers.onEvent(msg.senderId, parsed.data)
          }
        }
      }
      const onStorage = (ev: StorageEvent) => {
        if (ev.key === `${LOCAL_ROOM_PREFIX}${code}` && ev.newValue) {
          try {
            handlers.onRoomUpdate(JSON.parse(ev.newValue) as CoopRoomState)
          } catch {
            // Ignorar JSON inválido
          }
        }
      }
      channel?.addEventListener('message', onMsg)
      window.addEventListener('storage', onStorage)
      return () => {
        channel?.removeEventListener('message', onMsg)
        window.removeEventListener('storage', onStorage)
      }
    },
  }
}

function mapDynamoRoom(row: {
  code: string
  hostUserId: string
  levelId: string
  status: string
  membersJson: string
  placementsJson: string
  hintsJson: string
  startedAt?: string | null
}): CoopRoomState {
  const statusParsed = CoopRoomStatusSchema.safeParse(row.status)
  return {
    code: row.code,
    hostUserId: row.hostUserId,
    levelId: row.levelId,
    status: statusParsed.success ? statusParsed.data : 'LOBBY',
    members: parseCoopMembers(row.membersJson),
    placements: parseCoopPlacements(row.placementsJson),
    hints: parseCoopHints(row.hintsJson),
    startedAt: row.startedAt ?? null,
  }
}

function createAmplifyCoopService(): CoopService {
  const client = generateClient<Schema>()

  const getRoom = async (rawCode: string): Promise<CoopRoomState | null> => {
    const code = normalizeRoomCode(rawCode)
    const { data, errors } = await client.models.CoopRoom.get({ code })
    if (errors?.length) {
      throw new Error(errors[0]?.message ?? 'Error al consultar la sala Co-op')
    }
    if (!data) return null
    return mapDynamoRoom(data)
  }

  return {
    getRoom,

    async createRoom(host, levelId) {
      const code = generateRoomCode()
      const nowIso = new Date().toISOString()
      const { data, errors } = await client.models.CoopRoom.create({
        code,
        hostUserId: host.userId,
        levelId,
        status: 'LOBBY',
        membersJson: JSON.stringify([host]),
        placementsJson: '{}',
        hintsJson: '[]',
        startedAt: null,
        updatedAt: nowIso,
      })
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'No se pudo crear la sala Co-op')
      }
      return mapDynamoRoom(data)
    },

    async joinRoom(rawCode, member) {
      const code = normalizeRoomCode(rawCode)
      const existing = await getRoom(code)
      if (!existing) {
        throw new Error(`No existe ninguna sala con código ${code}.`)
      }
      const alreadyIn = existing.members.some((m) => m.userId === member.userId)
      if (!alreadyIn && existing.members.length >= COOP_MAX_MEMBERS) {
        throw new Error(`La sala ${code} está llena (máx. ${COOP_MAX_MEMBERS} pilotos).`)
      }
      const nextMembers = alreadyIn
        ? existing.members.map((m) => (m.userId === member.userId ? member : m))
        : [...existing.members, member]

      const { data, errors } = await client.models.CoopRoom.update({
        code,
        membersJson: JSON.stringify(nextMembers),
        updatedAt: new Date().toISOString(),
      })
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'No se pudo unir a la sala Co-op')
      }
      return mapDynamoRoom(data)
    },

    async leaveRoom(rawCode, userId) {
      const code = normalizeRoomCode(rawCode)
      const existing = await getRoom(code)
      if (!existing) return
      const remaining = existing.members.filter((m) => m.userId !== userId)
      const nextHost =
        existing.hostUserId === userId ? (remaining[0]?.userId ?? existing.hostUserId) : existing.hostUserId
      await client.models.CoopRoom.update({
        code,
        hostUserId: nextHost,
        membersJson: JSON.stringify(remaining),
        updatedAt: new Date().toISOString(),
      })
    },

    async updateRoom(rawCode, patch) {
      const code = normalizeRoomCode(rawCode)
      const { data, errors } = await client.models.CoopRoom.update({
        code,
        ...(patch.levelId !== undefined ? { levelId: patch.levelId } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.placements !== undefined ? { placementsJson: JSON.stringify(patch.placements) } : {}),
        ...(patch.hints !== undefined ? { hintsJson: JSON.stringify(patch.hints) } : {}),
        ...(patch.startedAt !== undefined ? { startedAt: patch.startedAt } : {}),
        updatedAt: new Date().toISOString(),
      })
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Error al sincronizar la sala Co-op')
      }
      return mapDynamoRoom(data)
    },

    async publishEvent(rawCode, senderId, event) {
      const roomCode = normalizeRoomCode(rawCode)
      await client.mutations.publishRoomEvent({
        roomCode,
        senderId,
        kind: event.kind,
        payloadJson: JSON.stringify(event),
        sentAt: new Date().toISOString(),
      })
    },

    subscribeRoom(rawCode, localUserId, handlers) {
      const code = normalizeRoomCode(rawCode)

      const eventSub = client.subscriptions.onRoomEvent({ roomCode: code }).subscribe({
        next: (msg) => {
          if (!msg || msg.senderId === localUserId) return
          try {
            const parsed = CoopEventSchema.safeParse(JSON.parse(msg.payloadJson) as unknown)
            if (parsed.success) {
              handlers.onEvent(msg.senderId, parsed.data)
            }
          } catch {
            // Ignorar payload inválido
          }
        },
        error: (err) => {
          console.warn('Coop event subscription warning:', err)
        },
      })

      const roomSub = client.models.CoopRoom.onUpdate({ filter: { code: { eq: code } } }).subscribe({
        next: (row) => {
          if (!row) return
          handlers.onRoomUpdate(mapDynamoRoom(row))
        },
        error: (err) => {
          console.warn('CoopRoom onUpdate subscription warning:', err)
        },
      })

      return () => {
        eventSub.unsubscribe()
        roomSub.unsubscribe()
      }
    },
  }
}

let cachedCoop: CoopService | null = null

export function getCoopService(): CoopService {
  if (!cachedCoop) {
    cachedCoop = isAmplifyConfigured() ? createAmplifyCoopService() : createLocalCoopService()
  }
  return cachedCoop
}
