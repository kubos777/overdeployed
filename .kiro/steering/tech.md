---
inclusion: always
---
# Stack y reglas técnicas

## Stack (fijo, no proponer alternativas)
- **Cliente:** Vite + React 18 + TypeScript (`strict`) + Phaser 3 (`1440×820`, `Phaser.Scale.FIT`). React maneja UI (AuthGate, SpaceBackdropCanvas, StartScreen, CharacterEditor, LevelMap, CoopLobbyModal, MissionBriefingModal, Hud, TouchControls, Leaderboard, GrimorioPanel, VictoryFinaleModal). Phaser maneja el mundo 2D, laberintos, entidades y audio chiptune procedural. Comunicación React↔Phaser exclusivamente con `gameEvents` (`TypedEventEmitter`).
- **Backend:** AWS Amplify Gen 2 (carpeta `amplify/`, backend unificado en TypeScript + stacks CDK `SecureInfra` y `Observability`).
  - Auth: Amazon Cognito (email + contraseña + plantilla HTML retro 8-bit en `amplify/auth/verification-email.ts`).
  - Data & Realtime: AWS AppSync (GraphQL + suscripciones WebSocket `publishRoomEvent` / `onRoomEvent` sobre `NONE_DS` para Co-op) + DynamoDB (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`) + tablas CDK solo IAM (`LevelAnswers`, `RateLimit`).
  - Functions: AWS Lambda (Node.js, TypeScript) con `defineFunction` (`submit-deploy`, `generate-level`).
- **IA:** Amazon Bedrock con la **Converse API**. El modelo se lee de la variable de entorno `BEDROCK_MODEL_ID` (nunca hardcodeado), con telemetría de tokens, caché en DynamoDB, límite de 5 req/h/usuario y fallback procedural determinístico `$0`.
- **Hosting/CI-CD:** Amplify Hosting (CloudFront + S3) conectado a GitHub (rama `main`).
- **Observabilidad:** logs en CloudWatch, alarma `AWSArchitectQuestLambdaErrors` (`Errors >= 5` en 5 min) en CDK, y alerta en AWS Budgets.

## Reglas obligatorias
1. TypeScript `strict`. Sin `any` salvo justificación en comentario.
2. **Las respuestas correctas de los niveles NUNCA viajan al cliente.** El cliente recibe `LevelPublic` (`src/data/generated-public-levels.ts`); la validación ocurre en la Lambda `submit-deploy`.
3. Todo input externo y toda salida de un LLM se valida con **zod** (`shared/level-spec.ts`).
4. Código compartido (tipos, esquemas, puntaje, reglas de peligros, protocolo Co-op, generador procedural) vive en `shared/` y se importa tanto desde `src/` como desde `amplify/functions/`.
5. IAM de mínimo privilegio: `generate-level` solo puede `bedrock:InvokeModel`/`Converse` sobre el modelo configurado en `BEDROCK_MODEL_ID`, `PutItem` en `LevelAnswers` y `UpdateItem` en `RateLimit`; `submit-deploy` solo puede `GetItem` en `LevelAnswers`.
6. Sin secretos en el repo ni en el cliente. Configuración por variables de entorno o parámetros de Amplify.
7. Límite de uso por usuario en llamadas a Bedrock (5 por hora en `RateLimit` con TTL de 2 h).
8. Rendimiento: 60 fps estables, assets totales `< 5 MB` (actualmente `dist/ = 3.5 MB`), compatible con escritorio y móvil táctil, nada de assets sin licencia clara.
9. Pruebas con Vitest para `shared/`, `src/data/`, `src/game/` y `amplify/auth/` (**54 pruebas en 9 archivos**). `npm run typecheck`, `npm run typecheck:amplify`, `npm run validate:levels` y `npm test` deben pasar limpios antes de cada commit.
10. Identificadores y código en inglés; textos de interfaz y documentación en español (México).

## Cómo trabajar
- Una spec a la vez; no avanzar de fase sin aprobación explícita.
- Tareas pequeñas, commits pequeños con mensaje claro.
- Si algo del plan no cabe en el tiempo, proponer qué recortar en vez de hacerlo a medias.
