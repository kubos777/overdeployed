import { z } from 'zod'

export const COOP_MAX_MEMBERS = 4

export const COOP_PINGS = [
  '¡Va aquí!',
  '¿Sacamos pista?',
  '¡Listo para DEPLOY!',
  '¡Buen equipo!',
] as const

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const CoopMemberSchema = z.object({
  userId: z.string().min(1).max(128),
  nickname: z.string().min(1).max(24),
  color: z.string().min(4).max(16),
  skin: z.string().min(1).max(24),
  joinedAt: z.string().min(1).max(64),
})
export type CoopMember = z.infer<typeof CoopMemberSchema>

export const CoopSharedHintSchema = z.object({
  hintId: z.string().min(1).max(120),
  serviceId: z.string().min(1).max(64),
  text: z.string().min(1).max(320),
  foundBy: z.string().min(1).max(24),
})
export type CoopSharedHint = z.infer<typeof CoopSharedHintSchema>

export const CoopRoomStatusSchema = z.enum(['LOBBY', 'PLAYING', 'COMPLETED'])
export type CoopRoomStatus = z.infer<typeof CoopRoomStatusSchema>

export const CoopPlacementsSchema = z.record(z.string(), z.string())

export const CoopRoomStateSchema = z.object({
  code: z.string().min(4).max(16),
  hostUserId: z.string().min(1).max(128),
  levelId: z.string().min(1).max(80),
  status: CoopRoomStatusSchema,
  members: z.array(CoopMemberSchema).max(COOP_MAX_MEMBERS),
  placements: CoopPlacementsSchema,
  hints: z.array(CoopSharedHintSchema),
  startedAt: z.string().nullable().optional(),
})
export type CoopRoomState = z.infer<typeof CoopRoomStateSchema>

export const CoopDeployResultSchema = z.object({
  stars: z.number().int().min(0).max(3),
  score: z.number().int().min(0),
  correct: z.number().int().min(0),
  total: z.number().int().min(0),
  wrongSlotIds: z.array(z.string()),
  isNewBest: z.boolean().optional(),
})

export const CoopEventSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('MOVE'),
    x: z.number(),
    y: z.number(),
    vx: z.number(),
    vy: z.number(),
    skin: z.string().min(1).max(24),
    color: z.string().min(4).max(16),
    nickname: z.string().min(1).max(24),
    heldCardId: z.string().nullable(),
    heldServiceId: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('CARD_PICK'),
    cardId: z.string().min(1),
    serviceId: z.string().min(1),
    nickname: z.string().min(1).max(24),
  }),
  z.object({
    kind: z.literal('CARD_DROP'),
    cardId: z.string().min(1),
    x: z.number(),
    y: z.number(),
  }),
  z.object({
    kind: z.literal('CARD_PLACE'),
    cardId: z.string().min(1),
    slotId: z.string().min(1),
    swappedCardId: z.string().nullable().optional(),
    swapX: z.number().optional(),
    swapY: z.number().optional(),
  }),
  z.object({
    kind: z.literal('CARD_UNPLACE'),
    cardId: z.string().min(1),
    slotId: z.string().min(1),
  }),
  z.object({
    kind: z.literal('HINT_SHARED'),
    hintId: z.string().min(1),
    serviceId: z.string().min(1),
    text: z.string().min(1),
    foundBy: z.string().min(1).max(24),
  }),
  z.object({
    kind: z.literal('PING'),
    text: z.string().min(1).max(80),
    x: z.number(),
    y: z.number(),
    nickname: z.string().min(1).max(24),
  }),
  z.object({
    kind: z.literal('DEPLOY_START'),
    triggeredBy: z.string().min(1).max(24),
  }),
  z.object({
    kind: z.literal('DEPLOY_RESULT'),
    result: CoopDeployResultSchema,
    failedDeploys: z.number().int().min(0),
  }),
  z.object({
    kind: z.literal('ROOM_SYNC'),
    levelId: z.string().min(1),
    status: CoopRoomStatusSchema,
    startedAt: z.string().nullable().optional(),
  }),
  z.object({
    kind: z.literal('CLOCK_SYNC'),
    elapsedSec: z.number().min(0),
    remainingSec: z.number().int().min(0),
    hurryUp: z.boolean(),
    antiActive: z.boolean(),
  }),
  z.object({
    kind: z.literal('TIME_SYNC_EXPIRED'),
    levelId: z.string().min(1),
  }),
])

export type CoopEvent = z.infer<typeof CoopEventSchema>

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8)
}

export function generateRoomCode(length = 5): string {
  let code = ''
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * ROOM_ALPHABET.length)
    code += ROOM_ALPHABET[idx]!
  }
  return code
}

export function parseCoopMembers(rawJson: string): CoopMember[] {
  try {
    const parsed = JSON.parse(rawJson) as unknown
    const res = z.array(CoopMemberSchema).safeParse(parsed)
    return res.success ? res.data : []
  } catch {
    return []
  }
}

export function parseCoopPlacements(rawJson: string): Record<string, string> {
  try {
    const parsed = JSON.parse(rawJson) as unknown
    const res = CoopPlacementsSchema.safeParse(parsed)
    return res.success ? res.data : {}
  } catch {
    return {}
  }
}

export function parseCoopHints(rawJson: string): CoopSharedHint[] {
  try {
    const parsed = JSON.parse(rawJson) as unknown
    const res = z.array(CoopSharedHintSchema).safeParse(parsed)
    return res.success ? res.data : []
  } catch {
    return []
  }
}
