import React, { useEffect, useRef } from 'react'

export const MASCOT_IDS = ['cody', 'kiro', 'gopher', 'ferris'] as const

const SPACE_SERVICE_IDS = [
  'lambda',
  'bedrock',
  's3',
  'dynamodb',
  'appsync',
  'amplify',
  'cloudfront',
  'cognito',
  'ecs',
  'api-gateway',
  'cloudwatch',
  'budgets',
  'ec2',
  'vpc',
] as const

interface StardustParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  length: number
  life: number
  maxLife: number
  color: string
  cooldown: number
}

interface AsteroidBody {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  angle: number
  spin: number
  variant: 0 | 1 | 2
  depth: number
  ox: number
  oy: number
  svx: number
  svy: number
}

interface FloatingServiceOrb {
  id: string
  img: HTMLImageElement
  x: number
  y: number
  vx: number
  vy: number
  depth: number
  phase: number
  tiltSpeed: number
  accent: string
  accentRgb: string
  ox: number
  oy: number
  svx: number
  svy: number
}

interface FloatingPilot {
  id: (typeof MASCOT_IDS)[number]
  x: number
  y: number
  vx: number
  vy: number
  scale: number
  phase: number
  glow: string
  ox: number
  oy: number
  svx: number
  svy: number
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function wrapCoord(val: number, span: number, margin: number): number {
  const total = span + margin * 2
  return (((val + margin) % total) + total) % total - margin
}

function drawRingedPlanet(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.scale(scale, scale)

  // Halo atmosférico suave
  const halo = ctx.createRadialGradient(0, 0, 14, 0, 0, 56)
  halo.addColorStop(0, 'rgba(168, 85, 247, 0.28)')
  halo.addColorStop(1, 'rgba(168, 85, 247, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.fill()

  // Mitad trasera del anillo
  ctx.strokeStyle = '#9333ea'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.ellipse(0, 0, 48, 12, -0.34, Math.PI, Math.PI * 2)
  ctx.stroke()

  // Esfera pixelada con bandas
  px(ctx, -20, -24, 40, 48, '#3b1578')
  px(ctx, -24, -18, 48, 36, '#4c1d95')
  px(ctx, -26, -12, 52, 24, '#5b21b6')
  px(ctx, -20, -20, 34, 10, '#7c3aed')
  px(ctx, -22, -8, 38, 6, '#a855f7')
  px(ctx, -18, 4, 34, 6, '#6d28d9')
  px(ctx, -12, -18, 14, 5, '#c084fc')
  px(ctx, 8, 8, 14, 10, '#2e1065')

  // Mitad delantera del anillo
  ctx.strokeStyle = '#d8b4fe'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.ellipse(0, 0, 48, 12, -0.34, 0, Math.PI)
  ctx.stroke()
  ctx.strokeStyle = '#ffd166'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.ellipse(0, 0, 43, 10, -0.34, 0.1, Math.PI - 0.1)
  ctx.stroke()

  ctx.restore()
}

function drawMarsPlanet(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.scale(scale, scale)

  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 40)
  halo.addColorStop(0, 'rgba(255, 107, 43, 0.24)')
  halo.addColorStop(1, 'rgba(255, 107, 43, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 40, 0, Math.PI * 2)
  ctx.fill()

  px(ctx, -16, -20, 32, 40, '#9a3412')
  px(ctx, -20, -14, 40, 28, '#c2410c')
  px(ctx, -16, -16, 26, 20, '#ea580c')
  px(ctx, -12, -14, 14, 8, '#fb923c')
  px(ctx, -8, -12, 6, 4, '#ffd166')
  // Cráteres
  px(ctx, 4, -2, 8, 6, '#7c2d12')
  px(ctx, -10, 6, 7, 5, '#7c2d12')
  px(ctx, 2, 10, 6, 4, '#7c2d12')
  ctx.restore()
}

function drawIcePlanetWithMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.scale(scale, scale)

  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 44)
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.25)')
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 44, 0, Math.PI * 2)
  ctx.fill()

  // Órbita sutil de la lunita
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.ellipse(0, 0, 38, 14, 0.25, 0, Math.PI * 2)
  ctx.stroke()

  const moonAng = t * 0.9
  const moonBehind = Math.sin(moonAng) < 0
  const mx = Math.cos(moonAng) * 38
  const my = Math.sin(moonAng) * 14

  const drawTinyMoon = () => {
    px(ctx, mx - 5, my - 5, 10, 10, '#cbd5e1')
    px(ctx, mx - 3, my - 4, 5, 4, '#f7f0e1')
    px(ctx, mx + 1, my + 1, 3, 3, '#64748b')
  }

  if (moonBehind) drawTinyMoon()

  px(ctx, -16, -18, 32, 36, '#1e3a8a')
  px(ctx, -18, -12, 36, 24, '#1d4ed8')
  px(ctx, -14, -14, 24, 18, '#0284c7')
  px(ctx, -12, -12, 16, 6, '#38bdf8')
  px(ctx, -8, -10, 8, 4, '#bae6fd')
  px(ctx, -10, 4, 20, 4, '#2dd4bf')

  if (!moonBehind) drawTinyMoon()
  ctx.restore()
}

function drawSpiralGalaxy(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.rotate(t * 0.08)

  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 46)
  core.addColorStop(0, 'rgba(255, 244, 214, 0.55)')
  core.addColorStop(0.35, 'rgba(192, 132, 252, 0.26)')
  core.addColorStop(0.7, 'rgba(56, 189, 248, 0.1)')
  core.addColorStop(1, 'rgba(8, 14, 41, 0)')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(0, 0, 46, 0, Math.PI * 2)
  ctx.fill()

  for (let arm = 0; arm < 2; arm++) {
    const baseA = arm * Math.PI
    for (let i = 1; i <= 14; i++) {
      const r = i * 2.7
      const a = baseA + i * 0.42
      const gx = Math.cos(a) * r
      const gy = Math.sin(a) * r * 0.65
      ctx.globalAlpha = Math.max(0.12, 0.72 - i * 0.042)
      px(ctx, gx, gy, i < 6 ? 3 : 2, i < 6 ? 3 : 2, i % 2 === 0 ? '#e9d5ff' : '#7dd3fc')
    }
  }
  ctx.globalAlpha = 1
  ctx.restore()
}

function drawPixelSatellite(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(-0.18 + Math.sin(t * 1.1) * 0.06)

  // Paneles solares izquierda / derecha
  px(ctx, -26, -6, 16, 12, '#090612')
  px(ctx, -24, -4, 12, 8, '#1d4ed8')
  px(ctx, -22, -2, 8, 2, '#38bdf8')
  px(ctx, 10, -6, 16, 12, '#090612')
  px(ctx, 12, -4, 12, 8, '#1d4ed8')
  px(ctx, 14, -2, 8, 2, '#38bdf8')

  // Conector y núcleo dorado
  px(ctx, -10, -2, 20, 4, '#94a3b8')
  px(ctx, -6, -8, 12, 16, '#090612')
  px(ctx, -4, -6, 8, 12, '#ffd166')
  px(ctx, -2, -4, 4, 4, '#f7f0e1')

  // Antena con LED parpadeante
  px(ctx, -1, -14, 2, 6, '#cbd5e1')
  const blink = Math.floor(t * 3) % 2 === 0
  px(ctx, -2, -17, 4, 4, blink ? '#38e59d' : '#ff6b2b')
  ctx.restore()
}

function drawPixelAsteroid(ctx: CanvasRenderingContext2D, body: AsteroidBody, x: number, y: number): void {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(body.angle)
  const s = body.radius / 14

  ctx.scale(s, s)
  if (body.variant === 0) {
    px(ctx, -12, -10, 24, 20, '#090612')
    px(ctx, -14, -6, 28, 12, '#090612')
    px(ctx, -10, -8, 20, 16, '#475569')
    px(ctx, -12, -4, 24, 8, '#64748b')
    px(ctx, -8, -8, 10, 6, '#94a3b8')
    px(ctx, 2, 2, 6, 4, '#334155')
    px(ctx, -5, 1, 4, 4, '#1e293b')
  } else if (body.variant === 1) {
    px(ctx, -11, -12, 22, 24, '#090612')
    px(ctx, -14, -5, 26, 12, '#090612')
    px(ctx, -9, -10, 18, 20, '#57534e')
    px(ctx, -12, -3, 22, 8, '#78716c')
    px(ctx, -7, -9, 9, 5, '#a8a29e')
    px(ctx, 1, -2, 5, 5, '#44403c')
    px(ctx, -6, 4, 5, 4, '#292524')
  } else {
    px(ctx, -13, -8, 26, 16, '#090612')
    px(ctx, -8, -12, 16, 24, '#090612')
    px(ctx, -11, -6, 22, 12, '#4c3f75')
    px(ctx, -6, -10, 12, 20, '#635594')
    px(ctx, -8, -6, 10, 5, '#9d8ec9')
    px(ctx, 2, 1, 5, 4, '#312652')
  }
  ctx.restore()
}

function drawCruisingRocket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angleRad: number,
  t: number,
  boosted: boolean,
): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.rotate(angleRad)
  const flameGrow = (boosted ? 12 : 0) + Math.sin(t * 20) * 5

  // Flama propulsora
  px(ctx, -8, 13, 16, 22 + flameGrow, '#ff6b2b')
  px(ctx, -5, 13, 10, 17 + flameGrow * 0.8, '#ffd166')
  px(ctx, -2, 13, 4, 10 + flameGrow * 0.5, '#f7f0e1')

  // Contorno + aletas
  px(ctx, -11, -15, 22, 30, '#090612')
  px(ctx, -16, 2, 7, 13, '#090612')
  px(ctx, 9, 2, 7, 13, '#090612')
  px(ctx, -14, 4, 5, 9, '#ff6b2b')
  px(ctx, 9, 4, 5, 9, '#ff6b2b')

  // Fuselaje blanco + nariz naranja + escotilla cian
  px(ctx, -8, -11, 16, 24, '#f7f0e1')
  px(ctx, 3, -11, 5, 24, '#cbd5e1')
  px(ctx, -5, -20, 10, 9, '#ff6b2b')
  px(ctx, -3, -24, 6, 4, '#ffd166')
  px(ctx, -5, -4, 10, 10, '#090612')
  px(ctx, -3, -2, 6, 6, '#38bdf8')
  px(ctx, -2, -2, 2, 2, '#f7f0e1')
  ctx.restore()
}

export const SpaceBackdropCanvas = React.memo(function SpaceBackdropCanvas(): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const spriteFrames: Record<string, [HTMLImageElement, HTMLImageElement]> = {}
    for (const id of MASCOT_IDS) {
      const f0 = new Image()
      const f1 = new Image()
      f0.src = `/sprites/${id}-0.png`
      f1.src = `/sprites/${id}-1.png`
      spriteFrames[id] = [f0, f1]
    }

    const svcImgs = SPACE_SERVICE_IDS.map((id) => {
      const img = new Image()
      img.src = `/icons/aws/${id}.svg`
      return { id, img }
    })

    const initW = Math.max(800, window.innerWidth)
    const initH = Math.max(600, window.innerHeight)

    // 220 estrellas en 4 capas de profundidad continua
    const stars = Array.from({ length: 220 }, (_, idx) => {
      const layerIdx = idx % 4
      const depth = [0.28, 0.55, 0.95, 1.45][layerIdx]!
      return {
        x: ((idx * 173 + 31) % 1000) / 1000,
        y: ((idx * 257 + 71) % 1000) / 1000,
        depth,
        twinkle: idx * 0.63,
        isCross: idx % 11 === 0 && layerIdx >= 2,
        color:
          idx % 10 === 0
            ? '#ffd166'
            : idx % 6 === 0
              ? '#7dd3fc'
              : idx % 13 === 0
                ? '#e9d5ff'
                : '#f7f0e1',
      }
    })

    // 3 estrellas fugaces / cometas cruzando toda la pantalla
    const spawnShootingStar = (W: number, H: number, initialCooldown: number): ShootingStar => {
      const fromLeft = Math.random() > 0.35
      const speed = 440 + Math.random() * 280
      const angle = fromLeft ? 0.38 + Math.random() * 0.35 : Math.PI - (0.38 + Math.random() * 0.35)
      const colors = ['#ffd166', '#38bdf8', '#f7f0e1', '#38e59d']
      return {
        x: fromLeft ? Math.random() * W * 0.7 : W * (0.3 + Math.random() * 0.7),
        y: -20 + Math.random() * H * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 75 + Math.random() * 75,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.65,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        cooldown: initialCooldown,
      }
    }

    const shootingStars: ShootingStar[] = [
      spawnShootingStar(initW, initH, 0.5),
      spawnShootingStar(initW, initH, 2.0),
      spawnShootingStar(initW, initH, 3.6),
    ]

    // 12 asteroides pixel-art flotando y girando por TODO el cielo (también detrás del login)
    const asteroids: AsteroidBody[] = Array.from({ length: 12 }, (_, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1
      const depth = 0.65 + (idx % 4) * 0.22
      return {
        x: ((idx * 197 + 45) % 1000) / 1000 * initW,
        y: ((idx * 283 + 90) % 1000) / 1000 * initH,
        vx: dir * (16 + (idx % 5) * 8) * depth,
        vy: ((idx % 3) - 1) * 9 + 5,
        radius: 9 + (idx % 4) * 4,
        angle: idx * 0.8,
        spin: dir * (0.35 + (idx % 4) * 0.22),
        variant: (idx % 3) as 0 | 1 | 2,
        depth,
        ox: 0,
        oy: 0,
        svx: 0,
        svy: 0,
      }
    })

    // 14 servicios AWS como esferas holográficas flotando libremente por toda la pantalla
    const palette: ReadonlyArray<{ hex: string; rgb: string }> = [
      { hex: '#ff6b2b', rgb: '255, 107, 43' },
      { hex: '#38bdf8', rgb: '56, 189, 248' },
      { hex: '#ffd166', rgb: '255, 209, 102' },
      { hex: '#c084fc', rgb: '192, 132, 252' },
      { hex: '#38e59d', rgb: '56, 229, 157' },
    ]

    const floatServices: FloatingServiceOrb[] = svcImgs.map((entry, idx) => {
      const c = palette[idx % palette.length]!
      const depth = 0.78 + (idx % 4) * 0.11
      const angle = (idx * 2.39996) % (Math.PI * 2)
      const speed = (18 + (idx % 5) * 6) * depth
      return {
        ...entry,
        x: (((idx * 137 + 80) % 1000) / 1000) * initW,
        y: (((idx * 241 + 60) % 1000) / 1000) * initH,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.55,
        depth,
        phase: idx * 0.85,
        tiltSpeed: 0.7 + (idx % 4) * 0.2,
        accent: c.hex,
        accentRgb: c.rgb,
        ox: 0,
        oy: 0,
        svx: 0,
        svy: 0,
      }
    })

    // Los 4 personajes flotando en gravedad cero a través de todo el universo
    const pilots: FloatingPilot[] = [
      { id: 'cody', x: initW * 0.16, y: initH * 0.3, vx: 26, vy: 9, scale: 1, phase: 0.2, glow: '#38e59d', ox: 0, oy: 0, svx: 0, svy: 0 },
      { id: 'kiro', x: initW * 0.82, y: initH * 0.38, vx: -24, vy: 11, scale: 1, phase: 1.8, glow: '#c084fc', ox: 0, oy: 0, svx: 0, svy: 0 },
      { id: 'gopher', x: initW * 0.22, y: initH * 0.74, vx: 22, vy: -10, scale: 0.96, phase: 3.1, glow: '#38bdf8', ox: 0, oy: 0, svx: 0, svy: 0 },
      { id: 'ferris', x: initW * 0.78, y: initH * 0.76, vx: -27, vy: -8, scale: 0.96, phase: 4.5, glow: '#ff6b2b', ox: 0, oy: 0, svx: 0, svy: 0 },
    ]

    // Cohete surcando el cosmos en trayectoria diagonal continua
    const rocket = {
      x: initW * 0.12,
      y: initH * 0.86,
      vx: 58,
      vy: -30,
    }
    const rocketTrail: StardustParticle[] = []
    let rocketSmokeAcc = 0

    let mouseX = initW * 0.5
    let mouseY = initH * 0.5
    let mouseActive = false
    let targetNx = 0
    let targetNy = 0
    let smoothNx = 0
    let smoothNy = 0
    const dust: StardustParticle[] = []
    let lastDustMs = 0

    const onPointerMove = (ev: PointerEvent) => {
      mouseX = ev.clientX
      mouseY = ev.clientY
      mouseActive = true
      const W = Math.max(1, window.innerWidth)
      const H = Math.max(1, window.innerHeight)
      targetNx = (ev.clientX / W) * 2 - 1
      targetNy = (ev.clientY / H) * 2 - 1

      const now = performance.now()
      if (now - lastDustMs > 26 && dust.length < 44) {
        lastDustMs = now
        const colors = ['#ffd166', '#38bdf8', '#f7f0e1', '#ff6b2b', '#c084fc']
        dust.push({
          x: ev.clientX + (Math.random() - 0.5) * 10,
          y: ev.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28 - 8,
          life: 0.7,
          maxLife: 0.7,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          size: Math.random() > 0.45 ? 3 : 2,
        })
      }
    }

    const onPointerLeave = () => {
      mouseActive = false
      targetNx = 0
      targetNy = 0
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerleave', onPointerLeave)

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const startMs = performance.now()
    let prevMs = startMs
    let rafId = 0

    const applyZeroGSpring = (
      item: { ox: number; oy: number; svx: number; svy: number },
      basePx: number,
      basePy: number,
      radius = 165,
    ) => {
      const curPx = basePx + item.ox
      const curPy = basePy + item.oy
      if (mouseActive) {
        const dx = curPx - mouseX
        const dy = curPy - mouseY
        const dist = Math.hypot(dx, dy)
        if (dist < radius) {
          const force = ((radius - dist) / radius) * 3.1
          const nx = dist > 1 ? dx / dist : Math.cos(basePx)
          const ny = dist > 1 ? dy / dist : Math.sin(basePy)
          item.svx += nx * force
          item.svy += ny * force
        }
      }
      item.svx += -item.ox * 0.036
      item.svy += -item.oy * 0.036
      item.svx *= 0.87
      item.svy *= 0.87
      item.ox = Math.max(-120, Math.min(120, item.ox + item.svx))
      item.oy = Math.max(-105, Math.min(105, item.oy + item.svy))
    }

    const draw = (now: number) => {
      const dtSec = Math.min(0.05, (now - prevMs) / 1000)
      prevMs = now
      const t = (now - startMs) / 1000
      const W = canvas.width
      const H = canvas.height

      smoothNx += (targetNx - smoothNx) * 0.07
      smoothNy += (targetNy - smoothNy) * 0.07

      // 1. Cielo espacial profundo + nebulosas cósmicas en movimiento
      const bg = ctx.createLinearGradient(0, 0, W * 0.3, H)
      bg.addColorStop(0, '#030512')
      bg.addColorStop(0.48, '#070c24')
      bg.addColorStop(1, '#0d153c')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Banda diagonal tipo Vía Láctea
      ctx.save()
      ctx.translate(W * 0.5 - smoothNx * 16, H * 0.48 - smoothNy * 12)
      ctx.rotate(-0.34)
      const milky = ctx.createLinearGradient(0, -H * 0.28, 0, H * 0.28)
      milky.addColorStop(0, 'rgba(56, 189, 248, 0)')
      milky.addColorStop(0.5, 'rgba(99, 102, 241, 0.11)')
      milky.addColorStop(1, 'rgba(168, 85, 247, 0)')
      ctx.fillStyle = milky
      ctx.fillRect(-W, -H * 0.28, W * 2, H * 0.56)
      ctx.restore()

      const nebViolet = ctx.createRadialGradient(
        W * 0.18 + Math.sin(t * 0.18) * 35 - smoothNx * 22,
        H * 0.24 - smoothNy * 16,
        16,
        W * 0.18,
        H * 0.24,
        Math.max(W, H) * 0.42,
      )
      nebViolet.addColorStop(0, 'rgba(124, 58, 237, 0.24)')
      nebViolet.addColorStop(0.55, 'rgba(76, 29, 149, 0.09)')
      nebViolet.addColorStop(1, 'rgba(7, 12, 36, 0)')
      ctx.fillStyle = nebViolet
      ctx.fillRect(0, 0, W, H)

      const nebCyan = ctx.createRadialGradient(
        W * 0.8 + Math.cos(t * 0.15) * 40 - smoothNx * 26,
        H * 0.72 - smoothNy * 18,
        14,
        W * 0.8,
        H * 0.72,
        Math.max(W, H) * 0.36,
      )
      nebCyan.addColorStop(0, 'rgba(14, 165, 233, 0.18)')
      nebCyan.addColorStop(1, 'rgba(7, 12, 36, 0)')
      ctx.fillStyle = nebCyan
      ctx.fillRect(0, 0, W, H)

      const nebAmber = ctx.createRadialGradient(
        W * 0.76 - smoothNx * 20,
        H * 0.18 - smoothNy * 14,
        10,
        W * 0.76,
        H * 0.18,
        Math.max(W, H) * 0.28,
      )
      nebAmber.addColorStop(0, 'rgba(255, 107, 43, 0.15)')
      nebAmber.addColorStop(1, 'rgba(7, 12, 36, 0)')
      ctx.fillStyle = nebAmber
      ctx.fillRect(0, 0, W, H)

      // Galaxia espiral girando lentamente al fondo
      drawSpiralGalaxy(ctx, W * 0.62 - smoothNx * 12, H * 0.2 - smoothNy * 10, t)

      // 2. Campo estelar profundo de 4 capas en movimiento continuo
      ctx.imageSmoothingEnabled = false
      for (const s of stars) {
        const sx = ((s.x * W - t * s.depth * 18 - smoothNx * s.depth * 16) % W + W) % W
        const sy = ((s.y * H + t * s.depth * 4 - smoothNy * s.depth * 11) % H + H) % H
        const alpha = 0.42 + Math.sin(t * 2.5 + s.twinkle) * 0.4
        ctx.globalAlpha = Math.max(0.14, Math.min(1, alpha))
        ctx.fillStyle = s.color
        if (s.isCross) {
          px(ctx, sx - 3, sy - 1, 7, 2, s.color)
          px(ctx, sx - 1, sy - 3, 2, 7, s.color)
        } else {
          const sz = s.depth > 1.2 ? 3 : s.depth > 0.7 ? 2 : 1.5
          ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz)
        }
      }
      ctx.globalAlpha = 1

      // 3. Planetas, luna orbitando, satélite orbital y horizonte lunar
      drawRingedPlanet(
        ctx,
        W * 0.13 + Math.sin(t * 0.14) * 14 - smoothNx * 20,
        H * 0.2 + Math.cos(t * 0.12) * 8 - smoothNy * 15,
        1.05,
      )
      drawIcePlanetWithMoon(
        ctx,
        W * 0.87 + Math.cos(t * 0.16) * 12 - smoothNx * 24,
        H * 0.26 + Math.sin(t * 0.15) * 10 - smoothNy * 16,
        t,
        1.02,
      )
      drawMarsPlanet(
        ctx,
        W * 0.24 + Math.cos(t * 0.11) * 16 - smoothNx * 15,
        H * 0.78 + Math.sin(t * 0.13) * 8 - smoothNy * 12,
        0.92,
      )

      // Satélite orbital recorriendo toda la pantalla superior
      const satX = wrapCoord(t * 26 + W * 0.2, W, 60)
      const satY = H * 0.13 + Math.sin(t * 0.7) * 16 - smoothNy * 18
      drawPixelSatellite(ctx, satX, satY, t)

      // Horizonte lunar sutil con brillo atmosférico azul en el borde inferior
      const moonArcX = W * 0.5 - smoothNx * 10
      const moonArcR = Math.max(W * 0.72, 620)
      const moonArcY = H + moonArcR - 46 - smoothNy * 6
      ctx.fillStyle = '#1e2b5c'
      ctx.beginPath()
      ctx.arc(moonArcX, moonArcY, moonArcR, Math.PI * 1.15, Math.PI * 1.85)
      ctx.lineTo(W, H)
      ctx.lineTo(0, H)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(moonArcX, moonArcY, moonArcR, Math.PI * 1.15, Math.PI * 1.85)
      ctx.stroke()
      px(ctx, W * 0.18 - smoothNx * 10, H - 22, 34, 10, '#121a3d')
      px(ctx, W * 0.54 - smoothNx * 10, H - 18, 44, 10, '#121a3d')
      px(ctx, W * 0.81 - smoothNx * 10, H - 24, 30, 9, '#121a3d')

      // 4. Estrellas fugaces / cometas surcando toda la pantalla (también tras el login)
      for (let i = 0; i < shootingStars.length; i++) {
        const st = shootingStars[i]!
        if (st.cooldown > 0) {
          st.cooldown -= dtSec
          continue
        }
        st.life += dtSec
        st.x += st.vx * dtSec
        st.y += st.vy * dtSec

        const progress = st.life / st.maxLife
        if (progress >= 1 || st.x < -200 || st.x > W + 200 || st.y > H + 200) {
          shootingStars[i] = spawnShootingStar(W, H, 0.9 + Math.random() * 2.4)
          continue
        }

        const fade = progress < 0.18 ? progress / 0.18 : 1 - (progress - 0.18) / 0.82
        const speed = Math.max(1, Math.hypot(st.vx, st.vy))
        const ux = st.vx / speed
        const uy = st.vy / speed
        const tailX = st.x - ux * st.length
        const tailY = st.y - uy * st.length

        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY)
        grad.addColorStop(0, st.color)
        grad.addColorStop(0.35, 'rgba(247, 240, 225, 0.55)')
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)')

        ctx.save()
        ctx.globalAlpha = Math.max(0, fade)
        ctx.strokeStyle = grad
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(st.x, st.y)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()

        px(ctx, st.x - 2, st.y - 2, 5, 5, '#ffffff')
        px(ctx, st.x - 4, st.y - 1, 9, 2, st.color)
        ctx.restore()
      }

      // 5. Asteroides pixel-art girando y cruzando todo el espacio
      for (const ast of asteroids) {
        ast.x = wrapCoord(ast.x + ast.vx * dtSec, W, 60)
        ast.y = wrapCoord(ast.y + ast.vy * dtSec, H, 60)
        ast.angle += ast.spin * dtSec

        const baseX = ast.x - smoothNx * ast.depth * 24
        const baseY = ast.y - smoothNy * ast.depth * 18
        applyZeroGSpring(ast, baseX, baseY, 130)
        ctx.globalAlpha = 0.68 + ast.depth * 0.25
        drawPixelAsteroid(ctx, ast, baseX + ast.ox, baseY + ast.oy)
      }
      ctx.globalAlpha = 1

      // 6. Cohete cruzando todo el cosmos con estela de humo/fuego pixel-art
      rocket.x = wrapCoord(rocket.x + rocket.vx * dtSec, W, 110)
      rocket.y = wrapCoord(rocket.y + rocket.vy * dtSec, H, 110)
      const rPx = rocket.x - smoothNx * 28
      const rPy = rocket.y - smoothNy * 20
      const rocketAngle = Math.atan2(rocket.vy, rocket.vx) + Math.PI / 2
      const rocketNearMouse = mouseActive && Math.hypot(mouseX - rPx, mouseY - rPy) < 160

      rocketSmokeAcc += dtSec
      if (rocketSmokeAcc > 0.055 && rocketTrail.length < 28) {
        rocketSmokeAcc = 0
        const backX = rPx - Math.sin(rocketAngle) * 20
        const backY = rPy + Math.cos(rocketAngle) * 20
        rocketTrail.push({
          x: backX + (Math.random() - 0.5) * 6,
          y: backY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 14,
          life: 0.75,
          maxLife: 0.75,
          color: Math.random() > 0.45 ? '#ffd166' : '#cbd5e1',
          size: Math.random() > 0.5 ? 5 : 3,
        })
      }

      for (let i = rocketTrail.length - 1; i >= 0; i--) {
        const p = rocketTrail[i]!
        p.life -= dtSec
        if (p.life <= 0) {
          rocketTrail.splice(i, 1)
          continue
        }
        p.x += p.vx * dtSec
        p.y += p.vy * dtSec
        ctx.globalAlpha = Math.max(0, (p.life / p.maxLife) * 0.65)
        px(ctx, p.x, p.y, p.size, p.size, p.color)
      }
      ctx.globalAlpha = 1
      drawCruisingRocket(ctx, rPx, rPy, rocketAngle, t, rocketNearMouse)

      // 7. Servicios AWS flotando libremente en esferas holográficas suaves (SIN cuadros toscos)
      for (const svc of floatServices) {
        svc.x = wrapCoord(svc.x + svc.vx * dtSec, W, 70)
        svc.y = wrapCoord(svc.y + svc.vy * dtSec, H, 70)
        const bobY = Math.sin(t * svc.tiltSpeed + svc.phase) * 10
        const baseX = svc.x - smoothNx * svc.depth * 26
        const baseY = svc.y + bobY - smoothNy * svc.depth * 20
        applyZeroGSpring(svc, baseX, baseY, 160)

        const pxPos = baseX + svc.ox
        const pyPos = baseY + svc.oy
        const hot = mouseActive && Math.hypot(mouseX - pxPos, mouseY - pyPos) < 145
        const orbR = 23 * svc.depth
        const tilt = Math.sin(t * svc.tiltSpeed * 0.9 + svc.phase) * 0.14

        ctx.save()
        ctx.translate(pxPos, pyPos)
        ctx.rotate(tilt)

        // Aura radial difusa estilo holograma cósmico
        const aura = ctx.createRadialGradient(0, 0, orbR * 0.25, 0, 0, orbR * (hot ? 1.85 : 1.55))
        aura.addColorStop(0, `rgba(${svc.accentRgb}, ${hot ? 0.42 : 0.24})`)
        aura.addColorStop(0.65, `rgba(${svc.accentRgb}, ${hot ? 0.14 : 0.06})`)
        aura.addColorStop(1, `rgba(${svc.accentRgb}, 0)`)
        ctx.fillStyle = aura
        ctx.beginPath()
        ctx.arc(0, 0, orbR * (hot ? 1.85 : 1.55), 0, Math.PI * 2)
        ctx.fill()

        // Burbuja translúcida gravedad cero (sin rectángulos ni bordes pesados)
        ctx.fillStyle = hot ? 'rgba(20, 30, 68, 0.62)' : 'rgba(12, 18, 46, 0.46)'
        ctx.beginPath()
        ctx.arc(0, 0, orbR, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = hot ? 'rgba(255, 209, 102, 0.8)' : `rgba(${svc.accentRgb}, 0.45)`
        ctx.lineWidth = hot ? 2 : 1.25
        ctx.beginPath()
        ctx.arc(0, 0, orbR, 0, Math.PI * 2)
        ctx.stroke()

        // Reflejo especular sutil de burbuja
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)'
        ctx.beginPath()
        ctx.ellipse(-orbR * 0.34, -orbR * 0.38, orbR * 0.24, orbR * 0.11, -0.55, 0, Math.PI * 2)
        ctx.fill()

        // Icono AWS nítido flotando dentro de la esfera
        if (svc.img.complete && svc.img.naturalWidth > 0) {
          const iconSz = Math.round(orbR * 1.18)
          ctx.globalAlpha = hot ? 1 : 0.92
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(svc.img, -iconSz / 2, -iconSz / 2, iconSz, iconSz)
        }
        ctx.restore()
      }

      // 8. Los 4 personajes 8-bit flotando en gravedad cero real por toda la pantalla
      const frameIdx = Math.floor(t * 4.5) % 2
      for (const p of pilots) {
        p.x = wrapCoord(p.x + p.vx * dtSec, W, 80)
        p.y = wrapCoord(p.y + p.vy * dtSec, H, 80)
        const bobY = Math.sin(t * 1.3 + p.phase) * 14
        const baseX = p.x - smoothNx * 30
        const baseY = p.y + bobY - smoothNy * 22
        applyZeroGSpring(p, baseX, baseY, 175)

        const x = baseX + p.ox
        const y = baseY + p.oy
        const facingLeft = p.vx + p.svx * 12 < 0
        const zeroGTilt = Math.sin(t * 1.15 + p.phase) * 0.22

        // Estela sutil de chispas en gravedad cero (sin aro de piso)
        for (let d = 1; d <= 4; d++) {
          ctx.fillStyle = d % 2 === 0 ? p.glow : '#ffd166'
          ctx.globalAlpha = 0.45 - d * 0.09
          const tx = x + (facingLeft ? d * 13 : -d * 13)
          const ty = y + Math.sin(t * 3 + d) * 4
          px(ctx, tx, ty, 4, 4, ctx.fillStyle)
        }
        ctx.globalAlpha = 1

        // Resplandor suave alrededor del astronauta
        const pGlow = ctx.createRadialGradient(x, y, 4, x, y, 40)
        pGlow.addColorStop(0, `${p.glow}33`)
        pGlow.addColorStop(1, `${p.glow}00`)
        ctx.fillStyle = pGlow
        ctx.beginPath()
        ctx.arc(x, y, 40, 0, Math.PI * 2)
        ctx.fill()

        const pair = spriteFrames[p.id]
        const sprite = pair?.[frameIdx]
        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
          ctx.save()
          ctx.translate(Math.round(x), Math.round(y))
          ctx.rotate(zeroGTilt)
          if (facingLeft) ctx.scale(-1, 1)
          const sz = Math.round(58 * p.scale)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(sprite, -sz / 2, -sz / 2, sz, sz)
          ctx.restore()
        }
      }

      // 9. Polvo estelar interactivo del cursor
      for (let i = dust.length - 1; i >= 0; i--) {
        const part = dust[i]!
        part.life -= dtSec
        if (part.life <= 0) {
          dust.splice(i, 1)
          continue
        }
        part.x += part.vx * dtSec
        part.y += part.vy * dtSec
        ctx.globalAlpha = Math.max(0, part.life / part.maxLife)
        px(ctx, part.x, part.y, part.size, part.size, part.color)
      }
      ctx.globalAlpha = 1

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
    />
  )
})
