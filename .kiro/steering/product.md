---
inclusion: always
---
# Overdeployed — Producto

## Contexto
**Overdeployed** (AWS Architect Quest) es un juego 2D top-down educativo arcade para el Hackathon AWS de CódigoFacilito (categoría **Videojuegos**, 11–14 dic 2026). Lo desarrolla **una sola persona** con Kiro. Prioridad absoluta: algo **jugable de principio a fin**, pulido, seguro y desplegado en producción (`https://main.d1ak40tcjhemza.amplifyapp.com/`).

## Concepto
En cada sector hay un diagrama de arquitectura AWS distribuido con **slots vacíos** (cada slot describe un rol, p. ej. "Notificar al equipo") y almacenes laterales con **tarjetas de servicios con íconos oficiales de AWS** (correctas y señuelos). El personaje recorre laberintos con peligros y power-ups, recoge una tarjeta a la vez y la coloca en el slot correcto. Al final camina a la plataforma espacial **DEPLOY** para lanzar el cohete y validar en servidor.

## Loop de un nivel
1. **Login (Cognito)** con diseño espacial interactivo y correo de verificación retro 8-bit en HTML → **Menú espacial** (`StartScreen`: Continuar, Partida nueva, Crear/Unirse a sala Co-op, Leaderboard, Personaje) → **Personalización de mascota 8-bit** (Cody, Kiro AWS, Go Gopher o Rust Ferris + color + callsign) → **Carta Estelar** de 10 sectores + **Reto IA**.
2. **Briefing de misión** en 8 bits con historia del sector (el reloj permanece pausado hasta cerrarlo u omitirlo).
3. **Exploración y armado (Solo o Co-op hasta 4 pilotos):** recoger tarjetas en almacenes, sortear compuertas láser, asteroides, estrellas fugaces y jefes, cuidando la **barra de vida (HP)** y aprovechando **Botas Veloces** y **Pócimas**.
4. **Orbes de pista contextuales:** aparecen ~6 s y dan la pista **del servicio que llevas agarrado**; lo recogido se guarda en la **Bitácora de Pistas `[G]`** (acumulativa entre sectores).
5. **Presión de tiempo:** a `01:30` salta **HURRY UP** (acelera el reloj) y a `01:00` emerge el **Anti-Piloto** lanzando espectros.
6. **Estación DEPLOY (3 naves por misión):** valida en servidor (`submit-deploy` Lambda), marca slots incorrectos en rojo sin revelar la respuesta y muestra animación de cohete (3★ aterrizaje perfecto en la Luna, 1–2★ aterrizaje dañado, 0★ explosión). Si quedan naves disponibles se puede reintentar en la misma misión (`PLAYER_REVIVE`).
7. **Resultado:** 1–3 estrellas, puntaje, leaderboard Top 20 y, al vencer el Sector 10, cinemática final **Guardián de AWS**.

## Niveles (10 + Reto IA)
1 Proyectos, equipo y gastos · 2 Agentes de IA + AWS · 3 Cómputo · 4 Almacenamiento y BD · 5 Frontend, auth y redes · 6 Amplify · 7 IA generativa · 8 Prototipo a producción · 9 Jefe: arquitectura combinada *(Java Dukes)* · 10 Jefe final: Overdeployed *(2 Serpientes Espaciales)* · ⚡ Retos dinámicos con Amazon Bedrock + fallback procedural `$0`.

## Puntuación
- `accuracy = aciertos / slots`. Estrellas: 3★ = 100 %, 2★ ≥ 75 %, 1★ ≥ 50 %, menos = Deploy fallido (reintentar).
- `score = aciertos×100 + bonus de tiempo (máx 300, proporcional a accuracy) − 50 por Deploy fallido` (mínimo 0).
- El nivel N+1 se desbloquea con ≥ 1★ en el nivel N.

## Capacidades ya entregadas
- Multijugador **Co-op en tiempo real** (hasta 4 pilotos vía AppSync WebSockets `NONE_DS` con reloj sincronizado).
- **Compatibilidad móvil y táctil** (joystick virtual multitouch, botones contextuales y layout responsive `100dvh`).
- **Audio chiptune 8-bit procedural** (12 pistas distintas + SFX por acción y pistas generadas por Bedrock).

## Tono
Español de México, amigable y claro. Pistas ≤ 140 caracteres, precisas técnicamente. Nada de relleno.

## Fuera de alcance
Monetización / compras in-app.

## Definición de "hecho"
Un desconocido abre la URL pública desde computadora o celular, se registra (recibiendo el correo retro de Cognito), juega los 10 niveles (solo o en Co-op) sin errores, y ve su puntaje en el leaderboard.
