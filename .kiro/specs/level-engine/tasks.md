# Tasks — level-engine

Derivadas de design.md. Casi todo ya existe en `shared/`; las tareas cubren el único gap pendiente: la capa cliente de catálogo de servicios.

## T1 — `src/data/services.ts`
Crear el módulo con `loadServiceCatalog()` y `resolveIcon()`.
- `loadServiceCatalog()`: carga y cachea el catálogo desde `content/services.json` (importado como JSON con `resolveJsonModule`). Valida con `z.array(ServiceSchema).parse(...)` importando `ServiceSchema` de `../../shared/level-spec`. Retorna `Map<string, Service>`.
- `resolveIcon(serviceId)`: retorna `/icons/aws/<serviceId>.svg` siempre. El componente React usa `onError` para mostrar insignia si el SVG no carga. Documentar esto con un comentario.

## T2 — `src/data/services.test.ts`
Tests con Vitest:
- Mock del JSON del catálogo (usar `vi.mock` o importar directamente el JSON real).
- `loadServiceCatalog()` retorna un Map con 34 entradas.
- `resolveIcon('lambda')` retorna una string no nula con `/icons/aws/lambda.svg`.
- `resolveIcon('servicio-inexistente')` retorna `/icons/aws/servicio-inexistente.svg`.

## T3 — Verificación
- `npm run typecheck` sin errores.
- `npm test` — todos los tests pasan (los existentes + los nuevos).
- `npm run validate:levels` — ✔ level-01.json.
