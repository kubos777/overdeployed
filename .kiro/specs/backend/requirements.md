# Requirements — backend

## Introducción
Backend serverless con **AWS Amplify Gen 2**: autenticación, datos, validación de Deploy y leaderboard.

## Requirements

### R1 — Autenticación
1. EL SISTEMA DEBERÁ usar Amazon Cognito con registro/login por email y contraseña (componente Authenticator de Amplify UI).
2. SI el usuario no está autenticado, ENTONCES NO DEBERÁ poder jugar ni ver el leaderboard.

### R2 — Perfil
1. EL SISTEMA DEBERÁ guardar `PlayerProfile` (nickname, color, hintsUnlocked[]) con autorización por dueño.
2. CUANDO un usuario entre por primera vez, ENTONCES DEBERÁ pasar por la creación de personaje.

### R3 — Progreso
1. EL SISTEMA DEBERÁ guardar `LevelProgress` por usuario y nivel (mejores estrellas, mejor puntaje, intentos).
2. EL cliente DEBERÁ usar el progreso para mostrar el mapa de niveles con candados y estrellas.

### R4 — Función submitDeploy
1. CUANDO reciba `levelId`, colocaciones, tiempo y Deploys fallidos previos, ENTONCES DEBERÁ validar con `shared/` contra la respuesta almacenada solo en servidor.
2. DEBERÁ rechazar inputs inválidos (zod) y niveles bloqueados para el usuario.
3. DEBERÁ actualizar `LevelProgress` y `LeaderboardEntry` solo si mejora el mejor puntaje.
4. DEBERÁ devolver aciertos, slots incorrectos, estrellas y puntaje, sin revelar respuestas.

### R5 — Leaderboard
1. EL SISTEMA DEBERÁ ofrecer ranking global (suma de mejores puntajes) y por nivel (top 20), actualizado en vivo con suscripciones de AppSync.
2. EL ranking DEBERÁ mostrar nickname y color del jugador.

### R6 — Seguridad
1. NINGÚN modelo DEBERÁ ser legible o escribible por usuarios ajenos salvo el leaderboard (lectura autenticada).
2. LAS respuestas de nivel DEBERÁN residir en un modelo/archivo accesible solo para las funciones.

### R7 — Observabilidad y costos
1. LAS Lambdas DEBERÁN registrar errores estructurados en CloudWatch y habrá una alarma de errores.
2. DEBERÁ existir una alerta de AWS Budgets configurada para el proyecto.
