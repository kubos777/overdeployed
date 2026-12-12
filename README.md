# Overdeployed

**Hackathon CódigoFacilito AWS 2026 — Categoría Videojuegos**

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/) [![Phaser](https://img.shields.io/badge/Phaser-3.87-green)](https://phaser.io/) [![Amplify Gen 2](https://img.shields.io/badge/AWS%20Amplify-Gen%202-orange)](https://docs.amplify.aws/)

---

## Concepto

**Overdeployed** es un juego 2D top-down retro inspirado en mecánicas tipo *Overcooked*: al centro del mapa hay un diagrama estilo AWS Cloud con **nodos vacíos** que describen un rol (sin nombrar el servicio), y alrededor hay **tarjetas con los íconos oficiales de AWS** (respuestas correctas y señuelos plausibles).

Elige tu mascota 8-bit (**Cody**, **Kiro AWS**, **Go Gopher** o **Rust Ferris**), recoge tarjetas una a la vez, colócalas en el diagrama antes de que se agote la cuenta regresiva, recolecta **orbes de pista temporales** para tu **Grimorio acumulativo**, y lanza tu **cohete DEPLOY** (máximo 3 intentos) rumbo a la Luna para validar tu arquitectura en servidor.

---

## Cómo jugar

1. **Inicia sesión** con tu correo y contraseña (**Amazon Cognito**). En tu primera visita creas tu personaje (nickname, color de traje/anillo y visor).
2. **Elige un nivel** en el mapa de los **10 niveles** progresivos (o lanza un **⚡ Reto Generado por IA**). Necesitas ≥ 1★ para desbloquear el siguiente nivel.
3. **Muévete** con `WASD` o flechas del teclado.
4. **Recoge y coloca:** presiona `[E]` junto a una tarjeta para cargarla (o junto a un slot ocupado para retirarla), `[Q]` para soltarla, y mantén `[E]` **0.6 s** sobre un slot para colocarla.
5. **Orbes y Grimorio:** los orbes dorados aparecen ~6 s (parpadean los últimos 2 s) y guardan pistas en tu Grimorio `[G]` para todos los niveles.
6. **Cohete DEPLOY:** camina a la plataforma de lanzamiento y mantén `[E]` **1 s** antes de que el reloj llegue a `00:00` (tienes **3 cohetes** por misión). Con **3★** tu nave aterriza intacta en la Luna; con **1–2★** sobrevives con aterrizaje forzoso; con **0★** explota y puedes corregir los nodos marcados en rojo. Usa `[F]` para pantalla completa y `[M]` para activar/silenciar la música chiptune.

---

## Niveles incluidos (10 + Reto IA/Procedural)

1. Proyectos, equipo y control de gastos
2. Agentes de IA + AWS
3. Cómputo: servidores, contenedores y serverless
4. Almacenamiento y bases de datos
5. Frontend, autenticación y redes
6. Amplify
7. IA generativa en tus aplicaciones
8. De prototipo a producción
9. Jefe: arquitectura combinada
10. Jefe final: producción completa

---

## Arquitectura

Consulta el diagrama completo y tabla de servicios en [docs/architecture.md](docs/architecture.md).

> **Principio de seguridad:** las respuestas correctas (`answer`) **nunca viajan al cliente ni al bundle de Vite**. La validación ocurre exclusivamente del lado del servidor (`submit-deploy` Lambda) usando lógica compartida en `shared/`.

---

## Desarrollo local y despliegue

### Prerrequisitos

- Node.js 20+ y npm 10+
- Cuenta AWS configurada (para `npx ampx sandbox` y Amplify Hosting)

### Instalación y comandos

```bash
npm install

# Desarrollo local (exporta niveles públicos sin answer y levanta Vite + middleware seguro)
npm run dev

# Validaciones y pruebas
npm run validate:levels
npm run typecheck
npm run typecheck:amplify
npm test
npm run build
```

### Despliegue en AWS Amplify Gen 2

```bash
# Levantar backend completo en sandbox (Cognito + AppSync + DynamoDB + Lambdas + CloudWatch)
BEDROCK_MODEL_ID=<tu-modelo-bedrock> npx ampx sandbox --once
```

Para producción, conecta la rama `main` a **AWS Amplify Hosting** y configura la variable de entorno `BEDROCK_MODEL_ID` en la consola (si se omite, `generate-level` usa automáticamente el generador procedural sin costo de tokens).

---

## Documentación adicional

- [docs/architecture.md](docs/architecture.md) — Diagrama y servicios AWS
- [docs/kiro-journey.md](docs/kiro-journey.md) — Proceso spec-driven con Kiro
- [docs/demo-script.md](docs/demo-script.md) — Guion de video demo (2 min)
- [docs/credits.md](docs/credits.md) — Licencias y atribuciones
