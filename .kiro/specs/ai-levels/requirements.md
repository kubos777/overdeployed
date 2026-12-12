# Requirements — ai-levels

## Introducción
Generación de niveles con **Amazon Bedrock**: modo "Reto generado" tras los 10 niveles (y para variantes). Debe ser **confiable**: nunca romper la partida.

## Requirements

### R1 — Generación
1. CUANDO el jugador pida un reto generado (tema + dificultad), ENTONCES la Lambda `generateLevel` DEBERÁ invocar Bedrock (Converse API) con el catálogo `content/services.json` y el esquema esperado.
2. EL modelo DEBERÁ usar **solo** servicios del catálogo; la salida DEBERÁ ser JSON puro.

### R2 — Validación y reintentos
1. EL SISTEMA DEBERÁ validar la salida con zod y las reglas de R1 de level-engine.
2. SI es inválida, ENTONCES DEBERÁ reintentar hasta 2 veces incluyendo el error en el prompt.

### R3 — Caché
1. EL SISTEMA DEBERÁ guardar niveles válidos en `GeneratedLevel` (clave tema+dificultad+seed) y reutilizarlos.

### R4 — Fallback
1. SI Bedrock falla, hay timeout o la salida sigue inválida tras reintentos, ENTONCES DEBERÁ devolver un nivel escrito a mano del mismo tema, sin mostrar error al jugador.

### R5 — Control de costos y abuso
1. EL SISTEMA DEBERÁ limitar a 5 generaciones por usuario por hora y usar `maxTokens` acotado.

### R6 — Explicación de errores (opcional, si hay tiempo)
1. CUANDO falle un Deploy, EL SISTEMA PODRÁ llamar a `explain-mistakes` para dar una explicación breve (≤ 2 frases por slot) en español, sin revelar la respuesta exacta.

### R7 — Seguridad
1. LA Lambda DEBERÁ tener permiso solo para invocar el modelo configurado en `BEDROCK_MODEL_ID`.
