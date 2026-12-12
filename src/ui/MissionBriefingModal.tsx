import React, { useEffect } from 'react'
import type { LevelPublic } from '../../shared/level-spec'
import { MAX_DEPLOY_ATTEMPTS, timeLimitFor } from '../../shared/scoring'
import { getMissionBriefing } from '../data/mission-stories'

interface MissionBriefingModalProps {
  level: LevelPublic
  playerNickname: string
  playerSkin: string
  playerColor: string
  onStart: () => void
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

export function MissionBriefingModal({
  level,
  playerNickname,
  playerSkin,
  playerColor,
  onStart,
}: MissionBriefingModalProps): React.ReactElement {
  const briefing = getMissionBriefing(level)
  const limitSec = timeLimitFor(level.parTimeSec)
  const mm = String(Math.floor(limitSec / 60)).padStart(2, '0')
  const ss = String(limitSec % 60).padStart(2, '0')
  const avatarSkin = VALID_SKINS.has(playerSkin) ? playerSkin : 'cody'

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === 'Escape') {
        ev.preventDefault()
        onStart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onStart])

  return (
    <div className="retro-modal-backdrop">
      <div className="retro-modal" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="hazard-bar" />
        <div style={{ padding: 24 }}>
          {/* Encabezado de transmisión */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 14,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  background: 'var(--bg-void)',
                  border: `3px solid ${playerColor}`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <img src={`/sprites/${avatarSkin}-0.png`} alt={avatarSkin} width={36} height={36} className="pixelated" />
              </div>
              <div>
                <div className="arcade-font" style={{ fontSize: 10, color: 'var(--mint)' }}>
                  {briefing.codename}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                  Piloto: <strong style={{ color: 'var(--ink-cream)' }}>{playerNickname}</strong> · {level.topic}
                </div>
              </div>
            </div>

            <span
              className="arcade-font"
              style={{
                fontSize: 10,
                padding: '6px 10px',
                borderRadius: 6,
                background: 'var(--bg-void)',
                border: '2px solid var(--gold)',
                color: 'var(--gold)',
              }}
            >
              {level.order === 99 ? 'RETO IA' : `SECTOR ${String(level.order).padStart(2, '0')}`}
            </span>
          </div>

          {/* Título de historia */}
          <h2 style={{ margin: '0 0 12px', fontSize: 20, color: 'var(--gold)', lineHeight: 1.3 }}>
            {briefing.headline}
          </h2>

          {/* Narrativa de la misión */}
          <div
            style={{
              background: 'var(--bg-void)',
              border: '2px solid var(--border-plum)',
              borderRadius: 8,
              padding: '14px 16px',
              marginBottom: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {briefing.paragraphs.map((p, idx) => (
              <p key={idx} style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-cream)' }}>
                {p}
              </p>
            ))}
          </div>

          {/* Objetivo + parámetros */}
          <div
            style={{
              background: 'var(--bg-blueprint)',
              border: '2px solid var(--mint)',
              borderRadius: 8,
              padding: '12px 14px',
              marginBottom: 14,
            }}
          >
            <div className="arcade-font" style={{ fontSize: 10, color: 'var(--mint)', marginBottom: 6 }}>
              OBJETIVO DEL PLANO
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-cream)', marginBottom: 10 }}>{briefing.objective}</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--gold)' }}>
              <span>🧩 {level.slots.length} nodos</span>
              <span>⏱ {mm}:{ss} tiempo límite (pausado hasta iniciar)</span>
              <span>🚀 {MAX_DEPLOY_ATTEMPTS} cohetes disponibles</span>
            </div>
          </div>

          {/* Instrucciones compactas */}
          <div
            style={{
              background: 'var(--bg-deck)',
              border: '2px solid var(--border-plum)',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 18,
              fontSize: 12,
              color: 'var(--ink-muted)',
              lineHeight: 1.7,
            }}
          >
            <strong style={{ color: 'var(--ink-cream)' }}>Controles rápidos:</strong>{' '}
            <span className="retro-kbd">WASD</span> / Flechas moverse ·{' '}
            <span className="retro-kbd">E</span> recoger/retirar tarjeta · mantén{' '}
            <span className="retro-kbd">E</span> 0.6 s en un nodo para colocar ·{' '}
            <span className="retro-kbd">Q</span> soltar · toca un <strong>orbe dorado con tarjeta en mano</strong> para
            recibir su pista · <span className="retro-kbd">G</span> Pistas · <span className="retro-kbd">F</span> Pantalla
            completa · mantén <span className="retro-kbd">E</span> 1 s en <strong>DEPLOY</strong>.
          </div>

          {/* Acciones */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <button type="button" className="retro-btn" onClick={onStart}>
              Omitir [Esc]
            </button>
            <button type="button" className="retro-btn retro-btn-primary" onClick={onStart}>
              ¡INICIAR MISIÓN! ▶ [Enter]
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
