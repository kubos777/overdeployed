---
inclusion: always
---
# Stack y reglas técnicas

## Stack (fijo, no proponer alternativas)
- **Cliente:** Vite + React 18 + TypeScript (strict) + Phaser 3. React solo para UI (login, lobby, HUD, mapa de niveles, leaderboard, Grimorio). Phaser solo para el mundo de juego. Comunicación React↔Phaser con un event emitter tipado.
- **Backend:** AWS Amplify Gen 2 (carpeta `amplify/`, backend definido en TypeScript).
  - Auth: Amazon Cognito (email + contraseña).
  - Data: AWS AppSync + DynamoDB (modelos de Amplify Data).
  - Functions: AWS Lambda (Node.js, TypeScript) con `defineFunction`.
- **IA:** Amazon Bedrock con la **Converse API**. El modelo se lee de la variable de entorno `BEDROCK_MODEL_ID` (nunca hardcodeado). Verificar acceso al modelo en la región usada.
- **Hosting/CI-CD:** Amplify Hosting conectado a GitHub (rama `main`).
- **Observabilidad:** logs en CloudWatch, una alarma de errores de Lambda, y una alerta en AWS Budgets.

## Reglas obligatorias
1. TypeScript `strict`. Sin `any` salvo justificación en comentario.
2. **Las respuestas correctas de los niveles NUNCA viajan al cliente.** El cliente recibe `LevelPublic`; la validación ocurre en la Lambda `submitDeploy`.
3. Todo input externo y toda salida de un LLM se valida con **zod** (`shared/level-spec.ts`).
4. Código compartido (tipos, esquemas, puntaje) vive en `shared/` y se importa tanto desde `src/` como desde `amplify/functions/`.
5. IAM de mínimo privilegio: la Lambda de IA solo puede `bedrock:InvokeModel`/`Converse` sobre el modelo configurado.
6. Sin secretos en el repo ni en el cliente. Configuración por variables de entorno o parámetros de Amplify.
7. Límite de uso por usuario en llamadas a Bedrock (p. ej. 5 por hora).
8. Rendimiento: 60 fps estables, assets totales < 5 MB, spritesheets/atlas, nada de assets sin licencia clara.
9. Pruebas con Vitest para `shared/` (validación, puntaje, estrellas). Typecheck limpio antes de cada commit.
10. Identificadores y código en inglés; textos de interfaz y documentación en español.

## Cómo trabajar
- Una spec a la vez; no avanzar de fase sin aprobación explícita.
- Tareas pequeñas, commits pequeños con mensaje claro.
- Si algo del plan no cabe en el tiempo, proponer qué recortar en vez de hacerlo a medias.
