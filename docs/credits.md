# Créditos y Atribuciones — Overdeployed

## Íconos oficiales de AWS y Mascotas 8-bit
- **Íconos de servicios AWS (`public/icons/aws/*.svg`):** Íconos oficiales de Arquitectura AWS (distribución `@aws-icons/svg`), utilizados exclusivamente con fines educativos bajo las directrices de marca de Amazon Web Services, Inc.
- **Cody (`public/sprites/cody-*.png`):** Mascota de CódigoFacilito adaptada a sprite 8-bit para el Hackathon AWS CódigoFacilito 2026.
- **Kiro AWS (`public/sprites/kiro-*.png`):** Mascota de Kiro (AWS) adaptada a sprite 8-bit.
- **Go Gopher (`public/sprites/gopher-*.png`):** Basado en el Go Gopher original diseñado por Renee French (licencia Creative Commons Attribution 4.0 / CC BY 4.0), adaptado a sprite 8-bit.
- **Rust Ferris (`public/sprites/ferris-*.png`):** Basado en Ferris the Crab de Karen Rustad Tölva (dominio público / CC0), adaptado a sprite 8-bit.

## Gráficos procedurales y audio
- **Losetas, plataforma espacial, cohete, cinemática lunar y partículas:** generados 100 % proceduralmente en Canvas 2D (`src/game/textures.ts`, `src/ui/RocketDeployCinema.tsx`).
- **Efectos de sonido y música chiptune (`src/game/audio.ts`):** sintetizados en tiempo real con Web Audio API.

## Tecnología
- **Motor de juego:** Phaser 3 (MIT).
- **UI y herramientas:** React 18, TypeScript, Vite, Zod, Vitest (MIT).
- **Nube y backend:** AWS Amplify Gen 2, Amazon Cognito, AWS AppSync, Amazon DynamoDB, AWS Lambda, Amazon Bedrock, Amazon CloudWatch.
