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

  // 7. Foco/Faro holográfico de Pista (llamativo, cian-oro brillante con destellos)
  createCanvasTexture(scene, 'hint-orb', 28, 28, (ctx) => {
    // Halo exterior eléctrico cian + dorado
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)'
    ctx.beginPath()
    ctx.arc(14, 13, 13, 0, Math.PI * 2)
    ctx.fill()
    // Destellos en cruz estilo estrella 8-bit
    ctx.fillStyle = '#38e59d'
    ctx.fillRect(13, 0, 2, 3)
    ctx.fillRect(13, 24, 2, 3)
    ctx.fillRect(1, 11, 3, 2)
    ctx.fillRect(24, 11, 3, 2)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(4, 3, 2, 2)
    ctx.fillRect(22, 3, 2, 2)
    ctx.fillRect(4, 20, 2, 2)
    ctx.fillRect(22, 20, 2, 2)
    // Contorno del bulbo
    ctx.fillStyle = '#090612'
    ctx.fillRect(9, 3, 10, 14)
    ctx.fillRect(7, 5, 14, 10)
    // Cristal dorado/ámbar vibrante
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(8, 5, 12, 11)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(9, 4, 10, 10)
    // Núcleo de luz blanca '?' estilizado
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(12, 6, 4, 2)
    ctx.fillRect(15, 7, 2, 3)
    ctx.fillRect(13, 10, 3, 2)
    ctx.fillRect(13, 13, 2, 1)
    // Casquillo metálico cian/cobre
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(10, 17, 8, 3)
    ctx.fillStyle = '#b8aacf'
    ctx.fillRect(11, 20, 6, 2)
  })

  // 8. Asteroide pixel-art con cráteres y vetas incandescentes
  createCanvasTexture(scene, 'asteroid', 32, 32, (ctx) => {
    // Contorno negro irregular
    ctx.fillStyle = '#090612'
    ctx.fillRect(8, 2, 16, 28)
    ctx.fillRect(4, 6, 24, 20)
    ctx.fillRect(2, 10, 28, 12)
    // Cuerpo rocoso pizarra
    ctx.fillStyle = '#475569'
    ctx.fillRect(9, 4, 14, 24)
    ctx.fillRect(5, 8, 22, 16)
    ctx.fillRect(4, 11, 24, 10)
    // Iluminación superior izquierda
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(9, 5, 11, 4)
    ctx.fillRect(6, 9, 5, 7)
    // Sombra inferior derecha
    ctx.fillStyle = '#334155'
    ctx.fillRect(16, 18, 9, 6)
    ctx.fillRect(11, 23, 10, 4)
    // Cráteres profundos
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(9, 10, 5, 5)
    ctx.fillRect(18, 13, 6, 5)
    ctx.fillRect(12, 19, 4, 4)
    // Fisuras minerales ámbar/naranja
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(14, 12, 3, 2)
    ctx.fillRect(15, 14, 2, 4)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(15, 13, 2, 2)
  })

  // 9. Estrella fugaz / meteoro brillante
  createCanvasTexture(scene, 'shooting-star', 26, 26, (ctx) => {
    ctx.fillStyle = 'rgba(255, 107, 43, 0.35)'
    ctx.beginPath()
    ctx.arc(13, 13, 12, 0, Math.PI * 2)
    ctx.fill()
    // Puntas estrella 8-bit
    ctx.fillStyle = '#ff6b2b'
    ctx.fillRect(11, 1, 4, 24)
    ctx.fillRect(1, 11, 24, 4)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(9, 5, 8, 16)
    ctx.fillRect(5, 9, 16, 8)
    ctx.fillRect(12, 2, 2, 22)
    ctx.fillRect(2, 12, 22, 2)
    // Núcleo blanco cian
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(10, 10, 6, 6)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(12, 12, 2, 2)
  })

  // 10. Zapatito Veloz con alita arcade (Power-up de velocidad permanente hasta recibir golpe de asteroide)
  createCanvasTexture(scene, 'powerup-boot', 28, 28, (ctx) => {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
    ctx.beginPath()
    ctx.arc(14, 14, 13, 0, Math.PI * 2)
    ctx.fill()
    // Contorno bota
    ctx.fillStyle = '#090612'
    ctx.fillRect(7, 7, 10, 12)
    ctx.fillRect(7, 14, 17, 7)
    // Cuerpo azul cian
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(8, 8, 8, 10)
    ctx.fillRect(8, 15, 15, 4)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(9, 9, 6, 5)
    ctx.fillRect(12, 15, 9, 3)
    // Franja roja de velocidad
    ctx.fillStyle = '#ff3b6b'
    ctx.fillRect(11, 16, 7, 2)
    // Suela dorada
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(7, 19, 17, 2)
    // Alita blanca y dorada en el talón
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(3, 8, 5, 2)
    ctx.fillRect(2, 10, 6, 2)
    ctx.fillRect(4, 12, 4, 2)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(6, 9, 2, 4)
  })

  // 11. Pócima de Vida (Frasco rubí con corcho y cruz esmeralda)
  createCanvasTexture(scene, 'powerup-potion', 28, 28, (ctx) => {
    ctx.fillStyle = 'rgba(255, 59, 107, 0.24)'
    ctx.beginPath()
    ctx.arc(14, 15, 13, 0, Math.PI * 2)
    ctx.fill()
    // Corcho
    ctx.fillStyle = '#d97706'
    ctx.fillRect(11, 3, 6, 3)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(12, 3, 3, 2)
    // Cuello de cristal
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(10, 6, 8, 3)
    // Contorno del bulbo
    ctx.fillStyle = '#090612'
    ctx.fillRect(7, 10, 14, 13)
    ctx.fillRect(6, 12, 16, 9)
    // Líquido rubí brillante
    ctx.fillStyle = '#ff3b6b'
    ctx.fillRect(8, 11, 12, 11)
    ctx.fillRect(7, 13, 14, 7)
    ctx.fillStyle = '#9f1239'
    ctx.fillRect(15, 14, 5, 7)
    // Reflejo blanco y cruz '+' menta
    ctx.fillStyle = '#ff9eb5'
    ctx.fillRect(9, 12, 3, 4)
    ctx.fillStyle = '#f7f0e1'
    ctx.fillRect(13, 14, 2, 6)
    ctx.fillRect(11, 16, 6, 2)
  })

  // 12. Enemigo Java Duke (2 frames pixel-art para Sector 09)
  for (const frame of [0, 1] as const) {
    createCanvasTexture(scene, `boss-duke-${frame}`, 32, 32, (ctx) => {
      // Gorro/cabeza triangular negra estilo Duke
      ctx.fillStyle = '#090612'
      ctx.fillRect(14, 2, 4, 3)
      ctx.fillRect(12, 5, 8, 3)
      ctx.fillRect(10, 8, 12, 4)
      ctx.fillRect(8, 12, 16, 4)
      ctx.fillStyle = '#1f2937'
      ctx.fillRect(14, 4, 2, 5)
      ctx.fillRect(12, 9, 3, 4)

      // Cuerpo blanco redondeado con sombra suave
      ctx.fillStyle = '#f7f0e1'
      ctx.fillRect(7, 16, 18, 9)
      ctx.fillRect(8, 25, 6, 3)
      ctx.fillRect(18, 25, 6, 3)
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(19, 17, 6, 8)
      ctx.fillRect(9, 24, 14, 2)

      // Patitas animadas por frame
      ctx.fillStyle = '#e2e8f0'
      if (frame === 0) {
        ctx.fillRect(8, 27, 5, 2)
        ctx.fillRect(19, 26, 5, 2)
      } else {
        ctx.fillRect(8, 26, 5, 2)
        ctx.fillRect(19, 27, 5, 2)
      }

      // Brazos negros en jarras sobre la cintura
      ctx.fillStyle = '#090612'
      ctx.fillRect(4, 14, 4, 2)
      ctx.fillRect(3, 16, 3, 4)
      ctx.fillRect(4, 20, 4, 2)
      ctx.fillRect(24, 14, 4, 2)
      ctx.fillRect(26, 16, 3, 4)
      ctx.fillRect(24, 20, 4, 2)

      // Nariz esférica roja brillante característica de Duke
      ctx.fillStyle = '#991b1b'
      ctx.fillRect(11, 10, 10, 9)
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(12, 10, 8, 8)
      ctx.fillStyle = '#ff6b6b'
      ctx.fillRect(13, 11, 4, 4)
      ctx.fillStyle = '#f7f0e1'
      ctx.fillRect(13, 11, 2, 2)
    })
  }

  // 13. Partícula pixelada
  createCanvasTexture(scene, 'pixel-dot', 4, 4, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 4, 4)
  })
}
