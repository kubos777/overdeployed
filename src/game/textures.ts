import Phaser from 'phaser'

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return
  const canvasTex = scene.textures.createCanvas(key, width, height)
  if (!canvasTex) return
  canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST)
  const ctx = canvasTex.getContext()
  ctx.imageSmoothingEnabled = false
  draw(ctx)
  canvasTex.refresh()
}

/**
 * Genera texturas pixel-art estilo Hangar Orbital Retro (0 KB externos).
 */
export function generateRetroTextures(scene: Phaser.Scene): void {
  // 1. Loseta metálica de hangar orbital cálido con remaches
  createCanvasTexture(scene, 'floor-tile', 32, 32, (ctx) => {
    ctx.fillStyle = '#120e1e'
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillStyle = '#1b162d'
    ctx.fillRect(1, 1, 30, 30)
    ctx.fillStyle = '#241e3b'
    ctx.fillRect(2, 2, 28, 2)
    ctx.fillRect(2, 2, 2, 28)
    // Remaches metálicos en esquinas
    ctx.fillStyle = '#362d54'
    ctx.fillRect(4, 4, 2, 2)
    ctx.fillRect(26, 4, 2, 2)
    ctx.fillRect(4, 26, 2, 2)
    ctx.fillRect(26, 26, 2, 2)
  })

  // 2. Franja de precaución diagonal amarillo/ámbar-negro
  createCanvasTexture(scene, 'hazard-stripe', 32, 16, (ctx) => {
    ctx.fillStyle = '#120e1e'
    ctx.fillRect(0, 0, 32, 16)
    ctx.fillStyle = '#ffd166'
    for (let x = -16; x < 32; x += 16) {
      ctx.beginPath()
      ctx.moveTo(x, 16)
      ctx.lineTo(x + 8, 16)
      ctx.lineTo(x + 20, 0)
      ctx.lineTo(x + 12, 0)
      ctx.closePath()
      ctx.fill()
    }
  })

  // 3. Anillo brillante bajo el personaje
  createCanvasTexture(scene, 'player-ring', 46, 18, (ctx) => {
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(23, 9, 19, 6, 0, 0, Math.PI * 2)
    ctx.stroke()
  })

  // 4. Plataforma de lanzamiento espacial con acabado latón/ámbar
  createCanvasTexture(scene, 'launch-pad', 132, 54, (ctx) => {
    ctx.fillStyle = '#090612'
    ctx.fillRect(0, 4, 132, 48)
    ctx.fillStyle = '#2d2549'
    ctx.fillRect(4, 8, 124, 40)
    ctx.fillStyle = '#1b162d'
    ctx.fillRect(10, 14, 112, 28)
    // Franjas de seguridad
    for (let x = 8; x < 120; x += 16) {
      ctx.fillStyle = '#ff6b2b'
      ctx.fillRect(x, 6, 8, 4)
      ctx.fillRect(x, 46, 8, 4)
    }
    // Escotilla central del lanzador
    ctx.fillStyle = '#120e1e'
    ctx.fillRect(46, 18, 40, 20)
    ctx.fillStyle = '#4c3f75'
    ctx.fillRect(48, 20, 36, 16)
    // LEDs de telemetría
    ctx.fillStyle = '#38e59d'
    ctx.fillRect(16, 24, 6, 6)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(26, 24, 6, 6)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(100, 24, 6, 6)
    ctx.fillStyle = '#ff3b6b'
    ctx.fillRect(110, 24, 6, 6)
  })

  // 5. Cohete espacial pixel-art
  createCanvasTexture(scene, 'rocket-idle', 28, 44, (ctx) => {
    ctx.fillStyle = '#ff3b6b'
    ctx.fillRect(12, 2, 4, 4)
    ctx.fillRect(10, 6, 8, 4)
    ctx.fillRect(8, 10, 12, 4)
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(8, 14, 12, 18)
    ctx.fillStyle = '#d6cab4'
    ctx.fillRect(16, 14, 4, 18)
    ctx.fillStyle = '#120e1e'
    ctx.fillRect(11, 17, 6, 6)
    ctx.fillStyle = '#38e59d'
    ctx.fillRect(12, 18, 4, 4)
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(4, 24, 4, 10)
    ctx.fillRect(20, 24, 4, 10)
    ctx.fillRect(2, 28, 2, 8)
    ctx.fillRect(24, 28, 2, 8)
    ctx.fillStyle = '#4c3f75'
    ctx.fillRect(10, 32, 8, 4)
    ctx.fillStyle = '#b8aacf'
    ctx.fillRect(11, 36, 6, 3)
  })

  // 6. Llama de propulsor
  createCanvasTexture(scene, 'rocket-flame', 16, 18, (ctx) => {
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(2, 0, 12, 8)
    ctx.fillRect(4, 8, 8, 6)
    ctx.fillRect(6, 14, 4, 4)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(4, 0, 8, 6)
    ctx.fillRect(6, 6, 4, 6)
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(6, 0, 4, 4)
  })

  // 7. Orbe de pista (cápsula dorada arcade)
  createCanvasTexture(scene, 'hint-orb', 22, 22, (ctx) => {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.28)'
    ctx.beginPath()
    ctx.arc(11, 11, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(6, 5, 10, 12)
    ctx.fillRect(5, 7, 12, 8)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(7, 6, 8, 9)
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(8, 7, 3, 3)
  })

  // 8. Partícula pixelada
  createCanvasTexture(scene, 'pixel-dot', 4, 4, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 4, 4)
  })
}
