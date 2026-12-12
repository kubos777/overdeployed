# Guion de Demo (2 minutos) — Overdeployed

## 0:00 – 0:15 | Gancho
- **Visual:** Pantalla completa del Nivel 1 con **Cody 8-bit** y el diagrama de AWS con íconos reales.
- **Voz:** *"¿Alguna vez intentaste memorizar 30 servicios de AWS sin saber cómo se conectan? Overdeployed lo convierte en un juego retro tipo Overcooked: eliges a Cody, Kiro, Go Gopher o Rust Ferris, armas arquitecturas AWS reales contrarreloj y lanzas tu cohete a la Luna contra un backend real en AWS."*

## 0:15 – 0:50 | Gameplay y Grimorio
- **Visual:** Personaje personalizado moviéndose con WASD en el piso pixel-art; recoger tarjetas `[E]`, colocar en slots del diagrama central, capturar un orbe dorado y abrir el Grimorio `[G]`.
- **Voz:** *"Cada nivel plantea un caso real del temario de AWS. Llevas una tarjeta a la vez, esquivas señuelos y capturas orbes temporales que alimentan tu Grimorio acumulativo entre niveles."*

## 0:50 – 1:20 | Deploy y Validación Segura
- **Visual:** Caminar a la estación `DEPLOY`, mantener `[E]`, mostrar un intento con slot rojo y luego corregir hasta lograr 3★ y ver el puntaje en el Leaderboard.
- **Voz:** *"Al hacer Deploy, la respuesta nunca existe en el navegador: una Lambda en AWS valida tus colocaciones, calcula tu puntaje y actualiza el leaderboard en tiempo real con AppSync y DynamoDB."*

## 1:20 – 1:45 | Reto Generado por IA (Bedrock) + Arquitectura
- **Visual:** Selector de **Reto Generado por IA** abriendo un diagrama nuevo + mostrar `docs/architecture.md` y `.kiro/specs/`.
- **Voz:** *"Después de los 10 niveles, el modo Reto IA usa Amazon Bedrock vía Converse API, validado con Zod, con caché en DynamoDB, límite por hora y fallback procedural para no fallar nunca. Todo el backend corre serverless con Amplify Gen 2 y Cognito."*

## 1:45 – 2:00 | Cierre
- **Visual:** URL pública funcionando y resumen de créditos/stack.
- **Voz:** *"Un desconocido abre la URL, se registra, juega los 10 niveles y compite en el leaderboard. Esto es AWS Architect Quest."*
