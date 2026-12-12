import React, { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import { GAME_CONFIG } from './game/config'
import { Hud } from './ui/Hud'

export default function App(): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return
    gameRef.current = new Phaser.Game({
      ...GAME_CONFIG,
      parent: containerRef.current,
    })
    return () => {
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return (
    <div style={{ position: 'relative', width: 960, height: 640, margin: '0 auto' }}>
      <div ref={containerRef} />
      <Hud />
    </div>
  )
}
