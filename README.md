# AWS Architect Quest

**Hackathon CódigoFacilito AWS 2026 — Categoría Videojuegos**

[![Estado](https://img.shields.io/badge/estado-en%20desarrollo-yellow)](https://github.com) [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/) [![Phaser](https://img.shields.io/badge/Phaser-3.87-green)](https://phaser.io/)

---

## Concepto

AWS Architect Quest es un juego 2D de vista superior donde aprendes a diseñar arquitecturas en AWS jugando. Exploras un mapa, recoges tarjetas de servicios de AWS y las colocas en los slots correctos de un diagrama de arquitectura. Cuando crees que tu solución es correcta, caminas a la estación **DEPLOY** y la envías — un servidor valida tu respuesta sin revelar la solución, te da estrellas y actualiza el leaderboard.

Está pensado para desarrolladores que quieren aprender cuándo usar qué servicio de AWS, con 10 niveles de dificultad progresiva y un sistema de pistas que va llenando tu Grimorio personal.

---

## Screenshot

```
[screenshot pendiente — disponible tras primer despliegue]
```

---

## Cómo jugar

1. **Regístrate** con tu correo y contraseña (Amazon Cognito). En tu primera visita, elige un nickname y color para tu personaje.
2. **Selecciona un nivel** en el mapa. Cada nivel nuevo se desbloquea cuando obtienes al menos 1★ en el anterior.
3. **Explora el mapa** con WASD o las flechas del teclado. Las tarjetas de servicios AWS están dispersas a los lados del diagrama.
4. **Recoge una tarjeta** presionando `[E]` cerca de ella. Lleva solo una a la vez. Suéltala con `[Q]`. Colócala en un slot manteniendo `[E]` ~0.6 s frente al slot (verás el anillo de progreso).
5. **Haz Deploy** cuando hayas colocado tus tarjetas: camina a la estación naranja DEPLOY y mantén `[E]` ~1 s. Los slots incorrectos se marcan en rojo; puedes corregirlos y reintentar (con penalización de puntaje). Acumula orbes de pista `[G]` en tu Grimorio para ayudarte.

---

## Arquitectura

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

    Cognito["Amazon Cognito\nUser Pool\n(email + contraseña)"]
    React -->|Amplify Auth SDK| Cognito

    subgraph API["API GraphQL"]
        AppSync["AWS AppSync"]
        Dyn["Amazon DynamoDB\nPlayerProfile · LevelProgress\nLeaderboardEntry · GeneratedLevel"]
        AppSync --> Dyn
    end

    React -->|aws-amplify client| AppSync

    subgraph Lambdas["Funciones Lambda"]
        Deploy["submit-deploy\n(valida colocaciones)"]
        GenLevel["generate-level\n(genera niveles con Bedrock)"]
    end

    React -->|AppSync mutation| Deploy
    React -->|AppSync mutation| GenLevel

    DynAnswers["DynamoDB LevelAnswers\n— respuestas correctas —\nSolo IAM desde Lambda"]
    Deploy -->|IAM GetItem| DynAnswers

    Bedrock["Amazon Bedrock\nConverse API"]
    GenLevel -->|bedrock:InvokeModel| Bedrock
```

> **Principio de seguridad:** las respuestas correctas de cada nivel **nunca viajan al cliente**. La tabla `LevelAnswers` solo es accesible vía IAM desde la Lambda `submit-deploy`.

---

## Servicios AWS usados

| Servicio | Rol en el juego | Free-tier safe |
|----------|-----------------|---------------|
| **Amplify Hosting** | Sirve la SPA (Vite build) vía CloudFront + S3 | ✅ 1 000 min build / mes, 15 GB transfer |
| **Amazon CloudFront** | CDN para los assets estáticos del juego | ✅ 1 TB transfer / mes |
| **Amazon Cognito** | Registro y login de jugadores (email + contraseña) | ✅ 50 000 MAU |
| **AWS AppSync** | API GraphQL para perfil, progreso y leaderboard | ✅ 250 000 consultas / mes |
| **Amazon DynamoDB** | Tablas del juego (Amplify-managed) + tabla LevelAnswers (SAM) | ✅ 25 GB, 25 WCU/RCU |
| **AWS Lambda (submit-deploy)** | Valida colocaciones del jugador, calcula puntaje y estrellas | ✅ 1 M invocaciones / mes |
| **AWS Lambda (generate-level)** | Genera niveles dinámicos con Amazon Bedrock | ✅ 1 M invocaciones / mes |
| **Amazon Bedrock** | Genera `LevelSpec` con Converse API (modelo configurable) | ⚠️ Sin free tier; límite 5 req/hora/usuario |
| **Amazon CloudWatch** | Logs de Lambdas + alarma de errores (≥ 5 en 5 min) | ✅ 5 GB logs, 10 métricas custom / mes |
| **AWS Budgets** | Alerta cuando el gasto supera el umbral configurado | ✅ 2 presupuestos activos gratis |

---

## Desarrollo local

### Prerrequisitos

- Node.js 20+
- npm 10+
- Cuenta de AWS con credenciales configuradas (para el sandbox de Amplify)
- AWS SAM CLI (para el template de infraestructura complementaria)

### Instalación

```bash
git clone <repo-url>
cd overdeployed
npm install
```

### Variables de entorno

Crea un archivo `.env.local` en la raíz con la configuración de tu sandbox de Amplify. No pongas secretos aquí — las variables del cliente son públicas:

```
VITE_AWS_REGION=us-east-1
# Las demás variables las genera `npx ampx sandbox` automáticamente en amplifyconfiguration.json
```

La variable `BEDROCK_MODEL_ID` se configura en el entorno de la Lambda, nunca en el cliente.

### Correr en local

```bash
# Solo el cliente (sin backend real — usa mock de nivel 1)
npm run dev

# Con backend real (requiere cuenta AWS)
npx ampx sandbox   # en otra terminal
npm run dev
```

Abre `http://localhost:5173`. El canvas del juego mide 960×640 px.

---

## Estructura del proyecto

```
overdeployed/
├── amplify/              # Backend Amplify Gen 2 (auth, data, functions)
│   ├── auth/             # Cognito (email + contraseña)
│   ├── data/             # Modelos AppSync/DynamoDB
│   └── functions/        # Lambdas: submit-deploy, generate-level
├── content/
│   ├── services.json     # Catálogo de 34 servicios AWS
│   └── levels/           # JSONs de niveles (level-01 … level-10)
├── docs/                 # architecture.md, demo-script.md, kiro-journey.md
├── infrastructure/       # template.yaml (SAM: LevelAnswers + alarma)
├── scripts/              # validate-levels.ts
├── shared/               # Lógica compartida cliente + Lambda (level-spec, scoring)
└── src/
    ├── data/             # Acceso a datos y catálogo de servicios
    ├── game/             # Motor Phaser: config, eventos, escenas
    └── ui/               # Componentes React: HUD, lobby, leaderboard
```

---

## Scripts npm

| Script | Qué hace |
|--------|----------|
| `npm run dev` | Servidor de desarrollo Vite con HMR en `localhost:5173` |
| `npm run build` | Type-check + build de producción en `dist/` |
| `npm run typecheck` | `tsc --noEmit` sin emitir archivos |
| `npm test` | Vitest en modo single-run (tests de `shared/`) |
| `npm run validate:levels` | Valida todos los JSONs de niveles contra el esquema y el catálogo |

---

## Estado del proyecto

| Spec | Estado | Descripción |
|------|--------|-------------|
| `level-engine` | ✅ Implementado | Esquema zod, validación, scoring, script de validación |
| `game-core` | ✅ Hito jugable | Escena Phaser: movimiento, recoger, colocar, DEPLOY, HUD |
| `backend` | ⏳ Pendiente | Cognito, AppSync, submit-deploy real, leaderboard |
| `grimorio-hints` | ⏳ Pendiente | Orbes de pista, panel Grimorio, persistencia |
| `ai-levels` | ⏳ Pendiente | Lambda generate-level con Bedrock Converse API |
| `polish-demo` | ⏳ Pendiente | Tutorial, sonidos, animación de estrellas |
| Niveles 2–10 | ⏳ Pendiente | 9 niveles de contenido por crear |

---

## Créditos y licencia

Desarrollado por **[tu nombre]** para el Hackathon AWS de CódigoFacilito 2026, con asistencia de [Kiro](https://kiro.dev/).

Los íconos de servicios AWS son propiedad de Amazon Web Services. Se usan con fines educativos bajo las [directrices de marca de AWS](https://aws.amazon.com/trademark-guidelines/).

Este proyecto no tiene licencia de distribución abierta mientras esté en etapa de hackathon. Consulta `docs/credits.md` para el detalle de todos los assets de terceros.
