/**
 * Retro 8-bit "Overdeployed" verification email for Amazon Cognito.
 *
 * Cognito uses the same template for sign-up confirmation and password-reset codes,
 * so the copy is intentionally generic ("código de acceso").
 *
 * Constraints (Cognito VerificationMessageTemplate):
 *  - Body must contain the code placeholder exactly once ({####}).
 *  - Body max 20,000 characters; subject max 140 characters.
 *  - Email clients strip <style>/web fonts unevenly → everything critical is inline,
 *    table-based, with monospace fallbacks.
 */

export const VERIFICATION_EMAIL_SUBJECT = '🚀 Overdeployed · Tu código de lanzamiento'

const PUBLIC_SITE_URL = 'https://main.d1ak40tcjhemza.amplifyapp.com'

const C = {
  void: '#120e1e',
  deck: '#1b162d',
  panel: '#241e3b',
  plum: '#4c3f75',
  cream: '#f7f0e1',
  muted: '#b8aacf',
  gold: '#ffd166',
  amber: '#ff6b2b',
  mint: '#38e59d',
  sky: '#38bdf8',
} as const

const ARCADE = "'Press Start 2P','Courier New',Courier,monospace"
const MONO = "'Space Mono','Courier New',Courier,monospace"

/** Hazard stripe built from table cells (gradients are unreliable in email clients). */
function hazardStripe(colorA: string, colorB: string, cells = 16): string {
  const tds = Array.from({ length: cells }, (_, i) =>
    `<td style="background:${i % 2 === 0 ? colorA : colorB};height:8px;font-size:0;line-height:0;">&nbsp;</td>`,
  ).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${tds}</tr></table>`
}

/** Tiny pixel star field row. */
function starRow(): string {
  return `<div style="font-family:${MONO};font-size:12px;letter-spacing:10px;color:${C.plum};text-align:center;line-height:1;">+&nbsp;·&nbsp;✦&nbsp;·&nbsp;+&nbsp;·&nbsp;✦&nbsp;·&nbsp;+</div>`
}

export function buildVerificationEmailBody(code: string): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<style>@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Space+Mono:wght@400;700&display=swap');</style>
</head>
<body style="margin:0;padding:0;background:${C.void};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.void};">Tu código de lanzamiento Overdeployed está listo. Insértalo para despegar.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.void};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${C.deck};border:3px solid ${C.gold};border-radius:10px;overflow:hidden;">
<tr><td>${hazardStripe(C.gold, C.amber)}</td></tr>

<tr><td align="center" style="padding:26px 22px 8px;">
${starRow()}
<img src="${PUBLIC_SITE_URL}/aws-x-cody.png" width="96" height="96" alt="AWS x Cody" style="display:block;margin:16px auto 12px;border:3px solid ${C.gold};border-radius:10px;image-rendering:pixelated;">
<div style="font-family:${ARCADE};font-size:10px;color:${C.sky};letter-spacing:2px;">AWS × CODY · ESTACIÓN ORBITAL</div>
<div style="font-family:${ARCADE};font-size:24px;line-height:1.3;color:${C.amber};margin-top:10px;text-shadow:0 3px 0 #040717;">OVERDEPLOYED</div>
</td></tr>

<tr><td style="padding:14px 22px 4px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0e0b1a;border:3px solid ${C.cream};border-radius:6px;">
<tr><td style="padding:14px 16px;font-family:${MONO};font-size:13px;line-height:1.7;color:${C.cream};">
<span style="color:${C.mint};">&gt; TRANSMISIÓN ENTRANTE...</span><br>
<span style="color:${C.mint};">&gt; CANAL: CONTROL DE MISIÓN</span><br>
¡Hola, piloto! Tu nave está en la plataforma y los motores calientes. Solo falta tu
<strong style="color:${C.gold};">código de lanzamiento</strong> para autorizar el despegue rumbo a la Luna.
</td></tr></table>
</td></tr>

<tr><td align="center" style="padding:20px 22px 6px;">
<div style="font-family:${ARCADE};font-size:10px;color:${C.gold};letter-spacing:2px;margin-bottom:12px;">▼ INSERT CODE ▼</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background:${C.void};border:4px solid ${C.gold};border-radius:8px;box-shadow:0 6px 0 #090612;">
<tr><td style="padding:16px 20px 16px 28px;font-family:${ARCADE};font-size:26px;line-height:1;color:${C.gold};letter-spacing:8px;text-align:center;">${code}</td></tr>
</table>
<div style="font-family:${MONO};font-size:11px;color:${C.muted};margin-top:14px;">Escríbelo en la pantalla de verificación del juego.</div>
</td></tr>

<tr><td style="padding:18px 22px 6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr>
<td width="33%" align="center" style="padding:6px;font-family:${MONO};font-size:11px;color:${C.cream};"><div style="font-size:20px;">🃏</div>Recoge servicios AWS</td>
<td width="34%" align="center" style="padding:6px;font-family:${MONO};font-size:11px;color:${C.cream};"><div style="font-size:20px;">🧩</div>Arma el diagrama</td>
<td width="33%" align="center" style="padding:6px;font-family:${MONO};font-size:11px;color:${C.cream};"><div style="font-size:20px;">🚀</div>Haz DEPLOY a la Luna</td>
</tr></table>
</td></tr>

<tr><td align="center" style="padding:14px 22px 22px;">
<a href="${PUBLIC_SITE_URL}/" style="display:inline-block;background:${C.amber};color:${C.void};font-family:${ARCADE};font-size:11px;text-decoration:none;padding:13px 20px;border:3px solid ${C.gold};border-radius:6px;">▶ VOLVER A LA ESTACIÓN</a>
</td></tr>

<tr><td style="padding:0 22px 20px;">
<div style="border-top:2px dashed ${C.plum};padding-top:14px;font-family:${MONO};font-size:11px;line-height:1.6;color:${C.muted};text-align:center;">
Este código es personal y caduca pronto. Si tú no lo solicitaste, ignora esta transmisión: tu cuenta sigue a salvo.<br>
<span style="color:${C.plum};">Hackatón CódigoFacilito × AWS · El aprendizaje en conjunto siempre es mejor</span>
</div>
${starRow()}
</td></tr>

<tr><td>${hazardStripe(C.amber, C.gold)}</td></tr>
</table>
</td></tr></table>
</body></html>`
}
