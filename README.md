# 🚀 Overdeployed

**Hackathon CódigoFacilito AWS 2026 — Categoría Videojuegos**

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/) [![Phaser](https://img.shields.io/badge/Phaser-3.87-green)](https://phaser.io/) [![Amplify Gen 2](https://img.shields.io/badge/AWS%20Amplify-Gen%202-orange)](https://docs.amplify.aws/)

---

## 🔗 Entregables del Hackatón

- **🌐 Demo en línea (funcional):** https://main.d1ak40tcjhemza.amplifyapp.com/
- **💻 Repositorio en GitHub:** https://github.com/kubos777/overdeployed
- **🎬 Video de presentación (máx. 5 min):** `[Agregar enlace final de YouTube / Loom / Drive aquí]` *(guion listo en [docs/demo-script.md](docs/demo-script.md))*

---

## 🎯 Objetivos de la solución

1. **Aprender arquitectura AWS practicando, no memorizando:** transformar los 8 módulos del temario de AWS en un juego 2D top-down estilo *Overcooked* donde cada servicio cumple un rol real conectado en un plano técnico (*Mission Blueprint*).
2. **Validación 100 % segura del lado del servidor:** demostrar buenas prácticas de nube donde las respuestas correctas (`answer`) **nunca viajan al cliente ni entran al bundle**, y todo puntaje y progreso se calcula en AWS Lambda.
3. **Integrar IA generativa confiable y con control de costos:** generar retos dinámicos usando **Amazon Bedrock (Converse API)** validados con `zod`, con caché en DynamoDB, límite por usuario (5 req/h) y fallback determinístico para que el juego nunca falle ni dispare gastos.

---

## 🎮 Concepto y cómo jugar

En **Overdeployed**, el mapa muestra al centro un diagrama estilo AWS Cloud con **nodos vacíos** que describen un rol (sin nombrar el servicio) y, en los almacenes laterales, **cartuchos con los 34 íconos oficiales de AWS** (correctos y señuelos plausibles). Cada misión arranca con un **Briefing de Historia** donde el reloj permanece pausado hasta que lo lees o lo omites.

1. **Inicia sesión** con tu correo y contraseña (**Amazon Cognito**).
2. **Elige tu personaje 8-bit:** **Cody**, **Kiro AWS**, **Go Gopher** o **Rust Ferris**, con color de anillo y callsign personalizado para el leaderboard.
3. **Selecciona un sector** en la Carta Estelar (**10 niveles progresivos** + modo **⚡ Reto IA**). Necesitas ≥ 1★ para desbloquear el siguiente sector.
4. **Muévete** con `WASD` o flechas del teclado. Presiona `[E]` para recoger un cartucho (máximo 1 a la vez) o retirar uno de un nodo, `[Q]` para soltarlo, y mantén `[E]` **0.6 s** sobre un nodo del diagrama para colocarlo.
5. **Pistas contextuales y Bitácora de Pistas `[G]`:** los orbes dorados aparecen ~6 s y te dan la pista **del servicio que llevas agarrado** en la mano (si no llevas tarjeta, el orbe te avisa sin gastarse). Las pistas se acumulan entre niveles en tu Bitácora de Pistas.
6. **Lanza el Cohete DEPLOY:** camina a la plataforma espacial y mantén `[E]` **1 s** antes de que la cuenta regresiva llegue a `00:00` (tienes **3 cohetes 🚀** por misión):
   - **3★ (100 %):** aterrizaje intacto en la Luna + bandera **OVERDEPLOYED**.
   - **1–2★ (50–99 %):** aterrizaje forzoso en la Luna con la nave dañada.
   - **0★ o tiempo agotado:** la nave explota antes de llegar y los nodos incorrectos quedan marcados en rojo.
7. **Atajos:** `[F]` Pantalla completa · `[G]` Pistas · `[M]` Música chiptune 8-bit.

---

## 🧩 Componentes principales y Arquitectura AWS

```mermaid
flowchart TD
    subgraph Cliente["Cliente Web (Navegador)"]
        React["Vite + React 18\n(AuthGate, Personaje, Mapa, HUD, Grimorio, Leaderboard)"]
        Phaser["Phaser 3 (1280x720 FIT)\n(Hangar Retro, Blueprint AWS, HintOrb, Cohete)"]
        React <-->|TypedEventEmitter| Phaser
    end

    subgraph Hosting["AWS Amplify Hosting"]
        CF["Amazon CloudFront + S3\n(HTTPS SPA < 3 MB)"]
    end

    React -->|HTTPS| CF

    subgraph Auth["Autenticación"]
        Cognito["Amazon Cognito\nUser Pool (email + contraseña)"]
    end

    React -->|Amplify Auth| Cognito

    subgraph API["API GraphQL y Datos (Amplify Gen 2)"]
        AppSync["AWS AppSync"]
        DynAmplify["Amazon DynamoDB\nPlayerProfile · LevelProgress\nLeaderboardEntry · GeneratedLevel"]
        AppSync --> DynAmplify
    end

    React -->|aws-amplify client| AppSync
    AppSync -->|Cognito Authorizer| Cognito

    subgraph Backend["Funciones Lambda"]
        SubmitDeploy["submit-deploy\n(valida colocaciones, estrellas, score y ranking)"]
        GenerateLevel["generate-level\n(Bedrock Converse API + fallback procedural)"]
    end

    AppSync -->|resolver| SubmitDeploy
    AppSync -->|resolver| GenerateLevel

    subgraph Secure["Stack CDK SecureInfra (solo IAM)"]
        DynAnswers["DynamoDB LevelAnswers\n(respuestas de retos)"]
        DynRate["DynamoDB RateLimit\n(máx. 5 req/h/usuario)"]
    end

    SubmitDeploy -->|IAM GetItem| DynAnswers
    GenerateLevel -->|IAM PutItem| DynAnswers
    GenerateLevel -->|IAM UpdateItem| DynRate

    Bedrock["Amazon Bedrock\nConverse API (BEDROCK_MODEL_ID env)"]
    GenerateLevel -->|bedrock:InvokeModel| Bedrock
```

Consulta la tabla completa de servicios y flujo de seguridad en [docs/architecture.md](docs/architecture.md).

---

## 🗺️ Los 10 niveles (+ Reto Generado por IA)

1. Proyectos, equipo y control de gastos
2. Agentes de IA + AWS
3. Cómputo: servidores, contenedores y serverless
4. Almacenamiento y bases de datos
5. Frontend, autenticación y redes
6. Amplify
7. IA generativa en tus aplicaciones
8. De prototipo a producción
9. Jefe: arquitectura combinada
10. Jefe Final: Overdeployed

---

## 🧪 Pruebas, validación y desarrollo local

```bash
npm install

# Desarrollo local (exporta niveles públicos sin answer y levanta Vite + middleware seguro)
npm run dev

# Validaciones y suite de pruebas
npm run validate:levels      # Valida los 10 JSONs contra Zod y catálogo de 34 servicios
npm run typecheck            # TypeScript strict en cliente y shared/
npm run typecheck:amplify    # TypeScript strict en backend Amplify y Lambdas
npm test                     # Vitest (26 pruebas unitarias en shared/ y src/data/)
npm run build                # Build de producción (dist/ = 2.9 MB)
```

---

## 📚 Documentación adicional

- [docs/architecture.md](docs/architecture.md) — Diagrama y servicios AWS
- [docs/demo-script.md](docs/demo-script.md) — Guion cronometrado para video (4:30 min)
- [docs/kiro-journey.md](docs/kiro-journey.md) — Desarrollo spec-driven con Kiro
- [docs/credits.md](docs/credits.md) — Licencias de íconos AWS, sprites 8-bit y audio
