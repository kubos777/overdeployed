import React, { useEffect, useState } from 'react'
import { MAX_DEPLOY_ATTEMPTS, timeLimitFor } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import { gameEvents } from '../game/events'

interface HudProps {
  levelTitle: string
  levelOrder: number
  parTimeSec: number
  failedDeploys: number
  hintsCount: number
  isFullscreen: boolean
  onToggleFullscreen: () => void
  onOpenGrimorio: () => void
  onExitToMap: () => void
}

export function Hud({
  levelTitle,
  levelOrder,
  parTimeSec,
  failedDeploys,
  hintsCount,
  isFullscreen,
  onToggleFullscreen,
  onOpenGrimorio,
  onExitToMap,
}: HudProps): React.ReactElement {
  const initialLimit = timeLimitFor(parTimeSec)
  const [remaining, setRemaining] = useState(initialLimit)
  const [filled, setFilled] = useState(0)
  const [total, setTotal] = useState(0)
  const [prompt, setPrompt] = useState('WASD/Flechas para moverte · Agarra un cartucho [E] y toca orbes dorados para ver su pista')
  const [musicOn, setMusicOn] = useState(gameAudio.isMusicEnabled())

  useEffect(() => {
    setRemaining(timeLimitFor(parTimeSec))
    const onTick = ({ remaining: r }: { elapsed: number; remaining: number; limit: number }) => setRemaining(r)
    const onSlots = ({ filled: f, total: t }: { filled: number; total: number }) => {
      setFilled(f)
      setTotal(t)
    }
    const onPrompt = ({ text }: { text: string }) => setPrompt(text)

    gameEvents.on('LEVEL_TIMER_TICK', onTick)
    gameEvents.on('SLOTS_UPDATED', onSlots)
    gameEvents.on('ACTION_PROMPT', onPrompt)
    return () => {
      gameEvents.off('LEVEL_TIMER_TICK', onTick)
      gameEvents.off('SLOTS_UPDATED', onSlots)
      gameEvents.off('ACTION_PROMPT', onPrompt)
    }
  }, [levelTitle, levelOrder, parTimeSec])

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return
      }
      if (ev.key === 'g' || ev.key === 'G') {
        ev.preventDefault()
        onOpenGrimorio()
      } else if (ev.key === 'm' || ev.key === 'M') {
        ev.preventDefault()
        setMusicOn(gameAudio.toggleMusic())
      } else if (ev.key === 'f' || ev.key === 'F') {
        ev.preventDefault()
        onToggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onOpenGrimorio, onToggleFullscreen])

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')
  const attemptsLeft = Math.max(0, MAX_DEPLOY_ATTEMPTS - failedDeploys)
  const timerClass = remaining <= 15 ? 'timer-critical' : ''
  const timerColor = remaining <= 15 ? 'var(--coral)' : remaining <= 45 ? 'var(--gold)' : 'var(--mint)'

  return (
    <>
      {/* Bisel superior de cabina arcade */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 12,
          right: 12,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          padding: '6px 14px',
          background: 'rgba(27, 22, 45, 0.94)',
          border: '3px solid var(--border-plum)',
          borderRadius: 8,
          boxShadow: '0 4px 0 #090612',
          color: 'var(--ink-cream)',
          fontSize: 12,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="arcade-font"
            style={{
              fontSize: 10,
              color: 'var(--bg-void)',
              background: 'var(--gold)',
              padding: '4px 7px',
              borderRadius: 4,
            }}
          >
            {levelOrder === 99 ? 'IA' : `S${String(levelOrder).padStart(2, '0')}`}
          </span>
          <span style={{ fontWeight: 700, color: 'var(--ink-cream)' }}>{levelTitle}</span>
        </div>

        {/* Reloj digital en caja */}
        <span
          className={timerClass}
          style={{
            fontWeight: 700,
            color: timerColor,
            background: 'var(--bg-void)',
            border: `2px solid ${remaining <= 15 ? 'var(--coral)' : 'var(--border-plum)'}`,
            padding: '3px 9px',
            borderRadius: 5,
          }}
        >
          ⏱ {mm}:{ss}
        </span>

        {/* Cohetes de intentos */}
        <span title="Cohetes restantes">
          {Array.from({ length: MAX_DEPLOY_ATTEMPTS }, (_, i) => (
            <span key={i} style={{ opacity: i < attemptsLeft ? 1 : 0.2, marginRight: 3 }}>
              🚀
            </span>
          ))}
        </span>

        {/* Barra LED de nodos */}
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>NODOS:</span>
          <strong style={{ color: filled === total && total > 0 ? 'var(--mint)' : 'var(--gold)' }}>
            {filled}/{total}
          </strong>
        </span>

        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <button
            type="button"
            className="retro-btn"
            style={{ padding: '4px 9px', fontSize: 11 }}
            onClick={onOpenGrimorio}
          >
            📖 <span className="retro-kbd">G</span> Pistas ({hintsCount})
          </button>
          <button
            type="button"
            className="retro-btn"
            style={{ padding: '4px 9px', fontSize: 11, borderColor: musicOn ? 'var(--mint)' : 'var(--border-plum)' }}
            onClick={() => setMusicOn(gameAudio.toggleMusic())}
          >
            {musicOn ? '🎵' : '🔇'} <span className="retro-kbd">M</span>
          </button>
          <button
            type="button"
            className="retro-btn"
            style={{
              padding: '4px 9px',
              fontSize: 11,
              borderColor: isFullscreen ? 'var(--gold)' : 'var(--border-plum)',
            }}
            onClick={onToggleFullscreen}
          >
            {isFullscreen ? '🗗' : '⛶'} <span className="retro-kbd">F</span>
          </button>
          <button
            type="button"
            className="retro-btn"
            style={{ padding: '4px 9px', fontSize: 11, borderColor: 'var(--coral)' }}
            onClick={onExitToMap}
          >
            ✖ MAPA
          </button>
        </div>
      </div>

      {/* Cinta teletipo inferior */}
      <div
        style={{
          position: 'absolute',
          bottom: 8,
          left: '50%',
          transform: 'translateX(-50%)',
          maxWidth: '94%',
          padding: '6px 16px',
          background: 'rgba(18, 14, 30, 0.94)',
          border: '3px solid var(--border-plum)',
          borderRadius: 8,
          boxShadow: '0 4px 0 #090612',
          color: 'var(--ink-cream)',
          fontSize: 12,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        {prompt}
      </div>
    </>
  )
}
