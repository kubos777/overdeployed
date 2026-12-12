# AGENTS.md — AWS Architect Quest

Reference document for AI agents (Kiro, Claude, Copilot, Cursor, etc.) working in this repo. Read this before making any change.

---

## 1. What this project is

**AWS Architect Quest** is a 2D top-down educational game built for the CódigoFacilito AWS Hackathon (Videojuegos category, deadline December 14, 2026). One developer, solo-built with Kiro.

Gameplay: a diagram with empty slots sits at the center of a Phaser scene. AWS service cards (correct answers and decoys) are scattered across the map. The player collects one card at a time and places it in the matching slot. When done, they walk to the DEPLOY station and hold [E] to submit — a Lambda validates the placements server-side, returns stars and a score, and updates the leaderboard.

**Stack:** Vite + React 18 + TypeScript strict + Phaser 3 (client), AWS Amplify Gen 2 — Cognito + AppSync + DynamoDB + Lambda (backend), Amazon Bedrock Converse API (AI level generation), Amplify Hosting + CloudFront (hosting), SAM template for LevelAnswers table + CloudWatch alarm (supplementary infra).

**Goal:** a stranger opens the URL, registers, plays all 10 levels without errors, and sees their score on the leaderboard.

---

## 2. Golden rules — never violate these

| # | Rule |
|---|------|
| 1 | **`answer` NEVER reaches the client.** The client receives `LevelPublic` (which omits `answer`). Validation happens exclusively inside the `submit-deploy` Lambda, which reads from the `LevelAnswers` DynamoDB table that is inaccessible via any public API. |
| 2 | **TypeScript `strict` with no `any`.** If `any` is truly unavoidable, add an inline comment explaining why. The build command (`npm run build`) runs `tsc --noEmit` first; it must pass clean. |
| 3 | **No secrets in the repo or in the client.** All configuration goes through environment variables or Amplify parameters. `BEDROCK_MODEL_ID` is read from the Lambda environment, never hardcoded. |
| 4 | **Minimum-privilege IAM.** The `generate-level` Lambda may only call `bedrock:InvokeModel`/`Converse` on the single model configured in `BEDROCK_MODEL_ID`. The `submit-deploy` Lambda may only `GetItem`/`Query` the `LevelAnswers` table. |
| 5 | **Code in English, UI text in Spanish (Mexico).** Identifiers, comments, file names, and type names are English. Every string a player reads is Spanish. |
| 6 | **All external input and all LLM output validated with zod.** The canonical schema is `shared/level-spec.ts`. |
| 7 | **Shared logic lives in `shared/`.** Both `src/` and `amplify/functions/` import from `shared/`. Never duplicate scoring or validation logic. |
| 8 | **One spec at a time, one task per commit.** Do not implement features that belong to a future spec. |

---

## 3. Repo map

| Path | Purpose | Modify freely? |
|------|---------|----------------|
| `shared/level-spec.ts` | Zod schemas (`LevelSpecSchema`, `ServiceSchema`), `toPublicLevel()`, `checkPlacements()`, types | ⚠️ Core — changes affect Lambda + client + tests |
| `shared/scoring.ts` | `starsFor()`, `scoreFor()`, `timeBonus()`, `unlocksNext()` | ⚠️ Core — has Vitest tests |
| `shared/*.test.ts` | Vitest unit tests for shared logic | ✅ Extend, never delete |
| `content/services.json` | Master catalog of AWS services (id, name, category, oneLiner) | ✅ Additive only |
| `content/levels/level-01.json` | Level 1 spec with correct `answer` (server-side only) | ⚠️ Run `validate:levels` after edit |
| `content/levels/level-NN.json` | Levels 2–10 (pending) | ✅ Create using the `aws-level-author` skill |
| `scripts/validate-levels.ts` | CLI that validates all level JSONs against the schema and catalog | ✅ Read-only unless schema changes |
| `src/game/events.ts` | `TypedEventEmitter`, `GameEventMap`, singleton `gameEvents` | ⚠️ Contract between React and Phaser |
| `src/game/config.ts` | `GAME_CONFIG` for Phaser (960×640, scenes list) | ✅ |
| `src/game/scenes/BootScene.ts` | Loads catalog, puts `mockLevel01` in registry, starts LevelScene | ✅ Will be replaced when backend connects |
| `src/game/scenes/LevelScene.ts` | Main game scene: diagram, cards, player, DEPLOY station | ⚠️ Large; follow existing patterns |
| `src/data/services.ts` | `loadServiceCatalog()` and `resolveIcon()` | ✅ |
| `src/data/mock-level.ts` | Imports level-01, strips answer, exports `mockLevel01` | ✅ Temporary; removed when backend is live |
| `src/ui/Hud.tsx` | React HUD overlay (timer, slot counter, Grimorio, exit) | ✅ |
| `src/App.tsx` | Mounts Phaser game and overlays `<Hud />` | ⚠️ Will grow with auth/lobby wiring |
| `amplify/backend.ts` | Amplify backend definition (auth + data) | ⚠️ Needs to add Lambda functions |
| `amplify/auth/resource.ts` | Cognito config (email login) | ✅ |
| `amplify/data/resource.ts` | AppSync/DynamoDB models: `PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel` | ⚠️ Schema changes require sandbox redeploy |
| `amplify/functions/submit-deploy/handler.ts` | Lambda placeholder — validation logic pending | 🔧 Implement per backend spec |
| `amplify/functions/generate-level/handler.ts` | Lambda placeholder — Bedrock integration pending | 🔧 Implement per ai-levels spec |
| `infrastructure/template.yaml` | SAM template: `LevelAnswers` DynamoDB table, IAM policy, CloudWatch alarm | ⚠️ Deploy separately with `sam deploy` |
| `docs/architecture.md` | Full architecture diagram (Mermaid) + services table | ✅ |
| `.kiro/specs/*/` | Kiro spec files (requirements, design, tasks) | 📖 Read-only reference |
| `.kiro/steering/` | Always-on rules injected into every Kiro prompt | 📖 Read-only reference |
| `vite.config.ts` | Vite + Vitest config, `shared/` alias | ✅ |
| `tsconfig.json` | TypeScript strict config, `paths` alias for `shared/*` | ✅ |
| `package.json` | npm scripts and dependencies | ⚠️ Check before adding a dependency |

---

## 4. Tech stack

| Layer | Tech | Version |
|-------|------|---------|
| Client runtime | React | 18.3.1 |
| Client runtime | Phaser | 3.87.0 |
| Client runtime | TypeScript | 5.6.0 |
| Client runtime | Vite | 5.4.9 |
| Client runtime | zod | 3.23.8 |
| Client runtime | aws-amplify | 6.6.0 |
| Client runtime | @aws-amplify/ui-react | 6.5.0 |
| Backend | @aws-amplify/backend | 1.6.0 |
| Backend | @aws-amplify/backend-cli | 1.4.0 |
| Testing | Vitest | 2.1.0 |
| Scripting | tsx | 4.19.0 |
| Auth | Amazon Cognito (email + password) | — |
| API | AWS AppSync (GraphQL) | — |
| DB | Amazon DynamoDB (Amplify-managed + SAM) | — |
| Functions | AWS Lambda (Node.js, TypeScript) | — |
| AI | Amazon Bedrock Converse API | model via env |
| Hosting | Amplify Hosting → CloudFront + S3 | — |
| Observability | CloudWatch logs + alarm | — |
| Budgets | AWS Budgets (configure from console) | — |

---

## 5. Essential commands

```bash
# Install dependencies
npm install

# Start dev server (Vite HMR on http://localhost:5173)
npm run dev

# Type-check without emitting
npm run typecheck

# Build (runs typecheck first, then Vite build)
npm run build

# Run all Vitest unit tests (single-run mode)
npm test

# Validate all level JSON files against schema + catalog
npm run validate:levels

# Start Amplify sandbox (deploys backend resources to your AWS account)
npx ampx sandbox

# Deploy SAM template (LevelAnswers table + CloudWatch alarm)
sam build && sam deploy --guided
```

The dev server starts at `http://localhost:5173`. The Phaser canvas is 960×640 centered on the page. No auth is wired yet — BootScene loads `mockLevel01` directly.

---

## 6. Architecture in one page

```mermaid
flowchart TD
    subgraph Client["Client (Browser)"]
        React["Vite + React 18\n(UI: lobby, HUD, leaderboard)"]
        Phaser["Phaser 3\n(2D game world)"]
        React <-->|gameEvents TypedEmitter| Phaser
    end

    subgraph Hosting["AWS Amplify Hosting"]
        CF["Amazon CloudFront\n(global CDN)"]
        S3["Amazon S3\n(static assets)"]
        CF --> S3
    end

    React -->|HTTPS| CF

    subgraph Auth["Authentication"]
        Cognito["Amazon Cognito\nUser Pool\n(email + password)"]
    end

    React -->|Amplify Auth SDK| Cognito

    subgraph API["GraphQL API"]
        AppSync["AWS AppSync\n(GraphQL API)"]
        DynAmplify["Amazon DynamoDB\nPlayerProfile\nLevelProgress\nLeaderboardEntry\nGeneratedLevel"]
        AppSync --> DynAmplify
    end

    React -->|aws-amplify GraphQL client| AppSync
    AppSync -->|Cognito authorizer| Cognito

    subgraph Lambdas["Lambda Functions"]
        SubmitDeploy["submit-deploy\n(validate placements,\ncalculate score)"]
        GenerateLevel["generate-level\n(Bedrock level gen)"]
    end

    React -->|AppSync mutation| SubmitDeploy
    React -->|AppSync mutation| GenerateLevel

    subgraph Secure["Secure data (server-only)"]
        DynAnswers["DynamoDB LevelAnswers\n(PK: levelId)\n— correct answers —\nIAM-only access"]
    end

    SubmitDeploy -->|IAM GetItem/Query| DynAnswers

    subgraph AI["AI"]
        Bedrock["Amazon Bedrock\nConverse API\n(BEDROCK_MODEL_ID env)"]
    end

    GenerateLevel -->|bedrock:InvokeModel\nminimum-privilege IAM| Bedrock

    subgraph Obs["Observability"]
        CW["CloudWatch\nLogs + Lambda Metrics"]
        Alarm["CloudWatch Alarm\n(Errors >= 5 in 5 min)"]
        Budgets["AWS Budgets\n(cost alert, via console)"]
    end

    SubmitDeploy --> CW
    GenerateLevel --> CW
    CW --> Alarm
```

---

## 7. Specs status

| Spec | Status | Key files |
|------|--------|-----------|
| `level-engine` | ✅ Implemented | `shared/level-spec.ts`, `shared/scoring.ts`, `scripts/validate-levels.ts` |
| `game-core` | ✅ Implemented (playable milestone) | `src/game/scenes/LevelScene.ts`, `src/game/scenes/BootScene.ts`, `src/ui/Hud.tsx`, `src/App.tsx`, `src/game/events.ts` |
| `backend` | ⏳ Pending | `amplify/functions/submit-deploy/handler.ts`, `amplify/data/resource.ts`, `amplify/backend.ts` |
| `grimorio-hints` | ⏳ Pending | `src/ui/` (GrimorioPanel), `src/game/entities/` (HintOrb), `amplify/data/resource.ts` |
| `ai-levels` | ⏳ Pending | `amplify/functions/generate-level/handler.ts`, `amplify/backend.ts` |
| `polish-demo` | ⏳ Pending | `docs/`, `src/ui/`, sound assets |
| Levels 2–10 | ⏳ Pending | `content/levels/level-02.json` … `level-10.json` |

---

## 8. Commit conventions

Format: `<type>: <short imperative description>`

```
feat: add HintOrb entity with fade-out timer
fix: prevent double DEPLOY_REQUEST on rapid E press
chore: add level-02 and level-03 JSON files
docs: update architecture diagram with LevelAnswers flow
refactor: extract placement validation into shared helper
```

One task = one commit. Do not bundle unrelated changes. Run `npm run typecheck` and `npm test` before every commit. If the commit touches level JSON files, also run `npm run validate:levels`.

---

## 9. What NOT to do

- Do not send `answer` to the client under any circumstance — not in a GraphQL response, not in a Lambda return value, not in a console.log.
- Do not add `any` to TypeScript without an inline justification comment.
- Do not hardcode `BEDROCK_MODEL_ID`, AWS account IDs, or any secret anywhere in source code.
- Do not add IAM permissions broader than what a function strictly needs.
- Do not start implementing a spec before its `design.md` exists and has been approved.
- Do not modify `shared/level-spec.ts` or `shared/scoring.ts` without updating their tests.
- Do not add a service to a level if it is not in `content/services.json`.
- Do not skip `npm run validate:levels` after editing any `content/levels/*.json`.
- Do not push directly to `main` or open PRs from this machine — the caller handles integration.
- Do not start a dev server or watch mode during automated work; use single-run commands.
- Do not add decoys to levels without first adding the service to `content/services.json`.
- Do not break existing Vitest tests to make a new feature pass.

---

## 10. How to add a new level

Follow these steps exactly:

1. **Copy the structure** from `content/levels/level-01.json`. The new file must be named `level-NN.json` where `NN` is the two-digit order number (e.g., `level-02.json`).

2. **Fill all required fields:**
   - `id`: `"level-NN"` (lowercase, matches filename)
   - `order`: integer matching `NN`
   - `topic`, `title`, `story`: Spanish, topic from the product roadmap
   - `difficulty`: 1–10 (increases with level order)
   - `parTimeSec`: 90 for level 1, increase for later levels
   - `slots`: 3–12 entries, normalized `x/y` in [0,1], descriptive `role` in Spanish
   - `edges`: connect slots with optional Spanish `label`
   - `cards`: correct services + at least 2 decoys; all `serviceId` values must exist in `content/services.json`
   - `answer`: maps every `slotId` to exactly one `cardId`; no service repeated across slots
   - `hints`: at least 1 per level, ≤ 140 chars, Spanish, no direct slot spoilers

3. **Validate:**
   ```bash
   npm run validate:levels
   ```
   Fix any reported errors before continuing. The script exits with code 1 on failure.

4. **Commit:**
   ```bash
   git add content/levels/level-NN.json
   git commit -m "chore: add level-NN (<topic>)"
   ```

Use the `aws-level-author` Kiro skill to generate and balance levels automatically.
