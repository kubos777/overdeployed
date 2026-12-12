# Kit de arranque — AWS Architect Quest (para Kiro)

## Qué contiene
| Ruta | Para qué |
|---|---|
| `.kiro/steering/` | Contexto permanente: producto, stack y reglas, estructura de carpetas |
| `.kiro/specs/*/requirements.md` | 6 specs con requisitos listos; Kiro genera `design.md` y `tasks.md` |
| `.kiro/skills/aws-level-author/` | Skill para escribir los 10 niveles de forma consistente |
| `shared/` | Esquema zod de niveles, validación de Deploy y puntaje (con tests) |
| `content/` | Catálogo de 34 servicios y el nivel 1 de ejemplo |
| `scripts/validate-levels.ts` | Valida niveles contra el esquema y el catálogo |
| `KIRO_PROMPTS.md` | Los prompts, en orden, para trabajar con Kiro |
| `docs/aws-checklist.md` | Preparativos de AWS antes de que empiece el hackatón |

## Cómo usarlo
1. Crea el repo y copia **todo el contenido** de este kit a la raíz (incluida la carpeta oculta `.kiro/`).
2. `npm install` y comprueba: `npm run validate:levels` y `npm test`.
3. Abre la carpeta en Kiro y sigue `KIRO_PROMPTS.md` desde el paso 0.
4. Recorre `docs/aws-checklist.md` antes del 11.

## Orden de specs
`level-engine` → `game-core` → `backend` → (niveles con la skill) → `grimorio-hints` → `ai-levels` → `polish-demo`

## Notas
- El `package.json` de este kit es mínimo; Kiro lo fusionará con el del scaffold (Vite, React, Phaser, Amplify).
- Las specs traen solo `requirements.md` a propósito: deja que Kiro genere `design.md` y `tasks.md` y revísalos tú.
- Verifica en la documentación de Kiro cualquier detalle de hooks, ya que se crean desde su panel.
