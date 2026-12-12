import type { LevelPublic } from '../../shared/level-spec'

export interface MissionBriefing {
  codename: string
  headline: string
  paragraphs: readonly string[]
  objective: string
}

const STORY_BY_LEVEL_ID: Record<string, MissionBriefing> = {
  'level-01': {
    codename: 'OP-01 // CUENTA CERO',
    headline: '¡El becario levantó 40 servidores por accidente!',
    paragraphs: [
      'A las 3:00 a. m. sonó la alarma de la estación orbital Overdeployed: alguien compartió la cuenta raíz y dejó prendidas instancias de prueba sin tope de gasto.',
      'Antes de despegar hacia la Luna, tu equipo necesita orden total: separar las cuentas del proyecto, dar acceso único sin compartir contraseñas, analizar en qué se va el dinero y disparar alertas automáticas antes de quemar el presupuesto.',
    ],
    objective: 'Conecta el gobierno de cuentas, acceso SSO del equipo, presupuesto con alerta, análisis de costos y notificaciones.',
  },
  'level-02': {
    codename: 'OP-02 // PILOTO AUTOMÁTICO',
    headline: 'La IA de navegación quiere estacionar la nave en un asteroide',
    paragraphs: [
      'El copiloto inteligente del cohete está respondiendo sin consultar los manuales de vuelo y sin filtros de seguridad.',
      'Para confiarle las maniobras del despegue debes armar un agente autónomo completo: un orquestador que coordine al modelo fundacional, consulte documentos propios mediante RAG, bloquee respuestas peligrosas y ejecute acciones sin servidor.',
    ],
    objective: 'Integra el runtime del agente, el modelo de razonamiento, la base de conocimiento, los filtros de seguridad y la herramienta serverless.',
  },
  'level-03': {
    codename: 'OP-03 // SALA DE MÁQUINAS',
    headline: '¡Pico de tripulantes! Los propulsores piden más cómputo',
    paragraphs: [
      'Miles de cadetes acaban de conectarse al mismo tiempo y los motores de la estación están al límite.',
      'Tu misión es combinar lo mejor de cada mundo dentro de una red privada aislada: un balanceador que reparta el tráfico entre máquinas con control total del sistema, contenedores Docker sin administrar nodos y funciones ligeras por evento.',
    ],
    objective: 'Diseña la red privada con balanceador y conecta cómputo en servidores, contenedores orquestados sin nodos y funciones.',
  },
  'level-04': {
    codename: 'OP-04 // BÓVEDA GALÁCTICA',
    headline: 'Las contraseñas estaban en un post-it pegado al monitor',
    paragraphs: [
      'La base de bitácoras lunares creció tanto que las consultas tardan eternidades, las imágenes no caben y alguien dejó las llaves de la base SQL en texto plano.',
      'Reorganiza toda la capa de datos: archivos multimedia en objetos, base relacional con rotación automática de secretos, tabla NoSQL de milisegundos, caché en memoria RAM y búsqueda vectorial sin servidores.',
    ],
    objective: 'Ubica cada tipo de dato en su motor ideal y protege las credenciales con rotación automática.',
  },
  'level-05': {
    codename: 'OP-05 // ESCUDO ORBITAL',
    headline: '¡Lluvia de bots hostiles antes del estreno mundial!',
    paragraphs: [
      'El portal web de la misión está por abrirse al público, pero el radar detectó tráfico malicioso intentando tumbar la puerta de entrada.',
      'Construye el perímetro completo: resuelve el dominio público, filtra ataques en el borde, entrega los archivos estáticos desde ubicaciones cercanas al usuario, autentica jugadores y protege la API conectada a tu red privada.',
    ],
    objective: 'Conecta DNS, firewall web, CDN, almacenamiento estático, autenticación de usuarios, API HTTP y red privada.',
  },
  'level-06': {
    codename: 'OP-06 // TURBO FULLSTACK',
    headline: 'Quedan 24 horas para el hackatón y el frontend no habla con la BD',
    paragraphs: [
      'El jurado llega mañana y necesitas pasar de código suelto a una aplicación web completa conectada a Git con actualización en tiempo real.',
      'Arma el stack fullstack moderno: despliegue continuo desde repositorio con CDN global, login de jugadores, API GraphQL en vivo, persistencia NoSQL ultrarrápida, validación en backend y observabilidad de logs.',
    ],
    objective: 'Enlaza despliegue fullstack, CDN, identidad, GraphQL en tiempo real, NoSQL, funciones y monitoreo.',
  },
  'level-07': {
    codename: 'OP-07 // CEREBRO RAG',
    headline: 'Los jueces preguntan sobre 10,000 planos en PDF en tiempo real',
    paragraphs: [
      'Los manuales técnicos de la nave pesan gigabytes y ningún humano puede leerlos antes de que cierre la ventana de lanzamiento.',
      'Levanta un copiloto documental seguro: usuarios autenticados consultan una API serverless que orquesta el modelo generativo, aplica políticas de moderación, consulta PDFs guardados en buckets e indexa fragmentos en un almacén vectorial.',
    ],
    objective: 'Conecta autenticación, API, orquestación, modelo generativo, guardrails, RAG, bucket fuente y almacén vectorial.',
  },
  'level-08': {
    codename: 'OP-08 // CERO ERRORES',
    headline: 'Se acabó el prototipo: hoy pasamos a producción real',
    paragraphs: [
      'Ya probaste que el cohete vuela en tu máquina; ahora debes certificar la plataforma para que cualquier desconocido entre sin caídas ni sustos en la factura.',
      'Automatiza entregas CI/CD con infraestructura como código, aplica permisos mínimos y secretos cifrados, activa firewall web y conecta monitoreo de errores y tope mensual de costos a tus notificaciones.',
    ],
    objective: 'Orquesta CI/CD, IaC, IAM mínimo, secretos cifrados, WAF, monitoreo, presupuesto y alertas.',
  },
  'level-09': {
    codename: 'OP-09 // JEFE REACTIVO',
    headline: '¡Alerta Roja! 50,000 naves enviando telemetría por segundo',
    paragraphs: [
      'El penúltimo sector exige una arquitectura distribuida de alto calibre capaz de absorber picos masivos sin perder ni una sola jugada.',
      'Une dominio y CDN global con autenticación y GraphQL en vivo; desacopla tareas pesadas mediante un bus de eventos por reglas y colas asíncronas mientras consultas modelos generativos en tiempo real.',
    ],
    objective: 'Integra frontend global, GraphQL, NoSQL, funciones, bus de eventos, colas desacopladas e IA generativa.',
  },
  'level-10': {
    codename: 'OP-10 // OVERDEPLOYED',
    headline: 'Despegue final: construye la arquitectura real de este juego',
    paragraphs: [
      'Llegaste a la órbita lunar. Para clavar la bandera de Overdeployed en la Luna debes ensamblar el plano maestro completo que hace funcionar esta misma plataforma en producción.',
      'Desde la gobernanza de cuentas, DNS, firewall y CDN, pasando por login, GraphQL en vivo, Lambdas, base NoSQL e IA generativa, hasta alarmas de errores y control estricto de costos. ¡Todo depende de ti, piloto!',
    ],
    objective: 'Completa los 11 nodos maestros de punta a punta antes de que termine la cuenta regresiva.',
  },
}

export function getMissionBriefing(level: LevelPublic): MissionBriefing {
  const curated = STORY_BY_LEVEL_ID[level.id]
  if (curated) return curated

  return {
    codename: `RETO-IA // DIF. ${level.difficulty}`,
    headline: `${level.title} — Simulación de Emergencia`,
    paragraphs: [
      `El simulador táctico acaba de generar un escenario inesperado sobre "${level.topic}".`,
      level.story,
    ],
    objective: `Conecta correctamente los ${level.slots.length} nodos del plano antes de que se agoten el tiempo o tus 3 cohetes.`,
  }
}
