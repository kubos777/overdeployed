import React, { useEffect, useRef, useState } from 'react'
import { COOP_PINGS } from '../../shared/coop-protocol'
import { gameEvents } from '../game/events'
import {
  computeJoystickVector,
  resolveTouchActionVisual,
  type InteractionStatePayload,
} from '../game/touch-input'
import { PixelIcon } from './PixelIcons'

interface TouchControlsProps {
  disabled: boolean
  coopActive: boolean
}

const DEFAULT_INTERACTION: InteractionStatePayload = {
  mode: 'idle',
  canDrop: false,
  heldServiceName: null,
  targetLabel: null,
  holdProgress: 0,
}

const DEFAULT_TOUCH_PROMPT =
  'Usa el joystick izquierdo para moverte · Botón derecho para recoger, colocar o lanzar'

function hapticTap(ms: number): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms)
    } catch {
      // Ignorar bloqueos de vibración del navegador
    }
  }
}

export function TouchControls({ disabled, coopActive }: TouchControlsProps): React.ReactElement {
  const [interaction, setInteraction] = useState<InteractionStatePayload>(DEFAULT_INTERACTION)
  const [prompt, setPrompt] = useState<string>(DEFAULT_TOUCH_PROMPT)
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [joystickActive, setJoystickActive] = useState(false)
  const [actionPressed, setActionPressed] = useState(false)
  const [showPingMenu, setShowPingMenu] = useState(false)
  const [showRotateTip, setShowRotateTip] = useState(true)

  const joystickRef = useRef<HTMLDivElement>(null)
  const joystickPointerIdRef = useRef<number | null>(null)
  const actionPointerIdRef = useRef<number | null>(null)

  useEffect(() => {
    const onInteraction = (payload: InteractionStatePayload) => setInteraction(payload)
    const onPrompt = ({ text }: { text: string }) => setPrompt(text)
    gameEvents.on('INTERACTION_STATE', onInteraction)
    gameEvents.on('ACTION_PROMPT', onPrompt)
    return () => {
      gameEvents.off('INTERACTION_STATE', onInteraction)
      gameEvents.off('ACTION_PROMPT', onPrompt)
    }
  }, [])

  const resetAllInputs = () => {
    joystickPointerIdRef.current = null
    actionPointerIdRef.current = null
    setJoystickActive(false)
    setKnobOffset({ x: 0, y: 0 })
    setActionPressed(false)
    gameEvents.emit('TOUCH_MOVE', { vx: 0, vy: 0 })
    gameEvents.emit('TOUCH_ACTION', { active: false })
  }

  useEffect(() => {
    if (disabled) {
      resetAllInputs()
      setShowPingMenu(false)
    }
  }, [disabled])

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) resetAllInputs()
    }
    window.addEventListener('blur', resetAllInputs)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('blur', resetAllInputs)
      document.removeEventListener('visibilitychange', handleVisibility)
      resetAllInputs()
    }
  }, [])

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = joystickRef.current
    if (!base) return
    const rect = base.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const maxRadius = Math.max(24, rect.width / 2 - 18)
    const vec = computeJoystickVector(clientX - cx, clientY - cy, maxRadius)
    setKnobOffset({ x: vec.knobX, y: vec.knobY })
    setJoystickActive(vec.active)
    gameEvents.emit('TOUCH_MOVE', { vx: vec.vx, vy: vec.vy })
  }

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    if (joystickPointerIdRef.current !== null && joystickPointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    joystickPointerIdRef.current = e.pointerId
    if (typeof e.currentTarget.setPointerCapture === 'function') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignorar si ya fue capturado
      }
    }
    updateJoystickFromClient(e.clientX, e.clientY)
  }

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || joystickPointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    updateJoystickFromClient(e.clientX, e.clientY)
  }

  const handleJoystickRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    joystickPointerIdRef.current = null
    setJoystickActive(false)
    setKnobOffset({ x: 0, y: 0 })
    gameEvents.emit('TOUCH_MOVE', { vx: 0, vy: 0 })
  }

  const handleActionDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (actionPointerIdRef.current !== null && actionPointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    actionPointerIdRef.current = e.pointerId
    if (typeof e.currentTarget.setPointerCapture === 'function') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignorar si ya fue capturado
      }
    }
    hapticTap(14)
    setActionPressed(true)
    gameEvents.emit('TOUCH_ACTION', { active: true })
  }

  const handleActionRelease = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (actionPointerIdRef.current !== e.pointerId) return
    e.preventDefault()
    actionPointerIdRef.current = null
    setActionPressed(false)
    gameEvents.emit('TOUCH_ACTION', { active: false })
  }

  const handleDropDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || !interaction.canDrop) return
    e.preventDefault()
    hapticTap(10)
    gameEvents.emit('TOUCH_DROP', { triggered: true })
  }

  const visual = resolveTouchActionVisual(interaction)
  const accentColor =
    visual.accent === 'mint'
      ? '#38e59d'
      : visual.accent === 'amber'
        ? '#ff6b2b'
        : visual.accent === 'gold'
          ? '#ffd166'
          : '#7d6fa8'

  const ringRadius = 42
  const ringCircumference = 2 * Math.PI * ringRadius
  const clampedProgress = Math.max(0, Math.min(1, interaction.holdProgress))
  const ringOffset = ringCircumference * (1 - clampedProgress)

  return (
    <div className="touch-deck" aria-label="Controles táctiles">
      <div className="touch-prompt-strip">
        <div className="touch-prompt-main">
          {interaction.heldServiceName && (
            <span className="touch-held-pill">📦 {interaction.heldServiceName}</span>
          )}
          <span className="touch-prompt-text">{prompt}</span>
        </div>
        {showRotateTip && (
          <div className="touch-rotate-tip">
            <span>Gira tu teléfono en horizontal para ver más amplio</span>
            <button
              type="button"
              className="touch-tip-close"
              aria-label="Cerrar sugerencia de rotación"
              onClick={() => setShowRotateTip(false)}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      <div className="touch-controls-row">
        {/* Joystick virtual izquierdo */}
        <div
          ref={joystickRef}
          role="application"
          aria-label="Joystick de movimiento"
          className={`touch-joystick-base ${joystickActive ? 'is-active' : ''}`}
          onPointerDown={handleJoystickDown}
          onPointerMove={handleJoystickMove}
          onPointerUp={handleJoystickRelease}
          onPointerCancel={handleJoystickRelease}
          onLostPointerCapture={handleJoystickRelease}
        >
          <span className="touch-joy-dir touch-joy-up" aria-hidden="true">▲</span>
          <span className="touch-joy-dir touch-joy-down" aria-hidden="true">▼</span>
          <span className="touch-joy-dir touch-joy-left" aria-hidden="true">◀</span>
          <span className="touch-joy-dir touch-joy-right" aria-hidden="true">▶</span>
          <div
            className="touch-joystick-knob"
            style={{
              transform: `translate3d(${Math.round(knobOffset.x)}px, ${Math.round(knobOffset.y)}px, 0)`,
            }}
          />
        </div>

        {/* Botones de acción derechos */}
        <div className="touch-actions-cluster">
          <div className="touch-secondary-col">
            <button
              type="button"
              className="retro-btn touch-btn-drop"
              disabled={disabled || !interaction.canDrop}
              aria-label="Soltar tarjeta"
              onPointerDown={handleDropDown}
            >
              <span>SOLTAR</span>
            </button>

            {coopActive && (
              <div style={{ position: 'relative' }}>
                {showPingMenu && (
                  <div className="touch-ping-popover">
                    {COOP_PINGS.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        className="retro-btn touch-ping-option"
                        onClick={() => {
                          hapticTap(10)
                          gameEvents.emit('TOUCH_PING', { index: idx as 0 | 1 | 2 | 3 })
                          setShowPingMenu(false)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="retro-btn touch-btn-ping"
                  disabled={disabled}
                  aria-label="Enviar ping al equipo"
                  onClick={() => setShowPingMenu((v) => !v)}
                >
                  <PixelIcon name="squad" size={14} />
                  <span>PING</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`touch-btn-action ${actionPressed ? 'is-pressed' : ''}`}
            disabled={disabled}
            aria-label={`${visual.title}: ${visual.subtitle}`}
            style={{
              borderColor: accentColor,
              boxShadow:
                interaction.mode === 'idle'
                  ? '0 5px 0 #090612'
                  : `0 5px 0 #090612, 0 0 22px ${accentColor}66`,
            }}
            onPointerDown={handleActionDown}
            onPointerUp={handleActionRelease}
            onPointerCancel={handleActionRelease}
            onLostPointerCapture={handleActionRelease}
          >
            <svg className="touch-action-ring" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="rgba(247, 240, 225, 0.14)"
                strokeWidth="5"
              />
              {clampedProgress > 0 && (
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 48 48)"
                />
              )}
            </svg>
            <span className="arcade-font touch-action-title" style={{ color: accentColor }}>
              {visual.title}
            </span>
            <span className="touch-action-sub">{visual.subtitle}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
