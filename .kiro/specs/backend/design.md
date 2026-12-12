# Design — backend

## Resumen
Backend serverless unificado en **AWS Amplify Gen 2** (`amplify/`) con Cognito, AppSync (GraphQL + DynamoDB), dos Lambdas (`submit-deploy`, `generate-level`) y recursos CDK nativos dentro de `amplify/backend.ts` para tablas IAM-only (`LevelAnswers`, `RateLimit`) y observabilidad (`LambdaErrorsAlarm`), eliminando la necesidad de un despliegue SAM separado.

---

## 1. Modelos de datos (`amplify/data/resource.ts`)

| Modelo | Clave / Índice | Autorización | Propósito |
|---|---|---|---|
| `PlayerProfile` | `id` (auto) / `userId` | `allow.ownerDefinedIn('userId').identityClaim('sub')` | Nickname, color, skin, `hintsUnlocked[]` |
| `LevelProgress` | `identifier(['userId', 'levelId'])` | `allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])` | `bestStars`, `bestScore`, `attempts` (escritura solo desde `submit-deploy`) |
| `LeaderboardEntry` | `identifier(['levelId', 'userId'])` + GSI `listLeaderboardByScore` (`levelId`, sort `score`) | `allow.authenticated().to(['read'])` | Rankings por nivel y `levelId = "global"` (escritura solo desde `submit-deploy`) |
| `GeneratedLevel` | `identifier(['cacheKey'])` | `allow.authenticated().to(['read'])` | Caché de niveles generados (`LevelPublic`, **sin `answer`**) |
| `CoopRoom` | `identifier(['code'])` | `allow.authenticated()` | Estado durable de sala Co-op (anfitrión, hasta 4 miembros, nivel, colocaciones, pistas compartidas) |

### Custom types, mutaciones y suscripciones AppSync
- `DeployResult`: `{ stars: integer, score: integer, correct: integer, total: integer, wrongSlotIds: string[], isNewBest: boolean }`
- `RoomEvent`: `{ roomCode: string, senderId: string, kind: string, payloadJson: string, sentAt: string }`
- `submitDeploy(levelId: string, placementsJson: string, elapsedSec: integer, failedDeploys: integer, roomCode?: string): DeployResult` → `allow.authenticated()`, handler `submit-deploy` (con `coopRoomTable.grantReadData(submitFn)` para validar y premiar salas Co-op).
- `generateLevel(topic: string, difficulty: integer, seed: integer): string` (JSON de `LevelPublic`) → `allow.authenticated()`, handler `generate-level`.
- `publishRoomEvent(roomCode, senderId, kind, payloadJson, sentAt): RoomEvent` → `APPSYNC_JS 1.0.0` sobre `NONE_DS` (`amplify/data/resolvers/publish-room-event.js`), `allow.authenticated()`.
- `onRoomEvent(roomCode: string): RoomEvent` → suscripción `.for(a.ref('publishRoomEvent'))` con `extensions.setSubscriptionFilter(...)` en `amplify/data/resolvers/on-room-event.js`, `allow.authenticated()`.

---

## 2. Seguridad e invariants
- **Respuestas nunca al cliente:**
  - Los 10 niveles fijos (`content/levels/level-01.json` … `level-10.json`) se empaquetan **únicamente** en el bundle de la Lambda `submit-deploy`. El cliente recibe `PUBLIC_LEVELS` generados con `toPublicLevel()`.
  - Las respuestas de niveles generados dinámicamente viven exclusivamente en la tabla CDK `LevelAnswers` (PK `levelId`), sin resolver AppSync y con acceso IAM restringido a `submit-deploy` (`GetItem`) y `generate-level` (`PutItem` / `GetItem`).
- **Desbloqueo server-side:** `submit-deploy` verifica que niveles estáticos con `order > 1` tengan al menos `1★` en el nivel anterior (`LevelProgress`) antes de aceptar el envío.
- **Anti-tampering de scores:** ningún cliente puede escribir directamente `LevelProgress` ni `LeaderboardEntry`.

---

## 3. Grafo de stacks en `amplify/backend.ts`
Dependencias estrictamente acíclicas (`Observability → data → SecureInfra`):
1. `SecureInfra` (CDK nested stack): tablas `LevelAnswers` y `RateLimit` (`PAY_PER_REQUEST`, `RemovalPolicy.DESTROY`).
2. `data` (AppSync + DynamoDB Amplify + Lambdas): lee nombres/ARNs de `SecureInfra` mediante variables de entorno y grants mínimos de IAM (`grantReadData` / `grantReadWriteData`).
3. `Observability` (CDK nested stack): `cloudwatch.Alarm` (`LambdaErrorsAlarm`) sobre la suma de errores de `submitDeploy` y `generateLevel` (`>= 5` en 5 min).
