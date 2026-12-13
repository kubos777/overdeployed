import { LevelSpecSchema, type LevelSoundtrack, type LevelSpec, type Service } from './level-spec'

export const AI_TOPICS = [
  'Proyectos, equipo y control de gastos',
  'Agentes de IA + AWS',
  'Cómputo: servidores, contenedores y serverless',
  'Almacenamiento y bases de datos',
  'Frontend, autenticación y redes',
  'Amplify',
  'IA generativa en tus aplicaciones',
  'De prototipo a producción',
] as const

export type AiTopic = (typeof AI_TOPICS)[number]

interface TemplateSlot {
  serviceId: string
  role: string
  hint: string
}

interface TopicTemplate {
  topic: AiTopic
  titlePrefix: string
  story: string
  slots: readonly TemplateSlot[]
  decoys: readonly string[]
}

const TOPIC_TEMPLATES: readonly TopicTemplate[] = [
  {
    topic: 'Proyectos, equipo y control de gastos',
    titlePrefix: 'Reto FinOps',
    story: 'Organiza varias cuentas de proyecto, controla el acceso del equipo y vigila el presupuesto mensual sin sorpresas.',
    slots: [
      { serviceId: 'organizations', role: 'Gobernar cuentas del equipo', hint: 'Agrupa varias cuentas bajo políticas centrales desde una cuenta principal.' },
      { serviceId: 'iam-identity-center', role: 'Acceso único para desarrolladores', hint: 'Permite iniciar sesión una sola vez y entrar a varias cuentas.' },
      { serviceId: 'budgets', role: 'Definir límite mensual con aviso', hint: 'Envía una alerta antes de que tu consumo rebase el tope fijado.' },
      { serviceId: 'cost-explorer', role: 'Analizar histórico de consumo', hint: 'Muestra gráficas detalladas de gasto por servicio o etiqueta.' },
      { serviceId: 'sns', role: 'Notificar alertas al canal', hint: 'Distribuye avisos por correo o mensajería a suscriptores.' },
      { serviceId: 'iam', role: 'Controlar permisos por rol', hint: 'Define políticas detalladas de quién puede tocar cada recurso.' },
      { serviceId: 'cloudwatch', role: 'Vigilar métricas operativas', hint: 'Recopila métricas y dispara alarmas cuando algo se sale de rango.' },
      { serviceId: 'secrets-manager', role: 'Resguardar llaves privadas', hint: 'Almacena y rota contraseñas y tokens fuera del código fuente.' },
    ],
    decoys: ['sqs', 'eventbridge', 's3', 'lambda', 'cloudfront', 'dynamodb'],
  },
  {
    topic: 'Agentes de IA + AWS',
    titlePrefix: 'Reto Agentes',
    story: 'Diseña un agente autónomo capaz de razonar, consultar datos privados, ejecutar herramientas y filtrar salidas.',
    slots: [
      { serviceId: 'bedrock-agentcore', role: 'Operar el runtime del agente', hint: 'Provee infraestructura segura para ejecutar y escalar agentes autónomos.' },
      { serviceId: 'bedrock', role: 'Proveer el modelo fundacional', hint: 'Expone modelos de texto y razonamiento mediante una sola API.' },
      { serviceId: 'bedrock-knowledge-bases', role: 'Conectar documentos propios', hint: 'Recupera fragmentos relevantes para responder con contexto privado.' },
      { serviceId: 'bedrock-guardrails', role: 'Aplicar filtros de seguridad', hint: 'Bloquea respuestas inseguras o filtración de datos sensibles.' },
      { serviceId: 'lambda', role: 'Ejecutar herramientas bajo demanda', hint: 'Corre código breve por cada acción que solicita el agente.' },
      { serviceId: 'opensearch-serverless', role: 'Índice vectorial administrado', hint: 'Busca similitud semántica sin administrar clústeres.' },
      { serviceId: 's3', role: 'Alojar archivos fuente', hint: 'Guarda los documentos y manuales originales en buckets.' },
      { serviceId: 'cloudwatch', role: 'Trazar pasos y errores', hint: 'Centraliza logs de ejecución y métricas de latencia.' },
    ],
    decoys: ['ec2', 'rds', 'sqs', 'sns', 'waf', 'route53'],
  },
  {
    topic: 'Cómputo: servidores, contenedores y serverless',
    titlePrefix: 'Reto Cómputo',
    story: 'Combina red aislada, balanceo de carga, contenedores sin servidor, máquinas dedicadas y funciones por evento.',
    slots: [
      { serviceId: 'vpc', role: 'Aislar la red privada', hint: 'Separa subredes públicas y privadas con control de tráfico.' },
      { serviceId: 'alb', role: 'Balancear tráfico HTTP', hint: 'Reparte peticiones entrantes entre múltiples destinos saludables.' },
      { serviceId: 'ecs', role: 'Orquestar contenedores Docker', hint: 'Administra tareas y servicios en contenedores nativos.' },
      { serviceId: 'fargate', role: 'Ejecutar contenedores sin nodos', hint: 'Asigna CPU y memoria por tarea sin administrar instancias.' },
      { serviceId: 'ec2', role: 'Máquina virtual dedicada', hint: 'Ofrece control total sobre el sistema operativo y disco.' },
      { serviceId: 'lambda', role: 'Función sin servidor por evento', hint: 'Se ejecuta solo cuando llega una petición y cobra por uso.' },
      { serviceId: 'sqs', role: 'Desacoplar trabajos en cola', hint: 'Retiene mensajes hasta que un trabajador pueda procesarlos.' },
      { serviceId: 'cloudwatch', role: 'Observar CPU y errores', hint: 'Monitorea métricas de cómputo y genera alarmas.' },
    ],
    decoys: ['s3', 'cloudfront', 'route53', 'rds', 'dynamodb', 'cognito'],
  },
  {
    topic: 'Almacenamiento y bases de datos',
    titlePrefix: 'Reto Datos',
    story: 'Construye una capa de datos híbrida con archivos estáticos, SQL transaccional, NoSQL veloz y caché en RAM.',
    slots: [
      { serviceId: 's3', role: 'Guardar objetos y respaldos', hint: 'Almacenamiento duradero para archivos, imágenes y backups.' },
      { serviceId: 'rds', role: 'Base relacional administrada', hint: 'Opera motores SQL como PostgreSQL con respaldos automáticos.' },
      { serviceId: 'dynamodb', role: 'Tabla NoSQL en milisegundos', hint: 'Escala lecturas clave-valor sin administrar servidores.' },
      { serviceId: 'elasticache', role: 'Caché en memoria RAM', hint: 'Acelera consultas frecuentes reduciendo carga a la base.' },
      { serviceId: 'opensearch-serverless', role: 'Motor de búsqueda de texto', hint: 'Indexa documentos y vectores para búsquedas complejas.' },
      { serviceId: 'secrets-manager', role: 'Rotar credenciales de acceso', hint: 'Evita guardar usuarios y contraseñas de base en texto plano.' },
      { serviceId: 'iam', role: 'Restringir acceso a tablas', hint: 'Controla qué funciones pueden leer o escribir cada recurso.' },
      { serviceId: 'cloudwatch', role: 'Medir latencia y throttles', hint: 'Observa métricas de lectura, escritura y errores.' },
    ],
    decoys: ['cloudfront', 'route53', 'waf', 'alb', 'ecs', 'fargate'],
  },
  {
    topic: 'Frontend, autenticación y redes',
    titlePrefix: 'Reto Web & Red',
    story: 'Entrega una aplicación web global con DNS propio, firewall de aplicaciones, CDN, login y API protegida.',
    slots: [
      { serviceId: 'route53', role: 'Resolver dominio DNS', hint: 'Dirige el nombre de dominio hacia tu punto de entrada.' },
      { serviceId: 'waf', role: 'Filtrar ataques web HTTP', hint: 'Bloquea bots e inyecciones antes de tocar tu origen.' },
      { serviceId: 'cloudfront', role: 'Entregar contenido en el borde', hint: 'Cachea archivos estáticos cerca de cada usuario.' },
      { serviceId: 's3', role: 'Alojar build estático SPA', hint: 'Guarda el HTML, JS y CSS compilados en un bucket.' },
      { serviceId: 'cognito', role: 'Gestionar registro y login', hint: 'Emite tokens JWT para autenticar usuarios de la app.' },
      { serviceId: 'api-gateway', role: 'Publicar API REST segura', hint: 'Expone rutas HTTP con validación de tokens y cuotas.' },
      { serviceId: 'vpc', role: 'Proteger backend en red privada', hint: 'Mantiene servicios internos aislados de internet directo.' },
      { serviceId: 'lambda', role: 'Responder rutas del API', hint: 'Procesa peticiones sin mantener servidores encendidos.' },
    ],
    decoys: ['alb', 'iam-identity-center', 'rds', 'sqs', 'ec2', 'codepipeline'],
  },
  {
    topic: 'Amplify',
    titlePrefix: 'Reto Amplify',
    story: 'Monta una aplicación web fullstack con despliegue desde Git, GraphQL en vivo, identidad y base serverless.',
    slots: [
      { serviceId: 'amplify', role: 'Desplegar app web fullstack', hint: 'Conecta tu repositorio para construir frontend y backend juntos.' },
      { serviceId: 'cloudfront', role: 'Distribuir assets por CDN', hint: 'Acelera la carga del sitio desde ubicaciones globales.' },
      { serviceId: 'cognito', role: 'Autenticar jugadores por email', hint: 'Maneja cuentas de usuarios y recuperación de contraseña.' },
      { serviceId: 'appsync', role: 'API GraphQL en tiempo real', hint: 'Sincroniza consultas y suscripciones en vivo sin WebSockets manuales.' },
      { serviceId: 'dynamodb', role: 'Persistir datos de la app', hint: 'Guarda perfiles y puntajes con baja latencia.' },
      { serviceId: 'lambda', role: 'Ejecutar lógica de negocio', hint: 'Procesa mutaciones personalizadas de forma segura en servidor.' },
      { serviceId: 'cloudwatch', role: 'Registrar logs del backend', hint: 'Guarda salidas de funciones y métricas de la API.' },
      { serviceId: 'iam', role: 'Aislar permisos por función', hint: 'Aplica principio de mínimo privilegio entre recursos.' },
    ],
    decoys: ['ec2', 'rds', 'api-gateway', 'alb', 'fargate', 'iam-identity-center'],
  },
  {
    topic: 'IA generativa en tus aplicaciones',
    titlePrefix: 'Reto GenAI',
    story: 'Integra modelos fundacionales con contexto documental, validación de seguridad y monitoreo en un backend serverless.',
    slots: [
      { serviceId: 'cognito', role: 'Autenticar usuarios del chat', hint: 'Valida identidad antes de consumir recursos de IA.' },
      { serviceId: 'api-gateway', role: 'Exponer endpoint de consultas', hint: 'Recibe peticiones HTTP y aplica límites de tasa.' },
      { serviceId: 'lambda', role: 'Construir prompt y orquestar', hint: 'Une la pregunta del usuario con reglas y contexto en servidor.' },
      { serviceId: 'bedrock', role: 'Generar respuestas con LLM', hint: 'Accede a modelos fundacionales por API sin operar GPUs.' },
      { serviceId: 'bedrock-knowledge-bases', role: 'Recuperar contexto documental', hint: 'Conecta tus archivos para respuestas basadas en tus datos.' },
      { serviceId: 'bedrock-guardrails', role: 'Moderar entradas y salidas', hint: 'Filtra contenido no deseado y protege datos personales.' },
      { serviceId: 's3', role: 'Almacenar corpus de archivos', hint: 'Guarda los documentos base que alimentan el índice.' },
      { serviceId: 'opensearch-serverless', role: 'Almacén de embeddings', hint: 'Encuentra fragmentos similares por vectores al instante.' },
    ],
    decoys: ['rds', 'elasticache', 'ec2', 'waf', 'sns', 'sqs'],
  },
  {
    topic: 'De prototipo a producción',
    titlePrefix: 'Reto Producción',
    story: 'Endurece tu proyecto antes de abrirlo al público: entregas automatizadas, infraestructura declarativa, secretos y alarmas.',
    slots: [
      { serviceId: 'codepipeline', role: 'Automatizar CI/CD desde Git', hint: 'Ejecuta pruebas, build y despliegue en cada cambio.' },
      { serviceId: 'cloudformation', role: 'Definir infraestructura en código', hint: 'Crea y actualiza recursos de forma repetible con plantillas.' },
      { serviceId: 'iam', role: 'Aplicar permisos mínimos', hint: 'Otorga solo las acciones indispensables a cada componente.' },
      { serviceId: 'secrets-manager', role: 'Guardar secretos cifrados', hint: 'Centraliza llaves de API y credenciales fuera del repositorio.' },
      { serviceId: 'waf', role: 'Bloquear tráfico abusivo', hint: 'Mitiga ataques comunes en capa de aplicación.' },
      { serviceId: 'cloudwatch', role: 'Alertar sobre fallos Lambda', hint: 'Dispara alarmas si aumentan los errores en 5 minutos.' },
      { serviceId: 'budgets', role: 'Alertar si sube el gasto', hint: 'Notifica cuando el consumo supera el umbral planeado.' },
      { serviceId: 'sns', role: 'Enviar aviso al equipo', hint: 'Entrega alertas por correo o mensajería instantánea.' },
    ],
    decoys: ['cost-explorer', 'organizations', 'sqs', 'eventbridge', 'amplify', 'ec2'],
  },
]

const COORDINATE_LAYOUTS: Record<number, ReadonlyArray<{ x: number; y: number }>> = {
  4: [
    { x: 0.5, y: 0.2 },
    { x: 0.22, y: 0.55 },
    { x: 0.78, y: 0.55 },
    { x: 0.5, y: 0.84 },
  ],
  5: [
    { x: 0.5, y: 0.18 },
    { x: 0.22, y: 0.5 },
    { x: 0.78, y: 0.5 },
    { x: 0.3, y: 0.84 },
    { x: 0.7, y: 0.84 },
  ],
  6: [
    { x: 0.22, y: 0.2 },
    { x: 0.78, y: 0.2 },
    { x: 0.5, y: 0.48 },
    { x: 0.2, y: 0.8 },
    { x: 0.5, y: 0.82 },
    { x: 0.8, y: 0.8 },
  ],
  7: [
    { x: 0.22, y: 0.18 },
    { x: 0.78, y: 0.18 },
    { x: 0.5, y: 0.44 },
    { x: 0.2, y: 0.68 },
    { x: 0.8, y: 0.68 },
    { x: 0.34, y: 0.88 },
    { x: 0.66, y: 0.88 },
  ],
  8: [
    { x: 0.18, y: 0.18 },
    { x: 0.5, y: 0.18 },
    { x: 0.82, y: 0.18 },
    { x: 0.25, y: 0.5 },
    { x: 0.75, y: 0.5 },
    { x: 0.18, y: 0.82 },
    { x: 0.5, y: 0.82 },
    { x: 0.82, y: 0.82 },
  ],
}

function createPrng(seedInput: number): () => number {
  let state = (seedInput >>> 0) || 1
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
}

function shuffleWithPrng<T>(items: readonly T[], rand: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

function slugifyTopic(topic: string): string {
  return topic
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
}

export interface ProceduralLevelInput {
  topic: string
  difficulty: number
  seed: number
}

/**
 * Genera un LevelSpec válido y determinístico sin costo de LLM.
 * Sirve tanto como modo procedural directo como fallback de Amazon Bedrock.
 */
export function generateProceduralLevel(
  input: ProceduralLevelInput,
  catalog: readonly Service[],
): LevelSpec {
  const difficulty = Math.max(1, Math.min(10, Math.round(input.difficulty)))
  const seed = Math.abs(Math.round(input.seed)) || 1
  const rand = createPrng(seed + difficulty * 97)

  const matched =
    TOPIC_TEMPLATES.find((t) => t.topic.toLowerCase() === input.topic.toLowerCase()) ??
    TOPIC_TEMPLATES[seed % TOPIC_TEMPLATES.length]!

  const knownIds = new Set(catalog.map((s) => s.id))
  const validSlotsPool = matched.slots.filter((s) => knownIds.has(s.serviceId))

  // Escala cantidad de slots (4..8) y señuelos (3..6) según dificultad
  const targetSlotCount = Math.min(
    validSlotsPool.length,
    Math.max(4, Math.min(8, 3 + Math.ceil(difficulty / 2))),
  )
  const targetDecoyCount = Math.max(3, Math.min(6, 2 + Math.ceil(difficulty / 3)))

  // Mantener los primeros slots clave y barajar ligeramente el resto según la semilla
  const coreSlots = validSlotsPool.slice(0, 2)
  const restSlots = shuffleWithPrng(validSlotsPool.slice(2), rand)
  const chosenSlots = [...coreSlots, ...restSlots].slice(0, targetSlotCount)

  const layout = COORDINATE_LAYOUTS[chosenSlots.length] ?? COORDINATE_LAYOUTS[5]!
  const slots = chosenSlots.map((slot, idx) => {
    const pos = layout[idx] ?? { x: 0.5, y: 0.5 }
    return {
      id: `s${idx + 1}`,
      role: slot.role,
      x: pos.x,
      y: pos.y,
    }
  })

  const edges = slots.slice(0, -1).map((s, idx) => ({
    from: s.id,
    to: slots[idx + 1]!.id,
    label: idx % 2 === 0 ? 'conecta' : 'fluye',
  }))
  if (slots.length >= 5) {
    edges.push({ from: slots[0]!.id, to: slots[2]!.id, label: 'coordina' })
  }

  const usedServiceIds = new Set(chosenSlots.map((s) => s.serviceId))
  const candidateDecoys = shuffleWithPrng(
    [
      ...matched.decoys.filter((id) => knownIds.has(id) && !usedServiceIds.has(id)),
      ...catalog.map((s) => s.id).filter((id) => !usedServiceIds.has(id)),
    ],
    rand,
  )
  const uniqueDecoys: string[] = []
  for (const id of candidateDecoys) {
    if (!uniqueDecoys.includes(id)) {
      uniqueDecoys.push(id)
    }
    if (uniqueDecoys.length >= targetDecoyCount) break
  }

  const cards: Array<{ cardId: string; serviceId: string }> = []
  const answer: Record<string, string> = {}

  chosenSlots.forEach((slot, idx) => {
    const cardId = `c-${slot.serviceId}`
    cards.push({ cardId, serviceId: slot.serviceId })
    answer[`s${idx + 1}`] = cardId
  })

  for (const decoyId of uniqueDecoys) {
    cards.push({ cardId: `c-${decoyId}`, serviceId: decoyId })
  }

  const shuffledCards = shuffleWithPrng(cards, rand)
  const hints = chosenSlots.map((slot, idx) => ({
    id: `h-gen-${seed}-${idx + 1}`,
    serviceId: slot.serviceId,
    text: slot.hint.slice(0, 140),
  }))

  const topicSlug = slugifyTopic(matched.topic)
  const levelId = `gen-${topicSlug}-d${difficulty}-${seed}`
  const parTimeSec = 75 + chosenSlots.length * 10
  const soundtrack = composeProceduralSoundtrack(matched.topic, seed)

  return LevelSpecSchema.parse({
    id: levelId,
    order: 99,
    topic: matched.topic,
    title: `${matched.titlePrefix} #${seed % 100}`,
    story: matched.story,
    difficulty,
    parTimeSec,
    slots,
    edges,
    cards: shuffledCards,
    answer,
    hints,
    soundtrack,
    aiMeta: {
      source: 'procedural',
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      generatedAt: new Date().toISOString(),
    },
  })
}

export function composeProceduralSoundtrack(topic: string, seed: number): LevelSoundtrack {
  const scales: ReadonlyArray<readonly number[]> = [
    [261.63, 311.13, 349.23, 392.0, 466.16, 523.25], // menor pentatónica
    [293.66, 329.63, 392.0, 440.0, 493.88, 587.33], // dórica arcade
    [246.94, 293.66, 369.99, 440.0, 493.88, 587.33], // espacial si-menor
    [329.63, 392.0, 440.0, 493.88, 659.25, 783.99], // mi menor chiptune
  ]
  const waveforms: ReadonlyArray<'square' | 'triangle' | 'sawtooth'> = ['square', 'triangle', 'sawtooth']
  const hash = Array.from(topic).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, seed >>> 0)
  const scale = scales[hash % scales.length]!
  const waveform = waveforms[(hash >>> 3) % waveforms.length]!
  const bpm = 112 + ((hash >>> 5) % 48)

  const notes: number[] = []
  let cur = hash
  for (let i = 0; i < 12; i++) {
    cur = (cur * 1664525 + 1013904223) >>> 0
    notes.push(scale[cur % scale.length]!)
  }

  return {
    name: `Pulso ${topic.split(' ')[0]} #${seed % 100}`,
    bpm,
    waveform,
    notes,
  }
}
