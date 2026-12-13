import { describe, expect, it } from 'vitest'
import { LevelPublicSchema, LevelSpecSchema, checkPlacements, toPublicLevel, type LevelSpec } from './level-spec'

function makeValidSpec(): LevelSpec {
  return {
    id: 'level-test',
    order: 1,
    topic: 'Tema prueba',
    title: 'Nivel de prueba',
    story: 'Historia suficientemente larga para validar el esquema.',
    difficulty: 1,
    parTimeSec: 90,
    slots: [
      { id: 's1', role: 'Primer rol del sistema', x: 0.2, y: 0.2 },
      { id: 's2', role: 'Segundo rol del sistema', x: 0.5, y: 0.5 },
      { id: 's3', role: 'Tercer rol del sistema', x: 0.8, y: 0.8 },
    ],
    edges: [
      { from: 's1', to: 's2', label: 'fluye' },
      { from: 's2', to: 's3' },
    ],
    cards: [
      { cardId: 'c1', serviceId: 'lambda' },
      { cardId: 'c2', serviceId: 's3' },
      { cardId: 'c3', serviceId: 'dynamodb' },
      { cardId: 'c4', serviceId: 'ec2' },
      { cardId: 'c5', serviceId: 'sqs' },
    ],
    answer: {
      s1: 'c1',
      s2: 'c2',
      s3: 'c3',
    },
    hints: [
      { id: 'h1', serviceId: 'lambda', text: 'Ejecuta código sin administrar servidores.' },
    ],
  }
}

describe('LevelSpecSchema', () => {
  it('acepta un nivel válido', () => {
    const parsed = LevelSpecSchema.safeParse(makeValidSpec())
    expect(parsed.success).toBe(true)
  })

  it('rechaza slots con id repetido', () => {
    const spec = makeValidSpec()
    spec.slots[1]!.id = 's1'
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza respuestas incompletas', () => {
    const spec = makeValidSpec()
    delete spec.answer.s3
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza la misma tarjeta en dos slots', () => {
    const spec = makeValidSpec()
    spec.answer.s2 = 'c1'
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza dos slots con el mismo servicio', () => {
    const spec = makeValidSpec()
    spec.cards[1]!.serviceId = 'lambda'
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza menos de 2 tarjetas señuelo', () => {
    const spec = makeValidSpec()
    spec.cards = spec.cards.slice(0, 4) // 3 respuestas + 1 señuelo
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza arista con slot inexistente', () => {
    const spec = makeValidSpec()
    spec.edges.push({ from: 's1', to: 's999' })
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })

  it('rechaza pista sobre servicio sin tarjeta en el nivel', () => {
    const spec = makeValidSpec()
    spec.hints.push({ id: 'h2', serviceId: 'bedrock', text: 'Pista inválida porque bedrock no está en cards.' })
    const parsed = LevelSpecSchema.safeParse(spec)
    expect(parsed.success).toBe(false)
  })
})

describe('toPublicLevel y checkPlacements', () => {
  it('toPublicLevel omite el campo answer', () => {
    const pub = toPublicLevel(makeValidSpec())
    expect('answer' in pub).toBe(false)
    expect(LevelPublicSchema.safeParse(pub).success).toBe(true)
    expect(pub.id).toBe('level-test')
    expect(pub.slots.length).toBe(3)
  })

  it('checkPlacements valida aciertos, errores y slots vacíos sin revelar respuestas', () => {
    const spec = makeValidSpec()
    const res = checkPlacements(spec, { s1: 'c1', s2: 'c4' }) // s3 vacío
    expect(res.correct).toBe(1)
    expect(res.total).toBe(3)
    expect(res.wrongSlotIds).toEqual(['s2', 's3'])
    expect('answer' in res).toBe(false)
  })

  it('conserva soundtrack y aiMeta en toPublicLevel sin exponer answer', () => {
    const spec: LevelSpec = {
      ...makeValidSpec(),
      soundtrack: {
        name: 'Órbita Nova',
        bpm: 132,
        waveform: 'square',
        notes: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 392],
      },
      aiMeta: {
        source: 'bedrock',
        modelId: 'us.amazon.nova-micro-v1:0',
        inputTokens: 1200,
        outputTokens: 640,
        totalTokens: 1840,
        generatedAt: '2026-12-13T00:00:00Z',
      },
    }
    const pub = toPublicLevel(LevelSpecSchema.parse(spec))
    expect('answer' in pub).toBe(false)
    expect(pub.soundtrack?.name).toBe('Órbita Nova')
    expect(pub.aiMeta?.totalTokens).toBe(1840)
    expect(LevelPublicSchema.safeParse(pub).success).toBe(true)
  })
})
