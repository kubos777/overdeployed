# Guion de Presentación (4:30 min) — Overdeployed

> **Regla crítica del hackatón:** la duración máxima es **5:00 minutos** (excluyente). Este guion está medido para **4:30 min**, dejando 30 segundos de colchón.

---

## ✅ Checklist previo antes de grabar (30 s de revisión)
- [ ] Abrir **https://main.d1ak40tcjhemza.amplifyapp.com/** en modo incógnito o ventana limpia (sin barra de marcadores ni pestañas personales).
- [ ] Tener lista una cuenta de prueba ya confirmada (o registrarse rápido si tu correo está abierto aparte) y el repo público abierto en otra pestaña.
- [ ] Tener abiertos en tu editor **solo** estos 3 archivos seguros (sin `.env`, sin `amplify_outputs.json`, sin credenciales ni Account IDs):
  1. `shared/level-spec.ts`
  2. `amplify/backend.ts`
  3. `amplify/functions/generate-level/handler.ts`
- [ ] Poner cronómetro visible en el teléfono apuntando a **4:30**.

---

## 0:00 – 0:35 | Gancho y Objetivos de la solución
- **Pantalla:** Landing / pantalla de login en `https://main.d1ak40tcjhemza.amplifyapp.com/` y luego selector de personaje.
- **Qué decir:**
  > *"Hola, soy [tu nombre] y este es **Overdeployed**, un juego educativo retro tipo Overcooked para aprender arquitectura en AWS.*
  > *¿El problema? Muchos desarrolladores memorizan nombres de servicios de AWS sin entender cómo se conectan en un caso real.*
  > *Nuestro objetivo fue crear una aplicación web jugable en línea donde diseñas arquitecturas AWS reales contrarreloj, validando tus soluciones en servidor sin exponer respuestas al navegador y aprovechando IA generativa con costos controlados."*

---

## 0:35 – 2:20 | Demo funcional en vivo (1:45 min)
- **Pantalla:** Flujo completo en producción:
  1. **Login con Amazon Cognito** → entrar con usuario ya verificado.
  2. **Selector 8-bit (`SELECT YOUR ARCHITECT`):** mostrar a **Cody, Kiro AWS, Go Gopher y Rust Ferris** y elegir uno + color de anillo.
  3. **Carta Estelar (10 niveles):** mostrar los sectores progresivos basados en el curso de AWS.
  4. **Nivel 1 en acción:**
     - Al entrar al **Nivel 1**, mostrar el **Briefing de Misión** con la historia y notar que el reloj no corre hasta presionar **¡Iniciar Misión!**.
     - Presionar `[F]` para pantalla completa, recoger una tarjeta AWS con `[E]` y **tocar un orbe dorado sin tarjeta** (muestra el aviso) y luego **con tarjeta en mano** (da la pista específica de ese servicio y la guarda en **Pistas `[G]`**).
     - Colocar tarjetas en el **Mission Blueprint** (resaltar los **34 íconos oficiales de AWS** y los pulsos de datos).
     - **Hacer un Deploy intencionalmente incompleto** → mostrar el cohete explotando antes de llegar a la Luna y los nodos incorrectos en rojo (sin revelar la respuesta).
     - **Corregir y hacer Deploy perfecto (3★)** → mostrar el cohete aterrizando intacto en la Luna + bandera **OVERDEPLOYED**.
  5. **Leaderboard** (mostrar ranking global/por sector) + lanzar rápidamente un **⚡ Reto Generado por IA** desde el mapa.

---

## 2:20 – 3:25 | Componentes principales y Arquitectura AWS (1:05 min)
- **Pantalla:** Mostrar el diagrama Mermaid en `docs/architecture.md` (o `README.md`).
- **Qué decir:**
  > *"Toda la plataforma corre 100 % serverless sobre AWS Amplify Gen 2 en `us-east-1`:*
  > - *Frontend en **React 18 + Phaser 3 + TypeScript strict** servido por **Amplify Hosting (CloudFront + S3)**.*
  > - *Identidad con **Amazon Cognito**.*
  > - *API GraphQL con **AWS AppSync** y persistencia en **Amazon DynamoDB** (`PlayerProfile`, `LevelProgress`, `LeaderboardEntry`, `GeneratedLevel`).*
  > - *Dos funciones **AWS Lambda**: `submit-deploy` valida las jugadas en el servidor leyendo respuestas de una tabla `LevelAnswers` aislada solo por IAM; y `generate-level` invoca **Amazon Bedrock (Converse API)** con límite de 5 peticiones por hora por usuario y fallback procedural.*
  > - *Observabilidad con alarma de errores en **CloudWatch** y presupuesto preventivo en **AWS Budgets**."*

---

## 3:25 – 4:10 | Fragmentos de código seguros + Proceso con Kiro (0:45 min)
- **Pantalla:** Mostrar rápidamente 2–3 fragmentos limpios en tu editor (sin datos sensibles):
  1. `shared/level-spec.ts` (líneas `toPublicLevel` y `checkPlacements`): *"Un mismo esquema Zod compartido entre cliente y Lambdas garantiza que `answer` nunca viaje al navegador."*
  2. `amplify/backend.ts` (líneas de `bedrockModelId` y `Observability`): *"IAM de mínimo privilegio por variable de entorno `BEDROCK_MODEL_ID`, sin secretos ni IDs en el código."*
  3. Mostrar la carpeta `.kiro/specs/` y `.kiro/steering/`: *"Todo se construyó con desarrollo guiado por especificaciones en Kiro y 26 pruebas automatizadas con Vitest."*

---

## 4:10 – 4:30 | Cierre (0:20 min)
- **Pantalla:** Volver al juego / pantalla de URL pública y repo en GitHub.
- **Qué decir:**
  > *"Overdeployed ya está desplegado y operativo en línea: cualquier persona puede registrarse, jugar los 10 niveles y competir en el leaderboard. El código fuente, las pruebas y la arquitectura completa están públicos en GitHub. ¡Muchas gracias!"*
