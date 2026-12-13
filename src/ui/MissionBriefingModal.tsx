import React, { useEffect, useMemo, useState } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import { MAX_DEPLOY_ATTEMPTS, timeLimitFor } from '../../shared/scoring'
import { getMissionBriefing } from '../data/mission-stories'
import { gameAudio } from '../game/audio'
import { MissionCutsceneCanvas } from './MissionCutsceneCanvas'
import { PixelIcon } from './PixelIcons'

interface MissionBriefingModalProps {
  level: LevelPublic
  playerNickname: string
  playerSkin: string
  playerColor: string
  coopMode?: boolean
  onStart: () => void
}

type MenuOption = 'next' | 'controls' | 'skip'

export function MissionBriefingModal({
  level,
  playerNickname,
  playerSkin,
  playerColor,
  coopMode = false,
  onStart,
}: MissionBriefingModalProps): React.ReactElement {
  const briefing = useMemo(() => getMissionBriefing(level), [level])
  const limitSec = timeLimitFor(level.parTimeSec)
  const mm = String(Math.floor(limitSec / 60)).padStart(2, '0')
  const ss = String(limitSec % 60).padStart(2, '0')

  const slides = useMemo(() => {
    const items = briefing.paragraphs.map((text, idx) => ({
      tag: idx === 0 ? 'ACTO I · LA CRISIS' : 'ACTO II · ESTRATEGIA AWS',
      text,
    }))
    items.push({
      tag: 'ACTO III · PLANO DE DESPEGUE',
      text: `${briefing.objective} (${level.slots.length} nodos · ${mm}:${ss} límite · ${MAX_DEPLOY_ATTEMPTS} cohetes).`,
    })
    return items
  }, [briefing.objective, briefing.paragraphs, level.slots.length, mm, ss])

  const [slideIndex, setSlideIndex] = useState(0)
  const [typedLen, setTypedLen] = useState(0)
  const [showControls, setShowControls] = useState(false)
  const [selectedMenu, setSelectedMenu] = useState<MenuOption>('next')

  const activeSlide = slides[slideIndex] ?? slides[0]!
  const isFinishedTyping = showControls || typedLen >= activeSlide.text.length
  const isLastSlide = slideIndex >= slides.length - 1

  useEffect(() => {
    setSlideIndex(0)
    setTypedLen(0)
    setShowControls(false)
    setSelectedMenu('next')
    gameAudio.playCutsceneIntro()
  }, [level.id])

  useEffect(() => {
    if (showControls) return
    if (typedLen >= activeSlide.text.length) return

    const timer = window.setTimeout(() => {
      const nextLen = typedLen + 1
      setTypedLen(nextLen)
      if (nextLen % 3 === 1 && activeSlide.text[nextLen - 1] !== ' ') {
        gameAudio.playDialogueBlip(nextLen)
      }
    }, 20)

    return () => window.clearTimeout(timer)
  }, [activeSlide.text, showControls, typedLen])

  const advanceOrStart = () => {
    if (showControls) {
      gameAudio.playMenuSelect()
      setShowControls(false)
      return
    }
    if (!isFinishedTyping) {
      setTypedLen(activeSlide.text.length)
      return
    }
    if (!isLastSlide) {
      gameAudio.playMenuSelect()
      setSlideIndex((prev) => prev + 1)
      setTypedLen(0)
      return
    }
    gameAudio.playMenuSelect()
    onStart()
  }

  const skipMissionIntro = () => {
    gameAudio.playMenuSelect()
    onStart()
  }

  useEffect(() => {
    const order: MenuOption[] = ['next', 'controls', 'skip']
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        skipMissionIntro()
        return
      }
      if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault()
        gameAudio.playMenuMove()
        setSelectedMenu((prev) => order[(order.indexOf(prev) + 1) % order.length]!)
        return
      }
      if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault()
        gameAudio.playMenuMove()
        setSelectedMenu((prev) => order[(order.indexOf(prev) - 1 + order.length) % order.length]!)
        return
      }
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        if (selectedMenu === 'next') {
          advanceOrStart()
        } else if (selectedMenu === 'controls') {
          gameAudio.playMenuSelect()
          setShowControls((prev) => !prev)
        } else {
          skipMissionIntro()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(6, 4, 14, 0.92)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="retro-modal"
        style={{
          width: 'min(820px, 96vw)',
          background: 'var(--bg-deck)',
          borderColor: 'var(--gold)',
          padding: 0,
          overflow: 'hidden',
          boxShadow: '0 10px 0 var(--border-dark), 0 0 40px rgba(255, 209, 102, 0.2)',
        }}
      >
        {/* Top caution header */}
        <div
          style={{
            background:
              'repeating-linear-gradient(-45deg, var(--gold) 0 10px, var(--border-dark) 10px 20px)',
            height: 9,
          }}
        />

        <div style={{ padding: '16px 20px 18px', display: 'grid', gap: 12 }}>
          {/* Mission title & countdown paused badge */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div className="arcade-font" style={{ fontSize: 10, color: 'var(--mint)' }}>
                {briefing.codename} · {level.topic}
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 17, color: 'var(--gold)' }}>{briefing.headline}</h2>
            </div>

            <div
              className="arcade-font"
              style={{
                padding: '6px 10px',
                borderRadius: 6,
                background: 'var(--bg-void)',
                border: `2px solid ${coopMode ? 'var(--gold)' : 'var(--mint)'}`,
                fontSize: 9,
                color: coopMode ? 'var(--gold)' : 'var(--mint)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <PixelIcon name="clock" size={13} />
              <span>{mm}:{ss} {coopMode ? 'EN VIVO (EQUIPO)' : 'PAUSADO'}</span>
            </div>
          </div>

          {(level.aiMeta || level.soundtrack) && (
            <div
              style={{
                background: 'var(--bg-void)',
                border: '2px solid var(--border-plum)',
                borderRadius: 6,
                padding: '8px 12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: 11.5,
              }}
            >
              {level.aiMeta && (
                <span
                  style={{
                    color: level.aiMeta.source === 'bedrock' ? 'var(--mint)' : 'var(--gold)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <PixelIcon
                    name={level.aiMeta.source === 'bedrock' ? 'bolt' : level.aiMeta.source === 'cache' ? 'cache' : 'spark'}
                    size={14}
                  />
                  <span>
                    {level.aiMeta.source === 'bedrock'
                      ? `AWS Bedrock (${level.aiMeta.modelId?.split(':').slice(-2, -1)[0] ?? 'Nova'}) · ${level.aiMeta.totalTokens} tokens (in: ${level.aiMeta.inputTokens} · out: ${level.aiMeta.outputTokens})`
                      : level.aiMeta.source === 'cache'
                        ? 'Caché DynamoDB · 0 tokens consumidos'
                        : 'Generador Procedural · 0 tokens'}
                  </span>
                </span>
              )}
              {level.soundtrack && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ink-cream)' }}>
                  <PixelIcon name="music" size={14} />
                  <span>
                    <strong>{level.soundtrack.name}</strong> ({level.soundtrack.bpm} BPM · {level.soundtrack.waveform})
                  </span>
                  <button
                    type="button"
                    className="retro-btn"
                    style={{ padding: '2px 8px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={() => gameAudio.playSoundtrackFanfare(level.soundtrack!)}
                  >
                    <PixelIcon name="play" size={11} />
                    <span>Escuchar</span>
                  </button>
                </span>
              )}
            </div>
          )}

          {/* 8-bit story-driven 3-act animated scene */}
          <MissionCutsceneCanvas
            level={level}
            slideIndex={slideIndex}
            playerNickname={playerNickname}
            playerSkin={playerSkin}
            playerColor={playerColor}
          />

          {/* Bottom Pokémon GBC double-bordered split: Dialogue Box (left) + Menu (right) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 196px',
              gap: 10,
              alignItems: 'stretch',
            }}
          >
            {/* Left dialogue box */}
            <div
              onClick={advanceOrStart}
              role="button"
              tabIndex={0}
              style={{
                background: '#0e0b1a',
                border: '4px solid #f7f0e1',
                boxShadow: 'inset 0 0 0 3px #090612, 0 5px 0 #090612',
                borderRadius: 6,
                padding: '12px 14px',
                minHeight: 112,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              {showControls ? (
                <div style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--ink-cream)' }}>
                  <div className="arcade-font" style={{ fontSize: 9, color: 'var(--gold)', marginBottom: 6 }}>
                    MANUAL DE CAMPO
                  </div>
                  <div>
                    <strong>WASD / Flechas</strong> moverse · <strong>[E]</strong> recoger/retirar tarjeta ·{' '}
                    <strong>mantén [E]</strong> 0.6s en nodo para colocar · <strong>[Q]</strong> soltar.
                  </div>
                  <div style={{ marginTop: 4 }}>
                    Toca un <strong>orbe dorado con tarjeta en mano</strong> para su pista sonora ·{' '}
                    <strong>[G]</strong> Bitácora · <strong>[F]</strong> Pantalla completa ·{' '}
                    <strong>mantén [E]</strong> 1s en <strong>DEPLOY</strong>.
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span className="arcade-font" style={{ fontSize: 9, color: 'var(--mint)' }}>
                        {activeSlide.tag}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                        {slideIndex + 1}/{slides.length}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13.5,
                        lineHeight: 1.55,
                        color: 'var(--ink-cream)',
                      }}
                    >
                      {activeSlide.text.slice(0, typedLen)}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                      Clic o [Enter] para continuar
                    </span>
                    {isFinishedTyping && (
                      <span
                        className="arcade-font"
                        style={{
                          fontSize: 11,
                          color: 'var(--gold)',
                          animation: 'gbcBlink 0.7s steps(2, start) infinite',
                        }}
                      >
                        ▼
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Right GBC Menu Box */}
            <div
              style={{
                background: '#0e0b1a',
                border: '4px solid #f7f0e1',
                boxShadow: 'inset 0 0 0 3px #090612, 0 5px 0 #090612',
                borderRadius: 6,
                padding: '10px 10px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {(
                [
                  {
                    id: 'next',
                    label: showControls ? 'VOLVER' : isLastSlide ? '¡DESPEGAR!' : 'SIGUIENTE',
                    accent: isLastSlide && !showControls ? 'var(--amber)' : 'var(--gold)',
                    action: advanceOrStart,
                  },
                  {
                    id: 'controls',
                    label: showControls ? 'HISTORIA' : 'CONTROLES',
                    accent: 'var(--ink-cream)',
                    action: () => {
                      gameAudio.playMenuSelect()
                      setShowControls((prev) => !prev)
                    },
                  },
                  {
                    id: 'skip',
                    label: 'OMITIR',
                    accent: 'var(--ink-muted)',
                    action: skipMissionIntro,
                  },
                ] as const
              ).map((item) => {
                const active = selectedMenu === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => {
                      if (selectedMenu !== item.id) {
                        gameAudio.playMenuMove()
                        setSelectedMenu(item.id)
                      }
                    }}
                    onClick={item.action}
                    className="arcade-font"
                    style={{
                      background: active ? 'rgba(255, 209, 102, 0.14)' : 'transparent',
                      border: active ? '2px solid var(--gold)' : '2px solid transparent',
                      borderRadius: 4,
                      padding: '7px 8px',
                      color: item.accent,
                      fontSize: 10,
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <span style={{ width: 10, display: 'inline-block', color: 'var(--amber)' }}>
                      {active ? '▶' : ' '}
                    </span>
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes gbcBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.15; }
        }
      `}</style>
    </div>
  )
}
