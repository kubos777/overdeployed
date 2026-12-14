import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { readFileSync, readdirSync } from 'node:fs'
import { z } from 'zod'
import { LevelSpecSchema, ServiceSchema, checkPlacements, toPublicLevel, type LevelSpec } from './shared/level-spec'
import { hasAttemptsLeft, scoreFor, starsFor, timeLimitFor } from './shared/scoring'
import { generateProceduralLevel } from './shared/procedural-level'

function devBackendMiddlewarePlugin(): Plugin {
  const generatedStore = new Map<string, LevelSpec>()

  const loadStaticSpecs = (): Map<string, LevelSpec> => {
    const dir = resolve(__dirname, 'content/levels')
    const map = new Map<string, LevelSpec>()
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      const spec = LevelSpecSchema.parse(JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as unknown)
      map.set(spec.id, spec)
    }
    return map
  }

  const readJsonBody = (req: NodeJS.ReadableStream): Promise<unknown> =>
    new Promise((res, rej) => {
      let raw = ''
      req.on('data', (chunk: Buffer | string) => {
        raw += chunk.toString()
      })
      req.on('end', () => {
        try {
          res(JSON.parse(raw || '{}'))
        } catch (err) {
          rej(err)
        }
      })
      req.on('error', rej)
    })

  return {
    name: 'aws-architect-quest-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/dev-submit-deploy', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        try {
          const BodySchema = z.object({
            levelId: z.string().min(1),
            placements: z.record(z.string(), z.string()),
            elapsedSec: z.number().int().min(0),
            failedDeploys: z.number().int().min(0),
            roomCode: z.string().optional().nullable(),
          })
          const body = BodySchema.parse(await readJsonBody(req))
          const staticSpecs = loadStaticSpecs()
          const spec = staticSpecs.get(body.levelId) ?? generatedStore.get(body.levelId)
          if (!spec) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Nivel no encontrado' }))
            return
          }
          if (!hasAttemptsLeft(body.failedDeploys)) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Se agotaron los 3 intentos de Deploy. Reinicia el nivel.' }))
            return
          }
          const check = checkPlacements(spec, body.placements)
          const expired = body.elapsedSec > timeLimitFor(spec.parTimeSec) + 5
          const stars = expired ? 0 : starsFor(check.correct, check.total)
          const score = expired
            ? 0
            : scoreFor({
                correct: check.correct,
                total: check.total,
                elapsedSec: body.elapsedSec,
                parTimeSec: spec.parTimeSec,
                failedDeploys: body.failedDeploys,
              })
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ...check, stars, score }))
        } catch (err) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Solicitud inválida' }))
        }
      })

      server.middlewares.use('/api/dev-generate-level', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        try {
          const BodySchema = z.object({
            topic: z.string().min(1),
            difficulty: z.number().int().min(1).max(10),
            seed: z.number().int().optional(),
          })
          const body = BodySchema.parse(await readJsonBody(req))
          const services = z
            .array(ServiceSchema)
            .parse(JSON.parse(readFileSync(resolve(__dirname, 'content/services.json'), 'utf8')) as unknown)
          const seed = body.seed ?? Math.floor(Date.now() % 100000)
          const spec = generateProceduralLevel({ topic: body.topic, difficulty: body.difficulty, seed }, services)
          generatedStore.set(spec.id, spec)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(toPublicLevel(spec)))
        } catch (err) {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Error generando nivel' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devBackendMiddlewarePlugin()],
  resolve: {
    alias: {
      shared: resolve(__dirname, 'shared'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['shared/**/*.test.ts', 'src/**/*.test.ts', 'amplify/**/*.test.ts'],
  },
})
