import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LevelSpecSchema, toPublicLevel, type LevelPublic } from '../shared/level-spec'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const levelsDir = join(root, 'content/levels')
const outFile = join(root, 'src/data/generated-public-levels.ts')

const publicLevels: LevelPublic[] = readdirSync(levelsDir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((file) => {
    const raw = JSON.parse(readFileSync(join(levelsDir, file), 'utf8')) as unknown
    const parsed = LevelSpecSchema.parse(raw)
    return toPublicLevel(parsed)
  })
  .sort((a, b) => a.order - b.order)

const banner = `// ARCHIVO GENERADO AUTOMÁTICAMENTE por scripts/export-public-levels.ts
// NO EDITAR A MANO. Nunca contiene el campo "answer".
import type { LevelPublic } from '../../shared/level-spec'

export const PUBLIC_LEVELS: readonly LevelPublic[] = ${JSON.stringify(publicLevels, null, 2)} as const
`

writeFileSync(outFile, banner, 'utf8')
console.log(`✔ Exportados ${publicLevels.length} niveles públicos (sin answer) a src/data/generated-public-levels.ts`)
