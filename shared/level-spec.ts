import { z } from "zod";

export const CATEGORIES = [
  "gestion", "seguridad", "costos", "integracion", "ia", "computo",
  "almacenamiento", "base-de-datos", "redes", "frontend", "operaciones",
] as const;

export const ServiceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  category: z.enum(CATEGORIES),
  oneLiner: z.string().min(10).max(140),
});
export type Service = z.infer<typeof ServiceSchema>;

const id = z.string().regex(/^[a-z0-9-]+$/);

export const SlotSchema = z.object({
  id,
  role: z.string().min(3).max(60), // lo que el slot "hace" en la arquitectura
  x: z.number().min(0).max(1), // coordenadas normalizadas del tablero
  y: z.number().min(0).max(1),
});

export const EdgeSchema = z.object({
  from: id,
  to: id,
  label: z.string().max(30).optional(),
});

export const CardSchema = z.object({ cardId: id, serviceId: id });
export const HintSchema = z.object({ id, serviceId: id, text: z.string().min(10).max(140) });

export const LevelSoundtrackSchema = z.object({
  name: z.string().min(2).max(48),
  bpm: z.number().int().min(90).max(190),
  waveform: z.enum(["square", "triangle", "sawtooth"]),
  notes: z.array(z.number().min(130).max(1600)).min(8).max(16),
});
export type LevelSoundtrack = z.infer<typeof LevelSoundtrackSchema>;

export const AiGenerationMetaSchema = z.object({
  source: z.enum(["bedrock", "cache", "procedural"]),
  modelId: z.string().max(120).optional(),
  inputTokens: z.number().int().min(0),
  outputTokens: z.number().int().min(0),
  totalTokens: z.number().int().min(0),
  generatedAt: z.string().max(64),
});
export type AiGenerationMeta = z.infer<typeof AiGenerationMetaSchema>;

export const LevelBaseObjectSchema = z.object({
  id,
  order: z.number().int().min(1),
  topic: z.string().min(3),
  title: z.string().min(3).max(60),
  story: z.string().min(10).max(220),
  difficulty: z.number().int().min(1).max(10),
  parTimeSec: z.number().int().min(30).max(900),
  slots: z.array(SlotSchema).min(3).max(12),
  edges: z.array(EdgeSchema),
  cards: z.array(CardSchema).min(4).max(24),
  answer: z.record(z.string(), z.string()), // slotId -> cardId (SOLO servidor)
  hints: z.array(HintSchema).min(1),
  soundtrack: LevelSoundtrackSchema.optional(),
  aiMeta: AiGenerationMetaSchema.optional(),
})

export const LevelPublicSchema = LevelBaseObjectSchema.omit({ answer: true })

export const LevelSpecSchema = LevelBaseObjectSchema
  .superRefine((lvl, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const slotIds = lvl.slots.map((s) => s.id);
    const cardIds = lvl.cards.map((c) => c.cardId);
    if (new Set(slotIds).size !== slotIds.length) fail("slots con id repetido");
    if (new Set(cardIds).size !== cardIds.length) fail("tarjetas con cardId repetido");

    const answered = Object.keys(lvl.answer);
    if (answered.length !== slotIds.length || !slotIds.every((s) => answered.includes(s)))
      fail("answer debe cubrir exactamente todos los slots");

    const answerCards = Object.values(lvl.answer);
    if (new Set(answerCards).size !== answerCards.length) fail("una tarjeta se usa en dos slots");
    for (const c of answerCards) if (!cardIds.includes(c)) fail(`answer referencia tarjeta inexistente: ${c}`);

    const answerServices = answerCards
      .map((c) => lvl.cards.find((x) => x.cardId === c)?.serviceId)
      .filter(Boolean);
    if (new Set(answerServices).size !== answerServices.length) fail("dos slots con el mismo servicio");

    const decoys = lvl.cards.length - answerCards.length;
    if (decoys < 2) fail("se requieren al menos 2 tarjetas señuelo");

    for (const e of lvl.edges)
      if (!slotIds.includes(e.from) || !slotIds.includes(e.to)) fail(`arista con slot inexistente: ${e.from}->${e.to}`);

    const cardServices = lvl.cards.map((c) => c.serviceId);
    for (const h of lvl.hints)
      if (!cardServices.includes(h.serviceId)) fail(`pista sobre servicio sin tarjeta: ${h.serviceId}`);
  });

export type LevelSpec = z.infer<typeof LevelSpecSchema>;
export type LevelPublic = Omit<LevelSpec, "answer">;

/** El cliente solo debe recibir esto: nunca la respuesta. */
export function toPublicLevel(spec: LevelSpec): LevelPublic {
  const { answer: _answer, ...rest } = spec;
  return rest;
}

export interface DeployCheck {
  correct: number;
  total: number;
  wrongSlotIds: string[];
}

/** placements: slotId -> cardId. Los slots vacíos cuentan como incorrectos. No revela la respuesta. */
export function checkPlacements(spec: LevelSpec, placements: Record<string, string>): DeployCheck {
  const wrongSlotIds = spec.slots.filter((s) => placements[s.id] !== spec.answer[s.id]).map((s) => s.id);
  return { correct: spec.slots.length - wrongSlotIds.length, total: spec.slots.length, wrongSlotIds };
}
