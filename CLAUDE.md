# CLAUDE.md — AWS Architect Quest

---

## 1. Project summary

2D top-down educational game for the CódigoFacilito AWS Hackathon (deadline December 14, 2026). Players place AWS service cards into architecture diagram slots, then trigger a server-side Deploy that validates placements and returns a score. Stack: Vite + React 18 + Phaser 3 + TypeScript strict (client); Amplify Gen 2 — Cognito, AppSync, DynamoDB, Lambda (backend); Amazon Bedrock Converse API (AI level generation). The critical invariant: correct answers live only in a DynamoDB table accessible exclusively via IAM from the `submit-deploy` Lambda; they never travel to the client.

---

## 2. Critical invariants — check every proposed change against these

- [ ] Does the change send `answer` or any slot-to-serviceId mapping to the client? → **Reject.**
- [ ] Does the change introduce `any` without an inline justification comment? → **Fix.**
- [ ] Does the change add a secret, key, or account ID to source code? → **Reject.**
- [ ] Does the change add IAM permissions beyond what the function strictly needs? → **Narrow scope.**
- [ ] Does the change add or modify `shared/level-spec.ts` or `shared/scoring.ts` without updating tests? → **Add tests first.**
- [ ] Does the change add a `serviceId` to a level that is not in `content/services.json`? → **Add to catalog first.**
- [ ] Does the change skip running `npm run validate:levels` after editing a level JSON? → **Run it.**
- [ ] Does the change implement features from a spec whose `design.md` doesn't exist yet? → **Stop.**

---

## 3. File map with ownership

### Core — analyze before touching

| File | Why it's core |
|------|--------------|
| `shared/level-spec.ts` | Zod schemas used by Lambda + client + test; changing a type here breaks both |
| `shared/scoring.ts` | Pure scoring logic; has Vitest tests that must keep passing |
| `src/game/events.ts` | TypedEventEmitter contract between React and Phaser; both sides must agree |
| `amplify/data/resource.ts` | AppSync schema; a model change requires a sandbox redeploy |
| `infrastructure/template.yaml` | SAM template for `LevelAnswers` table and CloudWatch alarm |

### Extensible — follow existing patterns

| File | Pattern to follow |
|------|------------------|
| `src/game/scenes/LevelScene.ts` | Add entities following `SlotState`/`CardState` pattern; keep `update()` delegating to private methods |
| `src/ui/Hud.tsx` | Subscribe to `gameEvents` in `useEffect`, always clean up with `gameEvents.off()` |
| `amplify/functions/submit-deploy/handler.ts` | Use `checkPlacements()` and `scoreFor()` from `shared/`; never read `answer` from client input |
| `content/services.json` | Additive only; never change an existing `id` |

### Generatable — create from scratch per spec

| File | Generator |
|------|-----------|
| `content/levels/level-NN.json` | Use `aws-level-author` Kiro skill; run `validate:levels` after |
| `src/ui/GrimorioPanel.tsx` | Per `grimorio-hints` spec design |
| `src/game/entities/HintOrb.ts` | Per `grimorio-hints` spec design |
| `amplify/functions/generate-level/handler.ts` | Per `ai-levels` spec design |
| `docs/kiro-journey.md`, `docs/demo-script.md`, `docs/credits.md` | Per `polish-demo` spec |

---

## 4. Current implementation state

### Done

- `shared/level-spec.ts` — full zod schema with cross-field validation, `toPublicLevel()`, `checkPlacements()`
- `shared/scoring.ts` — `starsFor()`, `timeBonus()`, `scoreFor()`, `unlocksNext()` with Vitest tests
- `scripts/validate-levels.ts` — validates all level JSONs against schema and catalog; exits with code 1 on failure
- `content/levels/level-01.json` — level 1 (Proyectos, equipo y gastos), 5 slots, 8 cards, 3 decoys
- `content/services.json` — 34 AWS services in catalog
- `src/game/events.ts` — `TypedEventEmitter`, `GameEventMap`, singleton `gameEvents`
- `src/game/config.ts` — Phaser 960×640, scenes `[BootScene, LevelScene]`
- `src/game/scenes/BootScene.ts` — loads catalog, registers `mockLevel01`, starts LevelScene
- `src/game/scenes/LevelScene.ts` — full playable scene: diagram render, card scatter, WASD movement, [E] pickup/place, [Q] drop, DEPLOY hold
- `src/ui/Hud.tsx` — timer, slot counter, Grimorio stub, exit stub
- `src/App.tsx` — mounts Phaser game, overlays Hud
- `src/data/services.ts` — `loadServiceCatalog()`, `resolveIcon()`
- `src/data/mock-level.ts` — parses level-01 and strips answer (temporary until backend)
- `amplify/auth/resource.ts` — Cognito with email login
- `amplify/data/resource.ts` — `PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel` models
- `amplify/backend.ts` — wires auth + data
- `infrastructure/template.yaml` — SAM: `LevelAnswers` table, `LambdaAccessPolicy`, `LambdaErrorAlarm`
- `docs/architecture.md` — Mermaid architecture diagram + services table

### Pending (placeholder handlers)

- `amplify/functions/submit-deploy/handler.ts` — returns stub; full implementation requires `backend` spec
- `amplify/functions/generate-level/handler.ts` — returns stub; full implementation requires `ai-levels` spec

### Not started

- Levels 2–10 (`content/levels/level-02.json` through `level-10.json`)
- Auth gate + lobby + character editor (`src/ui/AuthGate.tsx`, `Lobby.tsx`, `CharacterEditor.tsx`)
- Level map with lock/star display (`src/ui/LevelMap.tsx`)
- Leaderboard UI (`src/ui/Leaderboard.tsx`)
- Grimorio panel + HintOrb entity (`src/ui/GrimorioPanel.tsx`, `src/game/entities/HintOrb.ts`)
- Bedrock level generation (Lambda + React trigger)
- Tutorial, sound effects, star animation
- `docs/kiro-journey.md`, `docs/demo-script.md`, `docs/credits.md`

---

## 5. Event contract

Full source: `src/game/events.ts`

```typescript
export interface DeployResultPayload {
  stars: number       // 0 | 1 | 2 | 3
  score: number       // ≥ 0
  wrongSlotIds: string[]
  correct: number
  total: number
}

export type GameEventMap = {
  // React → Phaser
  LOAD_LEVEL: LevelPublic                        // load and restart LevelScene with new level
  PLAYER_COLOR_CHANGED: { color: string }        // update player sprite color

  // Phaser → React
  DEPLOY_REQUEST: { placements: Record<string, string> }  // slotId → cardId
  DEPLOY_RESULT: DeployResultPayload             // server validation result
  LEVEL_TIMER_TICK: { elapsed: number }          // integer seconds since level start
  SLOTS_UPDATED: { filled: number; total: number }
  HINT_COLLECTED: { hintId: string }
}
```

Usage pattern (React side):
```typescript
useEffect(() => {
  const handler = (data: GameEventMap['DEPLOY_RESULT']) => { /* ... */ }
  gameEvents.on('DEPLOY_RESULT', handler)
  return () => gameEvents.off('DEPLOY_RESULT', handler)
}, [])
```

Usage pattern (Phaser side):
```typescript
// In create():
gameEvents.on('LOAD_LEVEL', this.onLoadLevel)
// In shutdown():
gameEvents.off('LOAD_LEVEL', this.onLoadLevel)
// Emit:
gameEvents.emit('DEPLOY_REQUEST', { placements: { ...this.placements } })
```

---

## 6. Data flow: answer security

```
content/levels/level-NN.json (full LevelSpec, includes answer)
        |
        | read at build time / by Lambda only
        v
infrastructure/template.yaml → DynamoDB LevelAnswers table
        |                       (PK: levelId, attr: answer JSON)
        |                       IAM policy: only submit-deploy Lambda can GetItem/Query
        v
submit-deploy Lambda (handler.ts)
        |
        | 1. receives: { levelId, placements: Record<slotId, cardId>, elapsedSec, failedDeploys }
        | 2. reads answer from DynamoDB LevelAnswers (IAM GetItem)
        | 3. calls checkPlacements(spec, placements) → { correct, total, wrongSlotIds }
        | 4. calls scoreFor({ correct, total, elapsedSec, parTimeSec, failedDeploys })
        | 5. returns: { stars, score, correct, total, wrongSlotIds }
        |             ← answer field is NEVER included in this response
        v
React client (src/ui/)
        |
        | receives DeployResultPayload (no answer, no correct serviceIds)
        | emits DEPLOY_RESULT to Phaser via gameEvents
        v
LevelScene
        | marks wrongSlotIds in red, correct slots in green
        | does NOT know which service was correct
```

The client builds `LevelPublic` from `toPublicLevel(spec)` which strips `answer` with:
```typescript
const { answer: _answer, ...rest } = spec
return rest
```

The `src/data/mock-level.ts` already applies this. When the backend is wired, the GraphQL resolver must return only the `LevelPublic` shape.

---

## 7. TypeScript paths

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "shared/*": ["./shared/*"]
    }
  },
  "include": ["src", "shared"]
}
```

`vite.config.ts`:
```typescript
resolve: {
  alias: {
    shared: resolve(__dirname, 'shared'),
  },
}
```

**Correct import from `src/`:**
```typescript
import { LevelSpecSchema } from 'shared/level-spec'
// or with relative path:
import { LevelSpecSchema } from '../../shared/level-spec'
```

**Correct import from `amplify/functions/`:**
```typescript
// Lambda functions are outside the Vite alias scope; use relative paths:
import { checkPlacements, starsFor } from '../../../shared/level-spec'
```

Do not propose `@shared/`, `~/shared/`, or any other alias that isn't configured here.

---

## 8. Testing conventions

**Framework:** Vitest 2.1.0

**What is tested:** `shared/` logic only. The game engine (Phaser), React components, and Lambda handlers are not unit-tested; they are validated by manual smoke tests and the CI build.

**Where tests live:** `shared/*.test.ts` (e.g., `shared/scoring.test.ts`)

**Run tests:**
```bash
npm test          # single-run, all tests
npx vitest run    # equivalent
```

**What to test when modifying `shared/`:**
- Every public function exported from the modified file
- Boundary values: 0 %, 50 %, 75 %, 100 % accuracy; elapsed = parTimeSec; elapsed = 3×parTimeSec
- Invalid inputs that the zod schema should reject

**Do not:**
- Write tests that import from `src/` or `amplify/`
- Use `vi.mock()` to skip validation — test against real zod schemas
- Leave a failing test in the commit

---

## 9. AWS infrastructure

Two separate systems manage AWS resources. Do not mix them.

### Amplify Gen 2 (`amplify/` directory)

Managed by `npx ampx sandbox` (dev) and Amplify Hosting CI/CD (production).

| Resource | File |
|----------|------|
| Cognito User Pool | `amplify/auth/resource.ts` |
| AppSync API + DynamoDB tables | `amplify/data/resource.ts` |
| Lambda submit-deploy | `amplify/functions/submit-deploy/` |
| Lambda generate-level | `amplify/functions/generate-level/` |

**Tables created by Amplify:** `PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`

### SAM template (`infrastructure/template.yaml`)

Deployed separately with `sam deploy`. Manages resources that Amplify cannot create directly.

| Resource | Reason for SAM |
|----------|---------------|
| `LevelAnswers` DynamoDB table | Must be IAM-only; cannot have an AppSync resolver |
| `LambdaAccessPolicy` | Grants `submit-deploy` Lambda `GetItem`/`Query` on `LevelAnswers` |
| `LambdaErrorAlarm` | CloudWatch alarm on Lambda `Errors` metric ≥ 5 in 5 min |

**AWS Budgets** is not in the SAM template (CloudFormation does not support it). Configure the cost alert manually from the AWS Budgets console.

The SAM `SubmitDeployFunctionArn` parameter must be updated with the real ARN after the first Amplify deployment.

---

## 10. Open tasks by spec

### backend (high priority — blocks full playability)
- Implement `submit-deploy` Lambda: read answer from `LevelAnswers` table, call `checkPlacements()` + `scoreFor()`, update `LevelProgress` + `LeaderboardEntry`, return `DeployResultPayload`
- Implement AppSync mutations that invoke Lambda (custom resolver or HTTP datasource)
- Wire `src/App.tsx` with `AuthGate` (Cognito Authenticator)
- Implement `PlayerProfile` creation on first login
- Implement level map with locked/starred display using `LevelProgress`
- Implement leaderboard query and UI
- Remove `src/data/mock-level.ts` once backend serves levels

### levels 2–10 (content — can be done in parallel)
- Create `content/levels/level-02.json` through `level-10.json`
- Topics per product spec: Agentes IA + AWS · Cómputo · Almacenamiento y BD · Frontend auth y redes · Amplify · IA generativa · Prototipo a producción · Jefe arquitectura combinada · Jefe final producción completa
- Use `aws-level-author` Kiro skill; run `npm run validate:levels` after each pair

### grimorio-hints
- `HintOrb` Phaser entity: spawn every 12 s, max 3, visible 6 s, blink last 2 s, fade
- Collect on player contact → show hint bubble → emit `HINT_COLLECTED`
- `GrimorioPanel` React component: list collected hints, search/filter
- Persist `hintsUnlocked[]` in `PlayerProfile` via AppSync

### ai-levels
- Implement `generate-level` Lambda with Bedrock Converse API
- Validate LLM output with `LevelSpecSchema`, retry up to 2 times on failure
- Cache valid generated levels in `GeneratedLevel` table
- Fallback to a hand-written level if Bedrock fails
- Rate-limit to 5 requests/user/hour
- Minimum-privilege IAM: only `bedrock:InvokeModel` on `BEDROCK_MODEL_ID`

### polish-demo
- 30-second interactive tutorial on first play
- Sound effects: pick up, place, correct, error, victory; [M] mute toggle
- Star animation on result screen
- `docs/kiro-journey.md` with screenshots of Kiro usage
- `docs/demo-script.md` for 2-minute demo video
- `docs/credits.md` with all third-party asset attributions
- Smoke test: register → level 1 → Deploy → leaderboard
