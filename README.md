# 🚀 Overdeployed

**Hackathon CódigoFacilito AWS 2026 — Categoría Videojuegos**

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/) [![Phaser](https://img.shields.io/badge/Phaser-3.87-green)](https://phaser.io/) [![Amplify Gen 2](https://img.shields.io/badge/AWS%20Amplify-Gen%202-orange)](https://docs.amplify.aws/) [![Vitest](https://img.shields.io/badge/Vitest-54%20tests%20passing-brightgreen)](https://vitest.dev/)

---

## 🔗 Entregables del Hackatón

- **🌐 Demo en línea (funcional):** https://main.d1ak40tcjhemza.amplifyapp.com/
- **💻 Repositorio en GitHub:** https://github.com/kubos777/overdeployed
- **🎬 Video de presentación (máx. 5 min):** `[Agregar enlace final de YouTube / Loom / Drive aquí]` *(guion listo en [docs/demo-script.md](docs/demo-script.md))*

---

## 🎯 Objetivos de la solución

1. **Aprender arquitectura AWS practicando y en equipo:** transformar los 8 módulos del temario de AWS en un juego 2D top-down arcade estilo *Overcooked* (individual y **Co-op en tiempo real hasta 4 pilotos**) donde cada servicio cumple un rol real conectado en un plano técnico (*Mission Blueprint*).
2. **Validación 100 % segura del lado del servidor:** demostrar buenas prácticas de nube donde las respuestas correctas (`answer`) **nunca viajan al cliente ni entran al bundle**, y todo puntaje, estrellas y desbloqueo se validan en AWS Lambda con IAM de mínimo privilegio.
3. **Integrar IA generativa confiable y con control de costos:** generar retos dinámicos usando **Amazon Bedrock (Converse API)** validados con `zod`, con caché en DynamoDB, límite por usuario (5 req/h), telemetría de tokens y fallback determinístico `$0` para que el juego nunca falle ni dispare gastos.

---

## 🎮 Concepto y cómo jugar

En **Overdeployed**, cada sector muestra un diagrama distribuido estilo AWS Cloud con **nodos vacíos** que describen un rol (sin nombrar el servicio) y almacenes laterales protegidos por **laberintos de compuertas láser, aceleradores y asteroides**, con **cartuchos que lucen los 34 íconos oficiales de AWS** (correctos y señuelos plausibles). Cada misión arranca con un **Briefing de Historia** ilustrado en 8 bits donde el reloj permanece pausado hasta que lo lees o lo omites.

1. **Inicia sesión o regístrate** con **Amazon Cognito** sobre un fondo espacial vivo en gravedad cero y recibe un **correo de verificación retro 8-bit en HTML** con tu código de 6 dígitos.
2. **Menú espacial interactivo:** elige entre **Continuar partida**, **Partida nueva**, **Crear sala Co-op**, **Unirme a un equipo**, **Leaderboard** o **Personalizar personaje**.
3. **Elige tu personaje 8-bit:** **Cody**, **Kiro AWS**, **Go Gopher** o **Rust Ferris**, con color de anillo y callsign personalizado para el leaderboard y las partidas en equipo.
4. **Selecciona un sector** en la Carta Estelar (**10 niveles progresivos** + modo **⚡ Reto IA**). Necesitas ≥ 1★ para desbloquear el siguiente sector.
5. **Controles (Escritorio y Móvil):**
   - **Teclado:** muévete con `WASD` o flechas; presiona `[E]` para recoger un cartucho (máximo 1 a la vez) o retirarlo de un nodo; `[Q]` para soltarlo; mantén `[E]` **0.6 s** sobre un nodo para colocarlo; `[P]` para enviar ping en Co-op.
   - **Móvil / Táctil:** joystick virtual multitouch en la esquina izquierda y botones contextuales (`AGARRAR / COLOCAR / DEPLOY`, `SOLTAR`, `PING`) en la esquina derecha, con layout `100dvh` y safe areas.
6. **Peligros, Power-ups y Jefes:**
   - **Barra de vida (HP):** esquiva asteroides, compuertas láser, estrellas fugaces y enemigos.
   - **Power-ups temporales:** **Orbes de pista** (dan pista contextual del servicio que llevas en la mano y se acumulan en tu **Bitácora de Pistas `[G]`**), **Botas Veloces** (boost de velocidad hasta recibir daño) y **Pócimas de Energía** (recuperan vida).
   - **Presión de reloj:** al quedar **01:30** salta la alerta **HURRY UP** (el tiempo se acelera) y al **01:00** emerge el **Anti-Piloto** lanzando espectros.
   - **Jefes especiales:** **Java Dukes** espectrales en el Sector 09 y **dos Serpientes Espaciales** que crecen y roban servicios de los nodos en el Sector 10.
7. **Lanza el Cohete DEPLOY:** camina a la plataforma espacial y mantén `[E]` **1 s** antes de que la cuenta regresiva llegue a `00:00` (tienes **3 naves 🚀** por misión; si pierdes una pero te quedan naves, puedes **reintentar al instante**):
   - **3★ (100 %):** aterrizaje intacto en la Luna + bandera **OVERDEPLOYED**.
   - **1–2★ (50–99 %):** aterrizaje forzoso en la Luna con la nave dañada.
   - **0★ o tiempo agotado:** la nave explota antes de llegar y los nodos incorrectos quedan marcados en rojo sin revelar la respuesta.
   - **Sector 10 superado:** desbloquea la cinemática final **Guardián de AWS** conquistando la Luna.
8. **Audio chiptune 8-bit y atajos:** 12 pistas procedurales (espacial en menú, aventurera en mapa y un tema distinto por sector + temas generados en Reto IA). Atajos: `[F]` Pantalla completa · `[G]` Bitácora de Pistas · `[M]` Música · `[P]` Ping Co-op.

---

## 🧩 Componentes principales y Arquitectura AWS

![Arquitectura AWS — Overdeployed](docs/architecture-diagram.png)

```mermaid
flowchart TD
    subgraph Cliente["Cliente Web (Navegador — Escritorio & Móvil)"]
        React["Vite + React 18\n(AuthGate, SpaceBackdrop, StartScreen, Co-op, HUD, TouchControls, Leaderboard)"]
        Phaser["Phaser 3 (1440x820 FIT)\n(Laberinto, Blueprint AWS, Enemigos, Power-ups, Cohete, Audio 8-bit)"]
        React <-->|TypedEventEmitter| Phaser
    end

    subgraph Hosting["AWS Amplify Hosting"]
        CF["Amazon CloudFront + S3\n(HTTPS SPA · dist 3.5 MB)"]
    end

    React -->|HTTPS| CF

    subgraph Auth["Autenticación"]
        Cognito["Amazon Cognito\nUser Pool (email + contraseña\n+ correo retro HTML 8-bit)"]
    end

    React -->|Amplify Auth| Cognito

    subgraph API["API GraphQL & Realtime (Amplify Gen 2)"]
        AppSync["AWS AppSync\n(GraphQL + WebSockets NONE_DS Co-op)"]
        DynAmplify["Amazon DynamoDB\nPlayerProfile · LevelProgress\nLeaderboardEntry · GeneratedLevel · CoopRoom"]
        AppSync --> DynAmplify
    end

    React <-->|GraphQL / WebSockets| AppSync
    AppSync -->|Cognito Authorizer| Cognito

    subgraph Backend["Funciones Lambda"]
        SubmitDeploy["submit-deploy\n(valida colocaciones, estrellas, score y ranking)"]
        GenerateLevel["generate-level\n(Bedrock Converse API + fallback procedural $0)"]
    end

    AppSync -->|resolver| SubmitDeploy
    AppSync -->|resolver| GenerateLevel

    subgraph Secure["Stack CDK SecureInfra (solo IAM)"]
        DynAnswers["DynamoDB LevelAnswers\n(respuestas de retos)"]
        DynRate["DynamoDB RateLimit\n(máx. 5 req/h/usuario · TTL 2h)"]
    end

    SubmitDeploy -->|IAM GetItem| DynAnswers
    GenerateLevel -->|IAM PutItem| DynAnswers
    GenerateLevel -->|IAM UpdateItem| DynRate

    Bedrock["Amazon Bedrock\nConverse API (BEDROCK_MODEL_ID env)"]
    GenerateLevel -->|bedrock:InvokeModel| Bedrock

    subgraph Obs["Stack CDK Observability"]
        CW["CloudWatch Logs + Alarma\n(Errors >= 5 en 5 min)"]
        Budgets["AWS Budgets\n(control de costos)"]
    end

    SubmitDeploy --> CW
    GenerateLevel --> CW
```

Consulta la tabla completa de los **11 servicios AWS** y decisiones de seguridad en [docs/architecture.md](docs/architecture.md).

---

## 🗺️ Los 10 sectores (+ Reto Generado por IA & Co-op)

1. Proyectos, equipo y control de gastos
2. Agentes de IA + AWS
3. Cómputo: servidores, contenedores y serverless
4. Almacenamiento y bases de datos
5. Frontend, autenticación y redes
6. Amplify
7. IA generativa en tus aplicaciones
8. De prototipo a producción
9. Jefe: arquitectura combinada *(con Java Dukes espectrales)*
10. Jefe Final: Overdeployed *(con 2 Serpientes Espaciales + cinemática Guardián de AWS)*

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
npm test                     # Vitest (9 archivos · 54 pruebas unitarias en shared/, src/data/, src/game/ y amplify/auth/)
npm run build                # Build de producción (dist/ = 3.5 MB, 0 ocurrencias de "answer")
```

---

## 📚 Documentación adicional

- [docs/architecture.md](docs/architecture.md) — Diagrama horizontal + Mermaid y tabla de los 11 servicios AWS
- [docs/demo-script.md](docs/demo-script.md) — Guion cronometrado para video (4:30 min)
- [docs/kiro-journey.md](docs/kiro-journey.md) — Desarrollo spec-driven con Kiro (7 specs + steering)
- [docs/credits.md](docs/credits.md) — Licencias de íconos AWS, sprites 8-bit y audio
- [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md) — Referencia técnica completa para agentes IA
