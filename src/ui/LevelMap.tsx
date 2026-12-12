import React, { useState } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import { AI_TOPICS } from '../../shared/procedural-level'
import { unlocksNext, type Stars } from '../../shared/scoring'
import type { LevelProgressData, PlayerProfileData } from './types'

interface LevelMapProps {
  levels: readonly LevelPublic[]
  profile: PlayerProfileData
  progress: Record<string, LevelProgressData>
  mode: 'amplify' | 'local'
  generatingAi: boolean
  onSelectLevel: (level: LevelPublic) => void
  onGenerateAiLevel: (topic: string, difficulty: number) => void
  onOpenLeaderboard: () => void
  onOpenGrimorio: () => void
  onEditCharacter: () => void
  onSignOut: () => void
}

function renderStars(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars))
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

export function LevelMap({
  levels,
  profile,
  progress,
  mode,
  generatingAi,
  onSelectLevel,
  onGenerateAiLevel,
  onOpenLeaderboard,
  onOpenGrimorio,
  onEditCharacter,
  onSignOut,
}: LevelMapProps): React.ReactElement {
  const [aiTopic, setAiTopic] = useState<string>(AI_TOPICS[0])
  const [aiDifficulty, setAiDifficulty] = useState<number>(3)

  const totalScore = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestScore ?? 0), 0)
  const totalStars = levels.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestStars ?? 0), 0)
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
      <div style={{ padding: 22 }}>
        {/* Cabecera de cabina orbital */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            paddingBottom: 16,
            borderBottom: '3px solid var(--border-plum)',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 8,
                background: 'var(--bg-void)',
                border: `3px solid ${profile.color}`,
                display: 'grid',
                placeItems: 'center',
                boxShadow: `0 0 14px ${profile.color}55`,
              }}
            >
              <img src={`/sprites/${avatarSkin}-0.png`} alt={avatarSkin} width={40} height={40} className="pixelated" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="arcade-font" style={{ fontSize: 15, color: 'var(--amber)' }}>
                  OVERDEPLOYED
                </span>
                <span
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 4,
                    background: 'var(--bg-void)',
                    border: '2px solid var(--border-plum)',
                    color: mode === 'amplify' ? 'var(--mint)' : 'var(--gold)',
                  }}
                >
                  {mode === 'amplify' ? '☁ AWS AMPLIFY' : '🖥 LOCAL LAB'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--ink-cream)', marginTop: 4 }}>
                Piloto: <strong>{profile.nickname}</strong> · 🏆{' '}
                <strong style={{ color: 'var(--mint)' }}>{totalScore}</strong> pts · ⭐{' '}
                <strong style={{ color: 'var(--gold)' }}>
                  {totalStars}/{maxStars}
                </strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="retro-btn" onClick={onOpenGrimorio}>
              📖 Grimorio ({profile.hintsUnlocked.length})
            </button>
            <button type="button" className="retro-btn retro-btn-mint" onClick={onOpenLeaderboard}>
              🏆 Leaderboard
            </button>
            <button type="button" className="retro-btn" onClick={onEditCharacter}>
              👾 Personaje
            </button>
            <button type="button" className="retro-btn" onClick={onSignOut}>
              Salir
            </button>
          </div>
        </div>

        {/* Barra de progreso a la Luna */}
        <div
          style={{
            background: 'var(--bg-void)',
            border: '2px solid var(--border-plum)',
            borderRadius: 8,
            padding: '10px 14px',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 700, whiteSpace: 'nowrap' }}>
            🚀 ÓRBITA LUNAR
          </span>
          <div
            style={{
              flex: 1,
              height: 12,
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
          <span style={{ fontSize: 12, color: 'var(--ink-cream)', fontWeight: 700 }}>{starPct}%</span>
          <span style={{ fontSize: 16 }}>🌕</span>
        </div>

        {/* Sectores 1–10 */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span className="arcade-font" style={{ fontSize: 11, color: 'var(--gold)' }}>
            CARTA ESTELAR DE MISIONES (10 SECTORES)
          </span>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            Máx. 3 cohetes 🚀 por misión · ≥ 1★ desbloquea el siguiente sector
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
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
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                  opacity: unlocked ? 1 : 0.52,
                  boxShadow: unlocked ? '0 4px 0 var(--border-dark)' : 'none',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                    <span
                      style={{
                        color: isBoss ? 'var(--coral)' : 'var(--ink-muted)',
                        fontWeight: 700,
                      }}
                    >
                      {isBoss ? `👾 JEFE ${String(lvl.order).padStart(2, '0')}` : `SECTOR ${String(lvl.order).padStart(2, '0')}`}
                    </span>
                    <span style={{ color: 'var(--gold)', fontWeight: 700, letterSpacing: 1 }}>
                      {renderStars(stars)}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6, color: 'var(--ink-cream)' }}>
                    {lvl.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#d8b4fe', marginTop: 3 }}>{lvl.topic}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {bestScore > 0 ? `🏆 ${bestScore} pts` : `${lvl.slots.length} nodos`}
                  </span>
                  <button
                    type="button"
                    className={`retro-btn ${unlocked ? 'retro-btn-primary' : ''}`}
                    style={{ padding: '5px 10px', fontSize: 11 }}
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl)}
                  >
                    {unlocked ? 'LANZAR ▶' : '🔒'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Consola CRT para Reto Generado por IA / Procedural */}
        <div
          style={{
            background: 'var(--bg-blueprint)',
            border: '3px solid var(--mint)',
            borderRadius: 8,
            padding: 16,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            boxShadow: '0 4px 0 var(--border-dark)',
          }}
        >
          <div style={{ flex: '1 1 260px' }}>
            <div className="arcade-font" style={{ fontSize: 11, color: 'var(--mint)' }}>
              ⚡ SIMULADOR DE RETOS IA (BEDROCK / PROCEDURAL)
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-cream)', marginTop: 6 }}>
              Genera una misión aleatoria en el acto sobre cualquier bloque de AWS.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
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
              disabled={generatingAi}
              onClick={() => onGenerateAiLevel(aiTopic, aiDifficulty)}
            >
              {generatingAi ? 'GENERANDO...' : 'GENERAR RETO ⚡'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
