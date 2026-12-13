# Design — game-core

## 1. Diagrama de escenas Phaser

```
BootScene
  │  preload(): loadServiceCatalog()
  │  create():  LevelSpecSchema.parse(level01)
  │             → toPublicLevel(spec)
  │             → registry.set('levelPublic', mockLevel01)
  │             → scene.start('LevelScene')
  ▼
LevelScene
  │  create():  registry.get('levelPublic')
  │             → dibuja diagrama (slots, aristas)
  │             → dispersa tarjetas en márgenes
  │             → crea jugador y estación DEPLOY
  │  update():  movimiento WASD/flechas
  │             pickup [E] / drop [Q]
  │             place (hold [E] 0.6 s cerca de slot)
  │             deploy (hold [E] 1.0 s cerca de DEPLOY)
  │             emite LEVEL_TIMER_TICK cada segundo
```

**Transiciones:**
- `BootScene → LevelScene`: llamada a `this.scene.start('LevelScene')` al final de `create()`.
- `LOAD_LEVEL` (React → Phaser): `LevelScene.create()` registra un listener que almacena el nuevo `LevelPublic` en el registry y llama a `this.scene.restart()`. El listener se elimina en `shutdown()` para evitar duplicados al reiniciar. Este canal está activo desde el primer hito jugable.

---

## 2. Contrato de eventos React↔Phaser

El módulo `src/game/events.ts` exporta el mapa de tipos `GameEventMap`, la clase `TypedEventEmitter` y el singleton `gameEvents`.

### Eventos React → Phaser

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `LOAD_LEVEL` | `LevelPublic` | Carga y empieza un nuevo nivel |
| `PLAYER_COLOR_CHANGED` | `{ color: string }` | El jugador cambió su color desde el editor |

### Eventos Phaser → React

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `DEPLOY_REQUEST` | `{ placements: Record<string, string> }` | El jugador activó la estación DEPLOY |
| `DEPLOY_RESULT` | `DeployResultPayload` | Resultado de validación del servidor |
| `LEVEL_TIMER_TICK` | `{ elapsed: number; remaining: number; limit: number; hurryUp?: boolean; antiActive?: boolean }` | Tick de timer |
| `SLOTS_UPDATED` | `{ filled: number; total: number }` | Se colocó o removió una tarjeta |
| `HINT_COLLECTED` | `{ hintId: string }` | El jugador recogió un orbe de pista |
| `HURRY_UP_TRIGGERED` | `{ levelId: string; speedMultiplier: number }` | Alerta a `90 s` + aceleración `1.5×` |
| `ANTI_CHARACTER_SPAWNED` | `{ levelId: string; skin: string }` | Aparición del Anti-Piloto al minuto final |
| `PLAYER_CAUGHT` | `{ levelId: string; caughtBy: 'anti-character' \| 'spirit'; elapsedSec: number }` | Captura por Anti-Piloto o espíritu (obliga reinicio) |

### Reglas de peligro y entidad Anti-Piloto (`shared/hazard-rules.ts`, `src/game/entities/AntiCharacter.ts`)
- Umbrales puros validados por test unitario (`shared/hazard-rules.test.ts`): `HURRY_UP_ELAPSED_SEC = 90`, `HURRY_UP_SPEED_MULTIPLIER = 1.5`, `ANTI_CHAR_REMAINING_SEC = 60`.
- `AntiCharacterManager`: clona el sprite `char-{skin}-0/1` en tono oscuro carmesí/violeta y genera espíritus translúcidos (`alpha` `0.34..0.58`) con ciclo pausado acecho/avance; si alcanzan al jugador emiten `PLAYER_CAUGHT`.

### Eventos React ↔ Phaser Co-op (`coop-multiplayer`)

| Evento | Payload | Dirección |
|--------|---------|-----------|
| `COOP_LOCAL_EVENT` | `{ event: CoopEvent }` | Phaser → React |
| `COOP_REMOTE_EVENT` | `{ senderId: string; event: CoopEvent }` | React → Phaser |
| `COOP_MEMBERS_UPDATED` | `{ members: CoopMember[]; localUserId: string }` | React → Phaser |

```typescript
export interface DeployResultPayload {
  stars: number
  score: number
  wrongSlotIds: string[]
  correct: number
  total: number
  isNewBest?: boolean
}
```

---

## 3. Cómo se pintan slots, tarjetas y aristas sin solapamientos

- **Canvas y nitidez (`src/game/config.ts`):** `1440×820` con `pixelArt: false, antialias: true, roundPixels: true`. Texturas pixel-art (`textures.ts` y sprites `char-{cody,kiro,gopher,ferris}-{0,1}`) usan `FilterMode.NEAREST` selectivo; los SVGs de AWS (64×64) y textos `Space Grotesk` (`resolution: 2`) se renderizan nítidos.
- **Motor determinístico anti-solapamiento (`src/game/layout-engine.ts`):**
  - `WORLD = { width: 1440, height: 820 }`
  - `LEFT_BAY = { x: 18, y: 74, w: 236, h: 668 }`, `RIGHT_BAY = { x: 1186, y: 74, w: 236, h: 668 }`
  - `DIAGRAM = { x: 274, y: 88, w: 892, h: 556 }`, `PAD_POS = { x: 720, y: 726 }`
  - Separación iterativa AABB de sockets (`SOCKET_SIZE = { w: 74, h: 60 }`), colocación adaptativa de `roleRect` (arriba o abajo del socket según colisiones), rutas PCB ortogonales desde los bordes del socket y ubicación libre de etiquetas de aristas sin encimarse con ningún elemento.
- **Sockets hardware AWS:** Chasis biselado con 4 escuadras, bahía interior hundida, badge `N-01`..`N-11`, LED de estado, marca `+` vacía o ficha AWS centrada al ocuparse.
- **Tarjetas en almacén:** Una columna ancha por bahía (`cardW = 208`), asegurando 0 solapamientos y legibilidad total incluso con 19 tarjetas en el nivel 10.

---

## 4. Mecánica de pickup/place (Overcooked-style)

El jugador lleva **como máximo 1 tarjeta** a la vez.

| Acción | Tecla | Condición | Efecto |
|--------|-------|-----------|--------|
| **Pick up** | `[E]` (press) | Sin tarjeta, dentro de 48 px de una tarjeta libre | La tarjeta sigue al jugador |
| **Place** | `[E]` (hold ≥ 0.6 s) | Con tarjeta, dentro de 48 px de un slot | Anillo de progreso; al completar: tarjeta colocada en slot |
| **Drop** | `[Q]` (press) | Con tarjeta | La tarjeta cae al suelo junto al jugador |

**Colisión de slots:** si un slot ya contiene una tarjeta cuando se coloca una nueva, la tarjeta anterior regresa al suelo junto al slot (posición `px ± 50`, `py + 20`).

**Progreso de colocación:** `placeProgress` avanza con `delta/1000` (segundos). Se reinicia a 0 si `[E]` se suelta o el jugador se aleja del slot (> 48 px).

---

## 5. HUD en React

Archivo: `src/ui/Hud.tsx`

El HUD se superpone al canvas de Phaser con `position: absolute` y `pointer-events: none` (excepto botones interactivos).

Elementos:
- **⏱ Timer**: cuenta ascendente en formato `MM:SS`. Se actualiza con `LEVEL_TIMER_TICK`.
- **Slots**: contador `n/total`. Se actualiza con `SLOTS_UPDATED`.
- **📖 [G]**: botón Grimorio (placeholder en este hito).
- **✖ Salir**: botón salir al mapa (placeholder en este hito).

Comunicación: `useEffect` que registra `gameEvents.on(...)` y limpia con `gameEvents.off(...)` al desmontar.

---

## 6. Plan de implementación del hito jugable

Los archivos se crean/modifican en este orden:

1. **`src/game/events.ts`** — mapa completo de eventos tipados, `TypedEventEmitter`, singleton `gameEvents`.
2. **`src/game/config.ts`** — `GAME_CONFIG` con dimensiones 960×640, `Phaser.AUTO`, física arcade sin gravedad, escenas `[BootScene, LevelScene]`.
3. **`src/data/mock-level.ts`** — importa `level-01.json`, parsea con `LevelSpecSchema`, aplica `toPublicLevel`, exporta `mockLevel01`.
4. **`src/game/scenes/BootScene.ts`** — llama `loadServiceCatalog()`, almacena `mockLevel01` en el registry, arranca `LevelScene`.
5. **`src/game/scenes/LevelScene.ts`** — escena principal: dibuja diagrama, dispersa tarjetas, crea jugador y DEPLOY, implementa loop de update.
6. **`src/ui/Hud.tsx`** — HUD en React con timer y contador de slots.
7. **`src/App.tsx`** — monta el `Phaser.Game` en un `<div>` y superpone `<Hud />`.
8. **`src/main.tsx`** y **`index.html`** — verificar que ya están correctos; no modificar si están bien.

---

## 7. Laberintos por sector, banda sonora 8-bit dual-voice y cinemáticas de 3 actos

- **Laberinto determinístico por sector (`src/game/layout-engine.ts`):**
  - `computeMazeLayout(level, diagram, cards)` construye mamparos divisores en `x = 252` y `x = 1176` con 2–3 puertas amplias, estantes deflectores alternados dentro de las bahías laterales, escudos en corredor sur y pilares interiores opcionales (desde nivel 4).
  - Desde el sector 3 se agregan compuertas láser temporizadas (`isLaserGateActive(wall, elapsedSec)`) en atajos secundarios sincronizadas por reloj determinístico (`elapsed`), dejando siempre al menos un acceso abierto permanente.
  - Incluye zonas Turbo arcade neón (sin tocar `STORY_BANNER_RECT`), asteroides rotatorios móviles desde el sector 1 con retroceso largo y distribución normalizada de nodos a todo lo ancho de la mesa Blueprint.
  - Barra de salud del piloto (`PLAYER_MAX_HP = 100`, `shared/hazard-rules.ts`): asteroides (`-25 HP`), compuertas láser (`-15 HP`) y estrellas fugaces aleatorias con telegrafiado (`ShootingStarManager`, `-20 HP`); power-ups aleatorios (`PowerUpManager`) con **Botas Veloces** (menos frecuentes que las pistas, activas hasta recibir daño de asteroide) y **Pócima de Vida** (`+35 HP`); foco holográfico renovado para orbes de pista.
  - Regla `HURRY UP`: se dispara exactamente al restar **`01:30` (`90 s`)** en el reloj del sector (`hurryUpTriggerElapsed(timeLimitSec)`).
  - Enemigos únicos de jefes: Sector 09 (`DukeEnemyManager`) con **Java Dukes** lentos que aparecen y desaparecen (`-18 HP`); Sector 10 (`SpaceSnakeManager`) con **2 serpientes espaciales neón (azul/dorado Python)** que crecen por el mapa (`6 → 24` segmentos), restan `-15 HP` y pueden desconectar servicios ya colocados en slots.
  - Orbes de pista solo muestran su ícono holográfico (sin etiqueta de texto), y al superar el Sector 10 se desbloquea la cinemática final de 3 actos **"Guardianes de AWS"** (`VictoryFinaleModal` + `VICTORY_FINALE_TRACK`).
  - Los modales in-game (`DeployResultModal`, `MissionBriefingModal`, `VictoryFinaleModal`, `GrimorioPanel`) se renderizan dentro de `stageRef` además de solicitar `document.documentElement.requestFullscreen()` para verse siempre en pantalla completa.
  - `verifyMazeReachability()` demuestra por BFS en rejilla `12 px` (incluso con todas las compuertas láser cerradas) que todas las tarjetas, slots y la estación `DEPLOY` son 100 % alcanzables en los 10 niveles fijos y niveles procedurales de IA (`src/game/layout-engine.test.ts`).
- **Banda sonora dual-voice de 12 pistas (`src/game/soundtracks.ts`, `src/game/audio.ts`):**
  - 10 temas exclusivos de 2 voces (`lead` + `bass`) para `level-01`..`level-10`, síntesis de bajo automática para pistas generadas por IA (`toDualVoiceFromAiTrack`), tema aventurero de mapa estelar (`MAP_ADVENTURE_TRACK`) en `LevelMap.tsx`, y canales mutuamente excluyentes respecto a la música de portada.
- **Cinemáticas narrativas de 3 actos (`src/ui/MissionCutsceneCanvas.tsx`, `src/ui/MissionBriefingModal.tsx`):**
  - Escenas pixel-art de 3 actos (`ACTO I`, `ACTO II`, `ACTO III`) ligadas a `slideIndex` que ilustran la historia específica de cada sector con participación activa del personaje elegido.
