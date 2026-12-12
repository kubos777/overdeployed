import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { LevelSpecSchema, ServiceSchema } from './level-spec'
import { AI_TOPICS, generateProceduralLevel } from './procedural-level'

const services = z
  .array(ServiceSchema)
  .parse(JSON.parse(readFileSync(join(process.cwd(), 'content/services.json'), 'utf8')))
const knownIds = new Set(services.map((s) => s.id))

describe('generateProceduralLevel', () => {
  it('genera niveles válidos para todos los temas y dificultades 1, 5 y 10', () => {
    for (const topic of AI_TOPICS) {
      for (const difficulty of [1, 5, 10]) {
        const level = generateProceduralLevel({ topic, difficulty, seed: 42 + difficulty }, services)
        expect(() => LevelSpecSchema.parse(level)).not.toThrow()
        expect(level.topic).toBe(topic)
        expect(level.difficulty).toBe(difficulty)
        for (const card of level.cards) {
          expect(knownIds.has(card.serviceId)).toBe(true)
        }
        // Ninguna pista debe revelar el nombre del servicio ni su id literal si aparece completo
        const byId = new Map(services.map((s) => [s.id, s]))
        for (const hint of level.hints) {
          const svc = byId.get(hint.serviceId)!
          expect(hint.text.toLowerCase()).not.toContain(svc.name.toLowerCase())
        }
      }
    }
  })

  it('es determinístico para la misma semilla', () => {
    const a = generateProceduralLevel({ topic: AI_TOPICS[1], difficulty: 4, seed: 777 }, services)
    const b = generateProceduralLevel({ topic: AI_TOPICS[1], difficulty: 4, seed: 777 }, services)
    expect(a).toEqual(b)
  })
})
