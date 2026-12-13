import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import { gameAudio } from '../game/audio'
import { PixelIcon, type PixelIconName } from './PixelIcons'
import type { LevelProgressData, PlayerProfileData } from './types'

interface StartScreenProps {
  profile: PlayerProfileData
  levels: readonly LevelPublic[]
  progress: Record<string, LevelProgressData>
  onContinue: () => void
  onNewGame: () => void
  onCreateRoom: () => void
  onJoinTeam: () => void
  onOpenLeaderboard: () => void
  onEditCharacter: () => void
  onSignOut: () => void
}

const MASCOT_IDS = ['cody', 'kiro', 'gopher', 'ferris'] as const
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

interface MenuItem {
  id: 'continue' | 'new' | 'create-room' | 'join-room' | 'leaderboard' | 'logout'
  label: string
  sublabel: string
  icon: PixelIconName
  accent: string
  action: () => void
}

export function StartScreen({
  profile,
  levels,
  progress,
  onContinue,
  onNewGame,
  onCreateRoom,
  onJoinTeam,
  onOpenLeaderboard,
  onEditCharacter,
  onSignOut,
}: StartScreenProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [audioOn, setAudioOn] = useState(gameAudio.isTitleAmbienceEnabled())

  const totalScore = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestScore ?? 0), 0)
  const totalStars = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestStars ?? 0), 0)
  const maxStars = levels.length * 3
  const completedCount = levels.filter((lvl) => (progress[lvl.id]?.bestStars ?? 0) >= 1).length

  const menuItems = useMemo<MenuItem[]>(
    () => [
      {
        id: 'continue',
        label: 'CONTINUAR PARTIDA',
        sublabel:
          completedCount > 0
            ? `Mapa estelar · ${completedCount}/${levels.length} sectores completados`
            : 'Ir al mapa de misiones',
        icon: 'play',
        accent: 'var(--mint)',
        action: onContinue,
      },
      {
        id: 'new',
        label: 'PARTIDA NUEVA',
        sublabel: 'Despegar desde el Sector 01',
        icon: 'rocket',
        accent: 'var(--amber)',
        action: onNewGame,
      },
      {
        id: 'create-room',
        label: 'CREAR SALA CO-OP',
        sublabel: 'Aprender en equipo · hasta 4 pilotos',
        icon: 'squad',
        accent: 'var(--gold)',
        action: onCreateRoom,
      },
      {
        id: 'join-room',
        label: 'UNIRME A UN EQUIPO',
        sublabel: 'Ingresar código de sala de 5 letras',
        icon: 'key',
        accent: '#60a5fa',
        action: onJoinTeam,
      },
      {
        id: 'leaderboard',
        label: 'LEADERBOARD',
        sublabel: 'Ranking orbital Top 20',
        icon: 'trophy',
        accent: '#e879f9',
        action: onOpenLeaderboard,
      },
      {
        id: 'logout',
        label: 'SALIR',
        sublabel: 'Cerrar sesión del piloto',
        icon: 'logout',
        accent: 'var(--coral)',
        action: onSignOut,
      },
    ],
    [completedCount, levels.length, onContinue, onCreateRoom, onJoinTeam, onNewGame, onOpenLeaderboard, onSignOut],
  )

  // Música tranquila espacial tipo Space Oddity (se desbloquea al primer gesto si el navegador la suspende)
  useEffect(() => {
    gameAudio.startTitleAmbience()
    const unlock = () => {
      gameAudio.startTitleAmbience()
      setAudioOn(gameAudio.isTitleAmbienceEnabled())
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      gameAudio.stopTitleAmbience()
    }
  }, [])

  // Navegación teclado arcade
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return
      }
      if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault()
        gameAudio.playMenuMove()
        setSelectedIdx((i) => (i + 1) % menuItems.length)
      } else if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault()
        gameAudio.playMenuMove()
        setSelectedIdx((i) => (i - 1 + menuItems.length) % menuItems.length)
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        gameAudio.playMenuSelect()
        menuItems[selectedIdx]?.action()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuItems, selectedIdx])

  // Canvas espacial animado con los 4 personajes 8-bit y los iconos reales de AWS flotando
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

    const stars = Array.from({ length: 110 }, (_, idx) => ({
      x: ((idx * 173 + 31) % 1000) / 1000,
      y: ((idx * 257 + 71) % 1000) / 1000,
      layer: (idx % 3) + 1,
      twinkle: idx * 0.7,
      color: idx % 9 === 0 ? '#ffd166' : idx % 7 === 0 ? '#38e59d' : '#f7f0e1',
    }))

    const floatServices = svcImgs.map((entry, idx) => ({
      ...entry,
      cx: idx % 2 === 0 ? 0.06 + ((idx * 37) % 24) / 100 : 0.7 + ((idx * 43) % 24) / 100,
      cy: 0.1 + ((idx * 19) % 80) / 100,
      speedX: (idx % 2 === 0 ? 1 : -1) * (0.012 + (idx % 4) * 0.004),
      ampY: 12 + (idx % 5) * 4,
      phase: idx * 0.9,
      accent: ['#ff6b2b', '#38e59d', '#ffd166', '#38bdf8', '#d946ef'][idx % 5]!,
    }))

    const pilots = [
      { id: 'cody', baseX: 0.13, baseY: 0.24, rx: 48, ry: 22, speed: 0.75, phase: 0.2, glow: '#38e59d' },
      { id: 'kiro', baseX: 0.86, baseY: 0.28, rx: 52, ry: 26, speed: 0.65, phase: 1.9, glow: '#a855f7' },
      { id: 'gopher', baseX: 0.14, baseY: 0.74, rx: 56, ry: 20, speed: 0.85, phase: 3.1, glow: '#38bdf8' },
      { id: 'ferris', baseX: 0.86, baseY: 0.76, rx: 50, ry: 24, speed: 0.7, phase: 4.5, glow: '#ff6b2b' },
    ] as const

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const startMs = performance.now()
    let rafId = 0

    const draw = (now: number) => {
      const t = (now - startMs) / 1000
      const W = canvas.width
      const H = canvas.height

      // Fondo espacial profundo con nebulosa sutil
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#070411')
      bg.addColorStop(0.55, '#120e1e')
      bg.addColorStop(1, '#090615')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const nebLeft = ctx.createRadialGradient(W * 0.18, H * 0.35, 10, W * 0.18, H * 0.35, Math.max(W, H) * 0.32)
      nebLeft.addColorStop(0, 'rgba(76, 63, 117, 0.28)')
      nebLeft.addColorStop(1, 'rgba(18, 14, 30, 0)')
      ctx.fillStyle = nebLeft
      ctx.fillRect(0, 0, W, H)

      const nebRight = ctx.createRadialGradient(W * 0.84, H * 0.68, 10, W * 0.84, H * 0.68, Math.max(W, H) * 0.3)
      nebRight.addColorStop(0, 'rgba(255, 107, 43, 0.14)')
      nebRight.addColorStop(1, 'rgba(18, 14, 30, 0)')
      ctx.fillStyle = nebRight
      ctx.fillRect(0, 0, W, H)

      // Campo estelar 3 capas
      ctx.imageSmoothingEnabled = false
      for (const s of stars) {
        const sx = ((s.x * W - t * s.layer * 14) % W + W) % W
        const sy = s.y * H
        const alpha = 0.45 + Math.sin(t * 2.2 + s.twinkle) * 0.35
        ctx.globalAlpha = Math.max(0.15, alpha)
        ctx.fillStyle = s.color
        const sz = s.layer === 3 ? 3 : s.layer === 2 ? 2 : 1
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz)
      }
      ctx.globalAlpha = 1

      // Luna pixel-art arriba a la derecha
      const moonX = W * 0.86
      const moonY = H * 0.14
      ctx.fillStyle = 'rgba(255, 209, 102, 0.14)'
      ctx.beginPath()
      ctx.arc(moonX, moonY, 54, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffd166'
      ctx.beginPath()
      ctx.arc(moonX, moonY, 34, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#d99b26'
      ctx.fillRect(Math.round(moonX - 14), Math.round(moonY - 12), 10, 8)
      ctx.fillRect(Math.round(moonX + 6), Math.round(moonY + 4), 12, 10)
      ctx.fillRect(Math.round(moonX - 6), Math.round(moonY + 14), 8, 6)

      // Planeta retro con anillo abajo a la izquierda
      const planetX = W * 0.12
      const planetY = H * 0.88
      ctx.fillStyle = '#2dd4bf'
      ctx.beginPath()
      ctx.arc(planetX, planetY, 26, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffd166'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(planetX, planetY, 44, 10, -0.22, 0, Math.PI * 2)
      ctx.stroke()

      // Servicios AWS flotando en cápsulas espaciales
      for (const svc of floatServices) {
        const px = ((svc.cx * W + t * svc.speedX * 140) % (W + 80) + (W + 80)) % (W + 80) - 40
        const py = svc.cy * H + Math.sin(t * 1.1 + svc.phase) * svc.ampY

        ctx.save()
        ctx.globalAlpha = 0.82
        ctx.fillStyle = '#1b162d'
        ctx.strokeStyle = svc.accent
        ctx.lineWidth = 2
        ctx.fillRect(Math.round(px - 22), Math.round(py - 22), 44, 44)
        ctx.strokeRect(Math.round(px - 22), Math.round(py - 22), 44, 44)

        ctx.fillStyle = '#f7f0e1'
        ctx.fillRect(Math.round(px - 16), Math.round(py - 16), 32, 32)
        if (svc.img.complete && svc.img.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(svc.img, Math.round(px - 13), Math.round(py - 13), 26, 26)
        }
        ctx.restore()
      }

      // Los 4 personajes 8-bit volando en gravedad cero con propulsor
      const frameIdx = Math.floor(t * 5) % 2
      for (const p of pilots) {
        const x = p.baseX * W + Math.cos(t * p.speed + p.phase) * p.rx
        const y = p.baseY * H + Math.sin(t * p.speed * 1.3 + p.phase) * p.ry
        const facingLeft = Math.sin(t * p.speed + p.phase) > 0

        // Estela pixelada del propulsor
        for (let d = 1; d <= 4; d++) {
          ctx.fillStyle = d % 2 === 0 ? p.glow : '#ffd166'
          ctx.globalAlpha = 0.55 - d * 0.1
          ctx.fillRect(Math.round(x + (facingLeft ? d * 12 : -d * 12)), Math.round(y + 10 + d * 2), 6, 4)
        }
        ctx.globalAlpha = 1

        // Halo orbital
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

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  const avatarSkin = MASCOT_IDS.includes(profile.skin as (typeof MASCOT_IDS)[number]) ? profile.skin : 'cody'

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflow: 'hidden', display: 'grid', placeItems: 'center', padding: 20 }}>
      <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, zIndex: 0 }} />

      {/* Botón superior derecho de audio espacial */}
      <button
        type="button"
        className="retro-btn"
        style={{
          position: 'fixed',
          top: 16,
          right: 18,
          zIndex: 10,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          borderColor: audioOn ? 'var(--mint)' : 'var(--border-plum)',
        }}
        onClick={() => setAudioOn(gameAudio.toggleTitleAmbience())}
      >
        <PixelIcon name={audioOn ? 'music' : 'mute'} size={16} />
        <span>{audioOn ? 'Audio Espacial ON' : 'Audio Espacial OFF'}</span>
      </button>

      {/* Panel central arcade */}
      <div
        className="retro-modal"
        style={{
          position: 'relative',
          zIndex: 5,
          width: 'min(540px, 94vw)',
          padding: 0,
          background: 'rgba(18, 14, 30, 0.9)',
          backdropFilter: 'blur(4px)',
          borderColor: 'var(--gold)',
          boxShadow: '0 10px 0 #090612, 0 0 50px rgba(255, 209, 102, 0.16)',
        }}
      >
        <div className="hazard-bar" />
        <div style={{ padding: '22px 24px 22px', display: 'grid', gap: 16 }}>
          {/* Título */}
          <div style={{ textAlign: 'center' }}>
            <div
              className="arcade-font"
              style={{ fontSize: 10, color: 'var(--mint)', letterSpacing: 1.5, marginBottom: 8 }}
            >
              ESTACIÓN ORBITAL AWS · MODO ARCADE
            </div>
            <h1
              className="arcade-font"
              style={{
                margin: 0,
                fontSize: 'clamp(22px, 4vw, 30px)',
                color: 'var(--amber)',
                textShadow: '0 4px 0 #090612, 0 0 18px rgba(255, 107, 43, 0.45)',
              }}
            >
              OVERDEPLOYED
            </h1>
            <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
              El aprendizaje en conjunto siempre es mejor · Arma arquitecturas AWS rumbo a la Luna
            </p>
          </div>

          {/* Ficha del piloto conectado */}
          <div
            style={{
              background: 'var(--bg-void)',
              border: `2px solid ${profile.color}`,
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={`/sprites/${avatarSkin}-0.png`} alt={avatarSkin} width={34} height={34} className="pixelated" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-cream)' }}>{profile.nickname}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--mint)' }}>
                    <PixelIcon name="trophy" size={14} /> <strong>{totalScore}</strong> pts
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--gold)' }}>
                    <PixelIcon name="star" size={14} /> <strong>{totalStars}/{maxStars}</strong>
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="retro-btn"
              style={{ padding: '6px 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                gameAudio.playMenuSelect()
                onEditCharacter()
              }}
            >
              <PixelIcon name="pilot" size={14} />
              <span>Personaje</span>
            </button>
          </div>

          {/* Menú arcade */}
          <div style={{ display: 'grid', gap: 8 }}>
            {menuItems.map((item, idx) => {
              const active = idx === selectedIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => {
                    if (selectedIdx !== idx) {
                      gameAudio.playMenuMove()
                      setSelectedIdx(idx)
                    }
                  }}
                  onClick={() => {
                    gameAudio.playMenuSelect()
                    item.action()
                  }}
                  style={{
                    background: active ? 'rgba(255, 209, 102, 0.14)' : 'var(--bg-deck)',
                    border: `2px solid ${active ? item.accent : 'var(--border-plum)'}`,
                    borderRadius: 8,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: active ? '0 3px 0 #090612' : 'none',
                    transform: active ? 'translateX(3px)' : 'none',
                    transition: 'transform 0.08s ease, border-color 0.08s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="arcade-font" style={{ width: 12, fontSize: 11, color: item.accent }}>
                      {active ? '▶' : ''}
                    </span>
                    <PixelIcon name={item.icon} size={18} color={item.accent} />
                    <div>
                      <div className="arcade-font" style={{ fontSize: 11, color: item.accent }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>{item.sublabel}</div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--ink-muted)' }}>
            Usa <strong>W / S</strong> o Flechas + <strong>[Enter]</strong> o haz clic en una opción
          </div>
        </div>
      </div>
    </div>
  )
}
