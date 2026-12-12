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
| `LEVEL_TIMER_TICK` | `{ elapsed: number }` | Tick de timer (cada segundo, en segundos enteros) |
| `SLOTS_UPDATED` | `{ filled: number; total: number }` | Se colocó o removió una tarjeta |
| `HINT_COLLECTED` | `{ hintId: string }` | El jugador recogió un orbe de pista |

```typescript
export interface DeployResultPayload {
  stars: number
  score: number
  wrongSlotIds: string[]
  correct: number
  total: number
}
```

---

## 3. Cómo se pintan slots y aristas desde LevelPublic

El área del diagrama ocupa el rectángulo central del canvas: `{ x: 240, y: 80, w: 480, h: 400 }`.

### Slots
- Coordenadas normalizadas `(slot.x, slot.y)` ∈ [0,1] × [0,1].
- Píxeles: `px = diagramArea.x + slot.x * diagramArea.w`, `py = diagramArea.y + slot.y * diagramArea.h`.
- Renderizado: círculo radio 32, relleno `0x2a2a4a`, borde `0x6060ff`. Texto del `role` debajo del círculo.
- Estado interno: `{ slotId, px, py, cardId: string | null }`.

### Aristas
- Líneas entre los centros de los slots conectados.
- Etiqueta opcional en el punto medio `((x1+x2)/2, (y1+y2)/2)`.

### Tarjetas
- Dispersadas en el margen izquierdo (`x ∈ [20, 200]`) o derecho (`x ∈ [760, 940]`), `y ∈ [60, 580]`.
- Renderizado: rectángulo redondeado 80×40. Color determinista a partir de un hash del `serviceId`.
- Texto: `serviceId` truncado a 10 caracteres (fallback por falta de ícono SVG).
- Estado interno: `{ cardId, serviceId, x, y, heldBy: string | null, placedIn: string | null }`.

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
