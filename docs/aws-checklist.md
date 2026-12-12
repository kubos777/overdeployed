# Checklist AWS — Overdeployed

- [x] Cuenta de AWS lista (`AdministratorAccess` operativo y plan `FREE` con créditos activos).
- [x] **AWS Budgets**: alerta de gasto creada (`My Zero-Spend Budget`, tope \$1 USD).
- [x] Región elegida (`us-east-1`) y CDK bootstrap (`CDKToolkit`) completado.
- [x] **Bedrock**: perfil de inferencia activo verificado (`BEDROCK_MODEL_ID` configurado por variable de entorno).
- [x] Sandbox Amplify Gen 2 desplegado (`npx ampx sandbox --once` → Cognito + AppSync + DynamoDB + Lambdas + CloudWatch Alarm).
- [x] Repo en GitHub (`kubos777/overdeployed`, rama `main`) con `amplify.yml` listo para Amplify Hosting.
- [x] Kiro specs, steering y skill `aws-level-author` completados.
- [x] 34 íconos oficiales de AWS Architecture en `public/icons/aws/`.
- [x] 4 mascotas en 8-bit (`cody`, `kiro`, `gopher`, `ferris`) + audio/gráficos procedurales anotados en `docs/credits.md`.
- [ ] Conectar la app en **AWS Amplify Hosting** (consola → rama `main`, agregar variable `BEDROCK_MODEL_ID=us.amazon.nova-micro-v1:0`) y grabar video demo de 2 min.
