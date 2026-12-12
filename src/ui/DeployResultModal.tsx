import React, { useEffect } from 'react'
import { MAX_DEPLOY_ATTEMPTS } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import type { DeployResultPayload } from '../game/events'
import { RocketDeployCinema, type RocketCinemaPhase } from './RocketDeployCinema'

interface DeployResultModalProps {
  pending: boolean
  result: DeployResultPayload | null
  timedOut?: boolean
  failedDeploys: number
  levelTitle: string
  hasNextLevel: boolean
  onRetry: () => void
  onRestartLevel: () => void
  onNextLevel: () => void
  onExitToMap: () => void
}

export function DeployResultModal({
  pending,
  result,
  timedOut = false,
  failedDeploys,
  levelTitle,
  hasNextLevel,
  onRetry,
  onRestartLevel,
  onNextLevel,
  onExitToMap,
}: DeployResultModalProps): React.ReactElement {
  let cinemaPhase: RocketCinemaPhase = 'launching'
  if (timedOut) {
    cinemaPhase = 'exploded'
  } else if (!pending && result) {
    if (result.stars === 3) cinemaPhase = 'moon-success'
    else if (result.stars >= 1) cinemaPhase = 'moon-crashed'
    else cinemaPhase = 'exploded'
  }

  useEffect(() => {
    if (timedOut) {
      gameAudio.playExplosion()
      return
    }
    if (pending || !result) return
    if (result.stars === 3) gameAudio.playMoonLanding()
    else if (result.stars >= 1) gameAudio.playCrashLanding()
    else gameAudio.playExplosion()
  }, [pending, result, timedOut])

  const attemptsLeft = Math.max(0, MAX_DEPLOY_ATTEMPTS - failedDeploys)
  const passed = Boolean(result && result.stars >= 1 && !timedOut)
  const outOfAttempts = !passed && attemptsLeft <= 0

  return (
    <div className="retro-modal-backdrop">
      <div className="retro-modal" style={{ maxWidth: 520, textAlign: 'center' }}>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 6 }}>{levelTitle}</div>
        <h2
          className="arcade-font"
          style={{
            margin: '0 0 14px',
            fontSize: 14,
            color: pending
              ? 'var(--gold)'
              : passed
                ? result?.stars === 3
                  ? 'var(--mint)'
                  : 'var(--gold)'
                : 'var(--coral)',
          }}
        >
          {pending
            ? '🚀 DESPLEGANDO A LA LUNA...'
            : timedOut
              ? '⏰ TIEMPO AGOTADO'
              : passed
                ? result?.stars === 3
                  ? '🌕 ¡DEPLOY PERFECTO!'
                  : '🌑 ¡ATERRIZAJE FORZOSO!'
                : '💥 DEPLOY FALLIDO'}
        </h2>

        <RocketDeployCinema phase={cinemaPhase} />

        {!pending && (result || timedOut) && (
          <>
            <div style={{ fontSize: 36, letterSpacing: 6, margin: '4px 0 12px' }}>
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={result && n <= result.stars && !timedOut ? 'star-pop' : ''}
                  style={{
                    color: result && n <= result.stars && !timedOut ? 'var(--gold)' : '#362d54',
                    animationDelay: `${(n - 1) * 140}ms`,
                  }}
                >
                  ★
                </span>
              ))}
            </div>

            <div
              style={{
                background: 'var(--bg-void)',
                border: '2px solid var(--border-plum)',
                borderRadius: 8,
                padding: 12,
                marginBottom: 16,
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {result && !timedOut && (
                <>
                  <div>
                    Aciertos:{' '}
                    <strong style={{ color: 'var(--gold)' }}>
                      {result.correct}/{result.total}
                    </strong>
                  </div>
                  <div>
                    Puntaje obtenido: <strong style={{ color: 'var(--mint)' }}>{result.score} pts</strong>
                    {result.isNewBest ? (
                      <span style={{ color: 'var(--gold)', marginLeft: 8 }}>¡Nuevo récord!</span>
                    ) : null}
                  </div>
                </>
              )}

              {timedOut && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  El reloj llegó a 00:00 antes de completar el despliegue. Reinicia el nivel para intentarlo de nuevo.
                </div>
              )}

              {!passed && !timedOut && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  {outOfAttempts
                    ? 'Te quedaste sin cohetes (0/3). Reinicia el nivel desde cero para volver a intentar.'
                    : `Nodos incorrectos marcados en rojo (−50 pts). Cohetes restantes: ${attemptsLeft}/${MAX_DEPLOY_ATTEMPTS}.`}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="retro-btn" onClick={onExitToMap}>
                Volver al mapa
              </button>
              {timedOut || outOfAttempts ? (
                <button type="button" className="retro-btn retro-btn-primary" onClick={onRestartLevel}>
                  Reiniciar nivel ↻
                </button>
              ) : (
                <button type="button" className="retro-btn" onClick={onRetry}>
                  {passed ? 'Rejugar nivel' : 'Corregir y reintentar'}
                </button>
              )}
              {passed && hasNextLevel && (
                <button type="button" className="retro-btn retro-btn-primary" onClick={onNextLevel}>
                  Siguiente sector →
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
