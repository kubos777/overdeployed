# Design — coop-multiplayer

## 1. Arquitectura Realtime sobre el stack actual (AWS AppSync)

No se requiere EC2 ni Socket.IO. El modo cooperativo se apoya 100% en **AWS Amplify Gen 2**:

1. **Canal efímero de baja latencia (`NONE_DS` en AppSync):**
   - Mutación `publishRoomEvent(roomCode, senderId, kind, payloadJson, sentAt)` respaldada por AppSync JS Resolver (`amplify/data/resolvers/publish-room-event.js`).
   - Suscripción `onRoomEvent(roomCode)` vinculada con `.for(a.ref('publishRoomEvent'))` y filtrada en servidor con `extensions.setSubscriptionFilter(...)` (`amplify/data/resolvers/on-room-event.js`).
   - Autorizada exclusivamente para usuarios autenticados de Cognito (`ctx.identity.sub`), sin escrituras en DynamoDB para eventos de movimiento o pings.
2. **Estado durable de sala (`CoopRoom` en DynamoDB):**
   - Clave primaria `code` (5 caracteres). Almacena `hostUserId`, `levelId`, `status` (`LOBBY | PLAYING | COMPLETED`), `membersJson`, `placementsJson`, `hintsJson`, `startedAt` y `updatedAt`.
   - Permite reconexión, sincronización inicial al entrar y validación server-side de membresía dentro de `submit-deploy`.

## 2. Protocolo compartido (`shared/coop-protocol.ts`)

Validado con `zod` tanto en el cliente como en utilidades compartidas:
- `MOVE` (cada 100 ms si hay movimiento o cambio de tarjeta en mano)
- `CARD_PICK`, `CARD_DROP`, `CARD_PLACE`, `CARD_UNPLACE`
- `HINT_SHARED` (difunde `hintId`, `serviceId`, `text`, `foundBy`)
- `PING` (`COOP_PINGS[0..3]` en coordenadas `(x, y)`)
- `DEPLOY_START`, `DEPLOY_RESULT`
- `ROOM_SYNC` (`levelId`, `status`, `startedAt`)
- `CLOCK_SYNC` (`elapsedSec`, `remainingSec`, `hurryUp`, `antiActive`) y `TIME_SYNC_EXPIRED` (`levelId`)

### Sincronización autoritativa de reloj (`computeRoomClockFromStart`)
- Al unirse tarde a una sala en estado `PLAYING`, el cliente calcula `realElapsedSec` desde `CoopRoom.startedAt` aplicando el cambio a `1.5×` tras `HURRY UP` y salta el briefing si ya pasaron `≥ 4 s`.
- En modo Co-op el reloj nunca se congela por modales locales; el anfitrión emite `CLOCK_SYNC` cada `4 s` y al incorporarse un piloto nuevo, sincronizando `HURRY UP`, `Anti-Piloto` y expiración (`TIME_SYNC_EXPIRED`).

## 3. Contrato React ↔ Phaser Co-op (`src/game/events.ts`)

- `COOP_LOCAL_EVENT`: Phaser → React (publicar evento al WebSocket AppSync / `BroadcastChannel`).
- `COOP_REMOTE_EVENT`: React → Phaser (aplicar movimiento interpolado con `lerp`, bloqueos de tarjetas, slots o burbujas remotas).
- `COOP_MEMBERS_UPDATED`: React → Phaser / HUD (actualizar lista de hasta 4 pilotos activos).

## 4. Validación grupal en `submit-deploy`

- `submitDeploy` recibe argumento opcional `roomCode`.
- Cuando `roomCode` está presente, `submit-deploy` lee `CoopRoom` desde `COOP_ROOM_TABLE` (permiso IAM `grantReadData`), comprueba que `ctx.identity.sub` pertenezca a `membersJson`, valida el desbloqueo respecto a `hostUserId` y registra estrellas/puntajes para cada miembro en `LevelProgress` y `LeaderboardEntry`.
- `answer` nunca sale de Lambda ni llega al cliente o a `CoopRoom`.
