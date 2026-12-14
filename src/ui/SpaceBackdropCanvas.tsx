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

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawPixelCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  const s = scale
  px(ctx, cx - 22 * s, cy - 2 * s, 44 * s, 14 * s, '#090612')
  px(ctx, cx - 16 * s, cy - 10 * s, 32 * s, 10 * s, '#090612')
  px(ctx, cx - 8 * s, cy - 15 * s, 16 * s, 8 * s, '#090612')
  px(ctx, cx - 20 * s, cy, 40 * s, 10 * s, '#dbeafe')
  px(ctx, cx - 18 * s, cy - 6 * s, 36 * s, 12 * s, '#f7f0e1')
  px(ctx, cx - 14 * s, cy - 12 * s, 26 * s, 8 * s, '#f7f0e1')
  px(ctx, cx - 6 * s, cy - 14 * s, 12 * s, 6 * s, '#ffffff')
}

function drawFaviconPlanet(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  px(ctx, cx - 24, cy - 24, 48, 48, 'rgba(124, 58, 237, 0.14)')
  px(ctx, cx - 18, cy - 20, 36, 40, '#4c1d95')
  px(ctx, cx - 22, cy - 14, 44, 28, '#5b21b6')
  px(ctx, cx - 14, cy - 18, 28, 36, '#7c3aed')
  px(ctx, cx - 16, cy - 10, 20, 6, '#a855f7')
  px(ctx, cx - 12, cy + 6, 26, 6, '#4c1d95')

  ctx.save()
  ctx.strokeStyle = '#c084fc'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.ellipse(cx, cy, 38, 10, -0.36, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawBlueMoonlet(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  px(ctx, cx - 18, cy - 18, 36, 36, 'rgba(56, 189, 248, 0.18)')
  px(ctx, cx - 14, cy - 14, 28, 28, '#1d4ed8')
  px(ctx, cx - 12, cy - 10, 24, 20, '#2563eb')
  px(ctx, cx - 10, cy - 12, 16, 8, '#38bdf8')
  px(ctx, cx - 6, cy - 10, 8, 4, '#93c5fd')
  px(ctx, cx + 2, cy + 4, 8, 6, '#1e3a8a')
}

function drawLaunchingRocket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  boosted: boolean,
): void {
  ctx.save()
  ctx.translate(Math.round(cx), Math.round(cy))
  ctx.rotate(Math.PI * 0.24)
  const flameGrow = (boosted ? 12 : 0) + Math.sin(t * 18) * 5

  px(ctx, -9, 14, 18, 24 + flameGrow, '#ff6b2b')
  px(ctx, -6, 14, 12, 19 + flameGrow * 0.8, '#ffd166')
  px(ctx, -3, 14, 6, 11 + flameGrow * 0.5, '#f7f0e1')

  px(ctx, -12, -16, 24, 32, '#090612')
  px(ctx, -18, 2, 8, 14, '#090612')
  px(ctx, 10, 2, 8, 14, '#090612')
  px(ctx, -16, 4, 6, 10, '#ff6b2b')
  px(ctx, 10, 4, 6, 10, '#ff6b2b')

  px(ctx, -9, -12, 18, 26, '#f7f0e1')
  px(ctx, 3, -12, 6, 26, '#cbd5e1')
  px(ctx, -6, -22, 12, 10, '#ff6b2b')
  px(ctx, -3, -26, 6, 4, '#ffd166')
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

    const stars = Array.from({ length: 105 }, (_, idx) => ({
      x: ((idx * 173 + 31) % 1000) / 1000,
      y: ((idx * 257 + 71) % 1000) / 1000,
      layer: (idx % 3) + 1,
      twinkle: idx * 0.7,
      isCross: idx % 6 === 0,
      color: idx % 9 === 0 ? '#ffd166' : idx % 5 === 0 ? '#60a5fa' : '#f7f0e1',
    }))

    const floatServices = svcImgs.map((entry, idx) => ({
      ...entry,
      cx: idx % 2 === 0 ? 0.06 + ((idx * 37) % 24) / 100 : 0.7 + ((idx * 43) % 24) / 100,
      cy: 0.1 + ((idx * 19) % 74) / 100,
      speedX: (idx % 2 === 0 ? 1 : -1) * (0.011 + (idx % 4) * 0.004),
      ampY: 12 + (idx % 5) * 4,
      phase: idx * 0.9,
      accent: ['#ff6b2b', '#38bdf8', '#ffd166', '#a855f7', '#38e59d'][idx % 5]!,
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
    }))

    const pilots = [
      { id: 'cody', baseX: 0.14, baseY: 0.34, rx: 44, ry: 22, speed: 0.75, phase: 0.2, glow: '#38e59d', ox: 0, oy: 0, vx: 0, vy: 0 },
      { id: 'kiro', baseX: 0.85, baseY: 0.44, rx: 46, ry: 24, speed: 0.65, phase: 1.9, glow: '#a855f7', ox: 0, oy: 0, vx: 0, vy: 0 },
      { id: 'gopher', baseX: 0.15, baseY: 0.7, rx: 50, ry: 20, speed: 0.85, phase: 3.1, glow: '#38bdf8', ox: 0, oy: 0, vx: 0, vy: 0 },
      { id: 'ferris', baseX: 0.84, baseY: 0.74, rx: 48, ry: 22, speed: 0.7, phase: 4.5, glow: '#ff6b2b', ox: 0, oy: 0, vx: 0, vy: 0 },
    ]

    let mouseX = window.innerWidth * 0.5
    let mouseY = window.innerHeight * 0.5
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
      if (now - lastDustMs > 28 && dust.length < 36) {
        lastDustMs = now
        const colors = ['#ffd166', '#38bdf8', '#f7f0e1', '#ff6b2b']
        dust.push({
          x: ev.clientX + (Math.random() - 0.5) * 10,
          y: ev.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 26 - 10,
          life: 0.65,
          maxLife: 0.65,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          size: Math.random() > 0.5 ? 3 : 2,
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

    const applyMouseSpring = (item: { ox: number; oy: number; vx: number; vy: number }, basePx: number, basePy: number) => {
      const curPx = basePx + item.ox
      const curPy = basePy + item.oy
      if (mouseActive) {
        const dx = curPx - mouseX
        const dy = curPy - mouseY
        const dist = Math.hypot(dx, dy)
        const triggerR = 175
        if (dist < triggerR) {
          const force = ((triggerR - dist) / triggerR) * 3.4
          const nx = dist > 1 ? dx / dist : Math.cos(basePx)
          const ny = dist > 1 ? dy / dist : Math.sin(basePy)
          item.vx += nx * force
          item.vy += ny * force
        }
      }
      item.vx += -item.ox * 0.042
      item.vy += -item.oy * 0.042
      item.vx *= 0.86
      item.vy *= 0.86
      item.ox = Math.max(-130, Math.min(130, item.ox + item.vx))
      item.oy = Math.max(-110, Math.min(110, item.oy + item.vy))
    }

    const draw = (now: number) => {
      const dtSec = Math.min(0.05, (now - prevMs) / 1000)
      prevMs = now
      const t = (now - startMs) / 1000
      const W = canvas.width
      const H = canvas.height

      smoothNx += (targetNx - smoothNx) * 0.08
      smoothNy += (targetNy - smoothNy) * 0.08

      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#040717')
      bg.addColorStop(0.55, '#080e29')
      bg.addColorStop(1, '#0d153b')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const nebLeft = ctx.createRadialGradient(
        W * 0.14 - smoothNx * 22,
        H * 0.24 - smoothNy * 16,
        12,
        W * 0.14,
        H * 0.24,
        Math.max(W, H) * 0.34,
      )
      nebLeft.addColorStop(0, 'rgba(124, 58, 237, 0.22)')
      nebLeft.addColorStop(1, 'rgba(8, 14, 41, 0)')
      ctx.fillStyle = nebLeft
      ctx.fillRect(0, 0, W, H)

      const nebRight = ctx.createRadialGradient(
        W * 0.84 - smoothNx * 26,
        H * 0.22 - smoothNy * 18,
        12,
        W * 0.84,
        H * 0.22,
        Math.max(W, H) * 0.3,
      )
      nebRight.addColorStop(0, 'rgba(255, 107, 43, 0.16)')
      nebRight.addColorStop(1, 'rgba(8, 14, 41, 0)')
      ctx.fillStyle = nebRight
      ctx.fillRect(0, 0, W, H)

      ctx.imageSmoothingEnabled = false
      for (const s of stars) {
        const sx = ((s.x * W - t * s.layer * 14 - smoothNx * s.layer * 14) % W + W) % W
        const sy = ((s.y * H - smoothNy * s.layer * 10) % H + H) % H
        const alpha = 0.45 + Math.sin(t * 2.4 + s.twinkle) * 0.38
        ctx.globalAlpha = Math.max(0.18, alpha)
        ctx.fillStyle = s.color
        if (s.isCross) {
          px(ctx, sx - 3, sy - 1, 7, 2, s.color)
          px(ctx, sx - 1, sy - 3, 2, 7, s.color)
        } else {
          const sz = s.layer === 3 ? 3 : s.layer === 2 ? 2 : 1
          ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz)
        }
      }
      ctx.globalAlpha = 1

      const moonArcX = W * 0.5 - smoothNx * 12
      const moonArcR = Math.max(W * 0.62, 520)
      const moonArcY = H + moonArcR - 58 - smoothNy * 8
      ctx.fillStyle = '#26346b'
      ctx.beginPath()
      ctx.arc(moonArcX, moonArcY, moonArcR, Math.PI * 1.15, Math.PI * 1.85)
      ctx.lineTo(W, H)
      ctx.lineTo(0, H)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#4f66b8'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(moonArcX, moonArcY, moonArcR, Math.PI * 1.15, Math.PI * 1.85)
      ctx.stroke()
      px(ctx, W * 0.22 - smoothNx * 12, H - 30, 34, 12, '#141d42')
      px(ctx, W * 0.56 - smoothNx * 12, H - 24, 42, 12, '#141d42')
      px(ctx, W * 0.78 - smoothNx * 12, H - 32, 28, 10, '#141d42')

      drawFaviconPlanet(ctx, W * 0.12 - smoothNx * 24, H * 0.17 - smoothNy * 18)
      drawBlueMoonlet(ctx, W * 0.89 - smoothNx * 28, H * 0.32 - smoothNy * 20)

      drawPixelCloud(ctx, W * 0.16 - smoothNx * 18 + Math.sin(t * 0.5) * 6, H * 0.84 - smoothNy * 12, 1.35)
      drawPixelCloud(ctx, W * 0.83 - smoothNx * 18 + Math.cos(t * 0.45) * 6, H * 0.83 - smoothNy * 12, 1.35)

      const rx = W * 0.82 - smoothNx * 34
      const ry = H * 0.17 - smoothNy * 24 + Math.sin(t * 1.8) * 6
      const rocketNearMouse = mouseActive && Math.hypot(mouseX - rx, mouseY - ry) < 150
      drawLaunchingRocket(ctx, rx, ry, t, rocketNearMouse)

      for (const svc of floatServices) {
        const basePx = ((svc.cx * W + t * svc.speedX * 140) % (W + 80) + (W + 80)) % (W + 80) - 40
        const basePy = svc.cy * H + Math.sin(t * 1.1 + svc.phase) * svc.ampY
        applyMouseSpring(svc, basePx, basePy)

        const pxPos = basePx + svc.ox
        const pyPos = basePy + svc.oy
        const hot = mouseActive && Math.hypot(mouseX - pxPos, mouseY - pyPos) < 155

        ctx.save()
        ctx.globalAlpha = hot ? 1 : 0.86
        ctx.fillStyle = '#0f173a'
        ctx.strokeStyle = hot ? '#ffd166' : svc.accent
        ctx.lineWidth = hot ? 3 : 2
        ctx.fillRect(Math.round(pxPos - 22), Math.round(pyPos - 22), 44, 44)
        ctx.strokeRect(Math.round(pxPos - 22), Math.round(pyPos - 22), 44, 44)

        ctx.fillStyle = '#f7f0e1'
        ctx.fillRect(Math.round(pxPos - 16), Math.round(pyPos - 16), 32, 32)
        if (svc.img.complete && svc.img.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(svc.img, Math.round(pxPos - 13), Math.round(pyPos - 13), 26, 26)
        }
        ctx.restore()
      }

      const frameIdx = Math.floor(t * 5) % 2
      for (const p of pilots) {
        const basePx = p.baseX * W + Math.cos(t * p.speed + p.phase) * p.rx
        const basePy = p.baseY * H + Math.sin(t * p.speed * 1.3 + p.phase) * p.ry
        applyMouseSpring(p, basePx, basePy)

        const x = basePx + p.ox
        const y = basePy + p.oy
        const facingLeft = p.vx < -0.25 ? true : p.vx > 0.25 ? false : Math.sin(t * p.speed + p.phase) > 0

        for (let d = 1; d <= 4; d++) {
          ctx.fillStyle = d % 2 === 0 ? p.glow : '#ffd166'
          ctx.globalAlpha = 0.55 - d * 0.1
          ctx.fillRect(Math.round(x + (facingLeft ? d * 12 : -d * 12)), Math.round(y + 10 + d * 2), 6, 4)
        }
        ctx.globalAlpha = 1

        ctx.strokeStyle = p.glow
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(Math.round(x), Math.round(y + 24), 24, 7, 0, 0, Math.PI * 2)
        ctx.stroke()

        const pair = spriteFrames[p.id]
        const sprite = pair?.[frameIdx]
        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
          ctx.save()
          ctx.translate(Math.round(x), Math.round(y))
          if (facingLeft) ctx.scale(-1, 1)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(sprite, -30, -30, 60, 60)
          ctx.restore()
        }
      }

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
