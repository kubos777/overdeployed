import React, { useEffect } from 'react'
import type { DamageSource } from '../../shared/hazard-rules'
import { MAX_DEPLOY_ATTEMPTS, resolveDeployModalActions } from '../../shared/scoring'
import { gameAudio } from '../game/audio'
import type { DeployResultPayload } from '../game/events'
import { PixelIcon } from './PixelIcons'
import { RocketDeployCinema, type RocketCinemaPhase } from './RocketDeployCinema'

interface DeployResultModalProps {
  pending: boolean
  result: DeployResultPayload | null
  timedOut?: boolean
  caughtBy?: 'anti-character' | 'spirit' | null
  defeatedBy?: DamageSource | null
  failedDeploys: number
  levelTitle: string
  hasNextLevel: boolean
  isFinalLevel?: boolean
  onRetry: () => void
  onRevive?: () => void
  onRestartLevel: () => void
  onNextLevel: () => void
  onOpenFinale?: () => void
  onExitToMap: () => void
}

export function DeployResultModal({
  pending,
  result,
  timedOut = false,
  caughtBy = null,
  defeatedBy = null,
  failedDeploys,
  levelTitle,
  hasNextLevel,
  isFinalLevel = false,
  onRetry,
  onRevive,
  onRestartLevel,
  onNextLevel,
  onOpenFinale,
  onExitToMap,
}: DeployResultModalProps): React.ReactElement {
  const isCaught = Boolean(caughtBy)
  const isDefeated = Boolean(defeatedBy)
  let cinemaPhase: RocketCinemaPhase = 'launching'
  if (timedOut || isCaught || isDefeated) {
    cinemaPhase = 'exploded'
  } else if (!pending && result) {
    if (result.stars === 3) cinemaPhase = 'moon-success'
    else if (result.stars >= 1) cinemaPhase = 'moon-crashed'
    else cinemaPhase = 'exploded'
  }

  useEffect(() => {
    if (isCaught || isDefeated) {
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
  }, [isCaught, isDefeated, pending, result, timedOut])

  const { attemptsLeft, passed, outOfAttempts, canRevive, canRetryDeploy, mustRestart } = resolveDeployModalActions({
    stars: result ? result.stars : null,
    failedDeploys,
    timedOut,
    isCaught,
    isDefeated,
  })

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
                : defeatedBy === 'asteroid'
                  ? 'asteroid'
                  : defeatedBy === 'laser'
                    ? 'bolt'
                    : defeatedBy === 'shooting-star'
                      ? 'spark'
                      : defeatedBy === 'duke'
                        ? 'skull'
                        : defeatedBy === 'snake'
                          ? 'bolt'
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
              : defeatedBy === 'asteroid'
                ? '¡IMPACTO DE ASTEROIDE!'
                : defeatedBy === 'laser'
                  ? '¡DESCARGA LÁSER CRÍTICA!'
                  : defeatedBy === 'shooting-star'
                    ? '¡GOLPE DE ESTRELLA FUGAZ!'
                    : defeatedBy === 'duke'
                      ? '¡DERROTADO POR JAVA DUKE!'
                      : defeatedBy === 'snake'
                        ? '¡DERROTADO POR SERPIENTES!'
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

        {!pending && (result || timedOut || isCaught || isDefeated) && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, margin: '8px 0 14px' }}>
              {[1, 2, 3].map((n) => {
                const earned = Boolean(result && n <= result.stars && !timedOut && !isCaught && !isDefeated)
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
              {result && !timedOut && !isCaught && !isDefeated && (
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

              {isDefeated && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  {defeatedBy === 'asteroid'
                    ? 'Un asteroide agotó por completo tu barra de energía.'
                    : defeatedBy === 'laser'
                      ? 'Las compuertas láser agotaron tu barra de energía.'
                      : defeatedBy === 'duke'
                        ? 'Los Java Dukes agotaron tu barra de energía en el Sector 09.'
                        : defeatedBy === 'snake'
                          ? 'Las serpientes espaciales agotaron tu barra de energía.'
                          : 'Una estrella fugaz agotó tu barra de energía.'}{' '}
                  {canRevive
                    ? `Perdiste 1 nave. Cohetes restantes: ${attemptsLeft}/${MAX_DEPLOY_ATTEMPTS}. Puedes continuar con 100 HP conservando tus nodos colocados.`
                    : `Te quedaste sin cohetes (0/${MAX_DEPLOY_ATTEMPTS}). Reinicia el sector desde cero para intentarlo de nuevo.`}
                </div>
              )}

              {isCaught && !isDefeated && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  {caughtBy === 'anti-character'
                    ? 'Tu Anti-Piloto te alcanzó durante la cuenta regresiva acelerada.'
                    : 'Uno de los espíritus espectrales del Anti-Piloto te atrapó.'}{' '}
                  El Anti-Piloto anula la misión sin importar los cohetes restantes. Reinicia el nivel para intentarlo de nuevo.
                </div>
              )}

              {timedOut && !isCaught && !isDefeated && (
                <div style={{ color: '#ffb4c6', fontSize: 12 }}>
                  El reloj llegó a 00:00 antes de completar el despliegue. Reinicia el nivel para intentarlo de nuevo.
                </div>
              )}

              {!passed && !timedOut && !isCaught && !isDefeated && (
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
              {canRevive && onRevive ? (
                <>
                  <button type="button" className="retro-btn" onClick={onRestartLevel}>
                    Reiniciar nivel ↻
                  </button>
                  <button type="button" className="retro-btn retro-btn-primary" onClick={onRevive}>
                    Reintentar con otra nave
                  </button>
                </>
              ) : mustRestart ? (
                <button type="button" className="retro-btn retro-btn-primary" onClick={onRestartLevel}>
                  Reiniciar nivel ↻
                </button>
              ) : canRetryDeploy ? (
                <button type="button" className="retro-btn retro-btn-primary" onClick={onRetry}>
                  Corregir y reintentar
                </button>
              ) : (
                <button type="button" className="retro-btn" onClick={onRetry}>
                  Rejugar nivel
                </button>
              )}
              {passed && hasNextLevel && (
                <button type="button" className="retro-btn retro-btn-primary" onClick={onNextLevel}>
                  Siguiente sector →
                </button>
              )}
              {passed && isFinalLevel && onOpenFinale && (
                <button
                  type="button"
                  className="retro-btn retro-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={onOpenFinale}
                >
                  <PixelIcon name="moon" size={14} />
                  <span>CONQUISTAR LA LUNA · FINAL ▶</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
