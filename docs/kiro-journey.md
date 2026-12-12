# Kiro Journey — AWS Architect Quest

Cómo se estructuró y desarrolló **AWS Architect Quest** siguiendo desarrollo guiado por especificaciones (*Spec-Driven Development*).

---

## 1. Steering (`.kiro/steering/`)
Desde el inicio del proyecto se definieron tres documentos siempre activos para mantener consistencia en arquitectura, tono y reglas de seguridad:
- `product.md`: visión del juego, loop Overcooked-style, los 10 niveles basados en el temario de CódigoFacilito, sistema de 1–3 estrellas y tono en español de México.
- `tech.md`: stack fijo (Vite + React 18 + Phaser 3 + TypeScript `strict` + Amplify Gen 2 + Bedrock Converse API), reglas de oro (`answer` nunca viaja al cliente, validación `zod` en `shared/`, IAM de mínimo privilegio).
- `structure.md`: mapa de carpetas (`shared/`, `content/`, `amplify/`, `src/game/`, `src/ui/`).

## 2. Specs por fases (`.kiro/specs/`)
Cada bloque se diseñó antes de implementarse (`requirements.md` → `design.md` → implementación y verificación):
1. **`level-engine`**: esquema `LevelSpecSchema` con invariantes cruzadas en `shared/level-spec.ts`, scoring puro en `shared/scoring.ts`, catálogo de 34 servicios y `scripts/validate-levels.ts` + `scripts/export-public-levels.ts`.
2. **`game-core`**: puente tipado `TypedEventEmitter` en `src/game/events.ts`, texturas pixel-art procedurales en `src/game/textures.ts`, sintetizador Web Audio en `src/game/audio.ts` y escena interactiva en `src/game/scenes/LevelScene.ts`.
3. **`grimorio-hints`**: entidad temporal `HintOrbManager` (6 s, parpadeo 2 s) + `GrimorioPanel.tsx` acumulativo entre niveles.
4. **`backend`**: Amplify Gen 2 (`amplify/auth`, `amplify/data`, `amplify/functions/submit-deploy`) + stacks CDK `SecureInfra` y `Observability` unificados en `amplify/backend.ts`.
5. **`ai-levels`**: Lambda `generate-level` con Amazon Bedrock Converse API, reintentos con feedback de `zod`, caché en DynamoDB, rate limit de 5 req/h y fallback determinístico en `shared/procedural-level.ts`.
6. **`polish-demo`**: tutorial interactivo inicial, animación de estrellas, documentación y prueba de humo end-to-end.

## 3. Skill personalizada (`.kiro/skills/aws-level-author/`)
Se creó la skill `aws-level-author` para redactar los 10 niveles con roles funcionales (sin spoilers), señuelos plausibles y pistas ≤ 140 caracteres verificadas automáticamente con `npm run validate:levels`.
