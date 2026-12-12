import React, { useState } from 'react'

interface TutorialOverlayProps {
  onDone: () => void
}

const STEPS = [
  {
    title: '1. Explora y recoge cartuchos',
    body: 'Muévete con WASD o las flechas. Acércate a una tarjeta AWS en los almacenes laterales y presiona [E] para cargarla (máximo una a la vez).',
  },
  {
    title: '2. Orbes dorados = Pista de tu tarjeta',
    body: 'Si tocas un orbe dorado CON una tarjeta en la mano, te dará la pista de ese servicio y la guardará en tu Grimorio [G]. Si no cargas nada, el orbe te avisará sin gastarse.',
  },
  {
    title: '3. Lanza el Cohete DEPLOY a la Luna',
    body: 'Coloca cada servicio en su nodo manteniendo [E] 0.6 s. Cuando estés listo (máx. 3 cohetes y antes de 00:00), ve a la plataforma DEPLOY y mantén [E] 1 s.',
  },
] as const

export function TutorialOverlay({ onDone }: TutorialOverlayProps): React.ReactElement {
  const [step, setStep] = useState(0)
  const current = STEPS[step]!
  const isLast = step === STEPS.length - 1

  return (
    <div className="retro-modal-backdrop">
      <div className="retro-modal" style={{ maxWidth: 480 }}>
        <div className="arcade-font" style={{ fontSize: 10, color: 'var(--mint)', marginBottom: 8 }}>
          BRIEFING DE MISIÓN ({step + 1}/{STEPS.length})
        </div>
        <h2 style={{ margin: '0 0 10px', fontSize: 17, color: 'var(--gold)' }}>{current.title}</h2>
        <p style={{ margin: '0 0 18px', fontSize: 13, lineHeight: 1.55, color: 'var(--ink-cream)' }}>{current.body}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button type="button" className="retro-btn" onClick={onDone}>
            Saltar
          </button>
          <button
            type="button"
            className="retro-btn retro-btn-primary"
            onClick={() => (isLast ? onDone() : setStep((s) => s + 1))}
          >
            {isLast ? '¡DESPEGAR! ▶' : 'Siguiente →'}
          </button>
        </div>
      </div>
    </div>
  )
}
