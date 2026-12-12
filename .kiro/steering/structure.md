---
inclusion: always
---
# Estructura del proyecto

```
aws-architect-quest/
├── .kiro/                     # steering, specs, skills, hooks
├── amplify/
│   ├── backend.ts             # une auth, data, functions y permisos IAM
│   ├── auth/resource.ts
│   ├── data/resource.ts       # PlayerProfile, LevelProgress, LeaderboardEntry, GeneratedLevel
│   └── functions/
│       ├── submit-deploy/     # valida colocaciones, calcula estrellas y puntaje
│       ├── generate-level/    # Bedrock → LevelSpec validado
│       └── explain-mistakes/  # (opcional) explica errores con Bedrock
├── content/
│   ├── services.json          # catálogo de servicios AWS (id, nombre, categoría, descripción)
│   └── levels/level-01.json … level-10.json   # niveles con respuesta (solo servidor)
├── shared/
│   ├── level-spec.ts          # zod + tipos LevelSpec / LevelPublic
│   └── scoring.ts             # estrellas y puntaje (puro, con tests)
├── scripts/
│   └── validate-levels.ts     # valida niveles contra esquema y catálogo
├── src/
│   ├── main.tsx · App.tsx
│   ├── ui/                    # AuthGate, Lobby, CharacterEditor, LevelMap, Hud, Leaderboard, GrimorioPanel
│   ├── game/
│   │   ├── config.ts · events.ts
│   │   ├── scenes/            # BootScene, LevelScene
│   │   └── entities/          # Player, Card, Slot, HintOrb, DeployStation
│   └── data/                  # cliente Amplify y funciones de acceso a datos
├── public/icons/aws/          # íconos de servicios (id.svg)
└── docs/                      # architecture.md, demo-script.md, kiro-journey.md
```
Los íconos se nombran por `serviceId` (p. ej. `lambda.svg`). Si falta un ícono, renderizar una insignia de color con el nombre del servicio.
