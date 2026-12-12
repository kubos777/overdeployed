// ARCHIVO GENERADO AUTOMÁTICAMENTE por scripts/export-public-levels.ts
// NO EDITAR A MANO. Nunca contiene el campo "answer".
import type { LevelPublic } from '../../shared/level-spec'

export const PUBLIC_LEVELS: readonly LevelPublic[] = [
  {
    "id": "level-01",
    "order": 1,
    "topic": "Proyectos, equipo y control de gastos",
    "title": "El proyecto del equipo",
    "story": "Tu equipo arranca un proyecto en AWS. Organiza las cuentas, da acceso al equipo y evita sorpresas en la factura.",
    "difficulty": 1,
    "parTimeSec": 90,
    "slots": [
      {
        "id": "s1",
        "role": "Agrupar y gobernar las cuentas",
        "x": 0.5,
        "y": 0.28
      },
      {
        "id": "s2",
        "role": "Acceso único del equipo (SSO)",
        "x": 0.22,
        "y": 0.55
      },
      {
        "id": "s3",
        "role": "Límite de gasto con alerta",
        "x": 0.78,
        "y": 0.55
      },
      {
        "id": "s4",
        "role": "Analizar el gasto por servicio",
        "x": 0.45,
        "y": 0.8
      },
      {
        "id": "s5",
        "role": "Avisar al equipo",
        "x": 0.85,
        "y": 0.82
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "da acceso"
      },
      {
        "from": "s1",
        "to": "s3",
        "label": "controla gasto"
      },
      {
        "from": "s1",
        "to": "s4",
        "label": "analiza"
      },
      {
        "from": "s3",
        "to": "s5",
        "label": "dispara alerta"
      }
    ],
    "cards": [
      {
        "cardId": "c-organizations",
        "serviceId": "organizations"
      },
      {
        "cardId": "c-iam-identity-center",
        "serviceId": "iam-identity-center"
      },
      {
        "cardId": "c-budgets",
        "serviceId": "budgets"
      },
      {
        "cardId": "c-cost-explorer",
        "serviceId": "cost-explorer"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      },
      {
        "cardId": "c-cloudwatch",
        "serviceId": "cloudwatch"
      },
      {
        "cardId": "c-iam",
        "serviceId": "iam"
      },
      {
        "cardId": "c-secrets-manager",
        "serviceId": "secrets-manager"
      }
    ],
    "hints": [
      {
        "id": "h-01-organizations",
        "serviceId": "organizations",
        "text": "Piensa en una 'cuenta madre' que agrupa y aplica políticas a muchas cuentas."
      },
      {
        "id": "h-01-identity-center",
        "serviceId": "iam-identity-center",
        "text": "Un solo inicio de sesión para todo el equipo, en todas las cuentas."
      },
      {
        "id": "h-01-budgets",
        "serviceId": "budgets",
        "text": "Defines un tope y AWS te avisa antes de que lo rebases."
      },
      {
        "id": "h-01-cost-explorer",
        "serviceId": "cost-explorer",
        "text": "Gráficas del gasto histórico, filtrables por servicio o etiqueta."
      },
      {
        "id": "h-01-sns",
        "serviceId": "sns",
        "text": "Publica un mensaje y llega por correo o SMS a todos los suscritos."
      }
    ]
  },
  {
    "id": "level-02",
    "order": 2,
    "topic": "Agentes de IA + AWS",
    "title": "El primer agente inteligente",
    "story": "Tu asistente virtual debe razonar, consultar manuales internos, cuidar lo que responde y ejecutar herramientas del negocio.",
    "difficulty": 2,
    "parTimeSec": 90,
    "slots": [
      {
        "id": "s1",
        "role": "Orquestar y operar el agente",
        "x": 0.5,
        "y": 0.18
      },
      {
        "id": "s2",
        "role": "Modelo fundacional de razonamiento",
        "x": 0.2,
        "y": 0.48
      },
      {
        "id": "s3",
        "role": "Consultar documentos propios (RAG)",
        "x": 0.5,
        "y": 0.52
      },
      {
        "id": "s4",
        "role": "Filtrar respuestas inseguras",
        "x": 0.8,
        "y": 0.48
      },
      {
        "id": "s5",
        "role": "Ejecutar herramienta sin servidor",
        "x": 0.5,
        "y": 0.84
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "razona con"
      },
      {
        "from": "s1",
        "to": "s3",
        "label": "busca contexto"
      },
      {
        "from": "s1",
        "to": "s4",
        "label": "valida salida"
      },
      {
        "from": "s1",
        "to": "s5",
        "label": "invoca acción"
      }
    ],
    "cards": [
      {
        "cardId": "c-bedrock-agentcore",
        "serviceId": "bedrock-agentcore"
      },
      {
        "cardId": "c-bedrock",
        "serviceId": "bedrock"
      },
      {
        "cardId": "c-bedrock-kb",
        "serviceId": "bedrock-knowledge-bases"
      },
      {
        "cardId": "c-bedrock-guardrails",
        "serviceId": "bedrock-guardrails"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-ec2",
        "serviceId": "ec2"
      },
      {
        "cardId": "c-sqs",
        "serviceId": "sqs"
      },
      {
        "cardId": "c-cloudwatch",
        "serviceId": "cloudwatch"
      }
    ],
    "hints": [
      {
        "id": "h-02-agentcore",
        "serviceId": "bedrock-agentcore",
        "text": "Plataforma dedicada a desplegar y gestionar el ciclo de vida de agentes autónomos."
      },
      {
        "id": "h-02-bedrock",
        "serviceId": "bedrock",
        "text": "Expone modelos de lenguaje de varios proveedores mediante una sola API administrada."
      },
      {
        "id": "h-02-kb",
        "serviceId": "bedrock-knowledge-bases",
        "text": "Indexa tus archivos para inyectar contexto actualizado al prompt sin reentrenar."
      },
      {
        "id": "h-02-guardrails",
        "serviceId": "bedrock-guardrails",
        "text": "Bloquea temas prohibidos, datos sensibles o alucinaciones antes de responder."
      },
      {
        "id": "h-02-lambda",
        "serviceId": "lambda",
        "text": "Corre funciones breves bajo demanda y cobra solo por los milisegundos usados."
      }
    ]
  },
  {
    "id": "level-03",
    "order": 3,
    "topic": "Cómputo: servidores, contenedores y serverless",
    "title": "El motor de cómputo",
    "story": "Tu startup crece y combina microservicios en contenedores, servidores dedicados y tareas rápidas dentro de una red privada.",
    "difficulty": 3,
    "parTimeSec": 100,
    "slots": [
      {
        "id": "s1",
        "role": "Aislar la red privada del sistema",
        "x": 0.5,
        "y": 0.16
      },
      {
        "id": "s2",
        "role": "Repartir tráfico entre servicios",
        "x": 0.5,
        "y": 0.38
      },
      {
        "id": "s3",
        "role": "Servidor virtual con control del SO",
        "x": 0.18,
        "y": 0.65
      },
      {
        "id": "s4",
        "role": "Orquestador de contenedores Docker",
        "x": 0.5,
        "y": 0.65
      },
      {
        "id": "s5",
        "role": "Contenedores sin gestionar nodos",
        "x": 0.5,
        "y": 0.87
      },
      {
        "id": "s6",
        "role": "Función por eventos sin servidor",
        "x": 0.82,
        "y": 0.65
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "aloja"
      },
      {
        "from": "s2",
        "to": "s3",
        "label": "envía tráfico"
      },
      {
        "from": "s2",
        "to": "s4",
        "label": "balancea"
      },
      {
        "from": "s4",
        "to": "s5",
        "label": "ejecuta en"
      },
      {
        "from": "s2",
        "to": "s6",
        "label": "enruta API"
      }
    ],
    "cards": [
      {
        "cardId": "c-vpc",
        "serviceId": "vpc"
      },
      {
        "cardId": "c-alb",
        "serviceId": "alb"
      },
      {
        "cardId": "c-ec2",
        "serviceId": "ec2"
      },
      {
        "cardId": "c-ecs",
        "serviceId": "ecs"
      },
      {
        "cardId": "c-fargate",
        "serviceId": "fargate"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-s3",
        "serviceId": "s3"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-route53",
        "serviceId": "route53"
      },
      {
        "cardId": "c-dynamodb",
        "serviceId": "dynamodb"
      }
    ],
    "hints": [
      {
        "id": "h-03-vpc",
        "serviceId": "vpc",
        "text": "Define subredes públicas, privadas y tablas de rutas para aislar tu nube."
      },
      {
        "id": "h-03-alb",
        "serviceId": "alb",
        "text": "Distribuye peticiones HTTP/HTTPS hacia múltiples destinos saludables."
      },
      {
        "id": "h-03-ec2",
        "serviceId": "ec2",
        "text": "Te da máquinas virtuales donde tú eliges sistema operativo y parches."
      },
      {
        "id": "h-03-ecs",
        "serviceId": "ecs",
        "text": "Coordina tareas y servicios Docker nativos en la nube de AWS."
      },
      {
        "id": "h-03-fargate",
        "serviceId": "fargate",
        "text": "Motor serverless para contenedores: defines CPU y RAM sin crear instancias."
      }
    ]
  },
  {
    "id": "level-04",
    "order": 4,
    "topic": "Almacenamiento y bases de datos",
    "title": "Bóveda de datos veloz",
    "story": "Tu app maneja archivos pesados, órdenes transaccionales, sesiones ultrarrápidas, búsqueda de texto y credenciales seguras.",
    "difficulty": 4,
    "parTimeSec": 100,
    "slots": [
      {
        "id": "s1",
        "role": "Guardar imágenes y respaldos",
        "x": 0.18,
        "y": 0.25
      },
      {
        "id": "s2",
        "role": "Base relacional SQL administrada",
        "x": 0.5,
        "y": 0.25
      },
      {
        "id": "s3",
        "role": "Guardar y rotar contraseñas BD",
        "x": 0.82,
        "y": 0.25
      },
      {
        "id": "s4",
        "role": "Base NoSQL clave-valor en ms",
        "x": 0.22,
        "y": 0.72
      },
      {
        "id": "s5",
        "role": "Caché en memoria para lecturas",
        "x": 0.52,
        "y": 0.72
      },
      {
        "id": "s6",
        "role": "Motor de búsqueda y vectores",
        "x": 0.82,
        "y": 0.72
      }
    ],
    "edges": [
      {
        "from": "s3",
        "to": "s2",
        "label": "provee clave"
      },
      {
        "from": "s5",
        "to": "s2",
        "label": "acelera"
      },
      {
        "from": "s4",
        "to": "s6",
        "label": "indexa"
      },
      {
        "from": "s1",
        "to": "s6",
        "label": "alimenta docs"
      }
    ],
    "cards": [
      {
        "cardId": "c-s3",
        "serviceId": "s3"
      },
      {
        "cardId": "c-rds",
        "serviceId": "rds"
      },
      {
        "cardId": "c-secrets-manager",
        "serviceId": "secrets-manager"
      },
      {
        "cardId": "c-dynamodb",
        "serviceId": "dynamodb"
      },
      {
        "cardId": "c-elasticache",
        "serviceId": "elasticache"
      },
      {
        "cardId": "c-opensearch",
        "serviceId": "opensearch-serverless"
      },
      {
        "cardId": "c-iam",
        "serviceId": "iam"
      },
      {
        "cardId": "c-sqs",
        "serviceId": "sqs"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      }
    ],
    "hints": [
      {
        "id": "h-04-s3",
        "serviceId": "s3",
        "text": "Almacena objetos ilimitados organizados en buckets con alta durabilidad."
      },
      {
        "id": "h-04-rds",
        "serviceId": "rds",
        "text": "Administra backups y parches de motores como PostgreSQL o MySQL."
      },
      {
        "id": "h-04-secrets",
        "serviceId": "secrets-manager",
        "text": "Evita credenciales en código y las rota automáticamente contra la base."
      },
      {
        "id": "h-04-dynamo",
        "serviceId": "dynamodb",
        "text": "Escala a millones de peticiones con tablas sin esquema fijo en milisegundos."
      },
      {
        "id": "h-04-elasticache",
        "serviceId": "elasticache",
        "text": "Usa Redis o Valkey en RAM para responder consultas repetidas en microsegundos."
      },
      {
        "id": "h-04-opensearch",
        "serviceId": "opensearch-serverless",
        "text": "Permite búsquedas full-text y similitud vectorial sin operar nodos."
      }
    ]
  },
  {
    "id": "level-05",
    "order": 5,
    "topic": "Frontend, autenticación y redes",
    "title": "Portal web blindado",
    "story": "Publica tu web global con dominio propio, protección contra ataques, inicio de sesión de usuarios y una API REST protegida.",
    "difficulty": 5,
    "parTimeSec": 110,
    "slots": [
      {
        "id": "s1",
        "role": "Resolver el dominio DNS público",
        "x": 0.2,
        "y": 0.16
      },
      {
        "id": "s2",
        "role": "Bloquear tráfico web malicioso",
        "x": 0.5,
        "y": 0.16
      },
      {
        "id": "s3",
        "role": "Entregar contenido cerca del usuario",
        "x": 0.5,
        "y": 0.42
      },
      {
        "id": "s4",
        "role": "Alojar archivos estáticos del sitio",
        "x": 0.2,
        "y": 0.7
      },
      {
        "id": "s5",
        "role": "Autenticar usuarios de la app",
        "x": 0.82,
        "y": 0.42
      },
      {
        "id": "s6",
        "role": "Publicar y proteger APIs HTTP",
        "x": 0.55,
        "y": 0.72
      },
      {
        "id": "s7",
        "role": "Red privada para recursos internos",
        "x": 0.82,
        "y": 0.84
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s3",
        "label": "apunta a"
      },
      {
        "from": "s2",
        "to": "s3",
        "label": "protege"
      },
      {
        "from": "s3",
        "to": "s4",
        "label": "sirve SPA"
      },
      {
        "from": "s3",
        "to": "s6",
        "label": "reenvía /api"
      },
      {
        "from": "s5",
        "to": "s6",
        "label": "autoriza JWT"
      },
      {
        "from": "s6",
        "to": "s7",
        "label": "conecta"
      }
    ],
    "cards": [
      {
        "cardId": "c-route53",
        "serviceId": "route53"
      },
      {
        "cardId": "c-waf",
        "serviceId": "waf"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-s3",
        "serviceId": "s3"
      },
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      },
      {
        "cardId": "c-api-gw",
        "serviceId": "api-gateway"
      },
      {
        "cardId": "c-vpc",
        "serviceId": "vpc"
      },
      {
        "cardId": "c-alb",
        "serviceId": "alb"
      },
      {
        "cardId": "c-sso",
        "serviceId": "iam-identity-center"
      },
      {
        "cardId": "c-appsync",
        "serviceId": "appsync"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      },
      {
        "cardId": "c-secrets",
        "serviceId": "secrets-manager"
      }
    ],
    "hints": [
      {
        "id": "h-05-route53",
        "serviceId": "route53",
        "text": "Traduce nombres como miapp.com a tus puntos de entrada en la nube."
      },
      {
        "id": "h-05-waf",
        "serviceId": "waf",
        "text": "Filtra inyecciones SQL, bots y picos sospechosos antes de llegar al origen."
      },
      {
        "id": "h-05-cloudfront",
        "serviceId": "cloudfront",
        "text": "Cachea tu sitio en ubicaciones de borde alrededor del mundo."
      },
      {
        "id": "h-05-cognito",
        "serviceId": "cognito",
        "text": "Maneja registro de jugadores finales, login y tokens JWT."
      },
      {
        "id": "h-05-apigw",
        "serviceId": "api-gateway",
        "text": "Puerta frontal administrada para endpoints REST o WebSocket con throttling."
      }
    ]
  },
  {
    "id": "level-06",
    "order": 6,
    "topic": "Amplify",
    "title": "Stack fullstack veloz",
    "story": "Lanza un juego web completo con despliegue continuo, GraphQL en tiempo real, base NoSQL, funciones y monitoreo.",
    "difficulty": 6,
    "parTimeSec": 110,
    "slots": [
      {
        "id": "s1",
        "role": "Desplegar frontend y backend desde Git",
        "x": 0.2,
        "y": 0.2
      },
      {
        "id": "s2",
        "role": "CDN global del sitio estático",
        "x": 0.5,
        "y": 0.2
      },
      {
        "id": "s3",
        "role": "Login de usuarios finales",
        "x": 0.82,
        "y": 0.2
      },
      {
        "id": "s4",
        "role": "API GraphQL con tiempo real",
        "x": 0.5,
        "y": 0.5
      },
      {
        "id": "s5",
        "role": "Tabla NoSQL para puntajes",
        "x": 0.2,
        "y": 0.82
      },
      {
        "id": "s6",
        "role": "Validar jugadas en servidor",
        "x": 0.55,
        "y": 0.82
      },
      {
        "id": "s7",
        "role": "Registrar logs y métricas",
        "x": 0.85,
        "y": 0.82
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "publica en"
      },
      {
        "from": "s3",
        "to": "s4",
        "label": "autoriza"
      },
      {
        "from": "s4",
        "to": "s5",
        "label": "persiste"
      },
      {
        "from": "s4",
        "to": "s6",
        "label": "invoca"
      },
      {
        "from": "s6",
        "to": "s7",
        "label": "envía logs"
      }
    ],
    "cards": [
      {
        "cardId": "c-amplify",
        "serviceId": "amplify"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      },
      {
        "cardId": "c-appsync",
        "serviceId": "appsync"
      },
      {
        "cardId": "c-dynamodb",
        "serviceId": "dynamodb"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-cloudwatch",
        "serviceId": "cloudwatch"
      },
      {
        "cardId": "c-apigw",
        "serviceId": "api-gateway"
      },
      {
        "cardId": "c-ec2",
        "serviceId": "ec2"
      },
      {
        "cardId": "c-rds",
        "serviceId": "rds"
      },
      {
        "cardId": "c-sso",
        "serviceId": "iam-identity-center"
      },
      {
        "cardId": "c-codepipeline",
        "serviceId": "codepipeline"
      }
    ],
    "hints": [
      {
        "id": "h-06-amplify",
        "serviceId": "amplify",
        "text": "Conecta tu rama main y aprovisiona hosting y backend en TypeScript."
      },
      {
        "id": "h-06-appsync",
        "serviceId": "appsync",
        "text": "Ofrece consultas, mutaciones y suscripciones en vivo sin manejar WebSockets."
      },
      {
        "id": "h-06-dynamo",
        "serviceId": "dynamodb",
        "text": "Persiste perfiles y rankings con respuestas consistentes de un dígito en ms."
      },
      {
        "id": "h-06-cloudwatch",
        "serviceId": "cloudwatch",
        "text": "Centraliza trazas de ejecución y dispara alertas si suben los errores."
      },
      {
        "id": "h-06-lambda",
        "serviceId": "lambda",
        "text": "Ejecuta lógica segura del lado servidor invocada desde un resolver."
      }
    ]
  },
  {
    "id": "level-07",
    "order": 7,
    "topic": "IA generativa en tus aplicaciones",
    "title": "Asistente RAG seguro",
    "story": "Construye un copiloto documental: los usuarios suben PDFs, buscan fragmentos vectoriales y reciben respuestas filtradas.",
    "difficulty": 7,
    "parTimeSec": 120,
    "slots": [
      {
        "id": "s1",
        "role": "Identidad de usuarios de la app",
        "x": 0.16,
        "y": 0.2
      },
      {
        "id": "s2",
        "role": "Exponer endpoint HTTP de chat",
        "x": 0.48,
        "y": 0.2
      },
      {
        "id": "s3",
        "role": "Orquestar el prompt en backend",
        "x": 0.48,
        "y": 0.48
      },
      {
        "id": "s4",
        "role": "Modelo fundacional generativo",
        "x": 0.82,
        "y": 0.25
      },
      {
        "id": "s5",
        "role": "Aplicar políticas de seguridad IA",
        "x": 0.82,
        "y": 0.52
      },
      {
        "id": "s6",
        "role": "Sincronizar documentos para RAG",
        "x": 0.48,
        "y": 0.78
      },
      {
        "id": "s7",
        "role": "Guardar los PDFs originales",
        "x": 0.16,
        "y": 0.78
      },
      {
        "id": "s8",
        "role": "Almacén vectorial sin servidores",
        "x": 0.82,
        "y": 0.82
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "autentica"
      },
      {
        "from": "s2",
        "to": "s3",
        "label": "dispara"
      },
      {
        "from": "s3",
        "to": "s4",
        "label": "invoca LLM"
      },
      {
        "from": "s3",
        "to": "s5",
        "label": "verifica"
      },
      {
        "from": "s3",
        "to": "s6",
        "label": "consulta"
      },
      {
        "from": "s7",
        "to": "s6",
        "label": "fuente"
      },
      {
        "from": "s6",
        "to": "s8",
        "label": "busca vectores"
      }
    ],
    "cards": [
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      },
      {
        "cardId": "c-apigw",
        "serviceId": "api-gateway"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-bedrock",
        "serviceId": "bedrock"
      },
      {
        "cardId": "c-guardrails",
        "serviceId": "bedrock-guardrails"
      },
      {
        "cardId": "c-kb",
        "serviceId": "bedrock-knowledge-bases"
      },
      {
        "cardId": "c-s3",
        "serviceId": "s3"
      },
      {
        "cardId": "c-opensearch",
        "serviceId": "opensearch-serverless"
      },
      {
        "cardId": "c-agentcore",
        "serviceId": "bedrock-agentcore"
      },
      {
        "cardId": "c-dynamo",
        "serviceId": "dynamodb"
      },
      {
        "cardId": "c-rds",
        "serviceId": "rds"
      },
      {
        "cardId": "c-elasticache",
        "serviceId": "elasticache"
      },
      {
        "cardId": "c-waf",
        "serviceId": "waf"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      }
    ],
    "hints": [
      {
        "id": "h-07-bedrock",
        "serviceId": "bedrock",
        "text": "Ejecuta inferencia con modelos como Nova o Claude sin entrenar ni alojar GPUs."
      },
      {
        "id": "h-07-kb",
        "serviceId": "bedrock-knowledge-bases",
        "text": "Automatiza fragmentar archivos, crear embeddings y recuperar contexto."
      },
      {
        "id": "h-07-opensearch",
        "serviceId": "opensearch-serverless",
        "text": "Índice vectorial gestionado que escala solo según las consultas."
      },
      {
        "id": "h-07-guardrails",
        "serviceId": "bedrock-guardrails",
        "text": "Aplica reglas de contenido y privacidad de forma independiente al modelo."
      },
      {
        "id": "h-07-s3",
        "serviceId": "s3",
        "text": "Repositorio ideal para subir los manuales y PDFs fuente."
      }
    ]
  },
  {
    "id": "level-08",
    "order": 8,
    "topic": "De prototipo a producción",
    "title": "Lista para producción",
    "story": "Lleva tu demo del hackatón a producción real: CI/CD automatizado, infraestructura como código, permisos mínimos y alertas.",
    "difficulty": 8,
    "parTimeSec": 120,
    "slots": [
      {
        "id": "s1",
        "role": "Automatizar build y entrega CI/CD",
        "x": 0.18,
        "y": 0.2
      },
      {
        "id": "s2",
        "role": "Crear recursos con plantillas IaC",
        "x": 0.5,
        "y": 0.2
      },
      {
        "id": "s3",
        "role": "Roles con privilegios mínimos",
        "x": 0.82,
        "y": 0.2
      },
      {
        "id": "s4",
        "role": "Guardar llaves de API cifradas",
        "x": 0.2,
        "y": 0.54
      },
      {
        "id": "s5",
        "role": "Firewall contra ataques web",
        "x": 0.8,
        "y": 0.54
      },
      {
        "id": "s6",
        "role": "Monitorear errores y métricas",
        "x": 0.22,
        "y": 0.84
      },
      {
        "id": "s7",
        "role": "Vigilar tope mensual de gasto",
        "x": 0.52,
        "y": 0.84
      },
      {
        "id": "s8",
        "role": "Enviar notificaciones de alarma",
        "x": 0.82,
        "y": 0.84
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "despliega"
      },
      {
        "from": "s2",
        "to": "s3",
        "label": "asigna roles"
      },
      {
        "from": "s2",
        "to": "s4",
        "label": "inyecta secreto"
      },
      {
        "from": "s2",
        "to": "s5",
        "label": "habilita"
      },
      {
        "from": "s6",
        "to": "s8",
        "label": "dispara"
      },
      {
        "from": "s7",
        "to": "s8",
        "label": "alerta costo"
      }
    ],
    "cards": [
      {
        "cardId": "c-codepipeline",
        "serviceId": "codepipeline"
      },
      {
        "cardId": "c-cloudformation",
        "serviceId": "cloudformation"
      },
      {
        "cardId": "c-iam",
        "serviceId": "iam"
      },
      {
        "cardId": "c-secrets",
        "serviceId": "secrets-manager"
      },
      {
        "cardId": "c-waf",
        "serviceId": "waf"
      },
      {
        "cardId": "c-cloudwatch",
        "serviceId": "cloudwatch"
      },
      {
        "cardId": "c-budgets",
        "serviceId": "budgets"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      },
      {
        "cardId": "c-cost-exp",
        "serviceId": "cost-explorer"
      },
      {
        "cardId": "c-orgs",
        "serviceId": "organizations"
      },
      {
        "cardId": "c-sqs",
        "serviceId": "sqs"
      },
      {
        "cardId": "c-eb",
        "serviceId": "eventbridge"
      },
      {
        "cardId": "c-amplify",
        "serviceId": "amplify"
      },
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      }
    ],
    "hints": [
      {
        "id": "h-08-pipeline",
        "serviceId": "codepipeline",
        "text": "Modela las etapas de código, compilación y despliegue tras cada push."
      },
      {
        "id": "h-08-cfn",
        "serviceId": "cloudformation",
        "text": "Aprovisiona stacks repetibles desde archivos declarativos JSON o YAML."
      },
      {
        "id": "h-08-iam",
        "serviceId": "iam",
        "text": "Define políticas exactas de qué recurso puede invocar otro recurso."
      },
      {
        "id": "h-08-budgets",
        "serviceId": "budgets",
        "text": "Envía avisos automáticos si tu consumo real o proyectado supera un límite."
      },
      {
        "id": "h-08-secrets",
        "serviceId": "secrets-manager",
        "text": "Almacena tokens externos cifrados con rotación programada."
      }
    ]
  },
  {
    "id": "level-09",
    "order": 9,
    "topic": "Jefe: arquitectura combinada",
    "title": "Jefe: Arquitectura Reactiva",
    "story": "Une frontend global, GraphQL en vivo, colas desacopladas, bus de eventos e IA generativa para procesar miles de jugadas.",
    "difficulty": 9,
    "parTimeSec": 150,
    "slots": [
      {
        "id": "s1",
        "role": "DNS público con dominio propio",
        "x": 0.16,
        "y": 0.15
      },
      {
        "id": "s2",
        "role": "CDN global del juego web",
        "x": 0.5,
        "y": 0.15
      },
      {
        "id": "s3",
        "role": "Autenticación de jugadores",
        "x": 0.84,
        "y": 0.15
      },
      {
        "id": "s4",
        "role": "API GraphQL en tiempo real",
        "x": 0.5,
        "y": 0.42
      },
      {
        "id": "s5",
        "role": "Tabla NoSQL de resultados",
        "x": 0.16,
        "y": 0.55
      },
      {
        "id": "s6",
        "role": "Validar jugadas sin servidor",
        "x": 0.5,
        "y": 0.68
      },
      {
        "id": "s7",
        "role": "Bus de eventos por reglas",
        "x": 0.84,
        "y": 0.55
      },
      {
        "id": "s8",
        "role": "Cola asíncrona para desacoplar",
        "x": 0.25,
        "y": 0.86
      },
      {
        "id": "s9",
        "role": "Generar retos con modelos IA",
        "x": 0.78,
        "y": 0.86
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s2",
        "label": "enruta"
      },
      {
        "from": "s2",
        "to": "s4",
        "label": "conecta"
      },
      {
        "from": "s3",
        "to": "s4",
        "label": "valida token"
      },
      {
        "from": "s4",
        "to": "s5",
        "label": "lee/escribe"
      },
      {
        "from": "s4",
        "to": "s6",
        "label": "invoca"
      },
      {
        "from": "s6",
        "to": "s7",
        "label": "publica evento"
      },
      {
        "from": "s7",
        "to": "s8",
        "label": "encola tarea"
      },
      {
        "from": "s6",
        "to": "s9",
        "label": "solicita reto"
      }
    ],
    "cards": [
      {
        "cardId": "c-route53",
        "serviceId": "route53"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      },
      {
        "cardId": "c-appsync",
        "serviceId": "appsync"
      },
      {
        "cardId": "c-dynamodb",
        "serviceId": "dynamodb"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-eventbridge",
        "serviceId": "eventbridge"
      },
      {
        "cardId": "c-sqs",
        "serviceId": "sqs"
      },
      {
        "cardId": "c-bedrock",
        "serviceId": "bedrock"
      },
      {
        "cardId": "c-apigw",
        "serviceId": "api-gateway"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      },
      {
        "cardId": "c-rds",
        "serviceId": "rds"
      },
      {
        "cardId": "c-fargate",
        "serviceId": "fargate"
      },
      {
        "cardId": "c-alb",
        "serviceId": "alb"
      },
      {
        "cardId": "c-waf",
        "serviceId": "waf"
      },
      {
        "cardId": "c-elasticache",
        "serviceId": "elasticache"
      }
    ],
    "hints": [
      {
        "id": "h-09-eb",
        "serviceId": "eventbridge",
        "text": "Enruta eventos entre microservicios filtrando patrones JSON con reglas."
      },
      {
        "id": "h-09-sqs",
        "serviceId": "sqs",
        "text": "Retiene mensajes de forma confiable hasta que un consumidor los procesa."
      },
      {
        "id": "h-09-appsync",
        "serviceId": "appsync",
        "text": "Empuja actualizaciones del ranking en vivo a todos los clientes conectados."
      },
      {
        "id": "h-09-bedrock",
        "serviceId": "bedrock",
        "text": "Genera niveles dinámicos invocando modelos fundacionales vía Converse API."
      },
      {
        "id": "h-09-dynamo",
        "serviceId": "dynamodb",
        "text": "Almacena el tablero de posiciones con latencia estable bajo carga alta."
      }
    ]
  },
  {
    "id": "level-10",
    "order": 10,
    "topic": "Jefe final: producción completa",
    "title": "Jefe Final: Overdeployed",
    "story": "Desafío definitivo: diseña toda la arquitectura real de este juego en producción, desde gobernanza y red hasta IA y alertas.",
    "difficulty": 10,
    "parTimeSec": 180,
    "slots": [
      {
        "id": "s1",
        "role": "Gobernar cuentas del proyecto",
        "x": 0.14,
        "y": 0.14
      },
      {
        "id": "s2",
        "role": "Dominio DNS de la plataforma",
        "x": 0.42,
        "y": 0.14
      },
      {
        "id": "s3",
        "role": "Firewall HTTP en el borde",
        "x": 0.68,
        "y": 0.14
      },
      {
        "id": "s4",
        "role": "CDN global para la app web",
        "x": 0.86,
        "y": 0.34
      },
      {
        "id": "s5",
        "role": "Login de jugadores por correo",
        "x": 0.16,
        "y": 0.42
      },
      {
        "id": "s6",
        "role": "API GraphQL y suscripciones",
        "x": 0.5,
        "y": 0.42
      },
      {
        "id": "s7",
        "role": "Validación e IA en backend",
        "x": 0.5,
        "y": 0.66
      },
      {
        "id": "s8",
        "role": "Base NoSQL para perfiles y top",
        "x": 0.16,
        "y": 0.7
      },
      {
        "id": "s9",
        "role": "Generación dinámica con LLM",
        "x": 0.84,
        "y": 0.66
      },
      {
        "id": "s10",
        "role": "Logs y alarma de fallos",
        "x": 0.34,
        "y": 0.88
      },
      {
        "id": "s11",
        "role": "Control de tope de costos",
        "x": 0.7,
        "y": 0.88
      }
    ],
    "edges": [
      {
        "from": "s1",
        "to": "s11",
        "label": "gobierna"
      },
      {
        "from": "s2",
        "to": "s4",
        "label": "resuelve"
      },
      {
        "from": "s3",
        "to": "s4",
        "label": "protege"
      },
      {
        "from": "s4",
        "to": "s6",
        "label": "sirve"
      },
      {
        "from": "s5",
        "to": "s6",
        "label": "autoriza"
      },
      {
        "from": "s6",
        "to": "s8",
        "label": "guarda"
      },
      {
        "from": "s6",
        "to": "s7",
        "label": "ejecuta"
      },
      {
        "from": "s7",
        "to": "s9",
        "label": "consulta IA"
      },
      {
        "from": "s7",
        "to": "s10",
        "label": "emite logs"
      }
    ],
    "cards": [
      {
        "cardId": "c-orgs",
        "serviceId": "organizations"
      },
      {
        "cardId": "c-route53",
        "serviceId": "route53"
      },
      {
        "cardId": "c-waf",
        "serviceId": "waf"
      },
      {
        "cardId": "c-cloudfront",
        "serviceId": "cloudfront"
      },
      {
        "cardId": "c-cognito",
        "serviceId": "cognito"
      },
      {
        "cardId": "c-appsync",
        "serviceId": "appsync"
      },
      {
        "cardId": "c-lambda",
        "serviceId": "lambda"
      },
      {
        "cardId": "c-dynamodb",
        "serviceId": "dynamodb"
      },
      {
        "cardId": "c-bedrock",
        "serviceId": "bedrock"
      },
      {
        "cardId": "c-cloudwatch",
        "serviceId": "cloudwatch"
      },
      {
        "cardId": "c-budgets",
        "serviceId": "budgets"
      },
      {
        "cardId": "c-iam",
        "serviceId": "iam"
      },
      {
        "cardId": "c-secrets",
        "serviceId": "secrets-manager"
      },
      {
        "cardId": "c-codepipeline",
        "serviceId": "codepipeline"
      },
      {
        "cardId": "c-cfn",
        "serviceId": "cloudformation"
      },
      {
        "cardId": "c-sns",
        "serviceId": "sns"
      },
      {
        "cardId": "c-sqs",
        "serviceId": "sqs"
      },
      {
        "cardId": "c-s3",
        "serviceId": "s3"
      },
      {
        "cardId": "c-ec2",
        "serviceId": "ec2"
      }
    ],
    "hints": [
      {
        "id": "h-10-orgs",
        "serviceId": "organizations",
        "text": "Separa cuentas de desarrollo y producción bajo una sola estructura."
      },
      {
        "id": "h-10-waf",
        "serviceId": "waf",
        "text": "Detiene bots y tráfico abusivo antes de que llegue al CDN o API."
      },
      {
        "id": "h-10-lambda",
        "serviceId": "lambda",
        "text": "Valida respuestas en servidor y genera niveles sin mantener servidores."
      },
      {
        "id": "h-10-cloudwatch",
        "serviceId": "cloudwatch",
        "text": "Vigila métricas de errores y dispara alarmas si algo falla en producción."
      },
      {
        "id": "h-10-budgets",
        "serviceId": "budgets",
        "text": "Evita sorpresas de facturación alertando al superar el umbral definido."
      }
    ]
  }
] as const
