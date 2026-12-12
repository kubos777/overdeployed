import React, { useEffect, useState } from 'react'
import { gameEvents } from '../game/events'

export function Hud(): React.ReactElement {
  const [elapsed, setElapsed] = useState(0)
  const [filled, setFilled] = useState(0)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const onTick = ({ elapsed: e }: { elapsed: number }) => setElapsed(e)
    const onSlots = ({ filled: f, total: t }: { filled: number; total: number }) => {
      setFilled(f)
      setTotal(t)
    }
    gameEvents.on('LEVEL_TIMER_TICK', onTick)
    gameEvents.on('SLOTS_UPDATED', onSlots)
    return () => {
      gameEvents.off('LEVEL_TIMER_TICK', onTick)
      gameEvents.off('SLOTS_UPDATED', onSlots)
    }
  }, [])

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 16px',
        background: 'rgba(0,0,0,0.6)',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: 16,
        pointerEvents: 'none',
        zIndex: 10,
      }}
    >
      <span>⏱ {mm}:{ss}</span>
      <span>Slots: {filled}/{total}</span>
      <span
        style={{ pointerEvents: 'auto', cursor: 'pointer' }}
        onClick={() => console.log('Grimorio')}
      >
        📖 [G]
      </span>
      <span
        style={{ pointerEvents: 'auto', cursor: 'pointer' }}
        onClick={() => console.log('Salir')}
      >
        ✖ Salir
      </span>
    </div>
  )
}
