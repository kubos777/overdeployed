# Prompts para Kiro — en orden

> Regla de oro: **una spec a la vez**, aprobar cada fase (requirements → design → tasks) antes de pasar a la siguiente, y un commit por tarea.

## 0. Arranque (sin código)
```
Lee .kiro/steering/*.md y .kiro/specs/*/requirements.md. No escribas código todavía.
1) Resume en 10 líneas cómo entiendes el producto y la arquitectura.
2) Lista contradicciones, ambigüedades o riesgos que veas (máximo 8).
3) Propón el orden de implementación y qué recortarías si falta tiempo.
```

## 1. Scaffold del proyecto
```
Crea el esqueleto del proyecto siguiendo structure.md y tech.md: Vite + React + TypeScript strict + Phaser 3, y Amplify Gen 3 (auth, data, functions vacías) en la raíz. Conserva shared/, content/ y scripts/ que ya existen. Configura Vitest y los scripts npm. Que `npm run build`, `npm test` y `npm run validate:levels` pasen. Sin lógica de juego todavía.
```

## 2. Spec level-engine (primero, es la base)
```
Con .kiro/specs/level-engine/requirements.md genera design.md y luego tasks.md. Reutiliza shared/level-spec.ts y shared/scoring.ts que ya existen (no los reescribas, extiéndelos si hace falta). Espera mi aprobación entre fases.
```
Luego, tarea por tarea:
```
Ejecuta la tarea N de level-engine. Al terminar: corre tests y validate:levels, y resume qué cambió.
```

## 3. Spec game-core
```
Con .kiro/specs/game-core/requirements.md genera design.md. Incluye: diagrama de escenas, contrato de eventos React↔Phaser (tipado), y cómo se pintan slots/aristas a partir de LevelPublic. Espera mi aprobación antes de tasks.md.
```
Primer hito jugable (muy importante el día 1):
```
Implementa solo las tareas necesarias para: cargar level-01 (versión pública), mover al personaje, recoger una tarjeta con [E] y colocarla en un slot manteniendo [E]. Sin backend aún: usa un mock local. Déjalo corriendo con `npm run dev`.
```

## 4. Spec backend
```
Con .kiro/specs/backend/requirements.md genera design.md. Define modelos de Amplify Data, reglas de autorización y la Lambda submit-deploy usando shared/. Explica dónde viven las respuestas correctas para que nunca lleguen al cliente. Espera aprobación.
```
```
Implementa submit-deploy y pruébala con Vitest usando level-01. Luego conecta el botón/estación Deploy del cliente.
```

## 5. Contenido: los 10 niveles (usa la skill)
```
Usa la skill aws-level-author para crear los niveles 2 a 10 según la tabla de product.md. Hazlos de 2 en 2, ejecuta validate:levels después de cada par y no avances si falla.
```

## 6. Specs grimorio-hints y ai-levels
```
Genera design.md de grimorio-hints. Después implementa orbes, recolección y panel Grimorio con persistencia en PlayerProfile.
```
```
Genera design.md de ai-levels. Implementa generate-level con Bedrock Converse API, validación zod, reintentos, caché y fallback. El modelo sale de BEDROCK_MODEL_ID. Incluye un test que simule respuestas inválidas del modelo.
```

## 7. Pulido y entrega (spec polish-demo)
```
Ejecuta polish-demo. Prioriza: tutorial de 30 s, sonidos básicos, README con diagrama de arquitectura (Mermaid), docs/kiro-journey.md, docs/credits.md y docs/demo-script.md.
```

## Prompts de apoyo
**Revisión antes de cada commit**
```
Revisa los cambios sin commitear contra steering/tech.md: ¿viaja alguna respuesta al cliente? ¿hay `any`, secretos o permisos IAM de más? ¿faltan tests? Lista problemas por severidad; no los arregles aún.
```
**Depuración**
```
Problema: <qué pasa>. Esperado: <qué debería pasar>. Pasos: <…>. Error/log: <…>. Encuentra la causa raíz, explícala en 3 líneas y propón el arreglo mínimo antes de editar.
```
**Recorte de alcance (cuando falte tiempo)**
```
Quedan <N> horas. Con el estado actual del repo, dime qué falta para la definición de "hecho" de product.md y qué recortar. Propón un plan por bloques de 1 hora.
```

## Hooks sugeridos (créalos desde el panel Agent Hooks de Kiro)
1. **Al guardar `content/levels/*.json`:** "Ejecuta `npm run validate:levels`; si falla, corrige el nivel sin cambiar su dificultad."
2. **Al guardar `shared/**/*.ts`:** "Ejecuta `npm test`; si algo falla, explica por qué y arréglalo."
3. **Al guardar `src/**/*.ts` y `src/**/*.tsx`:** "Ejecuta `npx tsc --noEmit` y corrige los errores de tipos introducidos."
