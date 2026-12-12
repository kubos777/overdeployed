import React, { useEffect, useRef } from 'react'

export type RocketCinemaPhase = 'launching' | 'moon-success' | 'moon-crashed' | 'exploded'

interface RocketDeployCinemaProps {
  phase: RocketCinemaPhase
}

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 97 + 23) % 428) + 6,
  y: ((i * 53 + 11) % 210) + 6,
  size: i % 5 === 0 ? 3 : 2,
}))

function drawPixelRocket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angleRad: number,
  withFlame: boolean,
  withLegs: boolean,
  broken: boolean,
  frame: number,
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angleRad)

  if (withFlame) {
    const flameH = 10 + (frame % 3) * 4
    ctx.fillStyle = '#f97316'
    ctx.fillRect(-5, 16, 10, flameH)
    ctx.fillStyle = '#fde047'
    ctx.fillRect(-3, 16, 6, Math.max(4, flameH - 4))
  }

  if (withLegs) {
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(-11, 12, 4, 9)
    ctx.fillRect(7, 12, 4, 9)
    ctx.fillRect(-13, 19, 6, 2)
    ctx.fillRect(7, 19, 6, 2)
  }

  // Punta roja
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(-2, -20, 4, 4)
  ctx.fillRect(-4, -16, 8, 4)
  ctx.fillRect(-6, -12, 12, 4)

  // Fuselaje
  ctx.fillStyle = broken ? '#cbd5e1' : '#f8fafc'
  ctx.fillRect(-6, -8, 12, 20)
  ctx.fillStyle = '#94a3b8'
  ctx.fillRect(2, -8, 4, 20)

  if (broken) {
    // Grietas en el fuselaje
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-3, -2, 6, 2)
    ctx.fillRect(-1, 0, 2, 6)
  }

  // Ventana
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(-3, -4, 6, 6)
  ctx.fillStyle = broken ? '#f97316' : '#38bdf8'
  ctx.fillRect(-2, -3, 4, 4)

  // Aletas
  ctx.fillStyle = '#ea580c'
  ctx.fillRect(-10, 4, 4, 10)
  ctx.fillRect(6, 4, 4, 10)

  // Tobera
  ctx.fillStyle = '#475569'
  ctx.fillRect(-4, 12, 8, 4)

  ctx.restore()
}

function drawMoonSurface(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Superficie lunar curva en la parte superior/inferior según escena de aterrizaje
  ctx.fillStyle = '#cbd5e1'
  ctx.beginPath()
  ctx.ellipse(w / 2, h + 58, 270, 95, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#94a3b8'
  ctx.fillRect(110, h - 22, 34, 8)
  ctx.fillRect(215, h - 30, 44, 10)
  ctx.fillRect(305, h - 18, 28, 7)

  ctx.fillStyle = '#64748b'
  ctx.fillRect(116, h - 19, 22, 4)
  ctx.fillRect(222, h - 26, 30, 5)
}

export function RocketDeployCinema({ phase }: RocketDeployCinemaProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = 0
    let startTime = performance.now()
    let frame = 0

    const render = (now: number) => {
      const t = Math.min(1, (now - startTime) / 1400)
      frame++
      const w = canvas.width
      const h = canvas.height

      ctx.imageSmoothingEnabled = false
      ctx.fillStyle = '#070b16'
      ctx.fillRect(0, 0, w, h)

      // Estrellas parpadeantes
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i]!
        ctx.fillStyle = (frame + i * 7) % 40 < 6 ? '#64748b' : '#f8fafc'
        ctx.fillRect(s.x, s.y, s.size, s.size)
      }

      if (phase === 'launching') {
        // Luna lejana arriba derecha
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(365, 52, 28, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#94a3b8'
        ctx.fillRect(354, 42, 10, 8)
        ctx.fillRect(372, 58, 8, 6)

        // Cohete subiendo hacia la Luna
        const loopT = ((now - startTime) % 1500) / 1500
        const rx = 120 + loopT * 210
        const ry = 205 - loopT * 145
        drawPixelRocket(ctx, rx, ry, 0.72, true, false, false, frame)

        // Estela de humo
        for (let i = 1; i <= 5; i++) {
          const sx = rx - i * 16
          const sy = ry + i * 11
          ctx.fillStyle = i % 2 === 0 ? '#94a3b8' : '#64748b'
          ctx.fillRect(sx, sy, 6, 6)
        }
      } else if (phase === 'moon-success') {
        drawMoonSurface(ctx, w, h)
        // Cohete desciende suave y aterriza intacto en x=220, y=h-54
        const ry = 42 + t * (h - 54 - 42)
        const landed = t >= 0.96
        drawPixelRocket(ctx, 220, ry, 0, !landed, true, false, frame)

        if (landed) {
          // Bandera OVERDEPLOYED
          ctx.fillStyle = '#e2e8f0'
          ctx.fillRect(262, h - 72, 3, 42)
          ctx.fillStyle = '#f97316'
          ctx.fillRect(265, h - 72, 34, 18)
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(270, h - 66, 24, 3)
          ctx.fillRect(270, h - 60, 16, 3)

          // Fuegos artificiales pixelados
          const fx = 110 + ((Math.floor(frame / 18) * 97) % 240)
          const fy = 45 + ((Math.floor(frame / 18) * 31) % 60)
          const spread = (frame % 18) * 2
          ctx.fillStyle = frame % 36 < 18 ? '#facc15' : '#22c55e'
          ctx.fillRect(fx + spread, fy, 4, 4)
          ctx.fillRect(fx - spread, fy, 4, 4)
          ctx.fillRect(fx, fy + spread, 4, 4)
          ctx.fillRect(fx, fy - spread, 4, 4)
        }
      } else if (phase === 'moon-crashed') {
        drawMoonSurface(ctx, w, h)
        // Cohete cae y queda estrellado/volteado en la Luna soltando humo
        const ry = 38 + Math.min(1, t * 1.15) * (h - 42 - 38)
        const angle = t < 0.85 ? 0.35 : 1.18
        drawPixelRocket(ctx, 215, ry, angle, t < 0.75, true, true, frame)

        if (t >= 0.85) {
          // Humo y chispas en la Luna
          for (let i = 0; i < 6; i++) {
            const smokeY = h - 46 - ((frame * 1.5 + i * 14) % 44)
            const smokeX = 205 + Math.sin(frame * 0.1 + i) * 10
            ctx.fillStyle = i % 2 === 0 ? '#64748b' : '#475569'
            ctx.fillRect(smokeX, smokeY, 8, 8)
          }
          if (frame % 14 < 5) {
            ctx.fillStyle = '#facc15'
            ctx.fillRect(228, h - 44, 5, 5)
            ctx.fillRect(198, h - 38, 4, 4)
          }
          // Bandera chueca
          ctx.fillStyle = '#e2e8f0'
          ctx.fillRect(268, h - 62, 3, 34)
          ctx.fillStyle = '#eab308'
          ctx.fillRect(271, h - 60, 26, 14)
        }
      } else {
        // exploded: explosión en el espacio antes de llegar a la Luna
        ctx.fillStyle = '#e2e8f0'
        ctx.beginPath()
        ctx.arc(365, 52, 26, 0, Math.PI * 2)
        ctx.fill()

        if (t < 0.35) {
          const rx = 140 + (t / 0.35) * 90
          const ry = 185 - (t / 0.35) * 65
          drawPixelRocket(ctx, rx, ry, 0.72 + Math.sin(frame) * 0.25, true, false, true, frame)
        } else {
          const exT = (t - 0.35) / 0.65
          const radius = 14 + exT * 52
          ctx.fillStyle = '#ef4444'
          ctx.beginPath()
          ctx.arc(230, 120, radius, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#f97316'
          ctx.beginPath()
          ctx.arc(230, 120, radius * 0.68, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#fde047'
          ctx.beginPath()
          ctx.arc(230, 120, radius * 0.36, 0, Math.PI * 2)
          ctx.fill()

          // Escombros volando
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2
            const dist = 16 + exT * 85
            ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#ea580c'
            ctx.fillRect(230 + Math.cos(ang) * dist, 120 + Math.sin(ang) * dist, 7, 7)
          }
        }
      }

      animId = window.requestAnimationFrame(render)
    }

    startTime = performance.now()
    animId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(animId)
  }, [phase])

  const caption =
    phase === 'launching'
      ? '🚀 Despegando arquitectura hacia la Luna...'
      : phase === 'moon-success'
        ? '🌕 ¡Aterrizaje perfecto en la Luna! Arquitectura 100 % sólida'
        : phase === 'moon-crashed'
          ? '🌑 ¡Aterrizaje forzoso en la Luna! La nave llegó dañada pero sobrevivió'
          : '💥 ¡KABOOM! La arquitectura falló y la nave explotó antes de llegar'

  return (
    <div style={{ marginBottom: 14 }}>
      <canvas
        ref={canvasRef}
        width={440}
        height={220}
        className="pixelated"
        style={{
          width: '100%',
          maxWidth: 440,
          height: 'auto',
          borderRadius: 8,
          border: '3px solid var(--border-plum)',
          boxShadow: '0 4px 0 #090612',
          background: '#070b16',
        }}
      />
      <div style={{ fontSize: 12, color: 'var(--ink-cream)', marginTop: 8 }}>{caption}</div>
    </div>
  )
}
