---
name: aws-level-author
description: Crea o corrige niveles de AWS Architect Quest (archivos content/levels/level-NN.json). Úsala cuando se pida escribir, ampliar, balancear o validar un nivel, sus slots, tarjetas señuelo o pistas sobre servicios de AWS.
---

# aws-level-author

Autoría de niveles para AWS Architect Quest. Cada nivel es un `LevelSpec` (ver `shared/level-spec.ts`) guardado en `content/levels/level-NN.json`.

## Procedimiento
1. Lee `content/services.json` (catálogo) y `content/levels/level-01.json` (ejemplo de referencia).
2. Define el escenario: una historia de 1–2 frases con un problema real que el diagrama resuelve.
3. Diseña los slots: cada `role` describe **la función** (p. ej. "Entregar contenido cerca del usuario"), nunca el nombre del servicio.
4. Elige un servicio correcto por slot (sin repetir servicios) y crea `answer` (slotId → cardId).
5. Añade señuelos **plausibles**: servicios de la misma categoría o fáciles de confundir (p. ej. IAM vs IAM Identity Center, SQS vs SNS). Nada absurdo.
6. Escribe pistas de ≤ 140 caracteres, técnicamente correctas, que describan el servicio **sin nombrarlo**.
7. Coloca slots con coordenadas normalizadas (0–1), repartidos sin solaparse, con el flujo legible de arriba hacia abajo.
8. Ejecuta `npm run validate:levels` y corrige hasta que pase.

## Escala de dificultad
| Nivel | Slots | Señuelos | parTimeSec |
|---|---|---|---|
| 1–2 | 5 | 3 | 90 |
| 3–4 | 6 | 4 | 100 |
| 5–6 | 7 | 5 | 110 |
| 7–8 | 8 | 6 | 120 |
| 9 | 9–10 | 7 | 150 |
| 10 | 11–12 | 8 | 180 |

## Reglas
- Usa solo `serviceId` presentes en `content/services.json`; si falta uno, agrégalo al catálogo primero.
- No inventes capacidades de servicios. Ante la duda, consulta la documentación de AWS.
- Una pista nunca debe contener el nombre del servicio ni la palabra del rol del slot.
- Mantén el tono de `product.md` (español de México, claro y amable).
