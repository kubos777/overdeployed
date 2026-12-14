# Arquitectura — Overdeployed

## Diagrama

![Diagrama de Arquitectura Cloud AWS — Overdeployed](architecture-diagram.png)

```mermaid
flowchart TD
    subgraph Cliente["Cliente (Navegador — Escritorio & Móvil)"]
        React["Vite + React 18\n(AuthGate, SpaceBackdrop, StartScreen, Co-op, HUD, TouchControls, Leaderboard)"]
        Phaser["Phaser 3 (1440x820 FIT)\n(Mundo 2D pixel-art, laberintos, enemigos, audio chiptune 8-bit)"]
        React <-->|gameEvents TypedEmitter| Phaser
    end

    subgraph Hosting["AWS Amplify Hosting"]
        CF["Amazon CloudFront\n(CDN global)"]
        S3["Amazon S3\n(assets estáticos · dist 3.5 MB)"]
        CF --> S3
    end

    React -->|HTTPS| CF

    subgraph Auth["Autenticación"]
        Cognito["Amazon Cognito\nUser Pool\n(email + contraseña\n+ correo retro HTML 8-bit)"]
    end

    React -->|Amplify Auth SDK| Cognito

    subgraph API["API GraphQL & Realtime (Amplify Gen 2)"]
        AppSync["AWS AppSync\n(GraphQL + WebSockets NONE_DS Co-op)"]
        DynAmplify["Amazon DynamoDB\nPlayerProfile · LevelProgress\nLeaderboardEntry · GeneratedLevel · CoopRoom"]
        AppSync --> DynAmplify
    end

    React <-->|WebSocket onRoomEvent / GraphQL| AppSync
    AppSync -->|Cognito authorizer| Cognito

    subgraph Backend["Funciones Lambda (stack data)"]
        SubmitDeploy["Lambda: submit-deploy\n(valida colocaciones,\ncalcula puntaje y estrellas)"]
        GenerateLevel["Lambda: generate-level\n(Bedrock Converse API + fallback procedural $0)"]
    end

    AppSync -->|resolver| SubmitDeploy
    AppSync -->|resolver| GenerateLevel

    subgraph Secure["Stack CDK SecureInfra (solo IAM)"]
        DynAnswers["Amazon DynamoDB\nLevelAnswers (PK: levelId)\n— respuestas de retos —"]
        DynRate["Amazon DynamoDB\nRateLimit (TTL 2h)\n— máx 5 req/h/usuario —"]
    end

    SubmitDeploy -->|IAM GetItem| DynAnswers
    GenerateLevel -->|IAM PutItem| DynAnswers
    GenerateLevel -->|IAM UpdateItem| DynRate

    subgraph AI["Inteligencia Artificial"]
        Bedrock["Amazon Bedrock\nConverse API\n(BEDROCK_MODEL_ID env)"]
    end

    GenerateLevel -->|bedrock:InvokeModel\nmínimo privilegio IAM| Bedrock

    subgraph Obs["Stack CDK Observability"]
        CW["Amazon CloudWatch\nLogs + Métricas Lambda"]
        Alarm["CloudWatch Alarm\n(Errors >= 5 en 5 min)"]
        Budgets["AWS Budgets\n(alerta de costo en consola)"]
    end

    SubmitDeploy --> CW
    GenerateLevel --> CW
    CW --> Alarm
```

## Servicios AWS y su rol (11 servicios en producción)

| Servicio | Rol en el juego | Free-tier / Créditos |
|---|---|---|
| **Amplify Hosting** | Sirve la SPA (Vite build, `3.5 MB`) vía CloudFront + S3 con CI/CD en `main` (`https://main.d1ak40tcjhemza.amplifyapp.com/`) | ✅ Capa gratuita / créditos |
| **Amazon CloudFront** | CDN global HTTPS para el bundle, sprites 8-bit y 34 SVG oficiales de AWS (< 5 MB) | ✅ 1 TB transfer / mes |
| **Amazon S3** | Almacenamiento de activos estáticos y builds gestionados por Amplify Hosting | ✅ Capa gratuita |
| **Amazon Cognito** | Registro y login de jugadores (email + contraseña) con correo de verificación retro 8-bit en HTML (`amplify/auth/verification-email.ts`) | ✅ 50 000 MAU |
| **AWS AppSync** | API GraphQL y WebSockets en tiempo real (`publishRoomEvent` / `onRoomEvent` sobre `NONE_DS`) para Co-op hasta 4 pilotos, perfil y leaderboard | ✅ 250 000 ops / mes |
| **Amazon DynamoDB** | 5 tablas Amplify (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`, `CoopRoom`) + tablas CDK `LevelAnswers` y `RateLimit` | ✅ 25 GB, 25 WCU/RCU Always Free |
| **AWS Lambda (`submit-deploy`)** | Valida colocaciones en servidor contra `answer`, calcula estrellas/puntaje, desbloquea sectores y actualiza el leaderboard | ✅ 1 M invocaciones / mes Always Free |
| **AWS Lambda (`generate-level`)** | Genera retos dinámicos con Bedrock (con telemetría de tokens y tema chiptune propio) + fallback procedural `$0` | ✅ 1 M invocaciones / mes Always Free |
| **Amazon Bedrock** | Converse API (`BEDROCK_MODEL_ID` por env, caché en DynamoDB + límite 5 req/h/usuario) | ⚠️ Uso acotado con caché y fallback |
| **Amazon CloudWatch** | Logs de Lambdas + alarma `AWSArchitectQuestLambdaErrors` (`Errors >= 5` en 5 min) | ✅ 5 GB logs, 10 alarmas |
| **AWS Budgets** | Alerta preventiva cuando el gasto supera el umbral configurado en consola | ✅ 2 presupuestos gratis |
| **AWS IAM** | Mínimo privilegio: `submit-deploy` solo `GetItem` en `LevelAnswers`; `generate-level` solo `PutItem` en `LevelAnswers`, `UpdateItem` en `RateLimit` e `InvokeModel` sobre `BEDROCK_MODEL_ID` | N/A (sin costo) |

## Decisiones de diseño

- **Respuestas correctas nunca viajan al cliente:**
  - Los 10 niveles fijos se exportan a `src/data/generated-public-levels.ts` mediante `toPublicLevel()` (omitiendo `answer`) y sus respuestas completas viven únicamente en el bundle de la Lambda `submit-deploy`.
  - Los niveles generados dinámicamente guardan su `LevelPublic` en `GeneratedLevel` y su `LevelSpec` completo en `LevelAnswers` (accesible solo por IAM desde Lambda).
- **Infraestructura 100 % unificada en Amplify Gen 2:** `amplify/backend.ts` crea los stacks CDK `SecureInfra` y `Observability` junto a `auth`, `data` y `functions`, evitando múltiples despliegues manuales o servidores EC2.
- **Co-op en tiempo real sin servidores dedicados:** usa un resolver ligero `NONE_DS` de AppSync para difundir posiciones, colocaciones, pings y temporizador sincronizado (`startedAt`) entre hasta 4 pilotos por sala (`CoopRoom`).
- **Modo local seguro sin costo:** En `npm run dev`, un middleware de Vite valida `submit-deploy` y genera retos procedurales en Node.js sin exponer `answer` al navegador.
