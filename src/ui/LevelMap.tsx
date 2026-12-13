import React, { useEffect, useState } from 'react'
import type { AiGenerationMeta, LevelPublic, LevelSoundtrack } from '../../shared/level-spec'
import { AI_TOPICS } from '../../shared/procedural-level'
import { unlocksNext, type Stars } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import { PixelIcon } from './PixelIcons'
import type { LevelProgressData, PlayerProfileData } from './types'

interface LevelMapProps {
  levels: readonly LevelPublic[]
  profile: PlayerProfileData
  progress: Record<string, LevelProgressData>
  generatingAi: boolean
  lastAiMeta?: { title: string; aiMeta?: AiGenerationMeta; soundtrack?: LevelSoundtrack } | null
  coopRoomCode?: string | null
  coopMemberCount?: number
  onSelectLevel: (level: LevelPublic) => void
  onGenerateAiLevel: (topic: string, difficulty: number) => void
  onBackToStart?: () => void
  onOpenCoop: () => void
  onOpenLeaderboard: () => void
  onOpenHints: () => void
  onOpenFinale?: () => void
  onEditCharacter: () => void
  onSignOut: () => void
}

function renderStars(stars: number): React.ReactElement {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3].map((n) => (
        <PixelIcon key={n} name={n <= stars ? 'star' : 'star-empty'} size={13} />
      ))}
    </span>
  )
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

export function LevelMap({
  levels,
  profile,
  progress,
  generatingAi,
  lastAiMeta = null,
  coopRoomCode,
  coopMemberCount = 0,
  onSelectLevel,
  onGenerateAiLevel,
  onBackToStart,
  onOpenCoop,
  onOpenLeaderboard,
  onOpenHints,
  onOpenFinale,
  onEditCharacter,
  onSignOut,
}: LevelMapProps): React.ReactElement {
  const [aiTopic, setAiTopic] = useState<string>(AI_TOPICS[0])
  const [aiDifficulty, setAiDifficulty] = useState<number>(3)
  const [mapMusicOn, setMapMusicOn] = useState<boolean>(gameAudio.isMapMusicEnabled())

  useEffect(() => {
    gameAudio.startMapAdventureMusic()
    const unlock = () => {
      gameAudio.startMapAdventureMusic()
    }
    const unsubscribe = gameAudio.subscribeMusicChange(() => {
      setMapMusicOn(gameAudio.isMapMusicEnabled())
    })
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      unsubscribe()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      gameAudio.stopMapAdventureMusic()
    }
  }, [])

  const totalScore = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestScore ?? 0), 0)
  const totalStars = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestStars ?? 0), 0)
  const hasBeatenFinal = (progress['level-10']?.bestStars ?? 0) >= 1
  const maxStars = levels.length * 3
  const starPct = Math.round((totalStars / Math.max(1, maxStars)) * 100)
  const avatarSkin = VALID_SKINS.has(profile.skin) ? profile.skin : 'cody'

  const isUnlocked = (index: number): boolean => {
    if (index === 0) return true
    const prev = levels[index - 1]
    if (!prev) return false
    const prevStars = (progress[prev.id]?.bestStars ?? 0) as Stars
    return unlocksNext(prevStars)
  }

  return (
    <div className="retro-shell crt-scanlines">
      <div className="hazard-bar" />
      <div style={{ padding: '24px 28px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          {/* Cabecera de cabina orbital */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 14,
              paddingBottom: 18,
              borderBottom: '3px solid var(--border-plum)',
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 8,
                  background: 'var(--bg-void)',
                  border: `3px solid ${profile.color}`,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: `0 0 14px ${profile.color}55`,
                }}
              >
                <img src={`/sprites/${avatarSkin}-0.png`} alt={avatarSkin} width={42} height={42} className="pixelated" />
              </div>
              <div>
                <div className="arcade-font" style={{ fontSize: 17, color: 'var(--amber)' }}>
                  OVERDEPLOYED
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-cream)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span>
                    Piloto: <strong>{profile.nickname}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <PixelIcon name="trophy" size={14} />
                    <strong style={{ color: 'var(--mint)' }}>{totalScore}</strong> pts
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <PixelIcon name="star" size={14} />
                    <strong style={{ color: 'var(--gold)' }}>
                      {totalStars}/{maxStars}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="retro-btn"
                title="Alternar música aventurera del mapa (Carta Estelar)"
                style={{
                  borderColor: mapMusicOn ? 'var(--mint)' : 'var(--border-plum)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => setMapMusicOn(gameAudio.toggleMapMusic())}
              >
                <PixelIcon name={mapMusicOn ? 'music' : 'mute'} size={14} />
                <span>{mapMusicOn ? 'OST Mapa' : 'Silencio'}</span>
              </button>
              {hasBeatenFinal && onOpenFinale && (
                <button
                  type="button"
                  className="retro-btn retro-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={onOpenFinale}
                  title="Ver cinemática final Guardián de AWS"
                >
                  <PixelIcon name="moon" size={14} />
                  <span>Guardián AWS</span>
                </button>
              )}
              {onBackToStart && (
                <button
                  type="button"
                  className="retro-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={onBackToStart}
                >
                  <PixelIcon name="home" size={14} />
                  <span>Inicio</span>
                </button>
              )}
              <button
                type="button"
                className="retro-btn retro-btn-primary"
                style={{
                  borderColor: coopRoomCode ? 'var(--mint)' : undefined,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={onOpenCoop}
              >
                <PixelIcon name="squad" size={15} />
                <span>{coopRoomCode ? `Sala ${coopRoomCode} (${coopMemberCount}/4)` : 'Modo Equipo'}</span>
              </button>
              <button
                type="button"
                className="retro-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={onOpenHints}
              >
                <PixelIcon name="hint" size={15} />
                <span>Pistas ({profile.hintsUnlocked.length})</span>
              </button>
              <button
                type="button"
                className="retro-btn retro-btn-mint"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={onOpenLeaderboard}
              >
                <PixelIcon name="trophy" size={15} />
                <span>Leaderboard</span>
              </button>
              <button
                type="button"
                className="retro-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={onEditCharacter}
              >
                <PixelIcon name="pilot" size={15} />
                <span>Personaje</span>
              </button>
              <button
                type="button"
                className="retro-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={onSignOut}
              >
                <PixelIcon name="logout" size={14} />
                <span>Salir</span>
              </button>
            </div>
          </div>

          {/* Barra de progreso a la Luna */}
          <div
            style={{
              background: 'var(--bg-void)',
              border: '2px solid var(--border-plum)',
              borderRadius: 8,
              padding: '12px 16px',
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 700, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <PixelIcon name="rocket" size={16} />
              <span>ÓRBITA LUNAR</span>
            </span>
            <div
              style={{
                flex: 1,
                height: 14,
                background: '#1e1933',
                border: '2px solid var(--border-plum)',
                borderRadius: 4,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${starPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--amber), var(--gold), var(--mint))',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <span style={{ fontSize: 13, color: 'var(--ink-cream)', fontWeight: 700 }}>{starPct}%</span>
            <PixelIcon name="moon" size={20} />
          </div>

          {/* Sectores 1–10 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span className="arcade-font" style={{ fontSize: 12, color: 'var(--gold)' }}>
              CARTA ESTELAR DE MISIONES (10 SECTORES)
            </span>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>Máx. 3 cohetes</span>
              <PixelIcon name="rocket" size={13} />
              <span>por misión · ≥ 1</span>
              <PixelIcon name="star" size={12} />
              <span>desbloquea el siguiente sector</span>
            </span>
          </div>

          <div className="missions-grid">
            {levels.map((lvl, idx) => {
              const unlocked = isUnlocked(idx)
              const p = progress[lvl.id]
              const stars = p?.bestStars ?? 0
              const bestScore = p?.bestScore ?? 0
              const isBoss = lvl.order >= 9

              return (
                <div
                  key={lvl.id}
                  style={{
                    background: unlocked ? 'var(--bg-deck)' : '#141022',
                    border: `3px solid ${
                      stars > 0 ? 'var(--mint)' : isBoss && unlocked ? 'var(--coral)' : unlocked ? 'var(--gold)' : '#2b2347'
                    }`,
                    borderRadius: 8,
                    padding: 15,
                    minHeight: 162,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                    opacity: unlocked ? 1 : 0.54,
                    boxShadow: unlocked ? '0 5px 0 var(--border-dark)' : 'none',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                      <span
                        style={{
                          color: isBoss ? 'var(--coral)' : 'var(--ink-muted)',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        {isBoss && <PixelIcon name="skull" size={13} />}
                        <span>
                          {isBoss ? `JEFE ${String(lvl.order).padStart(2, '0')}` : `SECTOR ${String(lvl.order).padStart(2, '0')}`}
                        </span>
                      </span>
                      <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{renderStars(stars)}</span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 8, color: 'var(--ink-cream)' }}>
                      {lvl.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#d8b4fe', marginTop: 4, lineHeight: 1.4 }}>{lvl.topic}</div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {bestScore > 0 ? (
                        <>
                          <PixelIcon name="trophy" size={13} />
                          <span>{bestScore} pts</span>
                        </>
                      ) : (
                        `${lvl.slots.length} nodos`
                      )}
                    </span>
                    <button
                      type="button"
                      className={`retro-btn ${unlocked ? 'retro-btn-primary' : ''}`}
                      style={{ padding: '6px 12px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      disabled={!unlocked}
                      onClick={() => onSelectLevel(lvl)}
                    >
                      {unlocked ? (
                        <>
                          <span>LANZAR</span>
                          <PixelIcon name="play" size={12} color="#120e1e" />
                        </>
                      ) : (
                        <PixelIcon name="lock" size={14} />
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Consola CRT para Reto Generado por IA */}
        <div
          style={{
            background: 'var(--bg-blueprint)',
            border: '3px solid var(--mint)',
            borderRadius: 8,
            padding: '18px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            boxShadow: '0 4px 0 var(--border-dark)',
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <div className="arcade-font" style={{ fontSize: 12, color: 'var(--mint)', display: 'flex', alignItems: 'center', gap: 7 }}>
              <PixelIcon name="bolt" size={16} />
              <span>SIMULADOR DE RETOS IA</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-cream)', marginTop: 6 }}>
              Genera una misión aleatoria al instante sobre cualquier módulo de AWS.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="retro-select"
              aria-label="Tema del reto IA"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
            >
              {AI_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              className="retro-select"
              aria-label="Dificultad del reto IA"
              value={aiDifficulty}
              onChange={(e) => setAiDifficulty(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                <option key={d} value={d}>
                  Dif. {d}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="retro-btn retro-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
              disabled={generatingAi}
              onClick={() => onGenerateAiLevel(aiTopic, aiDifficulty)}
            >
              <span>{generatingAi ? 'GENERANDO...' : 'GENERAR RETO'}</span>
              <PixelIcon name="bolt" size={14} />
            </button>
          </div>

          {lastAiMeta && (
            <div
              style={{
                width: '100%',
                marginTop: 4,
                paddingTop: 10,
                borderTop: '1px solid var(--border-plum)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: 12,
                color: 'var(--ink-cream)',
              }}
            >
              <span>
                Último reto: <strong>{lastAiMeta.title}</strong> ·{' '}
                <span style={{ color: lastAiMeta.aiMeta?.source === 'bedrock' ? 'var(--mint)' : 'var(--gold)' }}>
                  {lastAiMeta.aiMeta?.source === 'bedrock'
                    ? `⚡ AWS Bedrock (${lastAiMeta.aiMeta.totalTokens} tokens · in ${lastAiMeta.aiMeta.inputTokens} / out ${lastAiMeta.aiMeta.outputTokens})`
                    : lastAiMeta.aiMeta?.source === 'cache'
                      ? '💾 Caché DynamoDB (0 tokens)'
                      : '🎲 Procedural (0 tokens)'}
                </span>
              </span>
              {lastAiMeta.soundtrack && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span>
                    🎵 {lastAiMeta.soundtrack.name} ({lastAiMeta.soundtrack.bpm} BPM)
                  </span>
                  <button
                    type="button"
                    className="retro-btn"
                    style={{ padding: '2px 8px', fontSize: 10 }}
                    onClick={() => gameAudio.playSoundtrackFanfare(lastAiMeta.soundtrack!)}
                  >
                    ▶ Escuchar
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
