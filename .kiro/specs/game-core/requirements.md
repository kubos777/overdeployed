# Requirements — game-core

## Introducción
Escena de juego en Phaser: tablero con diagrama, personaje, tarjetas, slots y estación Deploy. Interacción inspirada en juegos tipo Overcooked: cargar un objeto y **mantener [E]** en una estación.

## Requirements

### R1 — Tablero y diagrama
1. CUANDO se cargue un `LevelPublic`, EL SISTEMA DEBERÁ dibujar al centro los slots (con su rol visible) y las aristas con sus etiquetas.
2. EL SISTEMA DEBERÁ dispersar las tarjetas (correctas y señuelos) por el mapa en posiciones aleatorias libres, con ícono y nombre del servicio.

### R2 — Movimiento
1. EL personaje DEBERÁ moverse con WASD/flechas en 8 direcciones, con colisiones contra bordes y obstáculos.
2. EL SISTEMA DEBERÁ mantener 60 fps con hasta 20 tarjetas en pantalla.

### R3 — Cargar y colocar
1. CUANDO el jugador esté junto a una tarjeta y presione [E], ENTONCES DEBERÁ recogerla (máximo una a la vez) y mostrarla sobre el personaje.
2. CUANDO cargue una tarjeta junto a un slot y mantenga [E] (~0.6 s con anillo de progreso), ENTONCES DEBERÁ colocarla.
3. SI el slot ya tiene una tarjeta, ENTONCES la tarjeta anterior DEBERÁ regresar al suelo cerca del slot.
4. CUANDO presione [Q], ENTONCES DEBERÁ soltar la tarjeta que carga.

### R4 — Estación Deploy
1. EL SISTEMA DEBERÁ mostrar una estación DEPLOY; CUANDO el jugador mantenga [E] en ella, ENTONCES DEBERÁ enviar las colocaciones a `submitDeploy`.
2. CUANDO regrese el resultado, ENTONCES DEBERÁ marcar en rojo los slots incorrectos y en verde los correctos, y mostrar estrellas y puntaje.
3. SI el Deploy falla (0★), ENTONCES DEBERÁ permitir reintentar aplicando la penalización.

### R5 — HUD
1. EL SISTEMA DEBERÁ mostrar nivel, timer, slots completados (n/total), botón de Grimorio y botón de salir al mapa.
2. EL HUD DEBERÁ implementarse en React; el mundo en Phaser; comunicación por eventos tipados.

### R6 — Personalización
1. EL SISTEMA DEBERÁ permitir elegir color/skin del personaje y nickname (3–16 caracteres, alfanumérico y guion bajo, filtro de palabras ofensivas).
2. EL personaje y nickname DEBERÁN guardarse en el perfil y aparecer sobre el jugador y en el leaderboard.

### R7 — Estados de error
1. SI falla la red al hacer Deploy, ENTONCES DEBERÁ mostrar un mensaje y conservar las colocaciones.

### R8 — Presión de tiempo (HURRY UP) y Anti-Piloto
1. AL pasar 1 minuto y medio (`90 s` o la mitad del límite en retos breves), EL SISTEMA DEBERÁ mostrar la advertencia **HURRY UP** y acelerar el reloj de cuenta regresiva a `1.5×`.
2. CUANDO resten `≤ 60 s` con HURRY UP activo, EL SISTEMA DEBERÁ invocar al **Anti-Piloto** (réplica oscura del mismo personaje del jugador) en la esquina más lejana, el cual liberará periódicamente espíritus más transparentes que atacan al personaje de manera pausada.
3. SI el Anti-Piloto o cualquiera de sus espíritus atrapan al jugador, ENTONCES LA PARTIDA DEBERÁ detenerse e impedir continuar hasta reiniciar el nivel.
