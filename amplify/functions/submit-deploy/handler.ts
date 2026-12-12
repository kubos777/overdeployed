import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb'
import { z } from 'zod'
import type { Schema } from '../../data/resource'
import { parseCoopMembers } from '../../../shared/coop-protocol'
import { LevelSpecSchema, checkPlacements, type LevelSpec } from '../../../shared/level-spec'
import { hasAttemptsLeft, scoreFor, starsFor, timeLimitFor, unlocksNext, type Stars } from '../../../shared/scoring'

import level01 from '../../../content/levels/level-01.json'
import level02 from '../../../content/levels/level-02.json'
import level03 from '../../../content/levels/level-03.json'
import level04 from '../../../content/levels/level-04.json'
import level05 from '../../../content/levels/level-05.json'
import level06 from '../../../content/levels/level-06.json'
import level07 from '../../../content/levels/level-07.json'
import level08 from '../../../content/levels/level-08.json'
import level09 from '../../../content/levels/level-09.json'
import level10 from '../../../content/levels/level-10.json'

const STATIC_SPECS: ReadonlyMap<string, LevelSpec> = new Map(
  [level01, level02, level03, level04, level05, level06, level07, level08, level09, level10].map((raw) => {
    const parsed = LevelSpecSchema.parse(raw)
    return [parsed.id, parsed] as const
  }),
)

const ArgsSchema = z.object({
  levelId: z.string().min(1).max(80),
  placementsJson: z.string().max(16_000),
  elapsedSec: z.number().int().min(0).max(86_400),
  failedDeploys: z.number().int().min(0).max(1_000),
  roomCode: z.string().min(4).max(16).optional().nullable(),
})

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}))

function getRequiredEnv(name: string): string {
  const val = process.env[name]
  if (!val) throw new Error(`Missing required environment variable: ${name}`)
  return val
}

function extractSub(identity: unknown): string {
  if (identity && typeof identity === 'object' && 'sub' in identity && typeof identity.sub === 'string') {
    return identity.sub
  }
  throw new Error('Unauthorized: missing Cognito sub')
}

export const handler: Schema['submitDeploy']['functionHandler'] = async (event) => {
  const userId = extractSub(event.identity)
  const args = ArgsSchema.parse(event.arguments)
  const placements = z.record(z.string(), z.string()).parse(JSON.parse(args.placementsJson) as unknown)

  const progressTable = getRequiredEnv('LEVEL_PROGRESS_TABLE')
  const profileTable = getRequiredEnv('PLAYER_PROFILE_TABLE')
  const leaderboardTable = getRequiredEnv('LEADERBOARD_TABLE')
  const answersTable = getRequiredEnv('LEVEL_ANSWERS_TABLE')

  let spec = STATIC_SPECS.get(args.levelId)
  const isStatic = Boolean(spec)

  if (!spec) {
    const answerRes = await ddb.send(
      new GetCommand({
        TableName: answersTable,
        Key: { levelId: args.levelId },
      }),
    )
    const rawSpec = answerRes.Item?.spec
    if (typeof rawSpec !== 'string') {
      throw new Error(`Nivel no encontrado: ${args.levelId}`)
    }
    spec = LevelSpecSchema.parse(JSON.parse(rawSpec) as unknown)
  }

  let targetUserIds: string[] = [userId]
  let unlockCheckUserId = userId

  if (args.roomCode && process.env.COOP_ROOM_TABLE) {
    const roomRes = await ddb.send(
      new GetCommand({
        TableName: process.env.COOP_ROOM_TABLE,
        Key: { code: args.roomCode },
      }),
    )
    const roomItem = roomRes.Item
    if (!roomItem) {
      throw new Error(`Sala Co-op no encontrada: ${args.roomCode}`)
    }
    if (roomItem.levelId !== spec.id) {
      throw new Error('La sala Co-op cambió de misión antes de validar el Deploy.')
    }
    const members = parseCoopMembers(typeof roomItem.membersJson === 'string' ? roomItem.membersJson : '[]')
    const memberIds = Array.from(new Set(members.map((m) => m.userId)))
    if (!memberIds.includes(userId)) {
      throw new Error('No perteneces a esta sala Co-op.')
    }
    targetUserIds = memberIds
    if (typeof roomItem.hostUserId === 'string' && roomItem.hostUserId.length > 0) {
      unlockCheckUserId = roomItem.hostUserId
    }
  }

  // Verificar desbloqueo en servidor para niveles fijos > 1 (contra el anfitrión en modo Co-op)
  if (isStatic && spec.order > 1) {
    const prevId = `level-${String(spec.order - 1).padStart(2, '0')}`
    const prevProg = await ddb.send(
      new GetCommand({
        TableName: progressTable,
        Key: { userId: unlockCheckUserId, levelId: prevId },
      }),
    )
    const prevStars = (typeof prevProg.Item?.bestStars === 'number' ? prevProg.Item.bestStars : 0) as Stars
    if (!unlocksNext(prevStars)) {
      throw new Error('Nivel bloqueado: completa el nivel anterior con al menos 1 estrella.')
    }
  }

  if (!hasAttemptsLeft(args.failedDeploys)) {
    throw new Error('Se agotaron los 3 intentos de Deploy para esta partida. Reinicia el nivel.')
  }

  const check = checkPlacements(spec, placements)
  const expired = args.elapsedSec > timeLimitFor(spec.parTimeSec) + 5
  const stars: Stars = expired ? 0 : starsFor(check.correct, check.total)
  const score = expired
    ? 0
    : scoreFor({
        correct: check.correct,
        total: check.total,
        elapsedSec: args.elapsedSec,
        parTimeSec: spec.parTimeSec,
        failedDeploys: args.failedDeploys,
      })

  const nowIso = new Date().toISOString()

  const recordUserResult = async (targetUserId: string): Promise<boolean> => {
    const existingProg = await ddb.send(
      new GetCommand({
        TableName: progressTable,
        Key: { userId: targetUserId, levelId: spec.id },
      }),
    )

    const prevBestStars = typeof existingProg.Item?.bestStars === 'number' ? existingProg.Item.bestStars : 0
    const prevBestScore = typeof existingProg.Item?.bestScore === 'number' ? existingProg.Item.bestScore : 0
    const prevAttempts = typeof existingProg.Item?.attempts === 'number' ? existingProg.Item.attempts : 0
    const userIsNewBest = score > prevBestScore

    const bestStars = Math.max(prevBestStars, stars)
    const bestScore = Math.max(prevBestScore, score)

    await ddb.send(
      new PutCommand({
        TableName: progressTable,
        Item: {
          userId: targetUserId,
          levelId: spec.id,
          bestStars,
          bestScore,
          attempts: prevAttempts + 1,
          createdAt: typeof existingProg.Item?.createdAt === 'string' ? existingProg.Item.createdAt : nowIso,
          updatedAt: nowIso,
          __typename: 'LevelProgress',
        },
      }),
    )

    if (stars >= 1 && (userIsNewBest || prevBestScore === 0)) {
      const profileRes = await ddb.send(
        new GetCommand({
          TableName: profileTable,
          Key: { userId: targetUserId },
        }),
      )
      const nickname = typeof profileRes.Item?.nickname === 'string' ? profileRes.Item.nickname : 'Arquitecto'
      const color = typeof profileRes.Item?.color === 'string' ? profileRes.Item.color : '#22c55e'

      await ddb.send(
        new PutCommand({
          TableName: leaderboardTable,
          Item: {
            levelId: spec.id,
            userId: targetUserId,
            nickname,
            color,
            score: bestScore,
            createdAt: nowIso,
            updatedAt: nowIso,
            __typename: 'LeaderboardEntry',
          },
        }),
      )

      const allProg = await ddb.send(
        new QueryCommand({
          TableName: progressTable,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': targetUserId },
        }),
      )
      const globalScore = (allProg.Items ?? []).reduce((sum, item) => {
        const s = typeof item.bestScore === 'number' ? item.bestScore : 0
        return sum + s
      }, 0)

      await ddb.send(
        new PutCommand({
          TableName: leaderboardTable,
          Item: {
            levelId: 'global',
            userId: targetUserId,
            nickname,
            color,
            score: globalScore,
            createdAt: nowIso,
            updatedAt: nowIso,
            __typename: 'LeaderboardEntry',
          },
        }),
      )
    }

    return userIsNewBest
  }

  let isNewBest = false
  for (const targetUserId of targetUserIds) {
    const updated = await recordUserResult(targetUserId)
    if (targetUserId === userId) {
      isNewBest = updated
    }
  }

  return {
    stars,
    score,
    correct: check.correct,
    total: check.total,
    wrongSlotIds: check.wrongSlotIds,
    isNewBest,
  }
}
