import React, { useEffect, useRef } from 'react'

interface VictoryFinaleCanvasProps {
  act: number
  playerNickname: string
  playerSkin: string
  playerColor: string
  totalStars: number
  totalScore: number
}

const VALID_SKINS = ['cody', 'kiro', 'gopher', 'ferris'] as const
const FINALE_AWS_ICONS = [
  'organizations',
  'lambda',
  's3',
  'bedrock',
  'dynamodb',
  'cloudfront',
  'cognito',
  'appsync',
  'waf',
  'ecs',
  'cloudwatch',
  'budgets',
] as const

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = '#f7f0e1',
  size = 8,
  align: CanvasTextAlign = 'left',
): void {
  ctx.fillStyle = color
  ctx.font = `bold ${size}px monospace`
  ctx.textBaseline = 'top'
  ctx.textAlign = align
  ctx.fillText(text, Math.round(x), Math.round(y))
  ctx.textAlign = 'left'
}

/** Dibuja a cualquier mascota con mochila de oxígeno y casco espacial de astronauta 8-bit. */
function drawAstronautMascot(
  ctx: CanvasRenderingContext2D,
  img0: HTMLImageElement | undefined,
  img1: HTMLImageElement | undefined,
  cx: number,
  cy: number,
  size: number,
  stepFrame: number,
  suitColor: string,
): void {
  const bob = stepFrame % 2 === 0 ? 0 : -2
  const x = Math.round(cx - size / 2)
  const y = Math.round(cy - size / 2 + bob)

  // Mochila de soporte vital espacial detrás del torso
  px(ctx, x - 5, y + size * 0.32, 8, size * 0.44, '#94a3b8')
  px(ctx, x - 4, y + size * 0.36, 5, size * 0.34, '#e2e8f0')
  px(ctx, x - 3, y + size * 0.4, 3, 3, '#38e59d')

  // Borde de escafandra dorado en cuello
  px(ctx, x + size * 0.14, y + size * 0.72, size * 0.72, 4, suitColor || '#ffd166')

  // Sprite 8-bit real del personaje
  const sprite = stepFrame % 2 === 0 ? img0 : img1
  if (sprite && sprite.complete && sprite.naturalWidth > 0) {
    ctx.drawImage(sprite, x, y + 3, size, size)
  } else {
    px(ctx, x + 8, y + 8, size - 16, size - 14, suitColor || '#38e59d')
  }

  // Casco de astronauta cristalino con domo cian-blanco + reflejo retro
  const r = Math.round(size * 0.56)
  const hx = Math.round(cx)
  const hy = Math.round(cy - size * 0.08 + bob)
  ctx.save()
  ctx.fillStyle = 'rgba(186, 230, 253, 0.17)'
  ctx.strokeStyle = '#e0f2fe'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(hx, hy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Collar inferior del casco + antena micro con luz cian
  px(ctx, hx - r * 0.72, hy + r * 0.62, r * 1.44, 4, '#f7f0e1')
  px(ctx, hx - r * 0.62, hy + r * 0.64, r * 1.24, 2, '#ffd166')
  px(ctx, hx - 2, hy - r - 6, 3, 6, '#e2e8f0')
  px(ctx, hx - 2, hy - r - 8, 3, 3, stepFrame % 2 === 0 ? '#38e59d' : '#ffd166')

  // Reflejo curvo blanco del visor
  ctx.strokeStyle = 'rgba(247, 240, 225, 0.85)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(hx, hy, r - 4, Math.PI * 1.12, Math.PI * 1.45)
  ctx.stroke()
  ctx.restore()
}

function drawMoonHorizon(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  px(ctx, 0, H - 46, W, 46, '#94a3b8')
  px(ctx, 0, H - 48, W, 3, '#e2e8f0')
  px(ctx, 0, H - 30, W, 30, '#64748b')
  // Cráteres lunares retro
  const craters = [
    [28, H - 36, 22, 8],
    [118, H - 22, 30, 9],
    [224, H - 38, 26, 8],
    [306, H - 24, 34, 10],
  ] as const
  for (const [cx, cy, cw, ch] of craters) {
    px(ctx, cx, cy, cw, ch, '#475569')
    px(ctx, cx + 2, cy, cw - 4, 2, '#cbd5e1')
  }
}

export function VictoryFinaleCanvas({
  act,
  playerNickname,
  playerSkin,
  playerColor,
  totalStars,
  totalScore,
}: VictoryFinaleCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const actStartRef = useRef<number>(performance.now())
  const safeAct = Math.max(0, Math.min(2, act))

  useEffect(() => {
    actStartRef.current = performance.now()
  }, [safeAct])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const spriteMap = new Map<string, [HTMLImageElement, HTMLImageElement]>()
    for (const skin of VALID_SKINS) {
      const f0 = new Image()
      const f1 = new Image()
      f0.src = `/sprites/${skin}-0.png`
      f1.src = `/sprites/${skin}-1.png`
      spriteMap.set(skin, [f0, f1])
    }

    const awsIcons = FINALE_AWS_ICONS.map((id) => {
      const img = new Image()
      img.src = `/icons/aws/${id}.svg`
      return img
    })

    const heroSkin = VALID_SKINS.includes(playerSkin as (typeof VALID_SKINS)[number]) ? playerSkin : 'cody'
    let rafId = 0

    const render = (now: number) => {
      const elapsed = now - actStartRef.current
      const stepFrame = Math.floor(now / 170)
      const alt = stepFrame % 2 === 0

      ctx.imageSmoothingEnabled = false
      const W = 360
      const H = 184

      // Cielo espacial profundo con estrellas centelleantes
      px(ctx, 0, 0, W, H, '#080514')
      for (let s = 0; s < 36; s++) {
        const sx = (s * 73 + 11) % W
        const sy = 18 + ((s * 41) % (H - 72))
        const bright = (s + stepFrame) % 6 === 0
        px(ctx, sx, sy, bright ? 2 : 1, bright ? 2 : 1, bright ? '#ffd166' : s % 3 === 0 ? '#38bdf8' : '#4c3f75')
      }

      // Tierra azul en la distancia superior izquierda
      px(ctx, 22, 26, 26, 26, '#0284c7')
      px(ctx, 24, 24, 22, 30, '#0284c7')
      px(ctx, 20, 28, 30, 22, '#0284c7')
      px(ctx, 26, 30, 10, 8, '#38e59d')
      px(ctx, 36, 38, 10, 10, '#38e59d')
      px(ctx, 28, 26, 8, 3, '#f7f0e1')

      drawMoonHorizon(ctx, W, H)

      const heroImgs = spriteMap.get(heroSkin)!

      if (safeAct === 0) {
        // ACTO I: Cohete Overdeployed aterrizado + Astronauta clavando bandera en la Luna
        // Cohete grande en la derecha
        px(ctx, 264, 62, 16, 12, '#ff3b6b')
        px(ctx, 256, 74, 32, 46, '#f7f0e1')
        px(ctx, 276, 74, 12, 46, '#cbd5e1')
        px(ctx, 264, 86, 14, 14, '#090612')
        px(ctx, 266, 88, 10, 10, '#38e59d')
        px(ctx, 248, 102, 8, 24, '#ff6b2b')
        px(ctx, 288, 102, 8, 24, '#ff6b2b')
        px(ctx, 258, 120, 28, 8, '#4c3f75')
        px(ctx, 246, 128, 10, 10, '#ffd166')
        px(ctx, 288, 128, 10, 10, '#ffd166')

        // Bandera OVERDEPLOYED ondeando en el centro
        px(ctx, 186, 66, 4, 72, '#f7f0e1')
        px(ctx, 190, 66, 46, 22, '#ff6b2b')
        px(ctx, 190, 66, 46, 3, '#ffd166')
        if (alt) px(ctx, 236, 68, 6, 18, '#ff6b2b')
        drawText(ctx, 'AWS', 199, 73, '#f7f0e1', 9)

        // Personaje con casco de astronauta junto a la bandera
        drawAstronautMascot(ctx, heroImgs[0], heroImgs[1], 136, 114, 46, stepFrame, playerColor)
      } else if (safeAct === 1) {
        // ACTO II: Conocimiento de todo AWS — 12 iconos reales orbitando al astronauta en la Luna
        // Columna de luz cósmica cian-oro detrás del héroe
        px(ctx, 152, 20, 56, H - 68, 'rgba(56, 189, 248, 0.14)')
        px(ctx, 166, 20, 28, H - 68, 'rgba(255, 209, 102, 0.16)')

        // Héroe astronauta al centro
        drawAstronautMascot(ctx, heroImgs[0], heroImgs[1], 180, 108, 48, stepFrame, playerColor)

        // Órbita de los 12 iconos reales de AWS girando en elipse 3D
        const rx = 132
        const ry = 42
        const baseAngle = now * 0.0007
        const ordered = awsIcons.map((img, i) => {
          const a = baseAngle + (i / awsIcons.length) * Math.PI * 2
          return {
            img,
            ix: 180 + Math.cos(a) * rx,
            iy: 92 + Math.sin(a) * ry,
            depth: Math.sin(a),
          }
        })
        ordered.sort((a, b) => a.depth - b.depth)
        for (const node of ordered) {
          const box = node.depth > 0 ? 22 : 18
          px(ctx, node.ix - box / 2 - 2, node.iy - box / 2 - 2, box + 4, box + 4, '#1b162d')
          px(ctx, node.ix - box / 2 - 1, node.iy - box / 2 - 1, box + 2, box + 2, '#ffd166')
          if (node.img.complete && node.img.naturalWidth > 0) {
            ctx.drawImage(node.img, Math.round(node.ix - box / 2), Math.round(node.iy - box / 2), box, box)
          }
        }
      } else {
        // ACTO III: Consagración "GUARDIÁN DE AWS" con los 4 astronautas + fuegos artificiales
        const bursts = [
          [76, 48, '#ffd166'],
          [282, 44, '#38e59d'],
          [180, 34, '#38bdf8'],
        ] as const
        bursts.forEach(([bx, by, col], idx) => {
          const phase = (stepFrame + idx * 2) % 4
          const dist = 6 + phase * 5
          px(ctx, bx - dist, by, 3, 3, col)
          px(ctx, bx + dist, by, 3, 3, col)
          px(ctx, bx, by - dist, 3, 3, col)
          px(ctx, bx, by + dist, 3, 3, '#f7f0e1')
        })

        const squadOrder = [heroSkin, ...VALID_SKINS.filter((s) => s !== heroSkin)]
        const positions = [
          { x: 180, y: 112, size: 48, accent: playerColor || '#ffd166' },
          { x: 108, y: 118, size: 38, accent: '#38bdf8' },
          { x: 252, y: 118, size: 38, accent: '#38e59d' },
          { x: 52, y: 122, size: 34, accent: '#ff6b2b' },
        ]
        squadOrder.forEach((sk, idx) => {
          const imgs = spriteMap.get(sk)!
          const pos = positions[idx]!
          drawAstronautMascot(ctx, imgs[0], imgs[1], pos.x, pos.y, pos.size, stepFrame + idx, pos.accent)
        })

        // Medallón y estandarte ceremonial GUARDIÁN DE AWS
        px(ctx, 88, 32, 184, 34, '#090612')
        px(ctx, 90, 34, 180, 30, '#241e3b')
        px(ctx, 90, 34, 180, 3, '#ffd166')
        px(ctx, 90, 61, 180, 3, '#38e59d')
        drawText(ctx, 'GUARDIAN DE AWS', 180, 39, '#ffd166', 11, 'center')
        drawText(
          ctx,
          `${(playerNickname || 'PILOTO').toUpperCase().slice(0, 12)} · ${totalStars}/30 ★ · ${totalScore} PTS`,
          180,
          52,
          '#38e59d',
          7,
          'center',
        )
      }

      // Cinta superior cinematográfica
      px(ctx, 0, 0, W, 17, '#090612')
      px(ctx, 0, 17, W, 1, '#ffd166')
      const actTag = safeAct === 0 ? 'FINAL I' : safeAct === 1 ? 'FINAL II' : 'FINAL III'
      const actTitle =
        safeAct === 0
          ? 'CONQUISTA DE LA LUNA'
          : safeAct === 1
            ? 'MAESTRIA TOTAL EN AWS'
            : 'ORDEN DE LOS GUARDIANES'
      px(ctx, 4, 3, 52, 11, '#ffd166')
      drawText(ctx, actTag, 9, 5, '#090612', 7)
      drawText(ctx, actTitle, 64, 5, '#f7f0e1', 7)

      // Cortinilla rápida al cambiar acto
      if (elapsed < 260) {
        const remaining = Math.max(0, 1 - elapsed / 260)
        const coverW = Math.ceil(W * remaining)
        for (let row = 0; row < Math.ceil(H / 12); row++) {
          px(ctx, row % 2 === 0 ? 0 : W - coverW, row * 12, coverW, 12, '#090612')
        }
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [playerColor, playerNickname, playerSkin, safeAct, totalScore, totalStars])

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={184}
      className="pixelated"
      style={{
        width: '100%',
        maxHeight: 290,
        aspectRatio: '360 / 184',
        display: 'block',
        background: '#080514',
        border: '3px solid #ffd166',
        boxShadow: 'inset 0 0 0 2px #090612, 0 5px 0 #090612',
        borderRadius: 6,
      }}
    />
  )
}
