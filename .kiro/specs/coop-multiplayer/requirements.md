# Requirements — coop-multiplayer

## Introducción
Modo multijugador cooperativo en tiempo real para **Overdeployed** bajo la consigna: *"El aprendizaje en conjunto siempre es mejor"*. Hasta 4 pilotos colaboran simultáneamente sobre el mismo diagrama de arquitectura AWS, compartiendo pistas descubiertas, coordinándose mediante pings tácticos rápidos y validando el despliegue en grupo sin cambiar de stack ni agregar servidores dedicados.

## Requirements

### R1 — Salas Co-op y enlace directo
1. EL SISTEMA DEBERÁ permitir a cualquier jugador autenticado crear una sala Co-op con un código único de 5 caracteres alfanuméricos sin caracteres ambiguos (`0`, `O`, `1`, `I`).
2. EL SISTEMA DEBERÁ permitir unirse a una sala existente ingresando el código manual o abriendo la URL compartida con `?room=XXXXX`.
3. CADA sala DEBERÁ admitir un máximo de **4 pilotos simultáneos** (`COOP_MAX_MEMBERS = 4`) y mostrar en vivo su avatar 8-bit, color de anillo y apodo.

### R2 — Tiempo real sin servidor extra (AWS AppSync)
1. EL SISTEMA DEBERÁ sincronizar movimiento de compañeros, carga/colocación de tarjetas, pings tácticos, pistas compartidas y resultados de Deploy usando suscripciones WebSocket de AWS AppSync (`publishRoomEvent` + `onRoomEvent` sobre `NONE_DS`) y estado durable en DynamoDB (`CoopRoom`).
2. EN modo de desarrollo local sin Amplify configurado, EL SISTEMA DEBERÁ ofrecer paridad funcional mediante `BroadcastChannel` y `localStorage`.

### R3 — Aprendizaje en conjunto (pistas compartidas y coordinación)
1. CUANDO un piloto recoja un orbe dorado llevando una tarjeta en mano, EL SISTEMA DEBERÁ compartir automáticamente la pista descubierta con todos los integrantes de la sala y guardarla en la bitácora del equipo.
2. LOS jugadores DEBERÁN poder enviar 4 mensajes tácticos rápidos con las teclas `[1]`–`[4]` (`¡Va aquí!`, `¿Sacamos pista?`, `¡Listo para DEPLOY!`, `¡Buen equipo!`), visibles como burbuja sobre el personaje.
3. MIENTRAS un piloto cargue una tarjeta de servicio, EL SISTEMA DEBERÁ bloquear esa tarjeta para el resto del equipo con indicador visual de propietario para evitar colisiones.

### R4 — Despliegue en equipo y seguridad
1. CUANDO cualquier piloto active la estación `DEPLOY` en modo Co-op, `submitDeploy` DEBERÁ validar el diagrama en servidor (sin enviar `answer` al cliente), verificar pertenencia a la sala y acreditar estrellas y puntaje a los miembros conectados en esa misión.
2. CUANDO el anfitrión avance al siguiente nivel o reinicie la partida, todo el equipo DEBERÁ sincronizarse automáticamente a la nueva misión sin abandonar la sala.
