import React, { useEffect, useRef } from 'react'
import type { LevelPublic } from '../../shared/level-spec'

interface MissionCutsceneCanvasProps {
  level: LevelPublic
  playerNickname: string
  playerSkin: string
  playerColor: string
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

interface EnemyMeta {
  label: string
  hpLabel: string
  accent: string
  secondary: string
  kind:
    | 'servers'
    | 'bot-oracle'
    | 'traffic-wave'
    | 'vault-beast'
    | 'ddos-swarm'
    | 'time-bomb'
    | 'hallucination'
    | 'prod-crater'
    | 'storm-core'
    | 'lunar-boss'
    | 'ai-glitch'
}

function resolveEnemyMeta(levelId: string): EnemyMeta {
  switch (levelId) {
    case 'level-01':
      return { label: 'EC2 DESBORDADO', hpLabel: '$$$ CRÍTICO', accent: '#ff6b2b', secondary: '#ffd166', kind: 'servers' }
    case 'level-02':
      return { label: 'ORÁCULO CIEGO', hpLabel: 'SIN CONTEXTO', accent: '#38bdf8', secondary: '#a855f7', kind: 'bot-oracle' }
    case 'level-03':
      return { label: 'PICO VIRAL x100', hpLabel: 'CPU 999%', accent: '#ff3b6b', secondary: '#38e59d', kind: 'traffic-wave' }
    case 'level-04':
      return { label: 'MONOLITO 50TB', hpLabel: 'DISCO LLENO', accent: '#38e59d', secondary: '#60a5fa', kind: 'vault-beast' }
    case 'level-05':
      return { label: 'ENJAMBRE BOT', hpLabel: 'DDoS ACTIVO', accent: '#ff3b6b', secondary: '#f472b6', kind: 'ddos-swarm' }
    case 'level-06':
      return { label: 'RELOJ 48H MVP', hpLabel: 'CUENTA REGRES.', accent: '#ffd166', secondary: '#ff6b2b', kind: 'time-bomb' }
    case 'level-07':
      return { label: 'ALUCINACIÓN IA', hpLabel: 'SIN RAG', accent: '#d946ef', secondary: '#2dd4bf', kind: 'hallucination' }
    case 'level-08':
      return { label: 'CRÁTER STAGING', hpLabel: 'SIN TELEMETRÍA', accent: '#ff6b2b', secondary: '#f7f0e1', kind: 'prod-crater' }
    case 'level-09':
      return { label: 'TORMENTA EVENTOS', hpLabel: 'JEFE SECTOR 09', accent: '#a855f7', secondary: '#ffd166', kind: 'storm-core' }
    case 'level-10':
      return { label: 'OVERDEPLOYED BOSS', hpLabel: 'JEFE FINAL', accent: '#ff3b6b', secondary: '#ffd166', kind: 'lunar-boss' }
    default:
      return { label: 'RETO PROCEDURAL', hpLabel: 'SIMULACIÓN IA', accent: '#2dd4bf', secondary: '#ffd166', kind: 'ai-glitch' }
  }
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawGbcPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  hpRatio: number,
  barColor: string,
  pointerLeft: boolean,
): void {
  px(ctx, x + 2, y + 2, w, h, '#090612')
  px(ctx, x, y, w, h, '#f7f0e1')
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#1b162d')

  ctx.fillStyle = '#f7f0e1'
  ctx.font = 'bold 8px monospace'
  ctx.textBaseline = 'top'
  ctx.fillText(title.slice(0, 16), x + 6, y + 5)

  ctx.fillStyle = '#ffd166'
  ctx.font = 'bold 7px monospace'
  ctx.fillText(sub.slice(0, 16), x + 6, y + 15)

  // HP label + bar
  const barX = x + 24
  const barY = y + h - 10
  const barW = w - 32
  ctx.fillStyle = '#ffd166'
  ctx.font = 'bold 6px monospace'
  ctx.fillText('HP', x + 7, barY - 1)
  px(ctx, barX - 1, barY - 1, barW + 2, 6, '#090612')
  px(ctx, barX, barY, barW, 4, '#2f274a')
  px(ctx, barX, barY, Math.max(4, Math.floor(barW * hpRatio)), 4, barColor)

  // Decorative GBC bracket tail
  if (pointerLeft) {
    px(ctx, x - 4, y + h - 5, 5, 3, '#f7f0e1')
  } else {
    px(ctx, x + w - 1, y + h - 5, 5, 3, '#f7f0e1')
  }
}

function drawPixelEnemy(ctx: CanvasRenderingContext2D, meta: EnemyMeta, cx: number, cy: number, frame: number): void {
  const bob = frame % 2 === 0 ? 0 : -2
  const alt = frame % 4 < 2
  const x = cx
  const y = cy + bob

  switch (meta.kind) {
    case 'servers': {
      // Twin overflowing server towers + blinking red alarm LEDs + dollar sparks
      for (const offset of [-18, 4]) {
        px(ctx, x + offset, y - 24, 15, 32, '#1f2937')
        px(ctx, x + offset + 1, y - 23, 13, 30, '#334155')
        for (let r = 0; r < 5; r++) {
          px(ctx, x + offset + 3, y - 20 + r * 5, 9, 3, '#090612')
          const led = (r + frame) % 2 === 0 ? '#ff3b6b' : '#ffd166'
          px(ctx, x + offset + 9, y - 19 + r * 5, 2, 1, led)
        }
      }
      // Smoke / sparks
      px(ctx, x - 10, y - 30 - (frame % 3) * 2, 4, 4, '#ff6b2b')
      px(ctx, x + 12, y - 32 - ((frame + 1) % 3) * 2, 4, 4, '#ffd166')
      ctx.fillStyle = '#38e59d'
      ctx.font = 'bold 9px monospace'
      ctx.fillText('$', x - 28, y - 16 - (frame % 2) * 3)
      ctx.fillText('$', x + 22, y - 22 + (frame % 2) * 3)
      break
    }

    case 'bot-oracle': {
      // Blindfolded 8-bit AI visor with severed cables
      px(ctx, x - 16, y - 22, 32, 26, '#241e3b')
      px(ctx, x - 14, y - 20, 28, 22, '#38bdf8')
      px(ctx, x - 12, y - 16, 24, 9, '#090612')
      // Glitch eye scan
      px(ctx, x - 9 + (frame % 3) * 6, y - 13, 6, 3, frame % 2 === 0 ? '#ff3b6b' : '#a855f7')
      // Mouth / antenna
      px(ctx, x - 2, y - 29, 4, 7, '#ffd166')
      px(ctx, x - 4, y - 31, 8, 3, frame % 2 === 0 ? '#ff3b6b' : '#f7f0e1')
      px(ctx, x - 24, y - 10 + (alt ? 2 : -1), 8, 3, '#a855f7')
      px(ctx, x + 16, y - 8 + (alt ? -1 : 2), 8, 3, '#a855f7')
      break
    }

    case 'traffic-wave': {
      // Tsunami traffic wave crest + sweating CPU core
      px(ctx, x - 24, y - 6, 48, 12, '#0284c7')
      px(ctx, x - 20, y - 14, 38, 10, '#38bdf8')
      px(ctx, x - 14, y - 22, 24, 10, '#7dd3fc')
      px(ctx, x - 16 + (frame % 2) * 3, y - 24, 10, 4, '#f7f0e1')
      // Overheating core inside wave
      px(ctx, x - 7, y - 10, 14, 14, '#ff3b6b')
      px(ctx, x - 5, y - 8, 10, 10, '#ffd166')
      px(ctx, x - 3, y - 5, 2, 3, '#090612')
      px(ctx, x + 1, y - 5, 2, 3, '#090612')
      break
    }

    case 'vault-beast': {
      // Bulging storage vault monster cracking open
      px(ctx, x - 18, y - 22, 36, 28, '#065f46')
      px(ctx, x - 16, y - 20, 32, 24, '#38e59d')
      px(ctx, x - 14, y - 18, 28, 20, '#1b162d')
      // Glowing eyes & crack
      px(ctx, x - 9, y - 12, 5, 4, '#ffd166')
      px(ctx, x + 4, y - 12, 5, 4, '#ffd166')
      px(ctx, x - 10, y - 3, 20, 4, alt ? '#ff6b2b' : '#60a5fa')
      px(ctx, x - 2, y - 26, 4, 4, '#60a5fa')
      break
    }

    case 'ddos-swarm': {
      // Central shield under attack by 3 spiky pixel drones
      px(ctx, x - 10, y - 18, 20, 22, '#4c3f75')
      px(ctx, x - 7, y - 15, 14, 16, '#60a5fa')
      const angles = [0, 2, 4]
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i]! + frame * 0.65
        const dx = Math.cos(a) * 22
        const dy = Math.sin(a) * 10 - 10
        px(ctx, x + dx - 4, y + dy - 4, 8, 6, '#ff3b6b')
        px(ctx, x + dx - 2, y + dy - 2, 4, 2, '#ffd166')
      }
      break
    }

    case 'time-bomb': {
      // Ticking retro MVP bomb with burning fuse
      px(ctx, x - 14, y - 18, 28, 24, '#090612')
      px(ctx, x - 12, y - 16, 24, 20, '#334155')
      px(ctx, x - 5, y - 22, 10, 5, '#475569')
      px(ctx, x, y - 29, 3, 7, '#ffd166')
      px(ctx, x - 2 + (frame % 2) * 3, y - 32, 6, 5, frame % 2 === 0 ? '#ff3b6b' : '#ff6b2b')
      ctx.fillStyle = frame % 2 === 0 ? '#ffd166' : '#ff3b6b'
      ctx.font = 'bold 8px monospace'
      ctx.fillText('48H', x - 8, y - 10)
      break
    }

    case 'hallucination': {
      // Mystic pixel prism/brain floating with ? orbs
      px(ctx, x - 14, y - 22, 28, 22, '#7e22ce')
      px(ctx, x - 11, y - 19, 22, 16, '#d946ef')
      px(ctx, x - 7, y - 15, 14, 8, '#090612')
      px(ctx, x - 4 + (frame % 2) * 2, y - 13, 6, 4, '#2dd4bf')
      ctx.fillStyle = '#ffd166'
      ctx.font = 'bold 9px monospace'
      ctx.fillText('?', x - 24, y - 22 + (alt ? -2 : 2))
      ctx.fillText('!', x + 18, y - 18 + (alt ? 2 : -2))
      break
    }

    case 'prod-crater': {
      // Smoking volcano/container with red X
      px(ctx, x - 20, y - 8, 40, 14, '#475569')
      px(ctx, x - 16, y - 18, 32, 12, '#334155')
      px(ctx, x - 12, y - 21, 24, 4, '#ff6b2b')
      px(ctx, x - 6, y - 28 - (frame % 2) * 3, 12, 6, '#b8aacf')
      px(ctx, x - 4, y - 12, 8, 8, '#ff3b6b')
      break
    }

    case 'storm-core': {
      // Snow Bros/Pokémon thunder cloud boss
      px(ctx, x - 22, y - 20, 44, 14, '#4c3f75')
      px(ctx, x - 16, y - 28, 32, 12, '#7c3aed')
      px(ctx, x - 8, y - 17, 5, 4, '#ffd166')
      px(ctx, x + 3, y - 17, 5, 4, '#ffd166')
      if (frame % 2 === 0) {
        px(ctx, x - 4, y - 6, 5, 7, '#ffd166')
        px(ctx, x - 1, y + 1, 5, 7, '#ffd166')
      }
      break
    }

    case 'lunar-boss': {
      // Final orbital dreadnought with golden crown + glowing thruster core
      px(ctx, x - 24, y - 18, 48, 20, '#090612')
      px(ctx, x - 22, y - 16, 44, 16, '#9f1239')
      px(ctx, x - 14, y - 25, 28, 10, '#ffd166')
      px(ctx, x - 8, y - 12, 16, 8, frame % 2 === 0 ? '#38e59d' : '#ff3b6b')
      px(ctx, x - 28, y - 10, 6, 10, '#ff6b2b')
      px(ctx, x + 22, y - 10, 6, 10, '#ff6b2b')
      break
    }

    default: {
      // Procedural AI holographic boss
      px(ctx, x - 16, y - 22, 32, 24, '#0f766e')
      px(ctx, x - 13, y - 19, 26, 18, '#2dd4bf')
      px(ctx, x - 8, y - 14, 5, 4, '#090612')
      px(ctx, x + 3, y - 14, 5, 4, '#090612')
      px(ctx, x - 6, y - 6, 12, 3, frame % 2 === 0 ? '#ffd166' : '#090612')
      break
    }
  }
}

export function MissionCutsceneCanvas({
  level,
  playerNickname,
  playerSkin,
  playerColor,
}: MissionCutsceneCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const safeSkin = VALID_SKINS.has(playerSkin) ? playerSkin : 'cody'
    const frame0 = new Image()
    const frame1 = new Image()
    frame0.src = `/sprites/${safeSkin}-0.png`
    frame1.src = `/sprites/${safeSkin}-1.png`

    const enemy = resolveEnemyMeta(level.id)
    const startTime = performance.now()
    let rafId = 0

    const render = (now: number) => {
      const elapsed = now - startTime
      const stepFrame = Math.floor(elapsed / 160)

      ctx.imageSmoothingEnabled = false
      const W = 320
      const H = 152

      // Retro orbital night sky backdrop
      px(ctx, 0, 0, W, H, '#120e1e')
      px(ctx, 0, H - 36, W, 36, '#1b162d')
      px(ctx, 0, H - 38, W, 2, '#4c3f75')

      // Brick-tile Snow Bros floor strip along bottom edge
      for (let tx = 0; tx < W; tx += 16) {
        px(ctx, tx, H - 10, 14, 8, '#241e3b')
        px(ctx, tx, H - 10, 14, 2, '#4c3f75')
      }

      // Twinkling pixel starfield
      for (let s = 0; s < 18; s++) {
        const sx = (s * 47 + 19) % W
        const sy = (s * 29 + 11) % (H - 48)
        const bright = (s + stepFrame) % 5 === 0
        px(ctx, sx, sy, bright ? 2 : 1, bright ? 2 : 1, bright ? '#ffd166' : '#4c3f75')
      }

      // Pokémon-style battle platforms (top-right for enemy, bottom-left for player)
      px(ctx, 198, 72, 92, 16, '#241e3b')
      px(ctx, 204, 70, 80, 12, '#342c54')
      px(ctx, 212, 73, 64, 6, enemy.accent)

      px(ctx, 24, 122, 96, 16, '#241e3b')
      px(ctx, 30, 120, 84, 12, '#342c54')
      px(ctx, 38, 123, 68, 6, playerColor || '#38e59d')

      // Draw animated Enemy Boss on top-right pad
      const enemyEnterOffset = Math.max(0, Math.round((1 - Math.min(1, elapsed / 480)) * 90))
      drawPixelEnemy(ctx, enemy, 244 + enemyEnterOffset, 68, stepFrame)

      // Draw Hero 8-bit sprite on bottom-left pad (using real sprite png)
      const heroEnterOffset = Math.max(0, Math.round((1 - Math.min(1, elapsed / 480)) * -90))
      const heroBob = stepFrame % 2 === 0 ? 0 : -2
      const activeSprite = stepFrame % 2 === 0 ? frame0 : frame1
      if (activeSprite.complete && activeSprite.naturalWidth > 0) {
        ctx.drawImage(activeSprite, 52 + heroEnterOffset, 72 + heroBob, 48, 48)
      } else {
        px(ctx, 64 + heroEnterOffset, 82 + heroBob, 24, 34, playerColor || '#38e59d')
      }

      // Floating Snow Bros spark / snow particles
      for (let p = 0; p < 6; p++) {
        const pxPos = ((p * 61 + stepFrame * 5) % (W - 20)) + 10
        const pyPos = 18 + ((p * 23 + stepFrame * 2) % 90)
        px(ctx, pxPos, pyPos, 2, 2, p % 2 === 0 ? enemy.secondary : '#f7f0e1')
      }

      // GBC Status Plates: Top-Left (Enemy), Bottom-Right (Player)
      const hpPulse = Math.max(0.25, 0.85 - Math.abs(Math.sin(elapsed * 0.002)) * 0.25)
      drawGbcPlate(
        ctx,
        10,
        10,
        142,
        38,
        enemy.label,
        `${enemy.hpLabel}`,
        hpPulse,
        enemy.accent,
        false,
      )

      const sectorText = level.order > 0 ? `SECTOR ${String(level.order).padStart(2, '0')}` : 'RETO IA'
      drawGbcPlate(
        ctx,
        168,
        96,
        142,
        38,
        playerNickname.toUpperCase() || 'PILOTO',
        `NV.${Math.max(1, level.order)} · ${sectorText}`,
        1,
        '#38e59d',
        true,
      )

      // 350ms Pokémon GBC battle-wipe horizontal blinds intro
      if (elapsed < 360) {
        const progress = elapsed / 360
        const barH = 12
        for (let row = 0; row < Math.ceil(H / barH); row++) {
          const remaining = Math.max(0, 1 - progress)
          const coverW = Math.ceil(W * remaining)
          if (row % 2 === 0) {
            px(ctx, 0, row * barH, coverW, barH, '#090612')
          } else {
            px(ctx, W - coverW, row * barH, coverW, barH, '#090612')
          }
        }
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [level.id, level.order, playerColor, playerNickname, playerSkin])

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={152}
      className="pixelated"
      style={{
        width: '100%',
        maxHeight: 248,
        aspectRatio: '320 / 152',
        display: 'block',
        background: '#120e1e',
        border: '3px solid #f7f0e1',
        boxShadow: 'inset 0 0 0 2px #090612, 0 4px 0 #090612',
        borderRadius: 4,
      }}
    />
  )
}
