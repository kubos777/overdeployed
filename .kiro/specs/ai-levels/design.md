# Design — ai-levels

## Resumen
Generación confiable de niveles dinámicos para el modo **"Reto Generado"** usando **Amazon Bedrock (Converse API)** cuando `BEDROCK_MODEL_ID` está configurado, con caché compartida en DynamoDB, límite de uso por usuario y **fallback determinístico silencioso** mediante `shared/procedural-level.ts`.

---

## 1. Flujo en `amplify/functions/generate-level/handler.ts`
1. **Validación de entrada:** `zod` valida `{ topic, difficulty: 1..10, seed: int }`. Se extrae `userId = event.identity.sub`.
2. **Caché (`GeneratedLevel`):** se calcula `cacheKey = ${topicSlug}#d${difficulty}#s${seed}`. Si existe en DynamoDB, se devuelve `publicSpec` de inmediato sin invocar Bedrock ni consumir cuota.
3. **Rate limit (`RateLimit`):** contador por `pk = ${userId}#${YYYYMMDDHH}` con TTL de 2 horas y máximo `5` generaciones por usuario por hora.
4. **Invocación a Amazon Bedrock (Converse API):**
   - Solo si `process.env.BEDROCK_MODEL_ID` está definido (nunca hardcodeado) y no se excedió el rate limit.
   - Usa `BedrockRuntimeClient` + `ConverseCommand` con `maxTokens: 2000`, `temperature: 0.35`, enviando un esqueleto JSON exacto (incluyendo `soundtrack` chiptune 8-bit) y los `serviceId` válidos de `content/services.json`.
   - Normaliza campos defensivamente y valida con `LevelSpecSchema.safeParse(...)` y catálogo conocido; si falla, reintenta hasta `2` veces incluyendo los errores exactos de `zod`.
   - Acumula `inputTokens`, `outputTokens` y `totalTokens` en `aiMeta` y registra evento estructurado `bedrock_generate_level` en CloudWatch Logs.
5. **Melodía 8-bit y telemetría (`soundtrack`, `aiMeta`):**
   - Tanto Bedrock como `composeProceduralSoundtrack` generan un arreglo de notas chiptune (`bpm`, `waveform`, `notes`) reproducible en `src/game/audio.ts` y previsualizable en `MissionBriefingModal` / `LevelMap`.
   - El origen (`bedrock` | `cache` | `procedural`) y consumo de tokens se muestran en la UI (`Hud`, `MissionBriefingModal`, `LevelMap`) y en CloudWatch (`AWS/Bedrock` + logs de Lambda).
6. **Almacenamiento seguro:**
   - Guarda `{ levelId, spec }` completo (con `answer`) en `LevelAnswers` (IAM-only).
   - Guarda `toPublicLevel(spec)` en `GeneratedLevel` (`publicSpec`, sin `answer`); en lecturas desde caché reescribe `aiMeta.source = 'cache'` con `0` tokens consumidos.

---

## 2. IAM de mínimo privilegio
- En `amplify/backend.ts`, si `BEDROCK_MODEL_ID` está definido, se adjunta una política `iam:PolicyStatement` únicamente con `bedrock:InvokeModel` sobre `arn:aws:bedrock:*::foundation-model/${BEDROCK_MODEL_ID}` (sin comodines globales de servicio).
