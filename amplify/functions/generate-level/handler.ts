import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import { z } from 'zod'
import type { Schema } from '../../data/resource'
import {
  LevelPublicSchema,
  LevelSoundtrackSchema,
  LevelSpecSchema,
  ServiceSchema,
  toPublicLevel,
  type LevelSoundtrack,
  type LevelSpec,
} from '../../../shared/level-spec'
import { composeProceduralSoundtrack, generateProceduralLevel } from '../../../shared/procedural-level'
import servicesJson from '../../../content/services.json'

const SERVICES = z.array(ServiceSchema).parse(servicesJson)
const KNOWN_SERVICE_IDS = new Set(SERVICES.map((s) => s.id))

const ArgsSchema = z.object({
  topic: z.string().min(3).max(100),
  difficulty: z.number().int().min(1).max(10),
  seed: z.number().int().min(1).max(10_000_000),
})

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const bedrock = new BedrockRuntimeClient({})

const MAX_BEDROCK_PER_HOUR = 5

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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim()
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenceMatch?.[1]) return fenceMatch[1].trim()
  return trimmed
}

async function consumeRateLimit(tableName: string, userId: string): Promise<boolean> {
  const hourBucket = new Date().toISOString().slice(0, 13).replace(/[-T:]/g, '')
  const pk = `${userId}#${hourBucket}`
  const ttl = Math.floor(Date.now() / 1000) + 7200

  try {
    await ddb.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { pk },
        UpdateExpression: 'ADD #cnt :inc SET #ttl = if_not_exists(#ttl, :ttl)',
        ConditionExpression: 'attribute_not_exists(#cnt) OR #cnt < :max',
        ExpressionAttributeNames: { '#cnt': 'count', '#ttl': 'ttl' },
        ExpressionAttributeValues: { ':inc': 1, ':max': MAX_BEDROCK_PER_HOUR, ':ttl': ttl },
      }),
    )
    return true
  } catch {
    return false
  }
}

function normalizeBedrockSoundtrack(raw: unknown, topic: string, seed: number): LevelSoundtrack {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    const wf = obj.waveform === 'triangle' || obj.waveform === 'sawtooth' ? obj.waveform : 'square'
    const rawBpm = typeof obj.bpm === 'number' && Number.isFinite(obj.bpm) ? Math.round(obj.bpm) : 136
    const bpm = Math.max(90, Math.min(190, rawBpm))
    const name =
      typeof obj.name === 'string' && obj.name.trim().length >= 2
        ? obj.name.trim().slice(0, 48)
        : `Melodía ${topic.split(' ')[0]} #${seed % 100}`
    const rawNotes = Array.isArray(obj.notes)
      ? obj.notes
          .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
          .map((n) => Math.max(130, Math.min(1600, Math.round(n * 100) / 100)))
          .slice(0, 16)
      : []
    const padded = [...rawNotes]
    while (padded.length > 0 && padded.length < 8) {
      padded.push(rawNotes[padded.length % rawNotes.length]!)
    }
    const candidate = { name, bpm, waveform: wf, notes: padded }
    const parsed = LevelSoundtrackSchema.safeParse(candidate)
    if (parsed.success) return parsed.data
  }
  return composeProceduralSoundtrack(topic, seed)
}

function normalizeBedrockJson(
  raw: unknown,
  meta: { levelId: string; topic: string; difficulty: number; parTimeSec: number; seed: number },
): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw
  const obj = { ...(raw as Record<string, unknown>) }
  obj.id = meta.levelId
  obj.order = 99
  obj.topic = meta.topic
  obj.difficulty = meta.difficulty
  obj.parTimeSec = meta.parTimeSec
  if (typeof obj.title === 'string') obj.title = obj.title.trim().slice(0, 60)
  if (typeof obj.story === 'string') obj.story = obj.story.trim().slice(0, 220)

  const normSlots: Array<{ id: string; role: string; x: number; y: number }> = []
  if (Array.isArray(obj.slots)) {
    obj.slots.forEach((s, idx) => {
      if (!s || typeof s !== 'object') return
      const slot = s as Record<string, unknown>
      const id = typeof slot.id === 'string' && /^[a-z0-9-]+$/.test(slot.id) ? slot.id : `s${idx + 1}`
      const role = typeof slot.role === 'string' && slot.role.trim().length >= 3 ? slot.role.trim().slice(0, 60) : `Componente ${idx + 1}`
      const x = typeof slot.x === 'number' && Number.isFinite(slot.x) ? Math.max(0.14, Math.min(0.86, slot.x)) : 0.5
      const y = typeof slot.y === 'number' && Number.isFinite(slot.y) ? Math.max(0.14, Math.min(0.86, slot.y)) : 0.5
      if (!normSlots.some((xSlot) => xSlot.id === id)) {
        normSlots.push({ id, role, x, y })
      }
    })
    obj.slots = normSlots
  }

  const slotIdSet = new Set(normSlots.map((s) => s.id))
  if (Array.isArray(obj.edges)) {
    obj.edges = obj.edges
      .map((e) => {
        if (!e || typeof e !== 'object') return null
        const edge = e as Record<string, unknown>
        if (typeof edge.from !== 'string' || typeof edge.to !== 'string') return null
        if (!slotIdSet.has(edge.from) || !slotIdSet.has(edge.to) || edge.from === edge.to) return null
        const label = typeof edge.label === 'string' ? edge.label.trim().slice(0, 30) : undefined
        return label ? { from: edge.from, to: edge.to, label } : { from: edge.from, to: edge.to }
      })
      .filter((e): e is NonNullable<typeof e> => e !== null)
  }

  // Normalizar cards garantizando serviceId único en catálogo y cardIds únicos
  const usedServiceIds = new Set<string>()
  const usedCardIds = new Set<string>()
  const normCards: Array<{ cardId: string; serviceId: string }> = []
  const cardIdRemap = new Map<string, string>()

  if (Array.isArray(obj.cards)) {
    obj.cards.forEach((c, idx) => {
      if (!c || typeof c !== 'object') return
      const rawCard = c as Record<string, unknown>
      const origCardId = typeof rawCard.cardId === 'string' && /^[a-z0-9-]+$/.test(rawCard.cardId) ? rawCard.cardId : `c${idx + 1}`
      const rawSvc = typeof rawCard.serviceId === 'string' ? rawCard.serviceId.trim() : ''
      let serviceId = KNOWN_SERVICE_IDS.has(rawSvc) && !usedServiceIds.has(rawSvc) ? rawSvc : ''
      if (!serviceId) {
        serviceId = SERVICES.find((s) => !usedServiceIds.has(s.id))?.id ?? ''
      }
      if (!serviceId) return
      let cardId = origCardId
      if (usedCardIds.has(cardId)) {
        cardId = `c-${serviceId}`
      }
      if (usedCardIds.has(cardId)) {
        cardId = `c${idx + 10}`
      }
      usedServiceIds.add(serviceId)
      usedCardIds.add(cardId)
      cardIdRemap.set(origCardId, cardId)
      normCards.push({ cardId, serviceId })
    })
  }

  // Asegurar al menos slots.length + 3 tarjetas
  while (normCards.length < normSlots.length + 3 && normCards.length < 24) {
    const nextSvc = SERVICES.find((s) => !usedServiceIds.has(s.id))
    if (!nextSvc) break
    const cardId = `c-${nextSvc.id}`
    usedServiceIds.add(nextSvc.id)
    usedCardIds.add(cardId)
    normCards.push({ cardId, serviceId: nextSvc.id })
  }
  if (normCards.length > 0) {
    obj.cards = normCards
  }

  // Garantizar answer 1-a-1 (cada slot recibe una tarjeta distinta)
  const rawAnswer = obj.answer && typeof obj.answer === 'object' && !Array.isArray(obj.answer) ? (obj.answer as Record<string, unknown>) : {}
  const validCardIds = new Set(normCards.map((c) => c.cardId))
  const claimedCards = new Set<string>()
  const normAnswer: Record<string, string> = {}

  for (const slot of normSlots) {
    const rawTarget = typeof rawAnswer[slot.id] === 'string' ? (rawAnswer[slot.id] as string) : ''
    const mapped = cardIdRemap.get(rawTarget) ?? rawTarget
    if (mapped && validCardIds.has(mapped) && !claimedCards.has(mapped)) {
      normAnswer[slot.id] = mapped
      claimedCards.add(mapped)
    } else {
      const free = normCards.find((c) => !claimedCards.has(c.cardId))
      if (free) {
        normAnswer[slot.id] = free.cardId
        claimedCards.add(free.cardId)
      }
    }
  }
  if (Object.keys(normAnswer).length > 0) {
    obj.answer = normAnswer
  }

  // Filtrar hints inválidas y rellenar si queda vacío
  const cardServiceSet = new Set(normCards.map((c) => c.serviceId))
  const normHints: Array<{ id: string; serviceId: string; text: string }> = []
  if (Array.isArray(obj.hints)) {
    obj.hints.forEach((h, idx) => {
      if (!h || typeof h !== 'object') return
      const hint = h as Record<string, unknown>
      const svc = typeof hint.serviceId === 'string' ? hint.serviceId.trim() : ''
      if (!cardServiceSet.has(svc)) return
      const hid = typeof hint.id === 'string' && /^[a-z0-9-]+$/.test(hint.id) ? hint.id : `h${idx + 1}`
      const text = typeof hint.text === 'string' && hint.text.trim().length >= 10 ? hint.text.trim().slice(0, 140) : ''
      if (text) {
        normHints.push({ id: hid, serviceId: svc, text })
      }
    })
  }
  if (normHints.length === 0) {
    for (const cardId of Object.values(normAnswer)) {
      const svcId = normCards.find((c) => c.cardId === cardId)?.serviceId
      const svcObj = svcId ? SERVICES.find((s) => s.id === svcId) : undefined
      if (svcObj) {
        normHints.push({
          id: `h-${svcObj.id}`,
          serviceId: svcObj.id,
          text: svcObj.oneLiner.slice(0, 140),
        })
      }
    }
  }
  obj.hints = normHints

  obj.soundtrack = normalizeBedrockSoundtrack(obj.soundtrack, meta.topic, meta.seed)
  return obj
}

interface BedrockGenOutcome {
  spec: LevelSpec | null
  inputTokens: number
  outputTokens: number
  totalTokens: number
  attempts: number
}

async function tryGenerateWithBedrock(
  modelId: string,
  topic: string,
  difficulty: number,
  seed: number,
): Promise<BedrockGenOutcome> {
  const catalogList = SERVICES.map((s) => `${s.id} (${s.name}): ${s.oneLiner}`).join('\n')
  const targetSlots = Math.max(4, Math.min(8, 3 + Math.ceil(difficulty / 2)))
  const parTimeSec = 75 + targetSlots * 10
  const levelId = `gen-${slugify(topic)}-d${difficulty}-${seed}`

  const systemPrompt =
    'Eres un diseñador de niveles educativos de AWS y compositor chiptune 8-bit en español de México. Respondes ÚNICAMENTE con un objeto JSON válido sin markdown ni explicaciones.'

  const basePrompt = `Genera un LevelSpec JSON válido para el tema "${topic}" con dificultad ${difficulty}/10.
Usa esta estructura JSON exacta:
{
  "id": "${levelId}",
  "order": 99,
  "topic": "${topic}",
  "title": "Título breve (máx 60 chars)",
  "story": "Historia breve del reto en español (10 a 220 chars).",
  "difficulty": ${difficulty},
  "parTimeSec": ${parTimeSec},
  "slots": [
    { "id": "s1", "role": "Rol arquitectónico sin nombrar servicio AWS", "x": 0.5, "y": 0.2 }
  ],
  "edges": [
    { "from": "s1", "to": "s2", "label": "flujo corto" }
  ],
  "cards": [
    { "cardId": "c1", "serviceId": "lambda" }
  ],
  "answer": { "s1": "c1", "s2": "c2" },
  "hints": [
    { "id": "h1", "serviceId": "lambda", "text": "Pista útil <=140 chars sin decir el nombre del servicio" }
  ],
  "soundtrack": {
    "name": "Nombre retro 8-bit en español",
    "bpm": 132,
    "waveform": "square",
    "notes": [329.63, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63, 392.0]
  }
}

Reglas estrictas:
- slots: exactamente ${targetSlots} con ids "s1".."s${targetSlots}" bien espaciados en [0.16, 0.84]
- cards: exactamente ${targetSlots + 3} tarjetas ("c1".."c${targetSlots + 3}") con ${targetSlots} correctas (un serviceId distinto por slot) + 3 señuelos distintos
- Usa ÚNICAMENTE estos serviceId del catálogo:
${catalogList}
- hints: ${targetSlots} pistas cubriendo los serviceId correctos
- soundtrack: "waveform" debe ser "square", "triangle" o "sawtooth"; "bpm" entre 90 y 190; "notes" un arreglo de 8 a 14 frecuencias en Hz (entre 196 y 1046) formando una melodía 8-bit original acorde al tema.`

  const messages: Array<{ role: 'user' | 'assistant'; content: Array<{ text: string }> }> = [
    { role: 'user', content: [{ text: basePrompt }] },
  ]

  let inputTokens = 0
  let outputTokens = 0
  let totalTokens = 0
  let attempts = 0

  for (let attempt = 0; attempt < 3; attempt++) {
    attempts = attempt + 1
    try {
      const response = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [{ text: systemPrompt }],
          messages,
          inferenceConfig: { maxTokens: 2000, temperature: 0.35 },
        }),
      )

      const usage = response.usage
      inputTokens += usage?.inputTokens ?? 0
      outputTokens += usage?.outputTokens ?? 0
      totalTokens += usage?.totalTokens ?? (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0)

      const text = response.output?.message?.content?.[0]?.text
      if (!text) continue

      const parsedJson = normalizeBedrockJson(JSON.parse(extractJsonText(text)) as unknown, {
        levelId,
        topic,
        difficulty,
        parTimeSec,
        seed,
      })
      const checked = LevelSpecSchema.safeParse(parsedJson)
      if (!checked.success) {
        const errMsg = checked.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
        console.warn(`Bedrock validation failed (attempt ${attempts}):`, errMsg)
        messages.push({ role: 'assistant', content: [{ text }] })
        messages.push({
          role: 'user',
          content: [{ text: `El JSON falló validación: ${errMsg}. Corrige y responde solo JSON válido.` }],
        })
        continue
      }

      const unknownServices = checked.data.cards
        .map((c) => c.serviceId)
        .filter((id) => !KNOWN_SERVICE_IDS.has(id))
      if (unknownServices.length > 0) {
        console.warn(`Bedrock unknown serviceIds (attempt ${attempts}):`, unknownServices.join(', '))
        messages.push({ role: 'assistant', content: [{ text }] })
        messages.push({
          role: 'user',
          content: [{ text: `Servicios fuera del catálogo: ${unknownServices.join(', ')}. Usa solo IDs del catálogo.` }],
        })
        continue
      }

      return { spec: checked.data, inputTokens, outputTokens, totalTokens, attempts }
    } catch (err) {
      console.error(`Bedrock attempt ${attempts} failed:`, err instanceof Error ? err.message : String(err))
    }
  }

  return { spec: null, inputTokens, outputTokens, totalTokens, attempts }
}

export const handler: Schema['generateLevel']['functionHandler'] = async (event) => {
  const userId = extractSub(event.identity)
  const args = ArgsSchema.parse(event.arguments)

  const generatedTable = getRequiredEnv('GENERATED_LEVEL_TABLE')
  const answersTable = getRequiredEnv('LEVEL_ANSWERS_TABLE')
  const rateLimitTable = getRequiredEnv('RATE_LIMIT_TABLE')
  const modelId = (process.env.BEDROCK_MODEL_ID ?? '').trim()

  const cacheKey = `${slugify(args.topic)}#d${args.difficulty}#s${args.seed}`
  const cached = await ddb.send(
    new GetCommand({
      TableName: generatedTable,
      Key: { cacheKey },
    }),
  )
  if (typeof cached.Item?.publicSpec === 'string') {
    try {
      const parsedCache = LevelPublicSchema.parse(JSON.parse(cached.Item.publicSpec) as unknown)
      const cacheWithMeta = {
        ...parsedCache,
        soundtrack: parsedCache.soundtrack ?? composeProceduralSoundtrack(parsedCache.topic, args.seed),
        aiMeta: {
          source: 'cache' as const,
          modelId: parsedCache.aiMeta?.modelId ?? (modelId || undefined),
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          generatedAt: new Date().toISOString(),
        },
      }
      console.info(
        JSON.stringify({
          event: 'bedrock_generate_level',
          source: 'cache',
          cacheKey,
          levelId: cacheWithMeta.id,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        }),
      )
      return JSON.stringify(cacheWithMeta)
    } catch {
      return cached.Item.publicSpec
    }
  }

  let spec: LevelSpec | null = null
  let usageOutcome: BedrockGenOutcome = { spec: null, inputTokens: 0, outputTokens: 0, totalTokens: 0, attempts: 0 }
  let source: 'bedrock' | 'procedural' = 'procedural'

  if (modelId) {
    const allowed = await consumeRateLimit(rateLimitTable, userId)
    if (allowed) {
      usageOutcome = await tryGenerateWithBedrock(modelId, args.topic, args.difficulty, args.seed)
      if (usageOutcome.spec) {
        spec = usageOutcome.spec
        source = 'bedrock'
      }
    } else {
      console.warn(`Bedrock rate limit reached for userId=${userId}; using procedural fallback`)
    }
  }

  if (!spec) {
    spec = generateProceduralLevel(args, SERVICES)
    source = 'procedural'
  }

  const nowIso = new Date().toISOString()
  const enrichedSpec: LevelSpec = {
    ...spec,
    soundtrack: spec.soundtrack ?? composeProceduralSoundtrack(spec.topic, args.seed),
    aiMeta: {
      source,
      ...(modelId ? { modelId } : {}),
      inputTokens: source === 'bedrock' ? usageOutcome.inputTokens : 0,
      outputTokens: source === 'bedrock' ? usageOutcome.outputTokens : 0,
      totalTokens: source === 'bedrock' ? usageOutcome.totalTokens : 0,
      generatedAt: nowIso,
    },
  }

  console.info(
    JSON.stringify({
      event: 'bedrock_generate_level',
      source,
      modelId: modelId || null,
      attempts: usageOutcome.attempts,
      inputTokens: usageOutcome.inputTokens,
      outputTokens: usageOutcome.outputTokens,
      totalTokens: usageOutcome.totalTokens,
      levelId: enrichedSpec.id,
      soundtrackName: enrichedSpec.soundtrack?.name ?? null,
    }),
  )

  const publicSpec = JSON.stringify(toPublicLevel(enrichedSpec))

  await ddb.send(
    new PutCommand({
      TableName: answersTable,
      Item: {
        levelId: enrichedSpec.id,
        spec: JSON.stringify(enrichedSpec),
        createdAt: nowIso,
      },
    }),
  )

  await ddb.send(
    new PutCommand({
      TableName: generatedTable,
      Item: {
        cacheKey,
        levelId: enrichedSpec.id,
        topic: enrichedSpec.topic,
        difficulty: enrichedSpec.difficulty,
        publicSpec,
        createdAt: nowIso,
        updatedAt: nowIso,
        __typename: 'GeneratedLevel',
      },
    }),
  )

  return publicSpec
}
