# AGENTS.md — Overdeployed (AWS Architect Quest)

Reference document for AI agents (Kiro, Claude, Antigravity, Copilot, Cursor, etc.) working in this repo. Read this before making any change.

---

## 1. What this project is

**Overdeployed** is a 2D top-down retro arcade educational game built for the **CódigoFacilito AWS Hackathon 2026** (Videojuegos category, deadline December 14, 2026). Solo-built with Kiro spec-driven development.

- **Live Demo:** https://main.d1ak40tcjhemza.amplifyapp.com/
- **Repository:** https://github.com/kubos777/overdeployed

Gameplay: an AWS architecture blueprint with empty role slots sits across the Phaser arena while official AWS service cards (correct services and plausible decoys) rest in the east/west storage bays. Players navigate deterministic sector mazes (laser gates, turbo pads, rotating asteroids, shooting stars, Speed Boots, Health Potions, HURRY UP at `01:30` remaining, Anti-Pilot doppelgänger + spirits at `01:00`, Sector 09 Java Dukes, Sector 10 growing Neon Python Space Snakes), collect one card at a time, touch golden hint beacons for contextual hints, and hold `[E]` (or the contextual mobile touch button) at the **DEPLOY** launch pad. A server-side AWS Lambda validates placements, calculates stars and score, and updates the global/per-sector leaderboard. Players can also form real-time **Co-op squads (up to 4 pilots)** via AppSync WebSockets and play on desktop or mobile touch screens.

**Stack:** Vite + React 18 + TypeScript `strict` + Phaser 3 (`1440×820 FIT`) + procedural WebAudio 8-bit OST (client); AWS Amplify Gen 2 — Cognito (custom 8-bit HTML verification email) + AppSync (GraphQL + `NONE_DS` WebSockets) + DynamoDB + Lambda + unified CDK stacks `SecureInfra` & `Observability` (backend); Amazon Bedrock Converse API with DynamoDB caching, rate limiting, and `$0` procedural fallback (AI level & 8-bit soundtrack generation); Amplify Hosting + CloudFront + S3 (hosting).

---

## 2. Golden rules — never violate these

| # | Rule |
|---|------|
| 1 | **`answer` NEVER reaches the client.** The client receives `LevelPublic` (`toPublicLevel()` omits `answer`). Static levels are exported via `scripts/export-public-levels.ts` to `src/data/generated-public-levels.ts`; dynamic AI levels store full `LevelSpec` only in `LevelAnswers` (CDK `SecureInfra`, IAM-only). Validation runs exclusively inside the `submit-deploy` Lambda (or Vite dev middleware locally). |
| 2 | **TypeScript `strict` with no `any`.** If `any` is truly unavoidable, add an inline comment explaining why. Both `npm run typecheck` and `npm run typecheck:amplify` must pass clean. |
| 3 | **No secrets in the repo or in the client.** All configuration goes through environment variables or Amplify outputs (`amplify_outputs.json` is gitignored). `BEDROCK_MODEL_ID` is read from Lambda env, never hardcoded. |
| 4 | **Minimum-privilege IAM.** `generate-level` may only call `bedrock:InvokeModel` on `BEDROCK_MODEL_ID` plus scoped DynamoDB tables; `submit-deploy` may only `GetItem` `LevelAnswers` plus read/write gameplay progress tables. |
| 5 | **Code in English, UI text in Spanish (Mexico).** Identifiers, comments, file names, and types are English. Every player-facing string is Spanish. |
| 6 | **All external input and all LLM output validated with Zod.** Canonical schema: `shared/level-spec.ts`. |
| 7 | **Shared logic lives in `shared/`.** Both `src/` and `amplify/functions/` import from `shared/`. Never duplicate scoring, hazard, co-op, or validation logic. |
| 8 | **One spec at a time, one task per commit.** Run `npm run validate:levels`, `npm run typecheck`, `npm run typecheck:amplify`, and `npm test` before committing. |

---

## 3. Repo map

| Path | Purpose | Modify freely? |
|------|---------|----------------|
| `shared/level-spec.ts` | Zod schemas (`LevelSpecSchema`, `LevelPublicSchema`, `ServiceSchema`, `LevelSoundtrackSchema`, `AiGenerationMetaSchema`), `toPublicLevel()`, `checkPlacements()` | ⚠️ Core — affects Lambda + client + tests |
| `shared/scoring.ts` | `starsFor()`, `scoreFor()`, `timeBonus()`, `timeLimitFor()`, `hasAttemptsLeft()`, `unlocksNext()`, `resolveDeployModalActions()` | ⚠️ Core — update `shared/scoring.test.ts` |
| `shared/hazard-rules.ts` | HP/damage/heal rules, HURRY UP (`01:30` remaining), Anti-Pilot (`01:00`), `computeRoomClockFromStart()` | ⚠️ Core — update `shared/hazard-rules.test.ts` |
| `shared/coop-protocol.ts` | Co-op room codes, event union types (`MOVE`, `CARD_*`, `CLOCK_SYNC`, `DEPLOY_*`, `PING`, `HINT_SHARED`), member parsing | ⚠️ Core — update `shared/coop-protocol.test.ts` |
| `shared/procedural-level.ts` | Deterministic `$0` AI fallback level + 8-bit soundtrack generator | ⚠️ Update `shared/procedural-level.test.ts` |
| `content/services.json` | Master catalog of 34 official AWS services (`id`, `name`, `category`, `oneLiner`) | ✅ Additive only |
| `content/levels/level-01.json` … `level-10.json` | All 10 campaign levels with server-side `answer` | ⚠️ Run `npm run validate:levels` after edit |
| `scripts/validate-levels.ts` | Validates all 10 level JSONs against Zod schema and service catalog | ✅ Read-only unless schema changes |
| `scripts/export-public-levels.ts` | Strips `answer` via `toPublicLevel()` and generates `src/data/generated-public-levels.ts` | ⚠️ Security boundary |
| `src/game/events.ts` | `TypedEventEmitter`, `GameEventMap` (gameplay, revive, Co-op, touch input, interaction state), singleton `gameEvents` | ⚠️ Contract between React and Phaser |
| `src/game/config.ts` | `GAME_CONFIG` for Phaser (`1440×820`, `Phaser.Scale.FIT`, `CENTER_BOTH`) | ✅ |
| `src/game/layout-engine.ts` | Deterministic diagram layout, warehouse bays, sector mazes, BFS reachability verification | ⚠️ Update `src/game/layout-engine.test.ts` |
| `src/game/touch-input.ts` | Pure joystick vector normalization + contextual mobile action resolver | ⚠️ Update `src/game/touch-input.test.ts` |
| `src/game/audio.ts` & `src/game/soundtracks.ts` | WebAudio 8-bit synth SFX + 12 dual-voice OST tracks (10 sectors + Map + Finale + Title space ambience) | ✅ |
| `src/game/scenes/BootScene.ts` & `LevelScene.ts` | Asset preloading (AWS SVGs + 8-bit sprites) and full gameplay scene | ⚠️ Large; follow existing patterns |
| `src/game/entities/*` | `HintOrb`, `AntiCharacter`, `ShootingStar`, `PowerUpManager`, `DukeEnemy`, `SpaceSnake` | ✅ |
| `src/ui/SpaceBackdropCanvas.tsx` | Shared interactive zero-G deep-space canvas (planets, asteroids, comets, glowing AWS orbs, 4 mascots) used by `AuthGate` & `StartScreen` | ✅ |
| `src/ui/AuthGate.tsx` | Cognito login/signup/verification arcade cabinet matching Overdeployed theme | ✅ |
| `src/ui/StartScreen.tsx`, `CharacterEditor.tsx`, `LevelMap.tsx` | Title menu, 8-bit mascot selector (`Cody`, `Kiro`, `Gopher`, `Ferris`), star map & AI challenge generator | ✅ |
| `src/ui/Hud.tsx`, `TouchControls.tsx` | Desktop + mobile-safe HUD (`100dvh`) and multitouch virtual joystick + contextual action/drop/ping deck | ✅ |
| `src/ui/MissionBriefingModal.tsx`, `MissionCutsceneCanvas.tsx` | 3-act 8-bit story cutscenes per sector with paused timer | ✅ |
| `src/ui/DeployResultModal.tsx`, `RocketDeployCinema.tsx`, `VictoryFinaleModal.tsx`, `VictoryFinaleCanvas.tsx` | Deploy cinema (moon landing / crash / explosion), ship revive flow, and 3-act AWS Guardian Moon Finale | ✅ |
| `src/ui/GrimorioPanel.tsx`, `Leaderboard.tsx`, `CoopLobbyModal.tsx` | Persistent hints log, Top 20 live leaderboard, and Co-op room lobby | ✅ |
| `src/data/*` | `amplify-init.ts`, `api.ts` (Amplify + local dev fallback), `coop.ts` (AppSync `NONE_DS` + BroadcastChannel fallback), `services.ts`, `mission-stories.ts`, `generated-public-levels.ts` | ✅ |
| `amplify/backend.ts` | Unified Amplify Gen 2 + CDK stacks (`SecureInfra`: `LevelAnswers` + `RateLimit`; `Observability`: CloudWatch Alarm) | ⚠️ Redeploy via `npx ampx sandbox --once` |
| `amplify/auth/resource.ts` & `verification-email.ts` | Cognito email login + custom retro 8-bit HTML verification email (tested in `verification-email.test.ts`) | ⚠️ Redeploy sandbox on change |
| `amplify/data/resource.ts` | AppSync schema: `PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`, `submitDeploy`, `generateLevel`, `publishRoomEvent`, `onRoomEvent` | ⚠️ Redeploy sandbox on change |
| `amplify/functions/submit-deploy/handler.ts` | Server-side placement validation, unlock checks, Co-op group scoring, DynamoDB updates | ⚠️ Core security boundary |
| `amplify/functions/generate-level/handler.ts` | Bedrock Converse API level + 8-bit soundtrack generator, Zod validation, DynamoDB cache, 5/h rate limit, `$0` procedural fallback | ⚠️ Core FinOps & security boundary |
| `docs/architecture.md` & `docs/architecture-diagram.png` | Horizontal AWS architecture diagram (official SVG icons) + services table | ✅ |
| `.kiro/specs/*/` & `.kiro/steering/` | Spec-driven requirements, designs, tasks, and steering rules | 📖 Reference |

---

## 4. Tech stack

| Layer | Tech | Version |
|-------|------|---------|
| Client runtime | React | 18.3.1 |
| Client runtime | Phaser | 3.87.0 |
| Client runtime | TypeScript (`strict`) | 5.6.0 |
| Client runtime | Vite | 5.4.9 |
| Validation | Zod | 3.23.8 |
| Client AWS SDK | `aws-amplify` / `@aws-amplify/ui-react` | 6.6.0 / 6.5.0 |
| Backend | `@aws-amplify/backend` / `@aws-amplify/backend-cli` | 1.6.0 / 1.4.0 |
| Testing | Vitest (9 suites · 54 tests) | 2.1.9 |
| Auth | Amazon Cognito (email + password + custom retro HTML email) | — |
| API & Realtime | AWS AppSync (GraphQL + `NONE_DS` WebSockets Co-op) | — |
| Database | Amazon DynamoDB (Amplify Data + CDK `SecureInfra`) | — |
| Compute | AWS Lambda (Node.js TypeScript) | — |
| Generative AI | Amazon Bedrock Converse API (`BEDROCK_MODEL_ID` env) | — |
| Hosting | AWS Amplify Hosting → CloudFront + S3 | — |
| Observability & FinOps | Amazon CloudWatch Logs + Alarm + AWS Budgets | — |

---

## 5. Essential commands

```bash
# Install dependencies
npm install

# Start local dev server ($0 safe local middleware on http://localhost:5173)
npm run dev

# Validate all 10 level JSONs against Zod schema + 34-service catalog
npm run validate:levels

# Type-check client + shared/ and Amplify backend
npm run typecheck
npm run typecheck:amplify

# Run full Vitest suite (9 files, 54 tests)
npm test

# Production build (exports public levels without answer, typechecks, builds dist/ ~3.5 MB)
npm run build

# Deploy / update Amplify Gen 2 backend + CDK stacks in AWS
npx ampx sandbox --once
```

---

## 6. Architecture overview

See [docs/architecture.md](docs/architecture.md) and the full horizontal diagram with official AWS icons at [docs/architecture-diagram.png](docs/architecture-diagram.png).

---

## 7. Specs status

| Spec | Status | Key files |
|------|--------|-----------|
| `level-engine` | ✅ Implemented | `shared/level-spec.ts`, `shared/scoring.ts`, `scripts/validate-levels.ts`, `scripts/export-public-levels.ts` |
| `game-core` | ✅ Implemented | `src/game/scenes/LevelScene.ts`, `src/game/layout-engine.ts`, `src/ui/Hud.tsx`, `src/ui/TouchControls.tsx`, `src/game/audio.ts` |
| `backend` | ✅ Implemented | `amplify/backend.ts`, `amplify/auth/*`, `amplify/data/resource.ts`, `amplify/functions/submit-deploy/handler.ts` |
| `grimorio-hints` | ✅ Implemented | `src/ui/GrimorioPanel.tsx`, `src/game/entities/HintOrb.ts`, `PlayerProfile.hintsUnlocked` |
| `ai-levels` | ✅ Implemented | `amplify/functions/generate-level/handler.ts`, `shared/procedural-level.ts` |
| `coop-multiplayer` | ✅ Implemented | `shared/coop-protocol.ts`, `src/data/coop.ts`, `src/ui/CoopLobbyModal.tsx`, AppSync `publishRoomEvent`/`onRoomEvent` |
| `polish-demo` | ✅ Implemented | `src/ui/StartScreen.tsx`, `src/ui/SpaceBackdropCanvas.tsx`, `src/ui/MissionBriefingModal.tsx`, `src/ui/VictoryFinaleModal.tsx`, `docs/*` |
| Levels 01–10 | ✅ Implemented | `content/levels/level-01.json` … `level-10.json` |

---

## 8. Commit conventions

Format: `<type>: <short imperative description>`

One task = one commit. Run `npm run typecheck`, `npm run typecheck:amplify`, and `npm test` before every commit. If the commit touches level JSON files, also run `npm run validate:levels`.

---

## 9. What NOT to do

- Do not send `answer` to the client under any circumstance — not in GraphQL, not in Lambda responses, not in `dist/`, not in `console.log`.
- Do not add `any` to TypeScript without an inline justification comment.
- Do not hardcode `BEDROCK_MODEL_ID`, AWS account IDs, or any secret in source code.
- Do not add IAM permissions broader than what a function strictly needs.
- Do not modify `shared/*`, `src/game/layout-engine.ts`, `src/game/touch-input.ts`, or `amplify/auth/verification-email.ts` without keeping their Vitest tests green.
- Do not add a service to a level if it is not in `content/services.json`.
- Do not skip `npm run validate:levels` after editing any `content/levels/*.json`.
- Do not run `npx ampx sandbox delete` while the live hackathon demo URL points to the deployed sandbox backend.
