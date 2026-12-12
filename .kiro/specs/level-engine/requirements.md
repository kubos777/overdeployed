# Requirements — level-engine

## Introducción
Motor de datos de niveles: esquema, catálogo, validación de colocaciones, estrellas y puntaje. Es lógica **pura y probada**, compartida entre cliente y Lambdas (`shared/`). Base de todo lo demás.

## Requirements

### R1 — Esquema de nivel
**Historia:** como desarrollador, quiero un esquema único de `LevelSpec` para que niveles escritos a mano y niveles generados por IA sean intercambiables.
1. EL SISTEMA DEBERÁ definir `LevelSpec` con zod en `shared/level-spec.ts` (id, order, topic, title, story, difficulty, parTimeSec, slots, edges, cards, answer, hints).
2. CUANDO un nivel tenga slots con id repetido, respuestas que no cubran todos los slots, dos slots con el mismo servicio, o una respuesta sin su tarjeta, ENTONCES la validación DEBERÁ fallar con un mensaje claro.
3. EL SISTEMA DEBERÁ exigir al menos 2 tarjetas señuelo por nivel y que toda arista y pista referencie slots/servicios existentes.

### R2 — Catálogo de servicios
1. EL SISTEMA DEBERÁ cargar `content/services.json` y validar que cada `serviceId` usado en niveles exista en el catálogo.
2. CUANDO falte un ícono, EL SISTEMA DEBERÁ usar una insignia generada con el nombre del servicio.

### R3 — Nivel público sin respuestas
1. EL SISTEMA DEBERÁ exponer `toPublicLevel(spec)` que elimine `answer`.
2. EL cliente NUNCA DEBERÁ recibir ni empaquetar el campo `answer`.

### R4 — Validación de un Deploy
1. CUANDO se reciba un mapa `slotId → cardId`, EL SISTEMA DEBERÁ devolver aciertos, total y la lista de slots incorrectos, sin revelar el servicio correcto.
2. SI hay slots vacíos, ENTONCES DEBERÁN contar como incorrectos.

### R5 — Estrellas y puntaje
1. EL SISTEMA DEBERÁ calcular estrellas: 3★ = 100 %, 2★ ≥ 75 %, 1★ ≥ 50 %, 0★ = Deploy fallido.
2. EL SISTEMA DEBERÁ calcular `score = aciertos×100 + bonus de tiempo (máx 300, proporcional a accuracy, 0 si tarda ≥ 3×parTime) − 50 por Deploy fallido previo`, con mínimo 0.
3. EL SISTEMA DEBERÁ tener pruebas Vitest que cubran bordes (0 %, 50 %, 75 %, 100 %, tiempo ≤ par, tiempo ≥ 3×par).

### R6 — Desbloqueo
1. EL SISTEMA DEBERÁ desbloquear el nivel N+1 cuando el nivel N tenga ≥ 1★.

### R7 — Script de validación
1. EL SISTEMA DEBERÁ incluir `scripts/validate-levels.ts` que valide todos los `content/levels/*.json` y falle con código ≠ 0 si alguno es inválido.
