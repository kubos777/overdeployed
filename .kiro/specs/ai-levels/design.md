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
   - Usa `BedrockRuntimeClient` + `ConverseCommand` con `maxTokens: 1800`, `temperature: 0.4`, pasando los `serviceId` válidos de `content/services.json` y el esquema esperado.
   - Valida la respuesta JSON con `LevelSpecSchema.safeParse(...)` y verifica que todos los `serviceId` existan en el catálogo.
   - Si falla el parseo o validación, reintenta hasta `2` veces incluyendo los errores exactos de `zod` en el mensaje al modelo.
5. **Fallback silencioso:** si `BEDROCK_MODEL_ID` está vacío, se alcanzó el límite de 5/h, hubo timeout o Bedrock falló tras reintentos, genera el nivel con `generateProceduralLevel({ topic, difficulty, seed }, services)` en `shared/procedural-level.ts`. El jugador nunca ve un error.
6. **Almacenamiento seguro:**
   - Guarda `{ levelId, spec }` completo (con `answer`) en `LevelAnswers` (IAM-only).
   - Guarda `toPublicLevel(spec)` en `GeneratedLevel` (`publicSpec`, sin `answer`).
   - Devuelve `JSON.stringify(toPublicLevel(spec))` al cliente.

---

## 2. IAM de mínimo privilegio
- En `amplify/backend.ts`, si `BEDROCK_MODEL_ID` está definido, se adjunta una política `iam:PolicyStatement` únicamente con `bedrock:InvokeModel` sobre `arn:aws:bedrock:*::foundation-model/${BEDROCK_MODEL_ID}` (sin comodines globales de servicio).
