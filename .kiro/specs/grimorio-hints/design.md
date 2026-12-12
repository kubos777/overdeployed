# Design — grimorio-hints

## Resumen
Sistema de orbes temporales de pista en Phaser (`HintOrbManager` en `src/game/entities/HintOrb.ts`) conectado con un Grimorio acumulativo en React (`src/ui/GrimorioPanel.tsx`) y persistido en `PlayerProfile.hintsUnlocked[]`.

---

## 1. Ciclo de vida de los orbes (`src/game/entities/HintOrb.ts`)
- **Frecuencia y límite:** cada `12 s` intenta generar un orbe si hay `< 3` activos y quedan pistas del nivel actual fuera de `unlockedHintIds`. Si todas las pistas del nivel ya fueron recolectadas, deja de spawnear.
- **Selección de pista:** prioriza las entradas de `levelPublic.hints` cuyo `id` no esté en `unlockedHintIds`.
- **Posición libre:** muestrea coordenadas dentro del área jugable evitando proximidad a `DEPLOY`, slots ocupados, otros orbes y el jugador.
- **Duración y feedback visual:** cada orbe vive `6 s`, flota suavemente con onda sinusoidal y parpadea rápido durante los últimos `2 s` antes de desaparecer.
- **Recolección:** al acercarse el jugador (`dist < 34 px`):
  - Reproduce sonido de orbe (`gameAudio.playOrb()`) y dispara partículas.
  - Muestra un globo flotante sobre el área superior con la pista (≤ 140 caracteres) durante `4.5 s`.
  - Agrega el `hintId` al set local de desbloqueados y emite `HINT_COLLECTED` (`{ hintId, serviceId, text }`).

---

## 2. Grimorio acumulativo (`src/ui/GrimorioPanel.tsx`)
- Se abre desde el botón `📖 [G]` del HUD, con la tecla `[G]` durante la partida, o desde el botón **Grimorio** en `LevelMap`.
- Al abrirse durante una partida, emite `SET_INPUT_PAUSED: { paused: true }` a Phaser (y `false` al cerrarse).
- Cruza los `hintsUnlocked[]` acumulados de todos los niveles contra el catálogo de pistas públicas de `PUBLIC_LEVELS` (y pistas recolectadas en sesión de retos generados) + `loadServiceCatalog()`.
- Incluye buscador de texto libre y filtro por categoría de servicio AWS (`CATEGORIES`).
- Cada pista nueva se persiste llamando a `GameApi.unlockHint(hintId)` sin duplicados.
