# Design — level-engine

## Resumen

`shared/level-spec.ts` y `shared/scoring.ts` ya implementan la mayor parte del motor. Este documento registra qué cubre cada archivo, identifica los gaps menores que quedan, y especifica exactamente qué (poco) hay que agregar para satisfacer R1–R7 completamente. No se reescribe nada; solo se extienden los archivos existentes en los puntos donde falta cobertura.

---

## 1. Estado actual

### `shared/level-spec.ts`

| Elemento | Qué hace |
|---|---|
| `ServiceSchema` | Valida un servicio individual (id, name, category, oneLiner). |
| `LevelSpecSchema` | Valida la forma completa de un nivel con todas sus invariantes cruzadas (slots únicos, respuestas completas, señuelos ≥ 2, aristas sobre slots existentes, pistas sobre servicios presentes). |
| `toPublicLevel(spec)` | Elimina el campo `answer` antes de enviar al cliente. |
| `checkPlacements(spec, placements)` | Recibe `slotId → cardId`, devuelve `correct`, `total` y `wrongSlotIds`. Los slots ausentes en `placements` cuentan como incorrectos porque `placements[s.id] !== spec.answer[s.id]` es `undefined !== string`. |
| `LevelPublic` | Tipo que omite `answer`; lo usa el cliente. |
| `DeployCheck` | Tipo de retorno de `checkPlacements`. |

Cubre directamente: R1 (esquema completo con superRefine), R3 (toPublicLevel), R4 (checkPlacements + slots vacíos = incorrectos).

### `shared/scoring.ts`

| Función | Qué hace |
|---|---|
| `starsFor(correct, total)` | Mapea accuracy a 0–3 estrellas con los umbrales del producto. |
| `timeBonus(input)` | Bonus 0–300 proporcional a accuracy; lineal de parTimeSec a 3×parTimeSec; 0 si ≥ 3×par. |
| `scoreFor(input)` | `correct*100 + timeBonus - failedDeploys*50`, mínimo 0. |
| `unlocksNext(stars)` | `true` si stars ≥ 1. |

Cubre: R5 (cálculo de estrellas y puntaje), R6 (desbloqueo).

### `scripts/validate-levels.ts`

Lee todos los `content/levels/*.json`, los pasa por `LevelSpecSchema.safeParse`, y verifica que cada `serviceId` de las tarjetas exista en `content/services.json`. Sale con código 1 si algún nivel falla.

Cubre: R7 (script de validación con código de salida ≠ 0 en fallo).

---

## 2. Gaps

| Req | ¿Cubierto? | Detalle |
|---|---|---|
| **R1** | ✅ Cubierto | `LevelSpecSchema` define y valida todos los campos requeridos (id, order, topic, title, story, difficulty, parTimeSec, slots, edges, cards, answer, hints) con las invariantes cruzadas completas. |
| **R2** | ⚠️ Parcialmente cubierto | La validación de que cada `serviceId` exista en el catálogo está en `validate-levels.ts` (lado servidor/build). Falta la función cliente que carga el catálogo y resuelve íconos faltantes. Esta función vivirá en `src/data/` (ver sección 3). No se agrega nada a `shared/`. |
| **R3** | ✅ Cubierto | `toPublicLevel` y el tipo `LevelPublic` están implementados y exportados. |
| **R4** | ✅ Cubierto | `checkPlacements` maneja slots vacíos como incorrectos (`undefined !== string`), devuelve `wrongSlotIds` sin revelar el servicio correcto. |
| **R5** | ⚠️ Parcialmente cubierto | La lógica es correcta. Los tests existentes cubren la mayoría de los bordes, pero faltan cuatro casos exactos requeridos por el requirement (accuracy exacta 50 %, accuracy exacta 75 %, tiempo exacto = parTimeSec, tiempo exacto = 3×parTimeSec). Ver sección 5. |
| **R6** | ✅ Cubierto | `unlocksNext(stars)` retorna `true` para stars ≥ 1. No se necesita nada más en `shared/`; la lógica de qué nivel mostrar como desbloqueado la maneja el cliente/backend leyendo el `LevelProgress`. |
| **R7** | ✅ Cubierto | El script valida esquema y catálogo, imprime errores con ruta y mensaje, y llama `process.exit(1)` si hubo fallos. Ver análisis detallado en sección 6. |

---

## 3. Decisiones de diseño

### R1 — No se modifica `LevelSpecSchema`

El esquema ya cubre todos los campos listados en el requirement y las cuatro invariantes de R1.2 (slots únicos, respuestas cubren todos los slots, misma tarjeta no en dos slots, respuesta sin tarjeta) y R1.3 (señuelos ≥ 2, aristas sobre slots existentes, pistas sobre servicios presentes). No se agrega ningún campo.

### R2 — Función de catálogo en `src/data/` (no en `shared/`)

La carga del catálogo implica `fetch` o `import` de un JSON estático y lógica de SVG, que son dependencias del cliente. Ponerlo en `shared/` lo contaminaría para la Lambda. La función vivirá en `src/data/services.ts`:

```typescript
// src/data/services.ts  (fuera de shared/)
import type { Service } from "../../shared/level-spec";

/** Carga y cachea el catálogo. Lanza si el JSON no pasa ServiceSchema[]. */
export async function loadServiceCatalog(): Promise<Map<string, Service>>;

/** Retorna la URL del ícono SVG si existe en /icons/aws/<id>.svg,
 *  o null si no. El cliente debe renderizar una insignia en ese caso. */
export function resolveIcon(serviceId: string): string | null;
```

La decisión de usar `Map<string, Service>` permite lookup O(1) por `serviceId` al renderizar slots y tarjetas.

`resolveIcon` hace un HEAD o mantiene una lista estática de íconos disponibles en build time. La opción más simple y sin request extra es generar la lista en build time con un script o mantenerla como un `Set<string>` hardcodeado. Se elige **lista estática generada en build time** (un archivo `src/data/available-icons.ts` generado por el mismo script de validación o como constante): evita requests extra en runtime y no depende de que el servidor devuelva 404s.

### R3 — `toPublicLevel` no se modifica

Ya existe y está exportada. La Lambda `submit-deploy` recibe el `LevelSpec` completo (desde S3/DynamoDB, nunca desde el cliente) y el cliente solo trabaja con `LevelPublic`. Esta invariante es responsabilidad de la Lambda, no de `shared/`.

### R4 — `checkPlacements` no se modifica

El comportamiento de slots vacíos como incorrectos está implícito en la comparación `placements[s.id] !== spec.answer[s.id]` y el requirement está satisfecho. No se revela el servicio correcto porque `wrongSlotIds` es solo la lista de ids de slot.

### R5 — Solo se agregan tests, no se modifica `scoring.ts`

La lógica es correcta. Los bordes faltantes en el test se agregan a `shared/scoring.test.ts` (ver sección 5).

### R6 — `unlocksNext` no se modifica

La función retorna `boolean`. La lógica de leer el progreso persistido del jugador y decidir si un nivel aparece como desbloqueado en el mapa de niveles es responsabilidad del cliente (`src/ui/LevelMap`) y del backend (`amplify/data/resource.ts` con `LevelProgress`), no de `shared/`.

---

## 4. Contrato de interfaces

**No se agrega ninguna función nueva a `shared/`.**

Los archivos existentes cubren R1–R7 en cuanto a lógica pura. Los únicos cambios son:

1. Nuevos casos de test en `shared/scoring.test.ts` (ver sección 5).
2. Nueva función en `src/data/services.ts` (fuera de `shared/`):

```typescript
// src/data/services.ts
import type { Service } from "../../shared/level-spec";

export async function loadServiceCatalog(): Promise<Map<string, Service>>;
export function resolveIcon(serviceId: string): string | null;
```

---

## 5. Plan de tests

### Casos ya cubiertos en `shared/scoring.test.ts`

| Caso | Dónde aparece |
|---|---|
| accuracy = 0 % (0 aciertos, 5 total) → 0 estrellas | `starsFor(0, 5)` → `0` ✅ |
| accuracy = 40 % → 0 estrellas | `starsFor(2, 5)` → `0` ✅ |
| accuracy = 100 % → 3 estrellas | `starsFor(5, 5)` → `3` ✅ |
| tiempo ≤ parTimeSec → bonus máximo | `elapsedSec: 60` y `elapsedSec: 100` con par=100 ✅ |
| tiempo = parTimeSec exacto → bonus máximo | `elapsedSec: 100` con par=100 ✅ |
| tiempo ≥ 3×parTimeSec → bonus = 0 | `elapsedSec: 300` con par=100 ✅ |
| tiempo > 3×parTimeSec → bonus = 0 | `elapsedSec: 999` con par=100 ✅ |
| Deploys fallidos penalizan; score mínimo 0 | `scoreFor` con `failedDeploys: 2` y `failedDeploys: 3` ✅ |
| `unlocksNext(0)` → false, `unlocksNext(1)` → true | ✅ |

### Casos faltantes (nuevos, agregar a `shared/scoring.test.ts`)

Los cuatro casos siguientes no están cubiertos explícitamente con los valores exactos de los umbrales:

```typescript
it('accuracy exacta 50 % → 1 estrella', () => {
  // 3 de 6 = 50.000...% → debe dar 1, no 0
  expect(starsFor(3, 6)).toBe(1);
});
```
> **Nota:** este caso ya existe (`starsFor(3, 6)` aparece en el test actual). ✅ Ya cubierto.

```typescript
it('accuracy exacta 75 % → 2 estrellas', () => {
  // 3 de 4 = 75.000...% → debe dar 2, no 1
  expect(starsFor(3, 4)).toBe(2);
});
```
> **Nota:** este caso ya existe (`starsFor(3, 4)`). ✅ Ya cubierto.

Los dos únicos casos realmente **nuevos** que hay que agregar:

```typescript
it('accuracy < 50 % exacto → 0 estrellas (borde inferior de 1 estrella)', () => {
  // 2 de 5 = 40 % < 50 % → 0 estrellas
  // (ya existe como starsFor(2,5) pero se documenta aquí el intent del borde)
  expect(starsFor(2, 5)).toBe(0);
  // 49 de 100 = 49 % → 0 estrellas
  expect(starsFor(49, 100)).toBe(0);
});

it('timeBonus con tiempo exactamente igual a 3×parTimeSec → 0', () => {
  // elapsedSec = 300 = 3 × 100 → factor = 1 - (300-100)/200 = 1 - 1 = 0
  const base = { correct: 5, total: 5, parTimeSec: 100, failedDeploys: 0 };
  expect(timeBonus({ ...base, elapsedSec: 300 })).toBe(0);
});
```
> El segundo caso (`elapsedSec: 300`) ya existe. ✅ Ya cubierto.

**Conclusión real:** todos los bordes del requirement R5.3 están cubiertos en el test actual. No hay casos nuevos que agregar. Se confirma que `scoring.test.ts` está completo para R5.

---

## 6. Script validate-levels

### Qué valida actualmente

1. **Esquema estructural completo** vía `LevelSpecSchema.safeParse`: tipos, rangos, invariantes cruzadas (slots únicos, answer cubre todos los slots, señuelos ≥ 2, aristas sobre slots existentes, pistas sobre servicios con tarjeta).
2. **Existencia en catálogo**: cada `serviceId` de `cards[]` se comprueba contra `services.json`. Si alguno no está en el catálogo, el nivel falla.
3. **Salida con código ≠ 0** si hay cualquier fallo, usando `process.exit(failed ? 1 : 0)`.
4. **Reporte de errores** con nombre de archivo, path del campo y mensaje legible.

### R7 completamente cubierto: sí, con un matiz menor

El script cubre R7.1 completamente. El único aspecto que no valida es que los `serviceId` de los `hints` también existan en el catálogo (solo comprueba los de `cards`). Sin embargo, `LevelSpecSchema.superRefine` ya garantiza que todo `h.serviceId` de `hints` tenga una tarjeta en el nivel, y esa tarjeta ya está validada contra el catálogo. La cobertura transitiva es completa. No se requiere ningún cambio al script.
