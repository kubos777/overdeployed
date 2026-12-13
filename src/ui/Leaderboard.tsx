import React, { useEffect, useState } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import type { GameApi, LeaderboardRow } from './types'
import { PixelIcon } from './PixelIcons'

interface LeaderboardProps {
  api: GameApi
  levels: readonly LevelPublic[]
  currentUserId: string
  onClose: () => void
}

export function Leaderboard({ api, levels, currentUserId, onClose }: LeaderboardProps): React.ReactElement {
  const [selectedLevel, setSelectedLevel] = useState<string>('global')
  const [rows, setRows] = useState<LeaderboardRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    void api
      .getLeaderboard(selectedLevel)
      .then((data) => {
        if (active) setRows(data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const unsub = api.subscribeLeaderboard(selectedLevel, (updated) => {
      if (active) setRows(updated)
    })

    return () => {
      active = false
      unsub()
    }
  }, [api, selectedLevel])

  return (
    <div className="retro-modal-backdrop" onClick={onClose}>
      <div className="retro-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 className="arcade-font" style={{ margin: 0, fontSize: 13, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <PixelIcon name="trophy" size={17} />
              <span>RANKING ORBITAL TOP 20</span>
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--ink-muted)' }}>
              Puntajes validados en servidor (suma global o por sector).
            </p>
          </div>
          <button type="button" className="retro-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div style={{ marginBottom: 14 }}>
          <select
            className="retro-select"
            style={{ width: '100%' }}
            aria-label="Filtrar ranking"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
          >
            <option value="global">🌐 Ranking Global (suma de mejores puntajes)</option>
            {levels.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                Sector {lvl.order}: {lvl.title}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--ink-muted)' }}>Cargando posiciones...</div>
        ) : rows.length === 0 ? (
          <div
            style={{
              padding: 24,
              textAlign: 'center',
              color: 'var(--ink-muted)',
              background: 'var(--bg-void)',
              border: '2px dashed var(--border-plum)',
              borderRadius: 8,
            }}
          >
            Todavía no hay puntajes registrados en este sector. ¡Sé el primero en aterrizar en la Luna!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {rows.slice(0, 20).map((row, idx) => {
              const isMe = row.userId === currentUserId
              return (
                <div
                  key={`${row.levelId}-${row.userId}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: isMe ? '#362a5c' : 'var(--bg-void)',
                    border: `2px solid ${isMe ? 'var(--gold)' : 'var(--border-plum)'}`,
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 32, fontWeight: 700, color: idx < 3 ? 'var(--gold)' : 'var(--ink-muted)' }}>
                      #{idx + 1}
                    </span>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: row.color || 'var(--mint)',
                        border: '2px solid var(--ink-cream)',
                      }}
                    />
                    <span style={{ fontWeight: isMe ? 700 : 500 }}>
                      {row.nickname} {isMe ? '(tú)' : ''}
                    </span>
                  </div>
                  <span style={{ fontWeight: 700, color: 'var(--mint)' }}>{row.score} pts</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
