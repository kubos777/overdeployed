import React, { useEffect, useState } from 'react'
import { COOP_MAX_MEMBERS, type CoopMember } from '../../shared/coop-protocol'
import { PLAYER_MAX_HP } from '../../shared/hazard-rules'
import type { AiGenerationMeta, LevelSoundtrack } from '../../shared/level-spec'
import { MAX_DEPLOY_ATTEMPTS, timeLimitFor } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import { gameEvents } from '../game/events'
import { PixelIcon } from './PixelIcons'

interface HudProps {
  levelTitle: string
  levelOrder: number
  parTimeSec: number
  failedDeploys: number
  hintsCount: number
  isFullscreen: boolean
  aiMeta?: AiGenerationMeta | null
  soundtrack?: LevelSoundtrack | null
  trackName?: string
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
  trackName,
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
  const [prompt, setPrompt] = useState('WASD/Flechas para moverte · Esquiva asteroides/láseres · Zapatito = velocidad · Pócima = +vida')
  const [hp, setHp] = useState(PLAYER_MAX_HP)
  const [maxHp, setMaxHp] = useState(PLAYER_MAX_HP)
  const [speedBootsActive, setSpeedBootsActive] = useState(false)
  const [musicOn, setMusicOn] = useState(gameAudio.isMusicEnabled())
  const [copiedCode, setCopiedCode] = useState(false)

  useEffect(() => {
    setRemaining(timeLimitFor(parTimeSec))
    setHurryUp(false)
    setAntiActive(false)
    setHp(PLAYER_MAX_HP)
    setMaxHp(PLAYER_MAX_HP)
    setSpeedBootsActive(false)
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
    const onHealth = ({
      hp: nextHp,
      maxHp: nextMax,
      speedBootsActive: boots,
    }: {
      hp: number
      maxHp: number
      speedBootsActive: boolean
    }) => {
      setHp(nextHp)
      setMaxHp(nextMax)
      setSpeedBootsActive(boots)
    }

    const unsubscribeMusic = gameAudio.subscribeMusicChange(() => {
      setMusicOn(gameAudio.isMusicEnabled())
    })
    gameEvents.on('LEVEL_TIMER_TICK', onTick)
    gameEvents.on('HURRY_UP_TRIGGERED', onHurryUp)
    gameEvents.on('ANTI_CHARACTER_SPAWNED', onAntiSpawn)
    gameEvents.on('SLOTS_UPDATED', onSlots)
    gameEvents.on('ACTION_PROMPT', onPrompt)
    gameEvents.on('PLAYER_HEALTH_UPDATED', onHealth)
    return () => {
      unsubscribeMusic()
      if (bannerTimeout !== null) window.clearTimeout(bannerTimeout)
      gameEvents.off('LEVEL_TIMER_TICK', onTick)
      gameEvents.off('HURRY_UP_TRIGGERED', onHurryUp)
      gameEvents.off('ANTI_CHARACTER_SPAWNED', onAntiSpawn)
      gameEvents.off('SLOTS_UPDATED', onSlots)
      gameEvents.off('ACTION_PROMPT', onPrompt)
      gameEvents.off('PLAYER_HEALTH_UPDATED', onHealth)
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
          <PixelIcon name="clock" size={14} />
          <span>{mm}:{ss}</span>
          {hurryUp && (
            <span style={{ fontSize: 10, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <PixelIcon name="bolt" size={12} /> x1.5
            </span>
          )}
          {antiActive && (
            <span style={{ fontSize: 10, color: '#e879f9', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <PixelIcon name="ghost" size={12} /> ANTI
            </span>
          )}
        </span>

        {/* Barra de vida + Botas Veloces */}
        <div
          title={`Energía del piloto: ${hp}/${maxHp} HP`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--bg-void)',
            border: `2px solid ${hp <= 30 ? 'var(--coral)' : 'var(--border-plum)'}`,
            padding: '3px 8px',
            borderRadius: 5,
          }}
        >
          <PixelIcon name="heart" size={14} />
          <div
            style={{
              width: 64,
              height: 9,
              background: '#1e1933',
              border: '1.5px solid #090612',
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)))}%`,
                height: '100%',
                background: hp > 60 ? 'var(--mint)' : hp > 30 ? 'var(--gold)' : 'var(--coral)',
                transition: 'width 0.18s ease, background 0.18s ease',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: hp > 60 ? 'var(--mint)' : hp > 30 ? 'var(--gold)' : 'var(--coral)',
              minWidth: 26,
            }}
          >
            {hp}
          </span>
        </div>

        {speedBootsActive && (
          <span
            title="Botas Veloces activas hasta recibir golpe de asteroide"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(2, 132, 199, 0.25)',
              border: '2px solid #38bdf8',
              color: '#38bdf8',
              padding: '2px 7px',
              borderRadius: 5,
              fontSize: 10.5,
              fontWeight: 700,
            }}
          >
            <PixelIcon name="boot" size={13} />
            <span>VELOZ</span>
          </span>
        )}

        {/* Cohetes de intentos */}
        <span title="Cohetes restantes" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          {Array.from({ length: MAX_DEPLOY_ATTEMPTS }, (_, i) => (
            <span key={i} style={{ opacity: i < attemptsLeft ? 1 : 0.2, display: 'inline-flex' }}>
              <PixelIcon name="rocket" size={15} />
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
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
            <PixelIcon name="squad" size={14} />
            <span>{copiedCode ? '¡Copiado!' : `${coop.roomCode} (${coop.members.length}/${COOP_MAX_MEMBERS})`}</span>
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <PixelIcon name={aiMeta.source === 'bedrock' ? 'bolt' : aiMeta.source === 'cache' ? 'cache' : 'spark'} size={12} />
            <span>
              {aiMeta.source === 'bedrock'
                ? `Bedrock · ${aiMeta.totalTokens} tok`
                : aiMeta.source === 'cache'
                  ? 'Caché · 0 tok'
                  : 'Proc · 0 tok'}
            </span>
          </span>
        )}

        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <button
            type="button"
            className="retro-btn"
            style={{ padding: '4px 9px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={onOpenGrimorio}
          >
            <PixelIcon name="hint" size={14} />
            <span className="retro-kbd">G</span>
            <span>Pistas ({hintsCount})</span>
          </button>
          <button
            type="button"
            className="retro-btn"
            title={
              soundtrack
                ? `Música [M]: ${soundtrack.name} (${soundtrack.bpm} BPM)`
                : trackName
                  ? `Música [M]: ${trackName}`
                  : 'Alternar música [M]'
            }
            style={{
              padding: '4px 9px',
              fontSize: 11,
              borderColor: musicOn ? 'var(--mint)' : 'var(--border-plum)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
            onClick={() => setMusicOn(gameAudio.toggleMusic())}
          >
            <PixelIcon name={musicOn ? 'music' : 'mute'} size={14} />
            <span className="retro-kbd">M</span>
            {trackName && (
              <span
                style={{
                  maxWidth: 112,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: musicOn ? 'var(--mint)' : 'var(--ink-muted)',
                  fontSize: 10.5,
                }}
              >
                {trackName}
              </span>
            )}
          </button>
          <button
            type="button"
            className="retro-btn"
            style={{
              padding: '4px 9px',
              fontSize: 11,
              borderColor: isFullscreen ? 'var(--gold)' : 'var(--border-plum)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
            onClick={onToggleFullscreen}
          >
            <PixelIcon name={isFullscreen ? 'exit-fs' : 'fullscreen'} size={14} />
            <span className="retro-kbd">F</span>
          </button>
          <button
            type="button"
            className="retro-btn"
            style={{
              padding: '4px 9px',
              fontSize: 11,
              borderColor: 'var(--coral)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
            onClick={onExitToMap}
          >
            <span>✖ MAPA</span>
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
