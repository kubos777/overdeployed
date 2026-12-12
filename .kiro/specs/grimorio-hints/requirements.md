# Requirements — grimorio-hints

## Introducción
Artefactos de pista que aparecen unos segundos y desaparecen; lo recolectado forma el **Grimorio**, acumulativo entre niveles.

## Requirements

### R1 — Aparición
1. DURANTE un nivel, EL SISTEMA DEBERÁ generar un orbe de pista cada ~12 s en una posición libre, con máximo 3 orbes simultáneos.
2. CADA orbe DEBERÁ ser visible ~6 s, parpadear en los últimos 2 s y desvanecerse.

### R2 — Recolección
1. CUANDO el jugador toque un orbe visible, ENTONCES DEBERÁ mostrarse la pista (≤ 140 caracteres) en un globo durante unos segundos.
2. LAS pistas DEBERÁN provenir de `hints` del nivel y del catálogo (p. ej. descripción de un servicio), sin nombrar directamente el slot.

### R3 — Grimorio
1. LA pista recolectada DEBERÁ guardarse en `PlayerProfile.hintsUnlocked` (sin duplicados).
2. EL jugador DEBERÁ abrir el Grimorio con [G] o su botón, ver todas las pistas acumuladas (de todos los niveles), buscar y filtrar por servicio.

### R4 — Progresión
1. LOS orbes ya recolectados NO DEBERÁN reaparecer; DEBERÁN priorizarse pistas aún no desbloqueadas.
2. CUANDO el nivel tenga todas sus pistas desbloqueadas, ENTONCES DEBERÁ dejar de generar orbes.
