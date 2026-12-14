import React, { useEffect, useMemo, useState } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import { gameAudio } from '../game/audio'
import { PixelIcon, type PixelIconName } from './PixelIcons'
import { MASCOT_IDS, SpaceBackdropCanvas } from './SpaceBackdropCanvas'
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

  const avatarSkin = MASCOT_IDS.includes(profile.skin as (typeof MASCOT_IDS)[number]) ? profile.skin : 'cody'

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100dvh',
        overflowX: 'hidden',
        overflowY: 'auto',
        display: 'grid',
        placeItems: 'center',
        padding:
          'max(66px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(18px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px))',
      }}
    >
      <SpaceBackdropCanvas />

      {/* Botón superior derecho de audio espacial */}
      <button
        type="button"
        className="retro-btn"
        aria-label={audioOn ? 'Desactivar audio espacial' : 'Activar audio espacial'}
        style={{
          position: 'fixed',
          top: 'max(12px, env(safe-area-inset-top, 0px))',
          right: 'max(14px, env(safe-area-inset-right, 0px))',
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

      {/* Panel central armonizado con el emblema AWS × Cody */}
      <div
        className="retro-modal"
        style={{
          position: 'relative',
          zIndex: 5,
          width: 'min(548px, 94vw)',
          padding: 0,
          background: 'rgba(8, 12, 34, 0.78)',
          backdropFilter: 'blur(10px)',
          borderColor: 'var(--gold)',
          boxShadow: '0 10px 0 #040717, 0 0 56px rgba(56, 189, 248, 0.24)',
        }}
      >
        <div
          style={{
            height: 9,
            background: 'repeating-linear-gradient(-45deg, #ffd166 0 10px, #ff6b2b 10px 20px)',
          }}
        />
        <div style={{ padding: '18px 22px 18px', display: 'grid', gap: 13 }}>
          {/* Cabecera con el emblema AWS × Cody */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="emblem-medallion" title="AWS × Cody · Overdeployed">
              <img
                src="/aws-x-cody.png"
                alt="AWS x Cody"
                width={72}
                height={72}
                className="pixelated"
                style={{ display: 'block', borderRadius: 8 }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className="arcade-font"
                style={{ fontSize: 9.5, color: '#38bdf8', letterSpacing: 1.2, marginBottom: 5 }}
              >
                AWS × CODY · ESTACIÓN ORBITAL
              </div>
              <h1
                className="arcade-font"
                style={{
                  margin: 0,
                  fontSize: 'clamp(20px, 3.6vw, 27px)',
                  color: 'var(--amber)',
                  textShadow: '0 4px 0 #040717, 0 0 18px rgba(255, 209, 102, 0.4)',
                }}
              >
                OVERDEPLOYED
              </h1>
              <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--ink-cream)', lineHeight: 1.4 }}>
                Aprende arquitecturas AWS en equipo rumbo a la Luna
              </p>
            </div>
          </div>

          {/* Ficha del piloto conectado */}
          <div
            style={{
              background: 'rgba(6, 10, 29, 0.9)',
              border: `2px solid ${profile.color}`,
              borderRadius: 8,
              padding: '9px 14px',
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
          <div style={{ display: 'grid', gap: 7 }}>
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
                    background: active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 22, 58, 0.85)',
                    border: `2px solid ${active ? item.accent : '#2f3d7a'}`,
                    borderRadius: 8,
                    padding: '9px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: active ? '0 3px 0 #040717, 0 0 16px rgba(56, 189, 248, 0.18)' : 'none',
                    transform: active ? 'translateX(4px) scale(1.01)' : 'none',
                    transition: 'transform 0.1s ease, border-color 0.1s ease, background 0.1s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="arcade-font" style={{ width: 12, fontSize: 11, color: item.accent }}>
                      {active ? '▶' : ''}
                    </span>
                    <PixelIcon name={item.icon} size={18} color={item.accent} />
                    <div>
                      <div className="arcade-font" style={{ fontSize: 10.5, color: item.accent }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>{item.sublabel}</div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--ink-muted)' }}>
            Toca cualquier misión para despegar · <strong>W / S</strong> o Flechas + <strong>[Enter]</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
