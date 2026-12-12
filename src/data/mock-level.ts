import level01 from '../../content/levels/level-01.json'
import { toPublicLevel, LevelSpecSchema } from '../../shared/level-spec'

export const mockLevel01: ReturnType<typeof toPublicLevel> = toPublicLevel(LevelSpecSchema.parse(level01))
