import React, { useState } from 'react'

export const PLAYER_COLORS = [
  { name: 'Verde Cody', hex: '#38e59d' },
  { name: 'Morado Kiro', hex: '#b47aff' },
  { name: 'Azul Go', hex: '#5cd6ff' },
  { name: 'Ámbar Rust', hex: '#ff6b2b' },
  { name: 'Oro Orbital', hex: '#ffd166' },
  { name: 'Coral Nova', hex: '#ff3b6b' },
  { name: 'Crema Lunar', hex: '#f7f0e1' },
  { name: 'Menta Cloud', hex: '#2dd4bf' },
] as const

export const PLAYER_MASCOTS = [
  { id: 'cody', label: 'CODY', subtitle: 'CódigoFacilito', defaultColor: '#38e59d' },
  { id: 'kiro', label: 'KIRO AWS', subtitle: 'Fantasma Dev', defaultColor: '#b47aff' },
  { id: 'gopher', label: 'GO GOPHER', subtitle: 'Golang', defaultColor: '#5cd6ff' },
  { id: 'ferris', label: 'RUST FERRIS', subtitle: 'Rustacean', defaultColor: '#ff6b2b' },
] as const

const BLOCKED_WORDS = ['tonto', 'idiota', 'estupido', 'puto', 'pendejo', 'verga', 'mierda', 'cabron', 'admin', 'root']

export function validateNickname(raw: string): string | null {
  const trimmed = raw.trim()
  if (trimmed.length < 3 || trimmed.length > 16) {
    return 'El nickname debe tener entre 3 y 16 caracteres.'
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return 'Solo se permiten letras, números y guion bajo (_).'
  }
  const lower = trimmed.toLowerCase()
  if (BLOCKED_WORDS.some((w) => lower.includes(w))) {
    return 'Elige un nickname apropiado para el leaderboard.'
  }
  return null
}

function normalizeMascotId(skin?: string): string {
  return PLAYER_MASCOTS.some((m) => m.id === skin) ? skin! : 'cody'
}

interface CharacterEditorProps {
  initialNickname?: string
  initialColor?: string
  initialSkin?: string
  saving?: boolean
  onSave: (data: { nickname: string; color: string; skin: string }) => Promise<void> | void
  onCancel?: () => void
}

export function CharacterEditor({
  initialNickname = '',
  initialColor = PLAYER_COLORS[0].hex,
  initialSkin = 'cody',
  saving = false,
  onSave,
  onCancel,
}: CharacterEditorProps): React.ReactElement {
  const [nickname, setNickname] = useState(initialNickname)
  const [color, setColor] = useState(initialColor)
  const [skin, setSkin] = useState(normalizeMascotId(initialSkin))
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validateNickname(nickname)
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)
    void onSave({ nickname: nickname.trim(), color, skin })
  }

  return (
    <div className="retro-shell crt-scanlines">
      <div className="hazard-bar" />
      <div style={{ padding: 'clamp(14px, 4vw, 28px)', maxWidth: 680, width: '100%', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="arcade-font" style={{ fontSize: 15, color: 'var(--gold)', marginBottom: 8 }}>
            SELECT YOUR ARCHITECT
          </div>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>
            Elige tu mascota 8-bit, color de anillo orbital y nombre de piloto en Overdeployed.
          </p>
        </div>

        {/* Pedestal arcade con reflector */}
        <div
          style={{
            background: 'radial-gradient(circle at 50% 45%, rgba(255, 209, 102, 0.16) 0%, #120e1e 68%)',
            border: '3px solid var(--border-plum)',
            borderRadius: 10,
            padding: '20px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            marginBottom: 20,
            boxShadow: 'inset 0 0 28px rgba(0, 0, 0, 0.55)',
          }}
        >
          <span
            className="arcade-font"
            style={{ fontSize: 10, color: 'var(--mint)', background: '#120e1e', padding: '4px 8px', borderRadius: 4 }}
          >
            ▶ P1: {nickname.trim() || 'PILOTO_AWS'}
          </span>
          <div style={{ position: 'relative', width: 84, height: 82, display: 'grid', placeItems: 'center' }}>
            <img
              src={`/sprites/${skin}-0.png`}
              alt={skin}
              width={68}
              height={68}
              className="pixelated"
              style={{ zIndex: 2 }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 2,
                width: 62,
                height: 14,
                borderRadius: '50%',
                border: `3px solid ${color}`,
                boxShadow: `0 0 14px ${color}99`,
              }}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="nickname-input" style={{ display: 'block', fontSize: 12, color: 'var(--gold)', marginBottom: 6 }}>
              CALLSIGN / NICKNAME (3–16 caracteres, letras, números o _)
            </label>
            <input
              id="nickname-input"
              className="retro-input"
              style={{ width: '100%' }}
              value={nickname}
              maxLength={16}
              placeholder="Ej. Cody_Cloud"
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--gold)', marginBottom: 8 }}>MASCOTA 8-BIT</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10 }}>
              {PLAYER_MASCOTS.map((m) => {
                const selected = skin === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="retro-btn"
                    onClick={() => {
                      setSkin(m.id)
                      setColor(m.defaultColor)
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: '12px 8px',
                      borderColor: selected ? 'var(--gold)' : 'var(--border-plum)',
                      background: selected ? '#362a5c' : '#1b162d',
                    }}
                  >
                    <span className="arcade-font" style={{ fontSize: 9, color: selected ? 'var(--mint)' : 'transparent' }}>
                      ▼ P1
                    </span>
                    <img src={`/sprites/${m.id}-0.png`} alt={m.label} width={52} height={52} className="pixelated" />
                    <span className="arcade-font" style={{ fontSize: 9 }}>{m.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 400 }}>{m.subtitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--gold)', marginBottom: 8 }}>COLOR DEL ANILLO</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 8 }}>
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className="retro-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 8px',
                    borderColor: color === c.hex ? 'var(--ink-cream)' : 'var(--border-plum)',
                    background: color === c.hex ? '#362a5c' : '#1b162d',
                    fontSize: 11,
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 3,
                      background: c.hex,
                      border: '2px solid #090612',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              style={{
                color: 'var(--ink-cream)',
                background: '#4a1224',
                border: '2px solid var(--coral)',
                padding: '8px 12px',
                borderRadius: 6,
                fontSize: 12,
              }}
            >
              ⚠ {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
            {onCancel && (
              <button type="button" className="retro-btn" onClick={onCancel} disabled={saving}>
                Cancelar
              </button>
            )}
            <button type="submit" className="retro-btn retro-btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : 'INSERT COIN / JUGAR ▶'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
