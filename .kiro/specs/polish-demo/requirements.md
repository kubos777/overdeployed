# Requirements — polish-demo

## Introducción
Lo que convierte un buen proyecto en uno ganador: onboarding, sonido, documentación, demo y evidencia de uso de AWS y Kiro.

## Requirements

### R1 — Tutorial
1. LA primera vez, EL SISTEMA DEBERÁ mostrar un tutorial interactivo de ≤ 30 s (moverse, recoger, colocar, Deploy).

### R2 — Sensación de juego
1. EL SISTEMA DEBERÁ incluir efectos de sonido (recoger, colocar, correcto, error, victoria) y música con botón de silencio [M].
2. EL resultado DEBERÁ tener animación de estrellas.

### R3 — Despliegue
1. LA app DEBERÁ estar desplegada en Amplify Hosting con URL pública y CI/CD desde GitHub.
2. DEBERÁ ejecutarse una prueba de humo: registro → nivel 1 → Deploy → leaderboard.

### R4 — Documentación
1. `README.md` DEBERÁ explicar concepto, cómo jugar, arquitectura (diagrama) y servicios AWS usados y por qué.
2. `docs/kiro-journey.md` DEBERÁ documentar cómo se usó Kiro (specs, steering, skills, hooks) con capturas.

### R5 — Demo
1. DEBERÁ existir `docs/demo-script.md` con guion de video de 2 min: gancho en 15 s, gameplay, arquitectura AWS, uso de Bedrock y Kiro, cierre.

### R6 — Atribuciones
1. TODOS los assets de terceros DEBERÁN tener licencia verificada y estar listados en `docs/credits.md`.
