import React, { useEffect, useState } from 'react'
import { gameAudio } from '../game/audio'
import { PixelIcon } from './PixelIcons'
import { VictoryFinaleCanvas } from './VictoryFinaleCanvas'

interface VictoryFinaleModalProps {
  playerNickname: string
  playerSkin: string
  playerColor: string
  totalStars: number
  totalScore: number
  onCloseToMap: () => void
}

const FINALE_SLIDES = [
  {
    tag: 'EPÍLOGO · CONQUISTA LUNAR',
    text: '¡Aterrizaje histórico! Tras superar las 10 arquitecturas y domar a las serpientes espaciales, clavas la bandera de Overdeployed sobre el suelo lunar con tu escafandra de astronauta.',
  },
  {
    tag: 'ASCENSIÓN · CONOCIMIENTO AWS',
    text: 'Dominas desde la gobernanza de cuentas, cómputo serverless, almacenamiento, WAF, CDN y AppSync en tiempo real, hasta agentes autónomos y Bedrock con guardrails.',
  },
  {
    tag: 'TÍTULO OTORGADO · GUARDIÁN DE AWS',
    text: 'La flota estelar te nombra oficialmente Guardián de AWS. Tu arquitectura ya es indestructible en producción y tu leyenda queda grabada en lo más alto de la órbita.',
  },
] as const

export function VictoryFinaleModal({
  playerNickname,
  playerSkin,
  playerColor,
  totalStars,
  totalScore,
  onCloseToMap,
}: VictoryFinaleModalProps): React.ReactElement {
  const [slideIndex, setSlideIndex] = useState(0)
  const [typedLen, setTypedLen] = useState(0)

  const activeSlide = FINALE_SLIDES[slideIndex] ?? FINALE_SLIDES[0]
  const isFinishedTyping = typedLen >= activeSlide.text.length
  const isLastSlide = slideIndex >= FINALE_SLIDES.length - 1

  useEffect(() => {
    gameAudio.playMoonLanding()
    gameAudio.startFinaleMusic()
    const unlock = () => gameAudio.startFinaleMusic()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      gameAudio.stopFinaleMusic()
    }
  }, [])

  useEffect(() => {
    if (typedLen >= activeSlide.text.length) return
    const timer = window.setTimeout(() => {
      const next = typedLen + 1
      setTypedLen(next)
      if (next % 3 === 1 && activeSlide.text[next - 1] !== ' ') {
        gameAudio.playDialogueBlip(next)
      }
    }, 20)
    return () => window.clearTimeout(timer)
  }, [activeSlide.text, typedLen])

  const advance = () => {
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
    onCloseToMap()
  }

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        onCloseToMap()
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        advance()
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
        zIndex: 65,
        background: 'rgba(5, 3, 12, 0.94)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        className="retro-modal"
        style={{
          width: 'min(860px, 96vw)',
          background: 'var(--bg-deck)',
          borderColor: 'var(--gold)',
          padding: 0,
          overflow: 'hidden',
          boxShadow: '0 10px 0 var(--border-dark), 0 0 48px rgba(255, 209, 102, 0.28)',
        }}
      >
        <div
          style={{
            background:
              'repeating-linear-gradient(-45deg, var(--gold) 0 10px, var(--mint) 10px 20px)',
            height: 9,
          }}
        />

        <div style={{ padding: '16px 20px 18px', display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div className="arcade-font" style={{ fontSize: 10, color: 'var(--mint)' }}>
                MISIÓN CUMPLIDA · SECTOR 10 SUPERADO
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 18, color: 'var(--gold)' }}>
                ¡{playerNickname || 'Piloto'} se convierte en Guardián de AWS!
              </h2>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--bg-void)',
                border: '2px solid var(--gold)',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--gold)' }}>
                <PixelIcon name="star" size={14} />
                <strong>{totalStars}/30</strong>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--mint)' }}>
                <PixelIcon name="trophy" size={14} />
                <strong>{totalScore} pts</strong>
              </span>
            </div>
          </div>

          <VictoryFinaleCanvas
            act={slideIndex}
            playerNickname={playerNickname}
            playerSkin={playerSkin}
            playerColor={playerColor}
            totalStars={totalStars}
            totalScore={totalScore}
          />

          <div
            onClick={advance}
            role="button"
            tabIndex={0}
            style={{
              background: '#0e0b1a',
              border: '4px solid #f7f0e1',
              boxShadow: 'inset 0 0 0 3px #090612, 0 5px 0 #090612',
              borderRadius: 6,
              padding: '12px 14px',
              minHeight: 104,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="arcade-font" style={{ fontSize: 9, color: 'var(--gold)' }}>
                  {activeSlide.tag}
                </span>
                <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                  {slideIndex + 1}/{FINALE_SLIDES.length}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-cream)' }}>
                {activeSlide.text.slice(0, typedLen)}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                Clic o [Enter] para avanzar · [Esc] volver al mapa
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="retro-btn"
                  style={{ padding: '5px 10px', fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSlideIndex(0)
                    setTypedLen(0)
                  }}
                >
                  Repetir escena
                </button>
                <button
                  type="button"
                  className="retro-btn retro-btn-primary"
                  style={{ padding: '5px 12px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    advance()
                  }}
                >
                  <span>{isLastSlide && isFinishedTyping ? 'VOLVER AL MAPA' : 'SIGUIENTE'}</span>
                  <PixelIcon name="play" size={12} color="#120e1e" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
