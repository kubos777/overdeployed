import React, { useEffect, useState } from 'react'
import { COOP_MAX_MEMBERS, normalizeRoomCode, type CoopRoomState } from '../../shared/coop-protocol'
import type { LevelPublic } from '../../shared/level-spec'
import { unlocksNext, type Stars } from '../../shared/scoring'
import { PixelIcon } from './PixelIcons'
import type { LevelProgressData } from './types'

interface CoopLobbyModalProps {
  levels: readonly LevelPublic[]
  progress: Record<string, LevelProgressData>
  localUserId: string
  room: CoopRoomState | null
  initialTab?: 'create' | 'join'
  initialCode?: string
  busy: boolean
  error: string | null
  onCreateRoom: (levelId: string) => void
  onJoinRoom: (code: string) => void
  onChangeLevel: (levelId: string) => void
  onStartMatch: () => void
  onLeaveRoom: () => void
  onClose: () => void
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

export function CoopLobbyModal({
  levels,
  progress,
  localUserId,
  room,
  initialTab = 'create',
  initialCode = '',
  busy,
  error,
  onCreateRoom,
  onJoinRoom,
  onChangeLevel,
  onStartMatch,
  onLeaveRoom,
  onClose,
}: CoopLobbyModalProps): React.ReactElement {
  const [tab, setTab] = useState<'create' | 'join'>(initialCode ? 'join' : initialTab)
  const [selectedLevelId, setSelectedLevelId] = useState(levels[0]?.id ?? 'level-01')
  const [joinCode, setJoinCode] = useState(normalizeRoomCode(initialCode))
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null)

  useEffect(() => {
    setTab(initialCode ? 'join' : initialTab)
  }, [initialCode, initialTab])

  useEffect(() => {
    if (initialCode) {
      setJoinCode(normalizeRoomCode(initialCode))
    }
  }, [initialCode])

  const unlockedLevels = levels.filter((_lvl, idx) => {
    if (idx === 0) return true
    const prev = levels[idx - 1]
    if (!prev) return false
    const prevStars = (progress[prev.id]?.bestStars ?? 0) as Stars
    return unlocksNext(prevStars)
  })

  const copyText = (text: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopiedLabel(label)
        window.setTimeout(() => setCopiedLabel(null), 1800)
      })
    }
  }

  const shareUrl = room ? `${window.location.origin}/?room=${room.code}` : ''
  const isHost = room ? room.hostUserId === localUserId : false
  const selectedRoomLevel = room ? levels.find((l) => l.id === room.levelId) ?? levels[0] : null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(6, 4, 14, 0.88)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div className="retro-modal" style={{ width: 'min(680px, 95vw)', padding: 0, overflow: 'hidden' }}>
        <div className="hazard-bar" />
        <div style={{ padding: '20px 24px 24px', display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div className="arcade-font" style={{ fontSize: 13, color: 'var(--mint)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <PixelIcon name="squad" size={18} />
                <span>SALA COOPERATIVA EN TIEMPO REAL</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                El aprendizaje en conjunto siempre es mejor · Máx. {COOP_MAX_MEMBERS} pilotos por misión
              </div>
            </div>
            <button type="button" className="retro-btn" style={{ padding: '6px 12px' }} onClick={onClose}>
              Cerrar
            </button>
          </div>

          {error && (
            <div
              style={{
                background: '#4a1224',
                border: '2px solid var(--coral)',
                borderRadius: 6,
                padding: '8px 12px',
                fontSize: 12,
                color: 'var(--ink-cream)',
              }}
            >
              ⚠ {error}
            </div>
          )}

          {!room ? (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`retro-btn ${tab === 'create' ? 'retro-btn-mint' : ''}`}
                  style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
                  onClick={() => setTab('create')}
                >
                  <PixelIcon name="rocket" size={15} />
                  <span>Crear Sala Co-op</span>
                </button>
                <button
                  type="button"
                  className={`retro-btn ${tab === 'join' ? 'retro-btn-primary' : ''}`}
                  style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
                  onClick={() => setTab('join')}
                >
                  <PixelIcon name="key" size={15} />
                  <span>Unirse con Código</span>
                </button>
              </div>

              {tab === 'create' ? (
                <div
                  style={{
                    background: 'var(--bg-void)',
                    border: '2px solid var(--border-plum)',
                    borderRadius: 8,
                    padding: 16,
                    display: 'grid',
                    gap: 12,
                  }}
                >
                  <label style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 700 }}>
                    Selecciona el sector inicial del escuadrón:
                  </label>
                  <select
                    value={selectedLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    style={{
                      background: 'var(--bg-deck)',
                      color: 'var(--ink-cream)',
                      border: '2px solid var(--border-plum)',
                      borderRadius: 6,
                      padding: '10px 12px',
                      fontSize: 13,
                    }}
                  >
                    {unlockedLevels.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        Sector {String(lvl.order).padStart(2, '0')} — {lvl.title} ({lvl.slots.length} nodos)
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                    Se generará un código corto de 5 caracteres para invitar a tu equipo. Las pistas de los orbes se
                    comparten automáticamente y todos reciben sus estrellas al validar Deploy.
                  </div>
                  <button
                    type="button"
                    className="retro-btn retro-btn-mint"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    disabled={busy}
                    onClick={() => onCreateRoom(selectedLevelId)}
                  >
                    <PixelIcon name="squad" size={16} />
                    <span>{busy ? 'Creando sala...' : 'CREAR SALA DE EQUIPO'}</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    background: 'var(--bg-void)',
                    border: '2px solid var(--border-plum)',
                    borderRadius: 8,
                    padding: 16,
                    display: 'grid',
                    gap: 12,
                  }}
                >
                  <label style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 700 }}>
                    Ingresa el código de sala (5 caracteres):
                  </label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <input
                      type="text"
                      value={joinCode}
                      maxLength={8}
                      placeholder="Ej. K7M2P"
                      onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                      style={{
                        flex: 1,
                        background: 'var(--bg-deck)',
                        color: 'var(--gold)',
                        border: '2px solid var(--border-plum)',
                        borderRadius: 6,
                        padding: '10px 14px',
                        fontSize: 16,
                        letterSpacing: 3,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                      }}
                    />
                    <button
                      type="button"
                      className="retro-btn retro-btn-primary"
                      disabled={busy || joinCode.length < 4}
                      onClick={() => onJoinRoom(joinCode)}
                    >
                      {busy ? 'Entrando...' : 'UNIRSE ▶'}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {/* Cabecera de código y copiar enlace */}
              <div
                style={{
                  background: 'var(--bg-blueprint)',
                  border: '2px solid var(--mint)',
                  borderRadius: 8,
                  padding: '12px 16px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>CÓDIGO DE SALA</div>
                  <div className="arcade-font" style={{ fontSize: 20, color: 'var(--gold)', letterSpacing: 4 }}>
                    {room.code}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="retro-btn"
                    style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => copyText(room.code, 'Código copiado')}
                  >
                    <PixelIcon name="copy" size={14} />
                    <span>Copiar código</span>
                  </button>
                  <button
                    type="button"
                    className="retro-btn retro-btn-mint"
                    style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => copyText(shareUrl, 'Enlace copiado')}
                  >
                    <PixelIcon name="link" size={14} />
                    <span>Copiar enlace</span>
                  </button>
                </div>
              </div>

              {copiedLabel && (
                <div style={{ fontSize: 12, color: 'var(--mint)', textAlign: 'right' }}>✔ {copiedLabel}</div>
              )}

              {/* Selector de misión */}
              <div
                style={{
                  background: 'var(--bg-void)',
                  border: '2px solid var(--border-plum)',
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>MISIÓN ACTUAL DEL EQUIPO</div>
                  <div style={{ fontSize: 14, color: 'var(--ink-cream)', fontWeight: 700, marginTop: 2 }}>
                    {selectedRoomLevel
                      ? `Sector ${String(selectedRoomLevel.order).padStart(2, '0')} — ${selectedRoomLevel.title}`
                      : room.levelId}
                  </div>
                </div>
                {isHost && (
                  <select
                    value={room.levelId}
                    disabled={busy}
                    onChange={(e) => onChangeLevel(e.target.value)}
                    style={{
                      background: 'var(--bg-deck)',
                      color: 'var(--gold)',
                      border: '2px solid var(--border-plum)',
                      borderRadius: 6,
                      padding: '6px 10px',
                      fontSize: 12,
                    }}
                  >
                    {unlockedLevels.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        Sector {String(lvl.order).padStart(2, '0')} — {lvl.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* 4 puestos del escuadrón */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: 10,
                }}
              >
                {Array.from({ length: COOP_MAX_MEMBERS }, (_, idx) => {
                  const member = room.members[idx]
                  if (!member) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        style={{
                          background: 'var(--bg-void)',
                          border: '2px dashed var(--border-plum)',
                          borderRadius: 8,
                          padding: 12,
                          textAlign: 'center',
                          color: 'var(--ink-muted)',
                          fontSize: 11,
                          minHeight: 88,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        Esperando piloto...
                      </div>
                    )
                  }
                  const skin = VALID_SKINS.has(member.skin) ? member.skin : 'cody'
                  const memberIsHost = member.userId === room.hostUserId
                  return (
                    <div
                      key={member.userId}
                      style={{
                        background: 'var(--bg-void)',
                        border: `2px solid ${member.color}`,
                        borderRadius: 8,
                        padding: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <img src={`/sprites/${skin}-0.png`} alt={skin} width={36} height={36} className="pixelated" />
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-cream)' }}>
                        {member.nickname}
                      </div>
                      <span style={{ fontSize: 10, color: memberIsHost ? 'var(--gold)' : 'var(--mint)' }}>
                        {memberIsHost ? '★ ANFITRIÓN' : 'PILOTO LISTO'}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="retro-btn"
                  style={{ borderColor: 'var(--coral)' }}
                  disabled={busy}
                  onClick={onLeaveRoom}
                >
                  Salir de la sala
                </button>
                {isHost ? (
                  <button
                    type="button"
                    className="retro-btn retro-btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    disabled={busy}
                    onClick={onStartMatch}
                  >
                    <PixelIcon name="rocket" size={15} />
                    <span>{busy ? 'Iniciando...' : 'INICIAR MISIÓN EN EQUIPO'}</span>
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--mint)' }}>
                    ⏳ Esperando a que el anfitrión inicie la misión...
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
