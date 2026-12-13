import React, { useEffect, useState } from 'react'
import { COOP_MAX_MEMBERS, type CoopMember } from '../../shared/coop-protocol'
import type { AiGenerationMeta, LevelSoundtrack } from '../../shared/level-spec'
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
  aiMeta?: AiGenerationMeta | null
  soundtrack?: LevelSoundtrack | null
  coop?: {
    roomCode: string
    members: CoopMember[]
  } | null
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
  aiMeta = null,
  soundtrack = null,
  coop = null,
  onToggleFullscreen,
  onOpenGrimorio,
  onExitToMap,
}: HudProps): React.ReactElement {
  const initialLimit = timeLimitFor(parTimeSec)
  const [remaining, setRemaining] = useState(initialLimit)
  const [hurryUp, setHurryUp] = useState(false)
  const [antiActive, setAntiActive] = useState(false)
  const [alertBanner, setAlertBanner] = useState<{ title: string; color: string } | null>(null)
  const [filled, setFilled] = useState(0)
  const [total, setTotal] = useState(0)
  const [prompt, setPrompt] = useState('WASD/Flechas para moverte · Agarra un cartucho [E] y toca orbes dorados para ver su pista')
  const [musicOn, setMusicOn] = useState(gameAudio.isMusicEnabled())
  const [copiedCode, setCopiedCode] = useState(false)

  useEffect(() => {
    setRemaining(timeLimitFor(parTimeSec))
    setHurryUp(false)
    setAntiActive(false)
    setAlertBanner(null)
    let bannerTimeout: number | null = null
    const triggerBanner = (title: string, color: string) => {
      setAlertBanner({ title, color })
      if (bannerTimeout !== null) window.clearTimeout(bannerTimeout)
      bannerTimeout = window.setTimeout(() => setAlertBanner(null), 3_400)
    }

    const onTick = ({
      remaining: r,
      hurryUp: h,
      antiActive: a,
    }: {
      elapsed: number
      remaining: number
      limit: number
      hurryUp?: boolean
      antiActive?: boolean
    }) => {
      setRemaining(r)
      if (typeof h === 'boolean') setHurryUp(h)
      if (typeof a === 'boolean') setAntiActive(a)
    }
    const onHurryUp = () => {
      setHurryUp(true)
      triggerBanner('⚡ ¡HURRY UP! EL TIEMPO SE ACELERA x1.5 ⚡', 'var(--amber)')
    }
    const onAntiSpawn = () => {
      setAntiActive(true)
      triggerBanner('👻 ¡CUIDADO! APARECIÓ TU ANTI-PILOTO — ESQUIVA SUS ESPÍRITUS', '#e879f9')
    }
    const onSlots = ({ filled: f, total: t }: { filled: number; total: number }) => {
      setFilled(f)
      setTotal(t)
    }
    const onPrompt = ({ text }: { text: string }) => setPrompt(text)

    gameEvents.on('LEVEL_TIMER_TICK', onTick)
    gameEvents.on('HURRY_UP_TRIGGERED', onHurryUp)
    gameEvents.on('ANTI_CHARACTER_SPAWNED', onAntiSpawn)
    gameEvents.on('SLOTS_UPDATED', onSlots)
    gameEvents.on('ACTION_PROMPT', onPrompt)
    return () => {
      if (bannerTimeout !== null) window.clearTimeout(bannerTimeout)
      gameEvents.off('LEVEL_TIMER_TICK', onTick)
      gameEvents.off('HURRY_UP_TRIGGERED', onHurryUp)
      gameEvents.off('ANTI_CHARACTER_SPAWNED', onAntiSpawn)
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
  const timerClass = remaining <= 15 || hurryUp ? 'timer-critical' : ''
  const timerColor = remaining <= 15 ? 'var(--coral)' : hurryUp ? 'var(--amber)' : remaining <= 45 ? 'var(--gold)' : 'var(--mint)'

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
            border: `2px solid ${remaining <= 15 || hurryUp ? 'var(--coral)' : 'var(--border-plum)'}`,
            padding: '3px 9px',
            borderRadius: 5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>⏱ {mm}:{ss}</span>
          {hurryUp && (
            <span style={{ fontSize: 10, color: 'var(--gold)' }}>⚡ x1.5</span>
          )}
          {antiActive && (
            <span style={{ fontSize: 10, color: '#e879f9' }}>👻 ANTI</span>
          )}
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

        {coop && (
          <button
            type="button"
            className="retro-btn"
            style={{
              padding: '3px 9px',
              fontSize: 11,
              borderColor: 'var(--mint)',
              color: 'var(--mint)',
              pointerEvents: 'auto',
            }}
            title="Copiar código de sala Co-op"
            onClick={() => {
              if (navigator.clipboard) {
                void navigator.clipboard.writeText(coop.roomCode).then(() => {
                  setCopiedCode(true)
                  window.setTimeout(() => setCopiedCode(false), 1500)
                })
              }
            }}
          >
            🤝 {copiedCode ? '¡Copiado!' : `${coop.roomCode} (${coop.members.length}/${COOP_MAX_MEMBERS})`}
          </button>
        )}

        {aiMeta && (
          <span
            title={
              aiMeta.modelId
                ? `Modelo: ${aiMeta.modelId} (in ${aiMeta.inputTokens} / out ${aiMeta.outputTokens})`
                : 'Origen del reto IA'
            }
            style={{
              padding: '3px 8px',
              borderRadius: 5,
              background: 'var(--bg-void)',
              border: `1.5px solid ${aiMeta.source === 'bedrock' ? 'var(--mint)' : 'var(--border-plum)'}`,
              color: aiMeta.source === 'bedrock' ? 'var(--mint)' : 'var(--ink-muted)',
              fontSize: 10.5,
              fontWeight: 700,
              pointerEvents: 'auto',
            }}
          >
            {aiMeta.source === 'bedrock'
              ? `⚡ Bedrock · ${aiMeta.totalTokens} tok`
              : aiMeta.source === 'cache'
                ? '💾 Caché · 0 tok'
                : '🎲 Proc · 0 tok'}
          </span>
        )}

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
            title={soundtrack ? `Música [M]: ${soundtrack.name} (${soundtrack.bpm} BPM)` : 'Alternar música [M]'}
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

      {alertBanner && (
        <div
          className="arcade-font timer-critical"
          style={{
            position: 'absolute',
            top: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(18, 10, 32, 0.96)',
            border: `3px solid ${alertBanner.color}`,
            color: alertBanner.color,
            padding: '10px 18px',
            borderRadius: 8,
            fontSize: 11,
            boxShadow: '0 6px 0 #090612',
            pointerEvents: 'none',
            zIndex: 25,
            whiteSpace: 'nowrap',
          }}
        >
          {alertBanner.title}
        </div>
      )}

      {/* Cinta teletipo inferior */}
      <div
        style={{
          position: 'absolute',
          bottom: 8,
          left: coop ? 16 : '50%',
          transform: coop ? 'none' : 'translateX(-50%)',
          maxWidth: coop ? 'calc(100% - 420px)' : '94%',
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

      {coop && (
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            right: 16,
            background: 'rgba(18, 14, 30, 0.94)',
            border: '2px solid var(--mint)',
            borderRadius: 8,
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 10.5,
            color: 'var(--ink-cream)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <span style={{ color: 'var(--mint)', fontWeight: 700 }}>EQUIPO:</span>
          {coop.members.map((m) => (
            <span key={m.userId} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: m.color,
                  display: 'inline-block',
                }}
              />
              <span>{m.nickname}</span>
            </span>
          ))}
          <span style={{ color: 'var(--ink-muted)' }}>· [1-4] Ping</span>
        </div>
      )}
    </>
  )
}
