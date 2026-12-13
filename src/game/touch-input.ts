export type InteractionMode = 'idle' | 'pickup' | 'place' | 'unplace' | 'deploy' | 'deploying'

export interface InteractionStatePayload {
  mode: InteractionMode
  canDrop: boolean
  heldServiceName: string | null
  targetLabel: string | null
  holdProgress: number
}

export interface JoystickVectorResult {
  vx: number
  vy: number
  knobX: number
  knobY: number
  active: boolean
}

export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzoneRatio = 0.14,
): JoystickVectorResult {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(maxRadius) || maxRadius <= 0) {
    return { vx: 0, vy: 0, knobX: 0, knobY: 0, active: false }
  }

  const dist = Math.hypot(dx, dy)
  const clampedDist = Math.min(dist, maxRadius)
  const deadzonePx = maxRadius * Math.max(0, Math.min(0.8, deadzoneRatio))

  if (dist <= 0 || clampedDist <= deadzonePx) {
    return { vx: 0, vy: 0, knobX: 0, knobY: 0, active: false }
  }

  const ux = dx / dist
  const uy = dy / dist
  const knobX = ux * clampedDist
  const knobY = uy * clampedDist
  const scaledMag = Math.min(1, (clampedDist - deadzonePx) / Math.max(1e-6, maxRadius - deadzonePx))

  return {
    vx: ux * scaledMag,
    vy: uy * scaledMag,
    knobX,
    knobY,
    active: true,
  }
}

export interface TouchActionVisual {
  title: string
  subtitle: string
  accent: 'gold' | 'mint' | 'amber' | 'muted'
  holdable: boolean
}

export function resolveTouchActionVisual(state: InteractionStatePayload): TouchActionVisual {
  switch (state.mode) {
    case 'pickup':
      return {
        title: 'AGARRAR',
        subtitle: state.targetLabel ? state.targetLabel.slice(0, 18) : 'Tarjeta AWS',
        accent: 'gold',
        holdable: false,
      }
    case 'place':
      return {
        title: 'COLOCAR',
        subtitle: 'Mantén pulsado',
        accent: 'mint',
        holdable: true,
      }
    case 'unplace':
      return {
        title: 'RETIRAR',
        subtitle: 'Del nodo',
        accent: 'amber',
        holdable: false,
      }
    case 'deploy':
      return {
        title: 'DEPLOY',
        subtitle: 'Mantén 1s 🚀',
        accent: 'amber',
        holdable: true,
      }
    case 'deploying':
      return {
        title: 'LANZANDO',
        subtitle: 'Rumbo a Luna',
        accent: 'gold',
        holdable: false,
      }
    case 'idle':
    default:
      return {
        title: 'ACCIÓN',
        subtitle: state.canDrop ? 'Ve a un nodo' : 'Acércate',
        accent: 'muted',
        holdable: false,
      }
  }
}
