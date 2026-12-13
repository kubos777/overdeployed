import React, { useEffect, useRef } from 'react'
import type { LevelPublic } from '../../shared/level-spec'

interface MissionCutsceneCanvasProps {
  level: LevelPublic
  slideIndex?: number
  playerNickname: string
  playerSkin: string
  playerColor: string
}

const VALID_SKINS = new Set(['cody', 'kiro', 'gopher', 'ferris'])

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = '#f7f0e1',
  size = 7,
  align: CanvasTextAlign = 'left',
): void {
  ctx.fillStyle = color
  ctx.font = `bold ${size}px monospace`
  ctx.textBaseline = 'top'
  ctx.textAlign = align
  ctx.fillText(text, Math.round(x), Math.round(y))
  ctx.textAlign = 'left'
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  frame0: HTMLImageElement,
  frame1: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  stepFrame: number,
  fallbackColor: string,
  flip = false,
): void {
  const bob = stepFrame % 2 === 0 ? 0 : -2
  const sprite = stepFrame % 2 === 0 ? frame0 : frame1
  if (sprite.complete && sprite.naturalWidth > 0) {
    ctx.save()
    if (flip) {
      ctx.translate(Math.round(x + size), Math.round(y + bob))
      ctx.scale(-1, 1)
      ctx.drawImage(sprite, 0, 0, size, size)
    } else {
      ctx.drawImage(sprite, Math.round(x), Math.round(y + bob), size, size)
    }
    ctx.restore()
  } else {
    px(ctx, x + 6, y + 6 + bob, size - 12, size - 10, fallbackColor || '#38e59d')
  }
}

function drawMiniRocket(ctx: CanvasRenderingContext2D, cx: number, cy: number, firing: boolean, stepFrame: number): void {
  px(ctx, cx - 5, cy - 14, 10, 4, '#ff3b6b')
  px(ctx, cx - 7, cy - 10, 14, 18, '#f7f0e1')
  px(ctx, cx - 3, cy - 5, 6, 6, '#38bdf8')
  px(ctx, cx - 10, cy + 2, 4, 8, '#ff6b2b')
  px(ctx, cx + 6, cy + 2, 4, 8, '#ff6b2b')
  if (firing) {
    const flameH = 7 + (stepFrame % 3) * 4
    px(ctx, cx - 4, cy + 9, 8, flameH, '#ff6b2b')
    px(ctx, cx - 2, cy + 9, 4, Math.max(4, flameH - 3), '#ffd166')
  }
}

function drawServerRack(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stepFrame: number, alert = false): void {
  px(ctx, x, y, w, h, '#1e293b')
  px(ctx, x + 1, y + 1, w - 2, h - 2, '#334155')
  const rows = Math.max(2, Math.floor((h - 4) / 6))
  for (let r = 0; r < rows; r++) {
    px(ctx, x + 2, y + 3 + r * 6, w - 4, 4, '#090612')
    const led = alert ? ((r + stepFrame) % 2 === 0 ? '#ff3b6b' : '#ff6b2b') : (r + stepFrame) % 3 === 0 ? '#38e59d' : '#38bdf8'
    px(ctx, x + w - 5, y + 4 + r * 6, 2, 2, led)
  }
}

function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, borderColor: string): void {
  px(ctx, x, y, w, 8, '#241e3b')
  px(ctx, x + 2, y, w - 4, 3, borderColor)
}

function getSceneBadge(levelId: string, act: number): string {
  const tags: Record<string, [string, string, string]> = {
    'level-01': ['03:00 AM · ALERTA x40', 'ORIGEN COMPARTIDO · $', 'CUENTAS AISLADAS · OK'],
    'level-02': ['RUMBO A ASTEROIDE!', 'INYECTANDO RAG + GUARD', 'ÓRBITA SEGURA'],
    'level-03': ['PICO VIRAL 999% CPU', 'BALANCEADOR VPC ACTIVO', 'MOTORES ESTABLES'],
    'level-04': ['POST-IT PW:1234 · 50TB', 'ROTANDO SECRETOS + DATOS', 'BÓVEDA BLINDADA'],
    'level-05': ['LLUVIA DE BOTS DDoS', 'ESCUDO WAF + ROUTE 53', 'CDN GLOBAL EN LÍNEA'],
    'level-06': ['RELOJ 24H · API 404', 'GIT PUSH -> AMPLIFY', 'STACK LIVE · 200 OK'],
    'level-07': ['10,000 PDFs + JUECES', 'PIPES RAG + OPENSEARCH', 'VEREDICTO 10/10'],
    'level-08': ['MI LAPTOP vs PROD', 'CI/CD + CLOUDWATCH', 'PROD CERTIFICADA'],
    'level-09': ['50,000 NAVES/s + JEFE', 'EVENTBRIDGE + SQS', 'TRÁFICO DOMADO'],
    'level-10': ['LA LUNA NOS ESPERA', 'EQUIPO + 11 MÓDULOS', 'BANDERA OVERDEPLOYED'],
  }
  const trio = tags[levelId] ?? ['RADAR IA PROCEDURAL', 'SINTETIZANDO NODOS', 'PORTAL LISTO']
  return trio[Math.min(2, Math.max(0, act))]!
}

function drawStoryScene(
  ctx: CanvasRenderingContext2D,
  level: LevelPublic,
  act: number,
  stepFrame: number,
  elapsed: number,
  frame0: HTMLImageElement,
  frame1: HTMLImageElement,
  heroColor: string,
): void {
  const W = 320
  const H = 152
  const alt = stepFrame % 2 === 0
  const slideProgress = Math.min(1, elapsed / 480)
  const slideOffset = Math.round((1 - slideProgress) * 44)

  // Base floor strip
  px(ctx, 0, H - 24, W, 24, '#1b162d')
  px(ctx, 0, H - 26, W, 2, '#4c3f75')
  for (let tx = 0; tx < W; tx += 16) {
    px(ctx, tx, H - 10, 14, 8, '#241e3b')
  }

  // Subtle starfield upper area
  for (let s = 0; s < 14; s++) {
    const sx = (s * 53 + 17) % W
    const sy = 20 + ((s * 29) % 72)
    px(ctx, sx, sy, 1, 1, (s + stepFrame) % 4 === 0 ? '#ffd166' : '#3a2f5c')
  }

  switch (level.id) {
    case 'level-01': {
      // OP-01: 3:00 AM, 40 servers by intern -> IAM/SSO + budget -> clean separated accounts
      if (act === 0) {
        // Flashing red alarm light + 03:00 digital clock
        px(ctx, 18, 22, 62, 22, '#090612')
        px(ctx, 20, 24, 58, 18, alt ? '#3f121e' : '#1b162d')
        drawLabel(ctx, '03:00 AM', 26, 29, alt ? '#ff3b6b' : '#ffd166', 9)
        px(ctx, 100, 24, 10, 10, alt ? '#ff3b6b' : '#7f1d1d')
        px(ctx, 102, 20, 6, 4, '#ffd166')

        // Panicking intern figure near giant red X40 button
        px(ctx, 38, 86, 12, 12, '#ffd166')
        px(ctx, 36, 98, 16, 20, '#38bdf8')
        px(ctx, 54, 106, 16, 12, '#334155')
        px(ctx, 56, 102, 12, 6, alt ? '#ff3b6b' : '#ff6b2b')
        drawLabel(ctx, 'x40 EC2!', 28, 70, '#ff6b2b', 8)

        // Multiplying servers spitting $ bills
        for (let i = 0; i < 4; i++) {
          const sx = 122 + i * 44
          drawServerRack(ctx, sx, 68 + (i % 2) * 8, 24, 48, stepFrame + i, true)
          const dollarY = 50 - ((stepFrame * 4 + i * 7) % 24)
          drawLabel(ctx, '$', sx + 8, dollarY, '#38e59d', 10)
        }
      } else if (act === 1) {
        // Hero brings SSO keycard + shield to burning root lock & $$ invoice
        drawPad(ctx, 26, 118, 76, heroColor || '#38e59d')
        drawHero(ctx, frame0, frame1, 40 - slideOffset / 2, 72, 46, stepFrame, heroColor)
        // Giant burning invoice
        px(ctx, 198, 42, 74, 62, '#f7f0e1')
        px(ctx, 204, 50, 56, 4, '#090612')
        drawLabel(ctx, 'FACTURA', 208, 48, '#090612', 8)
        drawLabel(ctx, '$$$ BURN', 206, 62, '#ff3b6b', 9)
        px(ctx, 202, 82, 64, 14, alt ? '#ff6b2b' : '#ff3b6b')
        // Glowing golden SSO beam
        px(ctx, 92, 92, 92, 4, '#38e59d')
        px(ctx, 134, 80, 26, 22, '#065f46')
        drawLabel(ctx, 'SSO', 139, 87, '#ffd166', 8)
      } else {
        // Organized DEV / STG / PROD boxes + Budget shield + Hero celebrating
        const boxes = ['ORG', 'SSO', 'BUDGET']
        boxes.forEach((b, idx) => {
          const bx = 24 + idx * 72
          px(ctx, bx, 46, 58, 40, '#12243d')
          px(ctx, bx + 2, 48, 54, 36, '#1b162d')
          px(ctx, bx, 46, 58, 6, idx === 2 ? '#38e59d' : '#ffd166')
          drawLabel(ctx, b, bx + 29, 62, '#f7f0e1', 8, 'center')
          if (idx < 2) px(ctx, bx + 58, 64, 14, 3, '#38e59d')
        })
        drawHero(ctx, frame0, frame1, 246, 76, 44, stepFrame, heroColor, true)
        drawLabel(ctx, '$ OK!', 244, 54, '#38e59d', 9)
      }
      break
    }

    case 'level-02': {
      // OP-02: AI autopilot aiming rocket at an asteroid -> plug in RAG + Guardrails -> safe Moon trajectory
      if (act === 0) {
        // Starry cockpit danger path toward craggy asteroid
        drawMiniRocket(ctx, 56, 86 + (alt ? -1 : 1), true, stepFrame)
        // Dashed red path right into asteroid
        for (let d = 0; d < 6; d++) {
          px(ctx, 84 + d * 20, 82 - (d % 2) * 2, 10, 3, alt ? '#ff3b6b' : '#ff6b2b')
        }
        // Craggy Asteroid
        px(ctx, 214, 44, 68, 60, '#475569')
        px(ctx, 222, 36, 50, 74, '#64748b')
        px(ctx, 230, 56, 14, 12, '#334155')
        px(ctx, 252, 74, 16, 14, '#334155')
        drawLabel(ctx, 'IMPACTO!', 218, 22, alt ? '#ff3b6b' : '#ffd166', 9)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 34 - slideOffset / 2, 74, 46, stepFrame, heroColor)
        // Central AI core + incoming RAG book & Guardrail shield
        px(ctx, 134, 52, 52, 48, '#1e293b')
        px(ctx, 138, 56, 44, 40, '#0f766e')
        px(ctx, 145, 66, 30, 12, '#090612')
        px(ctx, 149 + (stepFrame % 3) * 7, 70, 6, 4, '#2dd4bf')
        drawLabel(ctx, 'AGENT', 146, 84, '#ffd166', 7)
        // RAG book + GUARD shield
        px(ctx, 214, 42, 46, 22, '#ffd166')
        drawLabel(ctx, 'RAG', 226, 49, '#090612', 8)
        px(ctx, 214, 78, 46, 24, '#38e59d')
        drawLabel(ctx, 'GUARD', 220, 86, '#090612', 8)
        px(ctx, 186, 52, 28, 3, '#ffd166')
        px(ctx, 186, 88, 28, 3, '#38e59d')
      } else {
        // Safe curve around asteroid toward glowing Moon
        drawMiniRocket(ctx, 48, 92, true, stepFrame)
        px(ctx, 134, 88, 40, 34, '#475569')
        // Green safe parabolic points above asteroid
        const pts = [[82, 78], [108, 60], [136, 48], [166, 48], [194, 54], [220, 62]]
        pts.forEach(([pxX, pxY]) => px(ctx, pxX!, pxY!, 8, 3, '#38e59d'))
        // Moon
        px(ctx, 244, 44, 42, 42, '#ffd166')
        px(ctx, 252, 54, 8, 8, '#e6b800')
        px(ctx, 266, 68, 10, 8, '#e6b800')
        drawHero(ctx, frame0, frame1, 242, 86, 38, stepFrame, heroColor, true)
      }
      break
    }

    case 'level-03': {
      // OP-03: Cadet traffic spike -> VPC + ALB splitting across EC2 / ECS / Lambda -> smooth turbines
      if (act === 0) {
        // Swarm of mini cadets rushing into 1 melting server
        for (let c = 0; c < 8; c++) {
          const cx = ((stepFrame * 14 + c * 22) % 150) + 14
          const cy = 62 + (c % 4) * 14
          px(ctx, cx, cy, 8, 10, c % 2 === 0 ? '#38bdf8' : '#ffd166')
        }
        drawServerRack(ctx, 198, 46, 38, 70, stepFrame, true)
        px(ctx, 254, 46, 12, 68, '#334155')
        px(ctx, 256, 52, 8, 58, alt ? '#ff3b6b' : '#ff6b2b')
        drawLabel(ctx, '999%', 248, 32, '#ff3b6b', 9)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 24, 72, 44, stepFrame, heroColor)
        // VPC enclosure + ALB router splitting into 3 lanes
        px(ctx, 94, 28, 206, 92, '#10243d')
        px(ctx, 96, 30, 202, 88, '#12182f')
        drawLabel(ctx, 'VPC + ALB', 102, 34, '#38bdf8', 7)
        px(ctx, 106, 66, 34, 24, '#a855f7')
        drawLabel(ctx, 'ALB', 114, 74, '#f7f0e1', 8)
        const targets = [
          { y: 40, name: 'EC2', col: '#ff6b2b' },
          { y: 68, name: 'ECS', col: '#38bdf8' },
          { y: 96, name: 'LAMBDA', col: '#ffd166' },
        ]
        targets.forEach((t, idx) => {
          px(ctx, 140, 76, 40, 2, '#38e59d')
          px(ctx, 180, Math.min(76, t.y + 8), 2, Math.abs(76 - (t.y + 8)) + 2, '#38e59d')
          px(ctx, 180, t.y + 8, 30, 2, '#38e59d')
          px(ctx, 212, t.y, 70, 18, t.col)
          drawLabel(ctx, t.name, 220, t.y + 5, '#090612', 8)
          const sparkX = 148 + ((stepFrame * 8 + idx * 11) % 60)
          px(ctx, sparkX, t.y + 7, 4, 4, '#f7f0e1')
        })
      } else {
        // Thrusters balanced & glowing mint
        drawHero(ctx, frame0, frame1, 40, 76, 44, stepFrame, heroColor)
        for (let t = 0; t < 3; t++) {
          const ty = 42 + t * 28
          px(ctx, 120, ty, 92, 18, '#1e293b')
          px(ctx, 124, ty + 4, 84, 10, '#38e59d')
          px(ctx, 214, ty + 2, 14 + (stepFrame % 3) * 8, 14, '#38bdf8')
        }
        drawLabel(ctx, 'AUTO-ESCALA OK', 120, 24, '#38e59d', 8)
      }
      break
    }

    case 'level-04': {
      // OP-04: Sticky note password on monitor + bulging 50TB vault -> Secrets Manager + organized data
      if (act === 0) {
        // Monitor with sticky note
        px(ctx, 28, 38, 92, 66, '#334155')
        px(ctx, 34, 44, 80, 48, '#0b152b')
        px(ctx, 64, 104, 20, 14, '#475569')
        // Flapping yellow post-it!
        px(ctx, 98, 42, 34, 28 + (alt ? 2 : 0), '#ffd166')
        drawLabel(ctx, 'PW:', 102, 46, '#090612', 7)
        drawLabel(ctx, '1234', 102, 56, '#ff3b6b', 7)
        // Overflowing data vault
        px(ctx, 176, 40, 98, 76, '#065f46')
        px(ctx, 182, 46, 86, 64, '#1b162d')
        drawLabel(ctx, '50 TB!', 198, 52, '#ff6b2b', 9)
        px(ctx, 188, 76, 74, 6, alt ? '#ff3b6b' : '#ffd166')
        for (let b = 0; b < 5; b++) {
          px(ctx, 180 + b * 18, 96 + ((stepFrame + b) % 2) * 4, 12, 12, '#60a5fa')
        }
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 28 - slideOffset / 3, 74, 46, stepFrame, heroColor)
        // Giant golden key rotating secrets
        px(ctx, 104, 52, 46, 22, '#ffd166')
        drawLabel(ctx, 'SECRETS', 108, 59, '#090612', 7)
        const stores = ['S3 OBJ', 'RDS SQL', 'DYNAMO', 'VALKEY']
        stores.forEach((s, i) => {
          const sx = 186
          const sy = 26 + i * 24
          px(ctx, sx, sy, 104, 18, i % 2 === 0 ? '#065f46' : '#1e3a8a')
          drawLabel(ctx, s, sx + 10, sy + 5, '#f7f0e1', 8)
          px(ctx, 152, 62, 32, 3, '#38e59d')
        })
      } else {
        drawHero(ctx, frame0, frame1, 46, 76, 44, stepFrame, heroColor)
        px(ctx, 156, 36, 114, 82, '#065f46')
        px(ctx, 162, 42, 102, 70, '#12243d')
        px(ctx, 198, 54, 30, 28, '#ffd166')
        px(ctx, 204, 42, 18, 14, '#38e59d')
        drawLabel(ctx, 'CIFRADO KMS', 174, 92, '#38e59d', 8)
      }
      break
    }

    case 'level-05': {
      // OP-05: Hostile bot rain -> Route 53 + WAF shield shattering bots -> CDN planet ring
      if (act === 0) {
        // Launch portal under siege
        px(ctx, 110, 82, 100, 38, '#1e3a8a')
        drawLabel(ctx, 'PORTAL WEB', 124, 96, '#f7f0e1', 8)
        for (let b = 0; b < 7; b++) {
          const bx = 34 + b * 40
          const by = 22 + ((stepFrame * 6 + b * 13) % 58)
          px(ctx, bx, by, 14, 10, '#ff3b6b')
          px(ctx, bx + 3, by + 3, 3, 3, '#ffd166')
          px(ctx, bx + 8, by + 3, 3, 3, '#ffd166')
        }
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 30, 74, 44, stepFrame, heroColor)
        // Cyan WAF dome blocking bots
        px(ctx, 116, 40, 128, 10, '#38bdf8')
        px(ctx, 106, 50, 148, 8, '#38e59d')
        px(ctx, 146, 74, 68, 36, '#1e293b')
        drawLabel(ctx, 'WAF + R53', 150, 88, '#ffd166', 8)
        for (let s = 0; s < 5; s++) {
          const bx = 112 + s * 28
          px(ctx, bx, 28 + (alt ? 2 : -2), 8, 6, '#ff3b6b')
          px(ctx, bx + 2, 36, 4, 4, '#ffd166')
        }
      } else {
        // CDN ring delivering cleanly
        px(ctx, 126, 42, 68, 68, '#0284c7')
        px(ctx, 138, 52, 22, 18, '#38e59d')
        px(ctx, 170, 68, 16, 20, '#38e59d')
        px(ctx, 96, 72, 128, 6, '#ffd166')
        drawLabel(ctx, 'CDN <20ms', 214, 58, '#38e59d', 8)
        drawHero(ctx, frame0, frame1, 34, 76, 44, stepFrame, heroColor)
      }
      break
    }

    case 'level-06': {
      // OP-06: 24h Hackathon clock + severed frontend-DB wire -> Git push Amplify -> Live 200 OK
      if (act === 0) {
        px(ctx, 20, 26, 76, 26, '#090612')
        drawLabel(ctx, '24:00 HACK', 26, 34, alt ? '#ff3b6b' : '#ffd166', 8)
        px(ctx, 36, 70, 68, 44, '#334155')
        drawLabel(ctx, 'FRONT', 52, 86, '#38bdf8', 8)
        // Broken spark between frontend and DB
        px(ctx, 104, 92, 38, 4, '#ff6b2b')
        px(ctx, 166, 92, 42, 4, '#ff6b2b')
        drawLabel(ctx, '404!', 144, 72, '#ff3b6b', 9)
        px(ctx, 212, 70, 74, 44, '#1e293b')
        drawLabel(ctx, 'NO DB', 228, 86, '#f7f0e1', 8)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 24, 76, 44, stepFrame, heroColor)
        px(ctx, 84, 52, 66, 24, '#ff6b2b')
        drawLabel(ctx, 'GIT PUSH', 90, 60, '#090612', 8)
        // Conveyor boxes moving into Amplify
        const boxX = 152 + ((stepFrame * 10) % 52)
        px(ctx, boxX, 58, 12, 12, '#ffd166')
        px(ctx, 212, 40, 84, 74, '#241e3b')
        drawLabel(ctx, 'AMPLIFY', 222, 48, '#38e59d', 8)
        drawLabel(ctx, 'APPSYNC', 222, 68, '#38bdf8', 8)
        drawLabel(ctx, 'DYNAMO', 226, 88, '#ffd166', 8)
      } else {
        px(ctx, 114, 34, 174, 80, '#065f46')
        px(ctx, 120, 40, 162, 68, '#120e1e')
        drawLabel(ctx, 'LIVE · 200 OK!', 142, 56, '#38e59d', 10)
        drawLabel(ctx, 'FULLSTACK READY', 136, 78, '#ffd166', 8)
        drawHero(ctx, frame0, frame1, 38, 74, 46, stepFrame, heroColor)
      }
      break
    }

    case 'level-07': {
      // OP-07: 10,000 PDFs + judges questioning dizzy AI -> S3 + Vector prism + Guardrails -> 10/10
      if (act === 0) {
        // 3 pixel judges asking ?
        for (let j = 0; j < 3; j++) {
          const jx = 24 + j * 34
          px(ctx, jx, 76, 18, 16, '#ffd166')
          px(ctx, jx - 2, 92, 22, 24, '#4c3f75')
          drawLabel(ctx, '?', jx + 6, 58 + ((stepFrame + j) % 2) * 3, '#ff3b6b', 9)
        }
        // Avalanche of PDFs on magenta AI brain
        for (let p = 0; p < 5; p++) {
          const py = 22 + ((stepFrame * 6 + p * 17) % 62)
          px(ctx, 180 + p * 22, py, 14, 16, '#f7f0e1')
          drawLabel(ctx, 'PDF', 181 + p * 22, py + 4, '#ff3b6b', 5)
        }
        px(ctx, 210, 84, 56, 32, '#7e22ce')
        drawLabel(ctx, '?! ERROR', 214, 96, '#ffd166', 7)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 24, 74, 44, stepFrame, heroColor)
        px(ctx, 84, 54, 48, 36, '#38e59d')
        drawLabel(ctx, 'S3 PDF', 90, 68, '#090612', 7)
        px(ctx, 132, 70, 22, 4, '#ffd166')
        px(ctx, 154, 46, 62, 50, '#0284c7')
        drawLabel(ctx, 'VECTOR', 162, 66, '#f7f0e1', 8)
        px(ctx, 216, 70, 22, 4, '#38e59d')
        px(ctx, 238, 52, 60, 40, '#0f766e')
        drawLabel(ctx, 'RAG+GR', 244, 68, '#ffd166', 8)
      } else {
        for (let j = 0; j < 3; j++) {
          const jx = 128 + j * 58
          px(ctx, jx, 44, 28, 22, '#f7f0e1')
          drawLabel(ctx, '10', jx + 6, 50, '#065f46', 9)
          px(ctx, jx + 4, 74, 20, 38, '#38bdf8')
        }
        drawHero(ctx, frame0, frame1, 38, 74, 46, stepFrame, heroColor)
      }
      break
    }

    case 'level-08': {
      // OP-08: Split screen "MI LAPTOP OK" vs "PROD ON FIRE" -> CI/CD pipeline -> PROD OK heartbeat
      if (act === 0) {
        // Left: cozy green laptop
        px(ctx, 16, 34, 130, 82, '#0b2b26')
        drawLabel(ctx, 'MI LAPTOP', 34, 42, '#38e59d', 8)
        px(ctx, 48, 64, 62, 34, '#334155')
        drawLabel(ctx, 'OK :)', 60, 76, '#38e59d', 9)
        // Divider bolt
        px(ctx, 156, 26, 6, 98, '#ffd166')
        // Right: Production on fire!
        px(ctx, 172, 34, 132, 82, '#3b0f1c')
        drawLabel(ctx, 'PRODUCCION', 194, 42, '#ff3b6b', 8)
        for (let f = 0; f < 4; f++) {
          const fh = 16 + ((stepFrame + f) % 3) * 8
          px(ctx, 188 + f * 26, 108 - fh, 16, fh, f % 2 === 0 ? '#ff6b2b' : '#ffd166')
        }
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 24, 74, 44, stepFrame, heroColor)
        const steps = ['CI/CD', 'IAC', 'IAM', 'WAF', 'CW']
        steps.forEach((st, idx) => {
          const bx = 86 + idx * 44
          px(ctx, bx, 60, 36, 30, idx % 2 === 0 ? '#1e3a8a' : '#065f46')
          drawLabel(ctx, st, bx + 5, 70, '#ffd166', 7)
          if (idx < steps.length - 1) px(ctx, bx + 36, 74, 8, 3, '#38e59d')
        })
      } else {
        drawHero(ctx, frame0, frame1, 38, 76, 44, stepFrame, heroColor)
        px(ctx, 114, 38, 176, 74, '#090612')
        px(ctx, 118, 42, 168, 66, '#0b2b26')
        drawLabel(ctx, 'PROD CERTIFICADA', 136, 48, '#38e59d', 8)
        // Green CloudWatch heartbeat line
        for (let h = 0; h < 18; h++) {
          const hy = h === 8 ? 68 : h === 9 ? 90 : 80
          px(ctx, 128 + h * 8, hy, 6, 3, '#38e59d')
        }
      }
      break
    }

    case 'level-09': {
      // OP-09: 50,000 ships + Storm Kraken boss -> EventBridge + SQS + Lambda -> serene skyway
      if (act === 0) {
        // Purple Storm Boss + swarming ships
        px(ctx, 206, 34, 72, 44, '#4c1d95')
        px(ctx, 218, 24, 48, 18, '#7c3aed')
        px(ctx, 224, 48, 8, 6, '#ffd166')
        px(ctx, 248, 48, 8, 6, '#ffd166')
        if (alt) px(ctx, 238, 78, 8, 22, '#ffd166')
        for (let n = 0; n < 10; n++) {
          const nx = 18 + ((stepFrame * 12 + n * 31) % 175)
          const ny = 36 + (n % 5) * 16
          px(ctx, nx, ny, 10, 4, '#38bdf8')
        }
        drawLabel(ctx, '50,000/s', 22, 24, '#ff6b2b', 9)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 24, 74, 44, stepFrame, heroColor)
        px(ctx, 94, 48, 64, 46, '#d946ef')
        drawLabel(ctx, 'EVENTS', 102, 66, '#f7f0e1', 8)
        px(ctx, 158, 56, 30, 3, '#ffd166')
        px(ctx, 158, 84, 30, 3, '#ffd166')
        px(ctx, 188, 42, 48, 24, '#ffd166')
        drawLabel(ctx, 'SQS', 200, 50, '#090612', 8)
        px(ctx, 188, 74, 48, 24, '#ff6b2b')
        drawLabel(ctx, 'LAMBDA', 193, 82, '#090612', 8)
        px(ctx, 250, 56, 48, 36, '#2dd4bf')
        drawLabel(ctx, 'IA', 268, 70, '#090612', 9)
      } else {
        // Synchronized calm telemetry lanes
        drawHero(ctx, frame0, frame1, 40, 76, 44, stepFrame, heroColor)
        for (let l = 0; l < 3; l++) {
          const ly = 44 + l * 22
          px(ctx, 112, ly, 184, 2, '#38e59d')
          const shipX = 116 + ((stepFrame * 9 + l * 45) % 160)
          px(ctx, shipX, ly - 4, 14, 10, '#ffd166')
        }
        drawLabel(ctx, 'TELEMETRIA EN CALMA', 124, 24, '#38e59d', 8)
      }
      break
    }

    case 'level-10': {
      // OP-10: Final Moon + 11 dimmed nodes -> All 4 mascots uniting power -> Overdeployed Rocket Flag!
      if (act === 0) {
        // Moon + waiting rocket with 11 dark slots
        px(ctx, 224, 26, 58, 58, '#ffd166')
        px(ctx, 236, 40, 12, 10, '#e6b800')
        drawMiniRocket(ctx, 72, 82, false, stepFrame)
        for (let i = 0; i < 11; i++) {
          const sx = 114 + (i % 4) * 24
          const sy = 44 + Math.floor(i / 4) * 24
          px(ctx, sx, sy, 18, 16, (i + stepFrame) % 4 === 0 ? '#38bdf8' : '#241e3b')
        }
        drawLabel(ctx, '11 NODOS MAESTROS', 112, 24, '#ffd166', 8)
      } else if (act === 1) {
        // Team constellation + player hero leading launch charge
        drawHero(ctx, frame0, frame1, 32, 74, 46, stepFrame, heroColor)
        const colors = ['#38bdf8', '#a855f7', '#ffd166', '#ff6b2b']
        colors.forEach((col, i) => {
          const nx = 112 + i * 44
          const ny = 42 + (i % 2) * 32
          px(ctx, nx, ny, 24, 22, col)
          px(ctx, nx + 24, ny + 10, 20, 2, '#38e59d')
        })
        drawLabel(ctx, 'STACK COMPLETO!', 126, 100, '#38e59d', 9)
      } else {
        // Rocket roaring to the Moon & orange Overdeployed flag!
        px(ctx, 198, 30, 88, 88, '#ffd166')
        px(ctx, 214, 52, 16, 14, '#e6b800')
        px(ctx, 246, 78, 18, 12, '#e6b800')
        drawMiniRocket(ctx, 114, 72 - ((stepFrame * 4) % 24), true, stepFrame)
        // Orange Overdeployed Flag planted on Moon!
        px(ctx, 240, 20, 3, 28, '#f7f0e1')
        px(ctx, 243, 20, 24 + (alt ? 2 : 0), 12, '#ff6b2b')
        drawHero(ctx, frame0, frame1, 26, 76, 44, stepFrame, heroColor)
      }
      break
    }

    default: {
      // AI Bedrock / Procedural simulation storyboard
      if (act === 0) {
        drawHero(ctx, frame0, frame1, 44, 74, 46, stepFrame, heroColor)
        px(ctx, 168, 38, 72, 68, '#0f766e')
        px(ctx, 174, 44, 60, 56, '#2dd4bf')
        px(ctx, 186, 58, 36, 20, '#090612')
        px(ctx, 192 + (stepFrame % 4) * 6, 65, 8, 6, '#ffd166')
        drawLabel(ctx, 'BEDROCK IA', 176, 84, '#090612', 8)
      } else if (act === 1) {
        drawHero(ctx, frame0, frame1, 28, 74, 44, stepFrame, heroColor)
        for (let b = 0; b < 5; b++) {
          const bh = 14 + ((stepFrame * 3 + b * 7) % 28)
          px(ctx, 102 + b * 14, 96 - bh, 10, bh, b % 2 === 0 ? '#38e59d' : '#ffd166')
        }
        drawLabel(ctx, 'OST SINTETIZADO', 96, 102, '#38bdf8', 7)
        px(ctx, 204, 44, 86, 62, '#1e293b')
        drawLabel(ctx, `${level.slots.length} NODOS`, 218, 68, '#ffd166', 9)
      } else {
        drawHero(ctx, frame0, frame1, 46, 74, 44, stepFrame, heroColor)
        px(ctx, 170, 34, 82, 82, '#241e3b')
        px(ctx, 182, 46, 58, 58, alt ? '#38e59d' : '#2dd4bf')
        drawLabel(ctx, 'PORTAL OK', 188, 72, '#090612', 8)
      }
      break
    }
  }
}

export function MissionCutsceneCanvas({
  level,
  slideIndex = 0,
  playerNickname,
  playerSkin,
  playerColor,
}: MissionCutsceneCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const slideChangedAtRef = useRef<number>(performance.now())
  const activeAct = Math.max(0, Math.min(2, slideIndex))

  useEffect(() => {
    slideChangedAtRef.current = performance.now()
  }, [level.id, activeAct])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const safeSkin = VALID_SKINS.has(playerSkin) ? playerSkin : 'cody'
    const frame0 = new Image()
    const frame1 = new Image()
    frame0.src = `/sprites/${safeSkin}-0.png`
    frame1.src = `/sprites/${safeSkin}-1.png`

    let rafId = 0

    const render = (now: number) => {
      const elapsed = now - slideChangedAtRef.current
      const stepFrame = Math.floor(now / 160)

      ctx.imageSmoothingEnabled = false
      const W = 320
      const H = 152

      // Backdrop
      px(ctx, 0, 0, W, H, '#120e1e')

      drawStoryScene(ctx, level, activeAct, stepFrame, elapsed, frame0, frame1, playerColor)

      // Sleek retro top story ribbon
      px(ctx, 0, 0, W, 17, '#090612')
      px(ctx, 0, 17, W, 1, '#4c3f75')
      const actTag = activeAct === 0 ? 'ACTO I' : activeAct === 1 ? 'ACTO II' : 'ACTO III'
      px(ctx, 4, 3, 46, 11, activeAct === 0 ? '#ff3b6b' : activeAct === 1 ? '#ffd166' : '#38e59d')
      drawLabel(ctx, actTag, 8, 5, '#090612', 7)
      drawLabel(ctx, getSceneBadge(level.id, activeAct), 56, 5, '#f7f0e1', 7)
      drawLabel(ctx, (playerNickname || 'PILOTO').toUpperCase().slice(0, 10), W - 6, 5, '#38bdf8', 7, 'right')

      // Snappy 240ms horizontal blind-wipe whenever mission or act changes
      if (elapsed < 240) {
        const remaining = Math.max(0, 1 - elapsed / 240)
        const coverW = Math.ceil(W * remaining)
        const barH = 12
        for (let row = 0; row < Math.ceil(H / barH); row++) {
          if (row % 2 === 0) {
            px(ctx, 0, row * barH, coverW, barH, '#090612')
          } else {
            px(ctx, W - coverW, row * barH, coverW, barH, '#090612')
          }
        }
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [activeAct, level, playerColor, playerNickname, playerSkin])

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={152}
      className="pixelated"
      style={{
        width: '100%',
        maxHeight: 248,
        aspectRatio: '320 / 152',
        display: 'block',
        background: '#120e1e',
        border: '3px solid #f7f0e1',
        boxShadow: 'inset 0 0 0 2px #090612, 0 4px 0 #090612',
        borderRadius: 4,
      }}
    />
  )
}
