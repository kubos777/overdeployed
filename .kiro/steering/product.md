---
inclusion: always
---
# AWS Architect Quest — Producto

## Contexto
Juego 2D top-down educativo para el Hackathon AWS de CódigoFacilito (categoría **Videojuegos**, 11–14 dic 2026, entrega el 14). Lo desarrolla **una sola persona** con Kiro. Prioridad absoluta: algo **jugable de principio a fin**, pulido y desplegado con enlace público.

## Concepto
Al centro del mapa hay un diagrama de arquitectura AWS con **slots vacíos** (cada slot describe un rol, p. ej. "Notificar al equipo"). Por el mapa hay **tarjetas de servicios** (correctas y señuelos). El personaje recoge una tarjeta a la vez y la coloca en el slot correcto. Al final se pulsa **Deploy** para validar.

## Loop de un nivel
1. Login (Cognito) → personaje personalizable (nickname + color) → mapa de niveles.
2. Entrar al nivel: ver diagrama, explorar, recoger tarjetas, colocar en slots.
3. Orbes de pista aparecen ~6 s y se desvanecen; lo recogido se guarda en el **Grimorio** (acumulativo entre niveles).
4. Estación **DEPLOY**: valida en servidor, marca slots incorrectos en rojo sin revelar la respuesta; se puede reintentar con penalización.
5. Resultado: 1–3 estrellas, puntaje, leaderboard.

## Niveles (10)
1 Proyectos, equipo y gastos · 2 Agentes de IA + AWS · 3 Cómputo · 4 Almacenamiento y BD · 5 Frontend, auth y redes · 6 Amplify · 7 IA generativa · 8 Prototipo a producción · 9 Jefe: arquitectura combinada · 10 Jefe final: producción completa. Cada nivel es más complejo (más slots, más señuelos, menos tiempo).

## Puntuación
- accuracy = aciertos / slots. Estrellas: 3★ = 100 %, 2★ ≥ 75 %, 1★ ≥ 50 %, menos = Deploy fallido (reintentar).
- score = aciertos×100 + bonus de tiempo (máx 300, proporcional a accuracy) − 50 por Deploy fallido (mínimo 0).
- El nivel N+1 se desbloquea con ≥ 1★ en el nivel N.

## Tono
Español de México, amigable y claro. Pistas ≤ 140 caracteres, precisas técnicamente. Nada de relleno.

## Fuera de alcance (MVP)
Multijugador, móvil, audio complejo, monetización. Solo si todo lo demás está terminado.

## Definición de "hecho"
Un desconocido abre la URL, se registra, juega los 10 niveles sin errores, y ve su puntaje en el leaderboard.
