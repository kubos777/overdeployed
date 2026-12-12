# Arquitectura — AWS Architect Quest

## Diagrama

```mermaid
flowchart TD
    subgraph Cliente["Cliente (Navegador)"]
        React["Vite + React 18\n(UI: lobby, HUD, leaderboard)"]
        Phaser["Phaser 3\n(mundo de juego 2D)"]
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

    subgraph API["API GraphQL"]
        AppSync["AWS AppSync\n(GraphQL API)"]
        DynAmplify["Amazon DynamoDB\nTablas Amplify:\nPlayerProfile\nLevelProgress\nLeaderboardEntry\nGeneratedLevel"]
        AppSync --> DynAmplify
    end

    React -->|aws-amplify GraphQL client| AppSync
    AppSync -->|Cognito authorizer| Cognito

    subgraph Backend["Funciones Lambda"]
        SubmitDeploy["Lambda: submit-deploy\n(valida colocaciones,\ncalcula puntaje y estrellas)"]
        GenerateLevel["Lambda: generate-level\n(genera nivel con Bedrock)"]
    end

    React -->|AppSync mutation| SubmitDeploy
    React -->|AppSync mutation| GenerateLevel

    subgraph DataSecure["Datos sensibles (solo servidor)"]
        DynAnswers["Amazon DynamoDB\nTabla LevelAnswers\n(PK: levelId)\n— respuestas correctas —\nSolo accesible vía IAM desde Lambda"]
    end

    SubmitDeploy -->|IAM GetItem/Query| DynAnswers

    subgraph AI["Inteligencia Artificial"]
        Bedrock["Amazon Bedrock\nConverse API\n(modelo: BEDROCK_MODEL_ID env)"]
    end

    GenerateLevel -->|bedrock:InvokeModel\nmínimo privilegio IAM| Bedrock

    subgraph Observabilidad["Observabilidad"]
        CW["Amazon CloudWatch\nLogs + Métricas Lambda"]
        Alarm["CloudWatch Alarm\n(Errors ≥ 5 en 5 min)"]
        Budgets["AWS Budgets\n(alerta de costo)\n— configurar desde consola —"]
    end

    SubmitDeploy --> CW
    GenerateLevel --> CW
    CW --> Alarm
```

## Servicios AWS y su rol

| Servicio | Rol en el juego | Free-tier safe |
|---|---|---|
| **Amplify Hosting** | Sirve la SPA (Vite build) vía CloudFront + S3 | ✅ 1 000 min build / mes, 15 GB transfer |
| **Amazon CloudFront** | CDN para assets estáticos del juego | ✅ 1 TB transfer / mes |
| **Amazon Cognito** | Registro y login de jugadores (email + contraseña) | ✅ 50 000 MAU |
| **AWS AppSync** | API GraphQL para perfil, progreso y leaderboard | ✅ 250 000 consultas / mes |
| **Amazon DynamoDB** | Tablas de datos del juego (Amplify-managed + LevelAnswers) | ✅ 25 GB almacenamiento, 25 WCU/RCU |
| **AWS Lambda (submit-deploy)** | Valida colocaciones del jugador, calcula puntaje | ✅ 1 M invocaciones / mes |
| **AWS Lambda (generate-level)** | Genera niveles dinámicos con Bedrock | ✅ 1 M invocaciones / mes |
| **Amazon Bedrock** | Genera LevelSpec con Converse API (modelo configurable) | ⚠️ Sin free tier; costo por token (usar con límite de 5 req/hora/usuario) |
| **Amazon CloudWatch** | Logs de Lambdas + alarma de errores | ✅ 5 GB logs, 10 métricas custom / mes |
| **AWS Budgets** | Alerta cuando el gasto mensual supera umbral | ✅ 2 presupuestos activos gratis |
| **AWS IAM** | Mínimo privilegio: Lambda→DynamoDB, Lambda→Bedrock | N/A (sin costo) |

## Decisiones de diseño

- **Respuestas correctas nunca viajan al cliente.** La tabla `LevelAnswers` en DynamoDB solo es accesible desde la Lambda `submit-deploy` vía IAM. El cliente recibe `LevelPublic` (sin el campo `answer`).
- **Validación con zod.** Todo input externo y salida de Bedrock pasa por `LevelSpecSchema` en `shared/level-spec.ts`.
- **Comunicación React↔Phaser** mediante `TypedEventEmitter` en `src/game/events.ts`; sin dependencias cruzadas de frameworks.
- **SAM template** en `infrastructure/template.yaml` gestiona la tabla `LevelAnswers` y la alarma de CloudWatch fuera del ciclo de Amplify.
