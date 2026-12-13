import { describe, expect, it } from 'vitest'
import { computeJoystickVector, resolveTouchActionVisual } from './touch-input'

describe('computeJoystickVector', () => {
  it('devuelve inactivo dentro de la zona muerta o con radio inválido', () => {
    expect(computeJoystickVector(0, 0, 50)).toEqual({ vx: 0, vy: 0, knobX: 0, knobY: 0, active: false })
    expect(computeJoystickVector(4, 4, 50)).toEqual({ vx: 0, vy: 0, knobX: 0, knobY: 0, active: false })
    expect(computeJoystickVector(20, 10, 0)).toEqual({ vx: 0, vy: 0, knobX: 0, knobY: 0, active: false })
    expect(computeJoystickVector(Number.NaN, 10, 50)).toEqual({ vx: 0, vy: 0, knobX: 0, knobY: 0, active: false })
  })

  it('limita el vector cardinal al radio máximo con magnitud <= 1', () => {
    const right = computeJoystickVector(120, 0, 50)
    expect(right.active).toBe(true)
    expect(right.vx).toBeCloseTo(1, 5)
    expect(right.vy).toBeCloseTo(0, 5)
    expect(right.knobX).toBeCloseTo(50, 5)
    expect(right.knobY).toBeCloseTo(0, 5)

    const up = computeJoystickVector(0, -100, 50)
    expect(up.active).toBe(true)
    expect(up.vx).toBeCloseTo(0, 5)
    expect(up.vy).toBeCloseTo(-1, 5)
    expect(up.knobX).toBeCloseTo(0, 5)
    expect(up.knobY).toBeCloseTo(-50, 5)
  })

  it('normaliza el movimiento diagonal manteniendo hypot(vx, vy) <= 1', () => {
    const diag = computeJoystickVector(90, 90, 50)
    expect(diag.active).toBe(true)
    expect(Math.hypot(diag.vx, diag.vy)).toBeLessThanOrEqual(1.0001)
    expect(diag.vx).toBeCloseTo(Math.SQRT1_2, 4)
    expect(diag.vy).toBeCloseTo(Math.SQRT1_2, 4)
    expect(Math.hypot(diag.knobX, diag.knobY)).toBeCloseTo(50, 4)
  })

  it('escala suavemente entre la zona muerta y el borde', () => {
    const mid = computeJoystickVector(28.5, 0, 50, 0.14)
    expect(mid.active).toBe(true)
    expect(mid.vx).toBeCloseTo(0.5, 4)
    expect(mid.vy).toBeCloseTo(0, 5)
  })
})

describe('resolveTouchActionVisual', () => {
  it('mapea cada InteractionMode a la etiqueta y color táctil correcto', () => {
    expect(
      resolveTouchActionVisual({
        mode: 'pickup',
        canDrop: false,
        heldServiceName: null,
        targetLabel: 'Amazon DynamoDB',
        holdProgress: 0,
      }),
    ).toEqual({
      title: 'AGARRAR',
      subtitle: 'Amazon DynamoDB',
      accent: 'gold',
      holdable: false,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'place',
        canDrop: true,
        heldServiceName: 'AWS Lambda',
        targetLabel: 'AWS Lambda',
        holdProgress: 0.4,
      }),
    ).toEqual({
      title: 'COLOCAR',
      subtitle: 'Mantén pulsado',
      accent: 'mint',
      holdable: true,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'unplace',
        canDrop: false,
        heldServiceName: null,
        targetLabel: null,
        holdProgress: 0,
      }),
    ).toEqual({
      title: 'RETIRAR',
      subtitle: 'Del nodo',
      accent: 'amber',
      holdable: false,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'deploy',
        canDrop: false,
        heldServiceName: null,
        targetLabel: null,
        holdProgress: 0.6,
      }),
    ).toEqual({
      title: 'DEPLOY',
      subtitle: 'Mantén 1s 🚀',
      accent: 'amber',
      holdable: true,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'deploying',
        canDrop: false,
        heldServiceName: null,
        targetLabel: null,
        holdProgress: 1,
      }),
    ).toEqual({
      title: 'LANZANDO',
      subtitle: 'Rumbo a Luna',
      accent: 'gold',
      holdable: false,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'idle',
        canDrop: true,
        heldServiceName: 'Amazon S3',
        targetLabel: null,
        holdProgress: 0,
      }),
    ).toEqual({
      title: 'ACCIÓN',
      subtitle: 'Ve a un nodo',
      accent: 'muted',
      holdable: false,
    })

    expect(
      resolveTouchActionVisual({
        mode: 'idle',
        canDrop: false,
        heldServiceName: null,
        targetLabel: null,
        holdProgress: 0,
      }),
    ).toEqual({
      title: 'ACCIÓN',
      subtitle: 'Acércate',
      accent: 'muted',
      holdable: false,
    })
  })
})
