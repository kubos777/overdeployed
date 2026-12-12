import type { LevelPublic } from '../../shared/level-spec'
import type { DeployResultPayload } from '../game/events'

export interface PlayerProfileData {
  userId: string
  nickname: string
  color: string
  skin: string
  hintsUnlocked: string[]
}

export interface LevelProgressData {
  levelId: string
  bestStars: number
  bestScore: number
  attempts: number
}

export interface LeaderboardRow {
  levelId: string
  userId: string
  nickname: string
  color: string
  score: number
}

export interface GameApi {
  getMode(): 'amplify' | 'local'
  getProfile(): Promise<PlayerProfileData | null>
  saveProfile(input: { nickname: string; color: string; skin: string }): Promise<PlayerProfileData>
  unlockHint(hintId: string): Promise<string[]>
  listProgress(): Promise<Record<string, LevelProgressData>>
  submitDeploy(input: {
    levelId: string
    placements: Record<string, string>
    elapsedSec: number
    failedDeploys: number
    roomCode?: string
  }): Promise<DeployResultPayload>
  generateLevel(input: { topic: string; difficulty: number; seed?: number }): Promise<LevelPublic>
  getLeaderboard(levelId: string): Promise<LeaderboardRow[]>
  subscribeLeaderboard(levelId: string, cb: (rows: LeaderboardRow[]) => void): () => void
}
