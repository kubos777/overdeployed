# Checklist AWS antes del 11 de diciembre

- [ ] Cuenta de AWS lista; MFA activado en el usuario raíz; usuario/rol de trabajo (no usar root).
- [ ] **AWS Budgets**: alerta de gasto creada (ej. 80 % de un tope bajo) con tu correo.
- [ ] Región elegida (recomendado una con Bedrock disponible; verificar en consola) y usada en todo.
- [ ] **Bedrock**: acceso al modelo elegido verificado con una llamada de prueba; anotar el ID en `BEDROCK_MODEL_ID`.
- [ ] Credenciales de AWS CLI configuradas para `npx ampx sandbox`.
- [ ] Repo en GitHub y app conectada en Amplify Hosting (rama `main`).
- [ ] Kiro instalado y autenticado; probar un spec de juguete para conocer el flujo.
- [ ] Íconos oficiales de AWS Architecture descargados (revisar términos de uso) en `public/icons/aws/`.
- [ ] Assets de personaje/sonido de fuentes con licencia clara (p. ej. Kenney.nl, CC0) anotados en `docs/credits.md`.
- [ ] Revisar reglas del hackatón: ¿se permite código/specs previos? ¿criterios de evaluación? ¿qué se entrega exactamente?
