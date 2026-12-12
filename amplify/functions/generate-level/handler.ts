import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import { z } from 'zod'
import type { Schema } from '../../data/resource'
import { LevelSpecSchema, ServiceSchema, toPublicLevel, type LevelSpec } from '../../../shared/level-spec'
import { generateProceduralLevel } from '../../../shared/procedural-level'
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

async function tryGenerateWithBedrock(
  modelId: string,
  topic: string,
  difficulty: number,
  seed: number,
): Promise<LevelSpec | null> {
  const catalogList = SERVICES.map((s) => `${s.id} (${s.name}): ${s.oneLiner}`).join('\n')
  const targetSlots = Math.max(4, Math.min(8, 3 + Math.ceil(difficulty / 2)))
  const levelId = `gen-${slugify(topic)}-d${difficulty}-${seed}`

  const systemPrompt =
    'Eres un diseñador de niveles educativos de AWS en español de México. Respondes ÚNICAMENTE con un objeto JSON válido sin texto extra ni markdown.'

  const basePrompt = `Genera un LevelSpec JSON válido para el tema "${topic}" con dificultad ${difficulty}/10.
Reglas obligatorias:
- id: "${levelId}", order: 99, topic: "${topic}", difficulty: ${difficulty}, parTimeSec: ${75 + targetSlots * 10}
- title: 3 a 60 chars en español; story: 10 a 220 chars en español
- slots: exactamente ${targetSlots} slots con id "s1".."s${targetSlots}", x/y entre 0.16 y 0.84 bien espaciados, "role" describe la función (sin nombrar servicios AWS)
- edges: conecta los slots con etiquetas cortas (<= 30 chars)
- cards: incluye 1 tarjeta por slot + 3 tarjetas señuelo plausibles (sin repetir serviceId en answer)
- Usa SOLO estos serviceId exactos:\n${catalogList}
- answer: mapa slotId -> cardId cubriendo todos los slots
- hints: al menos 3 pistas (<= 140 chars, español) sin nombrar el servicio`

  const messages: Array<{ role: 'user' | 'assistant'; content: Array<{ text: string }> }> = [
    { role: 'user', content: [{ text: basePrompt }] },
  ]

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [{ text: systemPrompt }],
          messages,
          inferenceConfig: { maxTokens: 1800, temperature: 0.4 },
        }),
      )

      const text = response.output?.message?.content?.[0]?.text
      if (!text) continue

      const parsedJson = JSON.parse(extractJsonText(text)) as unknown
      const checked = LevelSpecSchema.safeParse(parsedJson)
      if (!checked.success) {
        const errMsg = checked.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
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
        messages.push({ role: 'assistant', content: [{ text }] })
        messages.push({
          role: 'user',
          content: [{ text: `Servicios fuera del catálogo: ${unknownServices.join(', ')}. Usa solo IDs del catálogo.` }],
        })
        continue
      }

      return checked.data
    } catch (err) {
      console.error(`Bedrock attempt ${attempt + 1} failed:`, err instanceof Error ? err.message : String(err))
    }
  }

  return null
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
    return cached.Item.publicSpec
  }

  let spec: LevelSpec | null = null
  if (modelId) {
    const allowed = await consumeRateLimit(rateLimitTable, userId)
    if (allowed) {
      spec = await tryGenerateWithBedrock(modelId, args.topic, args.difficulty, args.seed)
    }
  }

  if (!spec) {
    spec = generateProceduralLevel(args, SERVICES)
  }

  const publicSpec = JSON.stringify(toPublicLevel(spec))
  const nowIso = new Date().toISOString()

  await ddb.send(
    new PutCommand({
      TableName: answersTable,
      Item: {
        levelId: spec.id,
        spec: JSON.stringify(spec),
        createdAt: nowIso,
      },
    }),
  )

  await ddb.send(
    new PutCommand({
      TableName: generatedTable,
      Item: {
        cacheKey,
        levelId: spec.id,
        topic: spec.topic,
        difficulty: spec.difficulty,
        publicSpec,
        createdAt: nowIso,
        updatedAt: nowIso,
        __typename: 'GeneratedLevel',
      },
    }),
  )

  return publicSpec
}
