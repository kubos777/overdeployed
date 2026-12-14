# CLAUDE.md — Overdeployed (AWS Architect Quest)

---

## 1. Project summary

**Overdeployed** is a 2D top-down retro arcade educational game for the **CódigoFacilito AWS Hackathon 2026** (deadline December 14, 2026, live at https://main.d1ak40tcjhemza.amplifyapp.com/). Players navigate sector mazes, collect official AWS service cards, place them into architecture blueprint slots, and trigger a server-side rocket **DEPLOY** that validates placements, calculates stars/scores, and updates a global/per-sector leaderboard.

**Stack:** Vite + React 18 + Phaser 3 (`1440×820 FIT`) + TypeScript `strict` + procedural WebAudio 8-bit OST + responsive mobile touch controls (client); AWS Amplify Gen 2 — Cognito (custom 8-bit HTML verification email), AppSync (GraphQL + `NONE_DS` WebSockets Co-op up to 4 pilots), DynamoDB, Lambda, and unified CDK stacks `SecureInfra` + `Observability` (backend); Amazon Bedrock Converse API with DynamoDB caching, 5/h rate limiting, and `$0` procedural fallback (AI levels + 8-bit soundtracks).

**Critical invariant:** correct answers (`answer`) live only inside `submit-deploy` (for static levels 01–10) and in the IAM-only `LevelAnswers` DynamoDB table (for AI levels). They never travel to the client or appear in `dist/`.

---

## 2. Critical invariants — check every proposed change against these

- [ ] Does the change send `answer` or any slot-to-serviceId mapping to the client? → **Reject.**
- [ ] Does the change introduce `any` without an inline justification comment? → **Fix.**
- [ ] Does the change add a secret, key, or account ID to source code? → **Reject.**
- [ ] Does the change add IAM permissions beyond what the function strictly needs? → **Narrow scope.**
- [ ] Does the change modify `shared/*`, `layout-engine.ts`, `touch-input.ts`, or `verification-email.ts` without keeping tests updated? → **Update tests first.**
- [ ] Does the change add a `serviceId` to a level that is not in `content/services.json`? → **Add to catalog first.**
- [ ] Does the change skip running `npm run validate:levels` after editing a level JSON? → **Run it.**

---

## 3. File map with ownership

### Core — analyze before touching

| File | Why it's core |
|------|---------------|
| `shared/level-spec.ts` | Zod schemas used by Lambda + client + tests; `toPublicLevel()` is the anti-cheat boundary |
| `shared/scoring.ts` | Pure scoring, stars, attempt limits (`MAX_DEPLOY_ATTEMPTS = 3`), and `resolveDeployModalActions()` |
| `shared/hazard-rules.ts` | Pure HP/damage/heal, HURRY UP (`01:30` remaining), Anti-Pilot (`01:00`), and Co-op clock sync |
| `shared/coop-protocol.ts` | Co-op room code and WebSocket event contract (`NONE_DS`) |
| `src/game/events.ts` | `TypedEventEmitter` contract between React and Phaser (gameplay, revive, Co-op, touch controls) |
| `amplify/data/resource.ts` | AppSync schema (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`, mutations & subscriptions) |
| `amplify/backend.ts` | Unified Amplify Gen 2 + CDK stacks (`SecureInfra` + `Observability`) and minimum-privilege IAM grants |

### Extensible — follow existing patterns

| File | Pattern to follow |
|------|-------------------|
| `src/game/scenes/LevelScene.ts` | Keep `update()` delegating to private helpers; always clean up `gameEvents.off(...)` in `onShutdown()` |
| `src/game/entities/*` | `HintOrb`, `AntiCharacter`, `ShootingStar`, `PowerUpManager`, `DukeEnemy`, `SpaceSnake` |
| `src/ui/Hud.tsx` & `src/ui/TouchControls.tsx` | Subscribe to `gameEvents` in `useEffect`, clean up on unmount; preserve `100dvh` & safe-area mobile layout |
| `src/ui/SpaceBackdropCanvas.tsx` | Shared interactive zero-G space backdrop used by both `AuthGate.tsx` and `StartScreen.tsx` |
| `amplify/functions/submit-deploy/handler.ts` | Validate with `checkPlacements()` + `scoreFor()` from `shared/`; never accept or return `answer` |
| `amplify/functions/generate-level/handler.ts` | Validate Bedrock output with `LevelSpecSchema`, cache in DynamoDB, enforce `RateLimit`, fall back to `shared/procedural-level.ts` |
| `amplify/auth/verification-email.ts` | Inline-CSS HTML email for Cognito (`{####}` once, `<= 20,000` chars) |
| `content/services.json` | Additive only; never rename an existing `id` |

---

## 4. Current implementation state (All MVP + stretch specs shipped)

- **Levels & Catalog:** `content/services.json` (34 official AWS SVG icons in `public/icons/aws/`) + all 10 campaign levels `content/levels/level-01.json` through `level-10.json` validated by `scripts/validate-levels.ts` and exported answer-free to `src/data/generated-public-levels.ts`.
- **Game Engine (`src/game/`):** `1440×820` `Scale.FIT` Phaser 3 engine with deterministic sector mazes & BFS reachability (`layout-engine.ts`), laser gates, turbo pads, rotating asteroids with knockback, shooting stars, HP bar (`100 HP`), Winged Speed Boots, Health Potions, HURRY UP (`01:30` remaining, `1.5×` clock), Anti-Pilot + translucent spirits (`01:00`), Level 09 Java Dukes, Level 10 2 growing Neon Python Space Snakes that can unplug cards, 12-track dual-voice 8-bit WebAudio OST (`soundtracks.ts`), and `PLAYER_REVIVE` ship-retry system.
- **UI & Mobile (`src/ui/`):** Interactive deep-space `AuthGate` & `StartScreen` (`SpaceBackdropCanvas.tsx`), 8-bit mascot `CharacterEditor` (`Cody`, `Kiro`, `Gopher`, `Ferris`), `LevelMap` with AI Challenge Generator, 3-act 8-bit `MissionBriefingModal` cutscenes, `RocketDeployCinema` & `DeployResultModal`, persistent `GrimorioPanel` (Bitácora de Pistas), live `Leaderboard`, `CoopLobbyModal`, 3-act AWS Guardian `VictoryFinaleModal`, and full mobile/touch support (`100dvh`, safe areas, `Hud.tsx` compact mode, `TouchControls.tsx` multitouch joystick + contextual hold buttons).
- **Backend & AWS (`amplify/`):** Cognito User Pool with custom retro HTML verification email (`verification-email.ts`), AppSync GraphQL + `NONE_DS` WebSocket Co-op (`publishRoomEvent`/`onRoomEvent`), DynamoDB tables (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`), Lambdas (`submit-deploy`, `generate-level` with Bedrock Converse API + token telemetry + procedural fallback), CDK `SecureInfra` (`LevelAnswers`, `RateLimit` TTL 2h), and CDK `Observability` (CloudWatch Lambda error alarm).

---

## 5. Event contract

Full source: `src/game/events.ts`.

- **React → Phaser:** `LOAD_LEVEL`, `PLAYER_PROFILE_UPDATED`, `PLAYER_COLOR_CHANGED`, `DEPLOY_RESULT`, `DEPLOY_ERROR`, `SET_INPUT_PAUSED`, `PLAYER_REVIVE`, `TOUCH_MOVE`, `TOUCH_ACTION`, `TOUCH_DROP`, `TOUCH_PING`, `COOP_REMOTE_EVENT`, `COOP_MEMBERS_UPDATED`.
- **Phaser → React:** `DEPLOY_REQUEST`, `TIME_EXPIRED`, `LEVEL_TIMER_TICK`, `HURRY_UP_TRIGGERED`, `ANTI_CHARACTER_SPAWNED`, `PLAYER_CAUGHT`, `PLAYER_HEALTH_UPDATED`, `PLAYER_DEFEATED`, `SLOTS_UPDATED`, `HINT_COLLECTED`, `ACTION_PROMPT`, `INTERACTION_STATE`, `COOP_LOCAL_EVENT`.

Always subscribe in `useEffect` (React) or `create()` (Phaser) and unsubscribe in cleanup / `onShutdown()`.

---

## 6. Data flow: answer security

```
content/levels/level-01..10.json (full LevelSpec with answer)
  ├── build-time scripts/export-public-levels.ts → toPublicLevel() → src/data/generated-public-levels.ts (NO answer)
  └── bundled server-side into submit-deploy Lambda

generate-level Lambda (Bedrock Converse / procedural fallback)
  ├── writes full LevelSpec (with answer) → CDK SecureInfra DynamoDB LevelAnswers (IAM-only)
  └── writes LevelPublic (NO answer) → AppSync GeneratedLevel + returns LevelPublic to client

submit-deploy Lambda
  ├── validates Cognito JWT + unlock order + attemptsLeft (< 3)
  ├── reads answer from static bundle or LevelAnswers (IAM GetItem)
  ├── runs checkPlacements() + scoreFor() from shared/
  └── returns { stars, score, correct, total, wrongSlotIds, isNewBest } (NEVER answer)
```

Verify zero leaks after build: `grep -rn '"answer"' dist/` must return 0 matches.

---

## 7. TypeScript paths

- From `src/`: import from `'shared/...'` or relative `'../../shared/...'`.
- From `amplify/functions/`: always use relative paths `'../../../shared/...'` (outside Vite alias scope).
- Type-check both: `npm run typecheck` and `npm run typecheck:amplify`.

---

## 8. Testing conventions

- **Framework:** Vitest (`npm test` → `vitest run`).
- **Scope (`vite.config.ts`):** `shared/**/*.test.ts`, `src/**/*.test.ts`, `amplify/**/*.test.ts` — currently **9 test files, 54 passing tests**:
  - `shared/level-spec.test.ts` (11)
  - `shared/scoring.test.ts` (14)
  - `shared/hazard-rules.test.ts` (6)
  - `shared/coop-protocol.test.ts` (3)
  - `shared/procedural-level.test.ts` (2)
  - `src/data/services.test.ts` (6)
  - `src/game/layout-engine.test.ts` (4)
  - `src/game/touch-input.test.ts` (5)
  - `amplify/auth/verification-email.test.ts` (3)
- Do not mock away Zod validation; test real schemas and boundary conditions.

---

## 9. AWS infrastructure

Everything is unified under **Amplify Gen 2 + AWS CDK** in `amplify/backend.ts` (no separate SAM deployment needed):

- **Amplify Auth:** Cognito User Pool + custom 8-bit HTML verification email (`amplify/auth/`).
- **Amplify Data:** AppSync GraphQL + `NONE_DS` WebSockets + DynamoDB (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`).
- **Amplify Functions:** `submit-deploy` and `generate-level` Lambdas.
- **CDK Stack `SecureInfra`:** IAM-only `LevelAnswers` and `RateLimit` (TTL 2h) DynamoDB tables.
- **CDK Stack `Observability`:** CloudWatch Lambda error alarm (`Errors >= 5` in 5 min).
- **Amplify Hosting:** CloudFront + S3 serving `dist/` (`< 3.5 MB`) at `https://main.d1ak40tcjhemza.amplifyapp.com/`.
- **AWS Budgets:** Configured in the AWS Console for `$0` cost alerting.
