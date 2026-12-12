import { getCurrentUser } from 'aws-amplify/auth'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import { LevelPublicSchema, type LevelPublic } from '../../shared/level-spec'
import type { DeployResultPayload } from '../game/events'
import type { GameApi, LeaderboardRow, LevelProgressData, PlayerProfileData } from '../ui/types'
import { isAmplifyConfigured } from './amplify-init'

const LOCAL_KEYS = {
  profile: 'aws_aq_profile_v1',
  progress: 'aws_aq_progress_v1',
  leaderboard: 'aws_aq_leaderboard_v1',
} as const

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignorar errores de cuota
  }
}

function createLocalGameApi(): GameApi {
  const leaderboardListeners = new Map<string, Set<(rows: LeaderboardRow[]) => void>>()

  const notifyLeaderboard = (levelId: string, rows: LeaderboardRow[]) => {
    const set = leaderboardListeners.get(levelId)
    if (!set) return
    set.forEach((cb) => cb(rows))
  }

  const getLeaderboardRows = (levelId: string): LeaderboardRow[] => {
    const all = readJsonStorage<Record<string, LeaderboardRow[]>>(LOCAL_KEYS.leaderboard, {})
    return [...(all[levelId] ?? [])].sort((a, b) => b.score - a.score).slice(0, 20)
  }

  return {
    getMode: () => 'local',

    async getProfile() {
      return readJsonStorage<PlayerProfileData | null>(LOCAL_KEYS.profile, null)
    },

    async saveProfile(input) {
      const existing = readJsonStorage<PlayerProfileData | null>(LOCAL_KEYS.profile, null)
      const next: PlayerProfileData = {
        userId: existing?.userId ?? 'local-player',
        nickname: input.nickname,
        color: input.color,
        skin: input.skin,
        hintsUnlocked: existing?.hintsUnlocked ?? [],
      }
      writeJsonStorage(LOCAL_KEYS.profile, next)
      return next
    },

    async unlockHint(hintId) {
      const existing = readJsonStorage<PlayerProfileData | null>(LOCAL_KEYS.profile, null)
      if (!existing) return [hintId]
      if (!existing.hintsUnlocked.includes(hintId)) {
        existing.hintsUnlocked = [...existing.hintsUnlocked, hintId]
        writeJsonStorage(LOCAL_KEYS.profile, existing)
      }
      return existing.hintsUnlocked
    },

    async listProgress() {
      return readJsonStorage<Record<string, LevelProgressData>>(LOCAL_KEYS.progress, {})
    },

    async submitDeploy(input) {
      const res = await fetch('/api/dev-submit-deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(errBody.error ?? `Error HTTP ${res.status} al validar Deploy`)
      }
      const result = (await res.json()) as DeployResultPayload

      const progressMap = readJsonStorage<Record<string, LevelProgressData>>(LOCAL_KEYS.progress, {})
      const prev = progressMap[input.levelId]
      const isNewBest = !prev || result.score > prev.bestScore
      progressMap[input.levelId] = {
        levelId: input.levelId,
        bestStars: Math.max(prev?.bestStars ?? 0, result.stars),
        bestScore: Math.max(prev?.bestScore ?? 0, result.score),
        attempts: (prev?.attempts ?? 0) + 1,
      }
      writeJsonStorage(LOCAL_KEYS.progress, progressMap)

      const profile = readJsonStorage<PlayerProfileData | null>(LOCAL_KEYS.profile, null)
      if (profile && result.stars >= 1) {
        const allLb = readJsonStorage<Record<string, LeaderboardRow[]>>(LOCAL_KEYS.leaderboard, {})
        const levelRows = (allLb[input.levelId] ?? []).filter((r) => r.userId !== profile.userId)
        levelRows.push({
          levelId: input.levelId,
          userId: profile.userId,
          nickname: profile.nickname,
          color: profile.color,
          score: progressMap[input.levelId]!.bestScore,
        })
        allLb[input.levelId] = levelRows

        const globalScore = Object.values(progressMap).reduce((sum, item) => sum + item.bestScore, 0)
        const globalRows = (allLb['global'] ?? []).filter((r) => r.userId !== profile.userId)
        globalRows.push({
          levelId: 'global',
          userId: profile.userId,
          nickname: profile.nickname,
          color: profile.color,
          score: globalScore,
        })
        allLb['global'] = globalRows
        writeJsonStorage(LOCAL_KEYS.leaderboard, allLb)

        notifyLeaderboard(input.levelId, getLeaderboardRows(input.levelId))
        notifyLeaderboard('global', getLeaderboardRows('global'))
      }

      return { ...result, isNewBest }
    },

    async generateLevel(input) {
      const res = await fetch('/api/dev-generate-level', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(errBody.error ?? 'No se pudo generar el reto')
      }
      return (await res.json()) as LevelPublic
    },

    async getLeaderboard(levelId) {
      return getLeaderboardRows(levelId)
    },

    subscribeLeaderboard(levelId, cb) {
      let set = leaderboardListeners.get(levelId)
      if (!set) {
        set = new Set()
        leaderboardListeners.set(levelId, set)
      }
      set.add(cb)
      return () => {
        set?.delete(cb)
      }
    },
  }
}

function createAmplifyGameApi(): GameApi {
  const client = generateClient<Schema>()

  const currentUserSub = async (): Promise<string> => {
    const user = await getCurrentUser()
    return user.userId
  }

  return {
    getMode: () => 'amplify',

    async getProfile() {
      const userId = await currentUserSub()
      const { data } = await client.models.PlayerProfile.get({ userId })
      if (!data) return null
      return {
        userId: data.userId,
        nickname: data.nickname,
        color: data.color,
        skin: data.skin,
        hintsUnlocked: (data.hintsUnlocked ?? []).filter((x): x is string => typeof x === 'string'),
      }
    },

    async saveProfile(input) {
      const userId = await currentUserSub()
      const { data: existing, errors: getErrors } = await client.models.PlayerProfile.get({ userId })
      if (getErrors?.length) {
        throw new Error(getErrors[0]?.message ?? 'Error al leer el perfil')
      }
      if (existing) {
        const { data, errors: updateErrors } = await client.models.PlayerProfile.update({
          userId,
          nickname: input.nickname,
          color: input.color,
          skin: input.skin,
        })
        if (updateErrors?.length) {
          throw new Error(updateErrors[0]?.message ?? 'Error al actualizar el perfil')
        }
        return {
          userId,
          nickname: data?.nickname ?? input.nickname,
          color: data?.color ?? input.color,
          skin: data?.skin ?? input.skin,
          hintsUnlocked: (data?.hintsUnlocked ?? existing.hintsUnlocked ?? []).filter(
            (x): x is string => typeof x === 'string',
          ),
        }
      }
      const { data, errors: createErrors } = await client.models.PlayerProfile.create({
        userId,
        nickname: input.nickname,
        color: input.color,
        skin: input.skin,
        hintsUnlocked: [],
      })
      if (createErrors?.length) {
        throw new Error(createErrors[0]?.message ?? 'Error al crear el perfil')
      }
      return {
        userId,
        nickname: data?.nickname ?? input.nickname,
        color: data?.color ?? input.color,
        skin: data?.skin ?? input.skin,
        hintsUnlocked: [],
      }
    },

    async unlockHint(hintId) {
      const userId = await currentUserSub()
      const { data: existing, errors: getErrors } = await client.models.PlayerProfile.get({ userId })
      if (getErrors?.length) {
        throw new Error(getErrors[0]?.message ?? 'Error al leer pistas del perfil')
      }
      if (!existing) return [hintId]
      const current = (existing.hintsUnlocked ?? []).filter((x): x is string => typeof x === 'string')
      if (current.includes(hintId)) return current
      const next = [...current, hintId]
      const { errors: updateErrors } = await client.models.PlayerProfile.update({ userId, hintsUnlocked: next })
      if (updateErrors?.length) {
        throw new Error(updateErrors[0]?.message ?? 'Error al guardar pista en la bitácora')
      }
      return next
    },

    async listProgress() {
      const userId = await currentUserSub()
      const { data } = await client.models.LevelProgress.list({ userId })
      const out: Record<string, LevelProgressData> = {}
      for (const item of data) {
        out[item.levelId] = {
          levelId: item.levelId,
          bestStars: item.bestStars,
          bestScore: item.bestScore,
          attempts: item.attempts,
        }
      }
      return out
    },

    async submitDeploy(input) {
      const { data, errors } = await client.mutations.submitDeploy({
        levelId: input.levelId,
        placementsJson: JSON.stringify(input.placements),
        elapsedSec: input.elapsedSec,
        failedDeploys: input.failedDeploys,
        ...(input.roomCode ? { roomCode: input.roomCode } : {}),
      })
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Error al validar Deploy en el servidor')
      }
      return {
        stars: data.stars,
        score: data.score,
        correct: data.correct,
        total: data.total,
        wrongSlotIds: data.wrongSlotIds.filter((x): x is string => typeof x === 'string'),
        isNewBest: data.isNewBest,
      }
    },

    async generateLevel(input) {
      const seed = input.seed ?? Math.floor(Date.now() % 100000)
      const { data, errors } = await client.mutations.generateLevel({
        topic: input.topic,
        difficulty: input.difficulty,
        seed,
      })
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Error al generar nivel con IA')
      }
      const parsed = LevelPublicSchema.parse(JSON.parse(data) as unknown)
      return parsed
    },

    async getLeaderboard(levelId) {
      const { data } = await client.models.LeaderboardEntry.listLeaderboardByScore(
        { levelId },
        { sortDirection: 'DESC', limit: 20 },
      )
      return data.map((row) => ({
        levelId: row.levelId,
        userId: row.userId,
        nickname: row.nickname,
        color: row.color,
        score: row.score,
      }))
    },

    subscribeLeaderboard(levelId, cb) {
      let active = true
      const poll = () => {
        void this.getLeaderboard(levelId)
          .then((rows) => {
            if (active) cb(rows)
          })
          .catch(() => undefined)
      }
      const timer = window.setInterval(poll, 8_000)
      return () => {
        active = false
        window.clearInterval(timer)
      }
    },
  }
}

let cachedApi: GameApi | null = null

export function getGameApi(): GameApi {
  if (!cachedApi) {
    cachedApi = isAmplifyConfigured() ? createAmplifyGameApi() : createLocalGameApi()
  }
  return cachedApi
}
