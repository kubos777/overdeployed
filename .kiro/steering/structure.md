---
inclusion: always
---
# Estructura del proyecto

```
overdeployed/
├── .kiro/                             # steering, 7 specs, skills, hooks
├── amplify/
│   ├── backend.ts                     # une auth, data, functions y stacks CDK (SecureInfra + Observability)
│   ├── auth/
│   │   ├── resource.ts                # Cognito email login + correo retro 8-bit
│   │   ├── verification-email.ts      # plantilla HTML retro 8-bit + subject
│   │   └── verification-email.test.ts
│   ├── data/resource.ts               # PlayerProfile, LevelProgress, LeaderboardEntry, GeneratedLevel, CoopRoom + WebSockets NONE_DS
│   └── functions/
│       ├── submit-deploy/             # valida colocaciones en servidor, estrellas, puntaje y leaderboard
│       └── generate-level/            # Bedrock Converse API + telemetría + caché + rate limit + fallback $0
├── content/
│   ├── services.json                  # catálogo de 34 servicios AWS (id, nombre, categoría, descripción)
│   └── levels/level-01.json … level-10.json   # 10 sectores con answer (solo servidor)
├── shared/
│   ├── level-spec.ts                  # zod + tipos LevelSpec / LevelPublic + checkPlacements()
│   ├── scoring.ts                     # estrellas, puntaje, timeBonus, resolveDeployModalActions()
│   ├── hazard-rules.ts                # HP, HURRY UP (01:30), Anti-Piloto (01:00), jefes S09/S10, power-ups
│   ├── coop-protocol.ts               # protocolo WebSocket Co-op y reloj sincronizado
│   ├── procedural-level.ts            # generador determinístico $0 de niveles fallback
│   └── *.test.ts                      # pruebas unitarias Vitest (5 suites)
├── scripts/
│   ├── validate-levels.ts             # valida los 10 niveles contra esquema y catálogo
│   └── export-public-levels.ts        # genera src/data/generated-public-levels.ts sin answer
├── src/
│   ├── main.tsx · App.tsx · styles.css
│   ├── ui/                            # AuthGate, SpaceBackdropCanvas, StartScreen, CharacterEditor, LevelMap,
│   │                                  # CoopLobbyModal, MissionBriefingModal, MissionCutsceneCanvas, Hud,
│   │                                  # TouchControls, RocketDeployCinema, DeployResultModal, GrimorioPanel,
│   │                                  # Leaderboard, PixelIcons, VictoryFinaleModal, VictoryFinaleCanvas
│   ├── game/
│   │   ├── config.ts · events.ts · layout-engine.ts · touch-input.ts · soundtracks.ts · audio.ts · textures.ts
│   │   ├── scenes/                    # BootScene, LevelScene
│   │   └── entities/                  # HintOrb, PowerUpManager, ShootingStar, AntiCharacter, DukeEnemy, SpaceSnake
│   └── data/                          # amplify-init.ts, api.ts, coop.ts, services.ts, mission-stories.ts, generated-public-levels.ts
├── public/
│   ├── favicon.png · favicon-32x32.png · apple-touch-icon.png · aws-x-cody.png
│   ├── sprites/                       # sprites 8-bit de Cody, Kiro AWS, Go Gopher, Rust Ferris y Duke
│   └── icons/aws/                     # 34 íconos oficiales SVG de servicios AWS (id.svg)
├── infrastructure/template.yaml       # plantilla SAM de referencia
└── docs/                              # architecture.md, architecture-diagram.png, demo-script.md, kiro-journey.md, credits.md
```

Los íconos se nombran por `serviceId` (p. ej. `lambda.svg`). Si falta un ícono, se renderiza una insignia de color con el nombre del servicio.
