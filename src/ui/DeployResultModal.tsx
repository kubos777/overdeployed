import React, { useEffect } from 'react'
import { MAX_DEPLOY_ATTEMPTS } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import type { DeployResultPayload } from '../game/events'
import { PixelIcon } from './PixelIcons'
import { RocketDeployCinema, type RocketCinemaPhase } from './RocketDeployCinema'

interface DeployResultModalProps {
  pending: boolean
  result: DeployResultPayload | null
  timedOut?: boolean
  caughtBy?: 'anti-character' | 'spirit' | null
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
  caughtBy = null,
  failedDeploys,
  levelTitle,
  hasNextLevel,
  onRetry,
  onRestartLevel,
  onNextLevel,
  onExitToMap,
}: DeployResultModalProps): React.ReactElement {
  const isCaught = Boolean(caughtBy)
  let cinemaPhase: RocketCinemaPhase = 'launching'
  if (timedOut || isCaught) {
    cinemaPhase = 'exploded'
  } else if (!pending && result) {
    if (result.stars === 3) cinemaPhase = 'moon-success'
    else if (result.stars >= 1) cinemaPhase = 'moon-crashed'
    else cinemaPhase = 'exploded'
  }

  useEffect(() => {
    if (isCaught) {
      gameAudio.playPlayerCaught()
      return
    }
    if (timedOut) {
      gameAudio.playExplosion()
      return
    }
    if (pending || !result) return
    if (result.stars === 3) gameAudio.playMoonLanding()
    else if (result.stars >= 1) gameAudio.playCrashLanding()
    else gameAudio.playExplosion()
  }, [isCaught, pending, result, timedOut])

  const attemptsLeft = Math.max(0, MAX_DEPLOY_ATTEMPTS - failedDeploys)
  const passed = Boolean(result && result.stars >= 1 && !timedOut && !isCaught)
  const outOfAttempts = !passed && attemptsLeft <= 0
  const mustRestart = timedOut || isCaught || outOfAttempts

  return (
    <div className="retro-modal-backdrop">
      <div className="retro-modal" style={{ maxWidth: 520, textAlign: 'center' }}>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 6 }}>{levelTitle}</div>
        <h2
          className="arcade-font"
          style={{
            margin: '0 0 14px',
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: pending
              ? 'var(--gold)'
              : passed
                ? result?.stars === 3
                  ? 'var(--mint)'
                  : 'var(--gold)'
                : 'var(--coral)',
          }}
        >
          <PixelIcon
            name={
              pending
                ? 'rocket'
                : caughtBy === 'anti-character'
                  ? 'skull'
                  : caughtBy === 'spirit'
                    ? 'ghost'
                    : timedOut
                      ? 'clock'
                      : passed
                        ? 'moon'
                        : 'bolt'
            }
            size={18}
          />
          <span>
            {pending
              ? 'DESPLEGANDO A LA LUNA...'
              : caughtBy === 'anti-character'
                ? '¡ATRAPADO POR EL ANTI-PILOTO!'
                : caughtBy === 'spirit'
                  ? '¡ATRAPADO POR UN ESPÍRITU!'
                  : timedOut
                    ? 'TIEMPO AGOTADO'
                    : passed
                      ? result?.stars === 3
                        ? '¡DEPLOY PERFECTO!'
                        : '¡ATERRIZAJE FORZOSO!'
                      : 'DEPLOY FALLIDO'}
          </span>
        </h2>

        <RocketDeployCinema phase={cinemaPhase} />

        {!pending && (result || timedOut || isCaught) && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, margin: '8px 0 14px' }}>
              {[1, 2, 3].map((n) => {
                const earned = Boolean(result && n <= result.stars && !timedOut && !isCaught)
                return (
                  <span
                    key={n}
                    className={earned ? 'star-pop' : ''}
                    style={{ animationDelay: `${(n - 1) * 140}ms`, display: 'inline-flex' }}
                  >
                    <PixelIcon name={earned ? 'star' : 'star-empty'} size={28} />
                  </span>
                )
              })}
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
              {result && !timedOut && !isCaught && (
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

              {isCaught && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  {caughtBy === 'anti-character'
                    ? 'Tu Anti-Piloto te alcanzó durante la cuenta regresiva acelerada.'
                    : 'Uno de los espíritus espectrales del Anti-Piloto te atrapó.'}{' '}
                  Tendrás que reiniciar el nivel para intentarlo de nuevo.
                </div>
              )}

              {timedOut && !isCaught && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  El reloj llegó a 00:00 antes de completar el despliegue. Reinicia el nivel para intentarlo de nuevo.
                </div>
              )}

              {!passed && !timedOut && !isCaught && (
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
              {mustRestart ? (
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
