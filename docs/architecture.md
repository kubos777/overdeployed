# Arquitectura — Overdeployed

## Diagrama

```mermaid
flowchart TD
    subgraph Cliente["Cliente (Navegador)"]
        React["Vite + React 18\n(AuthGate, Mapa, HUD, Grimorio, Leaderboard)"]
        Phaser["Phaser 3\n(Mundo 2D pixel-art procedural)"]
        React <-->|gameEvents TypedEmitter| Phaser
    end

    subgraph Hosting["AWS Amplify Hosting"]
        CF["Amazon CloudFront\n(CDN global)"]
        S3["Amazon S3\n(assets estáticos)"]
        CF --> S3
    end

    React -->|HTTPS| CF

    subgraph Auth["Autenticación"]
        Cognito["Amazon Cognito\nUser Pool\n(email + contraseña)"]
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
        GenerateLevel["Lambda: generate-level\n(Bedrock Converse API + fallback procedural)"]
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

## Servicios AWS y su rol

| Servicio | Rol en el juego | Free-tier / Créditos |
|---|---|---|
| **Amplify Hosting** | Sirve la SPA (Vite build) vía CloudFront + S3 con CI/CD en `main` | ✅ Capa gratuita / créditos |
| **Amazon CloudFront** | CDN global para el bundle y SVG del juego (< 5 MB) | ✅ 1 TB transfer / mes |
| **Amazon Cognito** | Registro y login de jugadores (email + contraseña) | ✅ 50 000 MAU |
| **AWS AppSync** | API GraphQL y WebSockets en tiempo real (`publishRoomEvent` / `onRoomEvent` sobre `NONE_DS`) para Co-op, perfil y leaderboard | ✅ 250 000 ops / mes |
| **Amazon DynamoDB** | Tablas Amplify (`CoopRoom`, progreso, top) + tablas CDK `LevelAnswers` y `RateLimit` | ✅ 25 GB, 25 WCU/RCU Always Free |
| **AWS Lambda (`submit-deploy`)** | Valida colocaciones en servidor, desbloqueo y puntajes | ✅ 1 M invocaciones / mes Always Free |
| **AWS Lambda (`generate-level`)** | Genera retos dinámicos con Bedrock + fallback procedural `$0` | ✅ 1 M invocaciones / mes Always Free |
| **Amazon Bedrock** | Converse API (`BEDROCK_MODEL_ID` por env, caché + límite 5/h) | ⚠️ Uso acotado con caché y fallback |
| **Amazon CloudWatch** | Logs de Lambdas + alarma `AWSArchitectQuestLambdaErrors` | ✅ 5 GB logs, 10 alarmas |
| **AWS Budgets** | Alerta preventiva cuando el gasto supera el umbral configurado | ✅ 2 presupuestos gratis |
| **AWS IAM** | Mínimo privilegio: Lambda→DynamoDB y Lambda→Bedrock | N/A (sin costo) |

## Decisiones de diseño

- **Respuestas correctas nunca viajan al cliente:**
  - Los 10 niveles fijos se exportan a `src/data/generated-public-levels.ts` mediante `toPublicLevel()` (omitiendo `answer`) y sus respuestas completas viven únicamente en el bundle de la Lambda `submit-deploy`.
  - Los niveles generados dinámicamente guardan su `LevelPublic` en `GeneratedLevel` y su `LevelSpec` completo en `LevelAnswers` (accesible solo por IAM desde Lambda).
- **Infraestructura 100 % unificada en Amplify Gen 2:** `amplify/backend.ts` crea los stacks CDK `SecureInfra` y `Observability` junto a `auth`, `data` y `functions`, evitando múltiples despliegues manuales o servidores EC2.
- **Modo local seguro sin costo:** En `npm run dev`, un middleware de Vite valida `submit-deploy` y genera retos procedurales en Node.js sin exponer `answer` al navegador.
