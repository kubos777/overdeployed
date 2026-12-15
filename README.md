# 🚀 Overdeployed

**Videojuego educativo 2D retro arcade para aprender arquitectura AWS practicando — en solitario o en Co-op en tiempo real, en escritorio y móvil.**

Hackathon CódigoFacilito AWS 2026 · Categoría **Videojuegos**

[![Demo en vivo](https://img.shields.io/badge/Demo-En%20vivo-ff9900?style=flat-square&logo=amazonaws)](https://main.d1ak40tcjhemza.amplifyapp.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![Phaser 3](https://img.shields.io/badge/Phaser-3.87-00d1b2?style=flat-square)](https://phaser.io/)
[![Amplify Gen 2](https://img.shields.io/badge/AWS%20Amplify-Gen%202-ff9900?style=flat-square)](https://docs.amplify.aws/)
[![Vitest](https://img.shields.io/badge/Vitest-54%20tests-22c55e?style=flat-square)](https://vitest.dev/)

---

## 🔗 Entregables

| Recurso | Enlace |
|---|---|
| **Demo en línea (producción)** | https://main.d1ak40tcjhemza.amplifyapp.com/ |
| **Repositorio público** | https://github.com/kubos777/overdeployed |
| **Video de presentación (≤ 5 min)** | `[Agregar enlace final aquí]` · Guion en [docs/demo-script.md](docs/demo-script.md) |

---

## 📥 Instalación y ejecución

### Requisitos previos
- **Node.js 20+** y **npm 10+**
- **Git**
- *(Opcional, solo para desplegar tu propio backend)* Cuenta AWS y AWS CLI configurado (`aws configure`)

### 1. Clonar e instalar
```bash
git clone https://github.com/kubos777/overdeployed.git
cd overdeployed
npm install
```

### 2. Ejecutar en modo local (`$0`, sin credenciales de AWS)
```bash
npm run dev
```
Abre **http://localhost:5173**.

> **¿Cómo funciona sin AWS?** El script `npm run dev` genera `src/data/generated-public-levels.ts` (sin respuestas) y levanta un middleware seguro en Vite que valida colocaciones en Node.js, genera retos IA mediante fallback procedural determinístico y sincroniza partidas Co-op entre pestañas con `BroadcastChannel`.

### 3. Desplegar tu propio backend en AWS (opcional)
El proyecto usa **AWS Amplify Gen 2 + CDK** unificado (`amplify/backend.ts`), que aprovisiona Cognito, AppSync, DynamoDB, Lambdas, tablas IAM-only (`LevelAnswers`, `RateLimit`) y alarma en CloudWatch en un solo comando:

```bash
# Crea/actualiza el backend en tu cuenta AWS y genera amplify_outputs.json (gitignored)
npx ampx sandbox --once

# Construye el frontend conectado a tu backend
npm run build
```

- **Modelo de Bedrock:** se configura mediante la variable de entorno `BEDROCK_MODEL_ID` en la Lambda `generate-level` (nunca hardcodeado). Si no está disponible o se supera el límite de 5 req/h por usuario, cae automáticamente al generador procedural `$0`.
- **Correo de verificación:** Cognito envía una plantilla HTML retro 8-bit personalizada ([amplify/auth/verification-email.ts](amplify/auth/verification-email.ts)).

---

## 🎮 Cómo jugar

### Flujo de partida
1. **Acceso:** crea tu cuenta o inicia sesión con correo y contraseña (**Amazon Cognito**). En modo local el acceso es directo.
2. **Menú espacial:** elige **Continuar partida**, **Partida nueva**, **Crear sala Co-op**, **Unirme a un equipo**, **Leaderboard** o **Personaje**.
3. **Personalización:** selecciona tu mascota 8-bit (**Cody**, **Kiro AWS**, **Go Gopher** o **Rust Ferris**), color de anillo y *callsign*.
4. **Carta Estelar:** elige uno de los **10 sectores progresivos** (o **⚡ Reto IA**). Al entrar, lee u omite el **Briefing de Historia** (el reloj permanece pausado hasta que cierras el modal).
5. **Armado del diagrama:** recoge cartuchos con los **34 íconos oficiales de AWS** desde los almacenes laterales (máximo 1 en mano) y colócalos en los nodos del plano (*Mission Blueprint*) según el rol descrito. Hay servicios correctos y señuelos plausibles.
6. **Lanzamiento DEPLOY:** cuando termines, camina a la plataforma espacial inferior y mantén la acción **1 segundo** para lanzar el cohete y validar tu arquitectura en el servidor.

### Controles (Escritorio y Móvil)

| Acción | Escritorio (Teclado) | Móvil / Táctil |
|---|---|---|
| Moverse | `W A S D` o `Flechas` | Joystick virtual (esquina inferior izquierda) |
| Recoger / Retirar cartucho | Presionar `E` | Botón contextual `AGARRAR` / `RETIRAR` |
| Colocar en nodo | Mantener `E` (`0.6 s`) | Mantener botón `COLOCAR` (`0.6 s`) |
| Soltar cartucho | `Q` | Botón `SOLTAR` |
| Lanzar cohete DEPLOY | Mantener `E` (`1.0 s`) en la plataforma | Mantener botón `DEPLOY` (`1.0 s`) |
| Bitácora de Pistas | `G` | Botón `Pistas` en el HUD |
| Ping de equipo (Co-op) | `P` | Botón `PING` |
| Música 8-bit / Pantalla completa | `M` / `F` | Botones en la barra superior |

### Mecánicas, peligros y power-ups
- **Orbes de pista:** aparecen unos segundos y revelan una pista del **servicio que llevas en la mano** (si no llevas ninguno, te avisa sin consumirse). Cada pista descubierta se acumula en tu **Bitácora `[G]`** para futuros niveles.
- **Power-ups:** **Botas Veloces** (aumentan tu velocidad hasta que recibas daño) y **Pócimas de Energía** (recuperan barra de vida).
- **Peligros y barra de vida (HP):** esquiva compuertas láser, asteroides y estrellas fugaces en los laberintos de cada sector.
- **Presión de tiempo:** al quedar **`01:30`** se activa **HURRY UP** (el reloj acelera) y al **`01:00`** aparece tu **Anti-Piloto** lanzando espectros.
- **Jefes:** el Sector 09 incluye **Java Dukes** espectrales y el Sector 10 añade **2 Serpientes Espaciales** que crecen y retiran servicios de los nodos.

### Puntuación, estrellas y naves
Tienes **3 naves 🚀** por misión. Si un despliegue falla y aún te quedan naves, puedes **reintentar al instante** en el mismo sector (los nodos erróneos se marcan en rojo sin revelar la respuesta).

| Aciertos (`accuracy`) | Resultado | Cinemática del cohete | Desbloqueo |
|---|---|---|---|
| **100 %** | ★★★ | Aterrizaje perfecto en la Luna + bandera **OVERDEPLOYED** | Siguiente sector |
| **75 % – 99 %** | ★★☆ | Aterrizaje forzoso con la nave dañada | Siguiente sector |
| **50 % – 74 %** | ★☆☆ | Aterrizaje forzoso con la nave dañada | Siguiente sector |
| **< 50 %** o `00:00` | Deploy fallido (`-50 pts`) | Explosión en vuelo | Reintentar |

> **Fórmula:** `Score = max(0, aciertos × 100 + bonus de tiempo [máx. 300] − 50 × deploys fallidos)` · Desbloqueas el sector `N + 1` al lograr al menos **1★** en el sector `N`.

### Modo Co-op en tiempo real (hasta 4 pilotos)
1. Un jugador elige **Crear sala Co-op** y comparte el código de sala (o el enlace directo).
2. Hasta 3 pilotos adicionales entran desde **Unirme a un equipo**.
3. Todos ven en vivo las posiciones, tarjetas colocadas, pings (`[P]`) y el **reloj sincronizado** de la sala vía **AppSync WebSockets (`NONE_DS`)**.

---

## 🗺️ Campaña de 10 sectores (+ Reto IA)

| Sector | Tema del temario AWS | Mecánica destacada |
|---|---|---|
| **01** | Proyectos, equipo y control de gastos | Introducción al blueprint y almacenes |
| **02** | Agentes de IA + AWS | Señuelos y primeros laberintos |
| **03** | Cómputo: servidores, contenedores y serverless | Compuertas láser y aceleradores |
| **04** | Almacenamiento y bases de datos | Asteroides y gestión de HP |
| **05** | Frontend, autenticación y redes | Rutas distribuidas y estrellas fugaces |
| **06** | Amplify | Integración full-stack serverless |
| **07** | IA generativa en tus aplicaciones | Arquitecturas con Bedrock y vectores |
| **08** | De prototipo a producción | CI/CD, secretos, WAF y observabilidad |
| **09** | **Jefe:** arquitectura combinada | Enemigos **Java Dukes** espectrales |
| **10** | **Jefe Final:** Overdeployed | **2 Serpientes Espaciales** + cinemática **Guardián de AWS** |
| **⚡ IA** | **Reto dinámico (Amazon Bedrock)** | Diagrama + música 8-bit generados al vuelo |

---

## ☁️ Arquitectura AWS y seguridad

![Arquitectura AWS — Overdeployed](docs/architecture-diagram.png)

- **11 servicios AWS en producción:** Amplify Hosting, CloudFront, S3, Cognito, AppSync (GraphQL + WebSockets `NONE_DS`), DynamoDB, Lambda (`submit-deploy`, `generate-level`), Bedrock (Converse API), IAM, CloudWatch y AWS Budgets.
- **Respuestas blindadas en servidor:** `toPublicLevel()` elimina el campo `answer` antes de llegar al cliente (`0` ocurrencias en `dist/`). Las soluciones viven únicamente en `submit-deploy` y en la tabla CDK `LevelAnswers` (acceso exclusivo IAM).
- **FinOps y mínimo privilegio:** caché en DynamoDB, límite de `5 req/h/usuario` (`RateLimit` con TTL 2 h), permisos IAM acotados por recurso, alarma CloudWatch (`Errors >= 5` en 5 min) y fallback `$0`.

Consulta la tabla detallada de servicios, flujo Mermaid y decisiones técnicas en [docs/architecture.md](docs/architecture.md).

---

## 🧪 Comandos de desarrollo y pruebas

| Comando | Qué hace |
|---|---|
| `npm run dev` | Exporta niveles públicos sin `answer` y levanta el servidor local (`http://localhost:5173`) |
| `npm run validate:levels` | Valida los 10 JSONs contra Zod (`shared/level-spec.ts`) y el catálogo de 34 servicios |
| `npm run typecheck` | Verificación TypeScript `strict` en cliente (`src/`) y código compartido (`shared/`) |
| `npm run typecheck:amplify` | Verificación TypeScript `strict` en backend Amplify y Lambdas (`amplify/`) |
| `npm test` | Ejecuta la suite de **Vitest** (**9 archivos · 54 pruebas unitarias**) |
| `npm run build` | Genera niveles públicos, valida tipos y construye `dist/` (`3.5 MB`) |

---

## 📚 Documentación adicional

- [docs/architecture.md](docs/architecture.md) — Diagrama técnico, tabla de 11 servicios AWS y decisiones de diseño
- [docs/demo-script.md](docs/demo-script.md) — Guion cronometrado del video de presentación
- [docs/kiro-journey.md](docs/kiro-journey.md) — Proceso *spec-driven* con Kiro (7 specs + steering)
- [docs/credits.md](docs/credits.md) — Licencias de íconos oficiales AWS, sprites 8-bit y audio procedural
- [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md) — Referencia técnica para colaboradores y agentes IA
