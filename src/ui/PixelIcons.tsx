import React from 'react'

export type PixelIconName =
  | 'squad'
  | 'hint'
  | 'trophy'
  | 'pilot'
  | 'star'
  | 'star-empty'
  | 'bolt'
  | 'rocket'
  | 'moon'
  | 'clock'
  | 'lock'
  | 'music'
  | 'mute'
  | 'fullscreen'
  | 'exit-fs'
  | 'play'
  | 'spark'
  | 'key'
  | 'logout'
  | 'ghost'
  | 'skull'
  | 'home'
  | 'speaker'
  | 'copy'
  | 'link'
  | 'cache'
  | 'heart'
  | 'boot'
  | 'potion'
  | 'asteroid'

interface PixelIconProps {
  name: PixelIconName
  size?: number
  color?: string
}

export function PixelIcon({ name, size = 16, color }: PixelIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {renderGlyph(name, color)}
    </svg>
  )
}

function renderGlyph(name: PixelIconName, customColor?: string): React.ReactNode {
  switch (name) {
    case 'squad':
      return (
        <>
          {/* Dos cascos conectados por enlace menta */}
          <rect x="1" y="4" width="5" height="6" fill="#ffd166" />
          <rect x="2" y="5" width="3" height="3" fill="#090612" />
          <rect x="2" y="10" width="3" height="3" fill="#38e59d" />
          <rect x="10" y="4" width="5" height="6" fill="#ff6b2b" />
          <rect x="11" y="5" width="3" height="3" fill="#090612" />
          <rect x="11" y="10" width="3" height="3" fill="#38e59d" />
          <rect x="6" y="6" width="4" height="2" fill="#38e59d" />
          <rect x="7" y="5" width="2" height="4" fill="#f7f0e1" />
        </>
      )

    case 'hint':
      return (
        <>
          {/* Faro/bombilla luminosa de pista cian-oro */}
          <rect x="7" y="0" width="2" height="2" fill="#38e59d" />
          <rect x="2" y="2" width="2" height="2" fill="#38bdf8" />
          <rect x="12" y="2" width="2" height="2" fill="#38bdf8" />
          <rect x="5" y="3" width="6" height="2" fill="#ffd166" />
          <rect x="3" y="5" width="10" height="5" fill="#ffd166" />
          <rect x="4" y="4" width="8" height="5" fill="#ff9f1c" />
          <rect x="6" y="5" width="4" height="3" fill="#f7f0e1" />
          <rect x="5" y="10" width="6" height="2" fill="#38bdf8" />
          <rect x="6" y="12" width="4" height="2" fill="#b8aacf" />
          <rect x="1" y="6" width="1" height="2" fill="#ffd166" />
          <rect x="14" y="6" width="1" height="2" fill="#ffd166" />
        </>
      )

    case 'trophy':
      return (
        <>
          <rect x="3" y="2" width="10" height="5" fill="#ffd166" />
          <rect x="1" y="3" width="2" height="3" fill="#ff6b2b" />
          <rect x="13" y="3" width="2" height="3" fill="#ff6b2b" />
          <rect x="4" y="3" width="2" height="3" fill="#f7f0e1" />
          <rect x="5" y="7" width="6" height="2" fill="#ff6b2b" />
          <rect x="7" y="9" width="2" height="3" fill="#ffd166" />
          <rect x="4" y="12" width="8" height="2" fill="#ffd166" />
          <rect x="3" y="14" width="10" height="1" fill="#090612" />
        </>
      )

    case 'pilot':
      return (
        <>
          {/* Casco espacial con visor cian */}
          <rect x="4" y="2" width="8" height="2" fill="#f7f0e1" />
          <rect x="3" y="4" width="10" height="7" fill="#f7f0e1" />
          <rect x="5" y="5" width="6" height="4" fill="#0e1c36" />
          <rect x="6" y="6" width="2" height="2" fill="#38e59d" />
          <rect x="4" y="11" width="8" height="3" fill="#4c3f75" />
          <rect x="7" y="1" width="2" height="1" fill="#ff6b2b" />
        </>
      )

    case 'star':
      return (
        <>
          <rect x="7" y="1" width="2" height="3" fill={customColor ?? '#ffd166'} />
          <rect x="2" y="5" width="12" height="2" fill={customColor ?? '#ffd166'} />
          <rect x="4" y="7" width="8" height="3" fill={customColor ?? '#ff6b2b'} />
          <rect x="5" y="4" width="6" height="5" fill={customColor ?? '#ffd166'} />
          <rect x="3" y="10" width="4" height="3" fill={customColor ?? '#ffd166'} />
          <rect x="9" y="10" width="4" height="3" fill={customColor ?? '#ffd166'} />
          <rect x="6" y="5" width="2" height="2" fill="#f7f0e1" />
        </>
      )

    case 'star-empty':
      return (
        <>
          <rect x="7" y="2" width="2" height="2" fill="#4c3f75" />
          <rect x="3" y="5" width="10" height="2" fill="#4c3f75" />
          <rect x="5" y="7" width="6" height="3" fill="#362d54" />
          <rect x="4" y="10" width="3" height="2" fill="#4c3f75" />
          <rect x="9" y="10" width="3" height="2" fill="#4c3f75" />
        </>
      )

    case 'bolt':
      return (
        <>
          <rect x="8" y="1" width="4" height="2" fill="#ffd166" />
          <rect x="6" y="3" width="4" height="3" fill="#ffd166" />
          <rect x="4" y="6" width="8" height="2" fill="#f7f0e1" />
          <rect x="6" y="8" width="4" height="3" fill="#ff6b2b" />
          <rect x="4" y="11" width="4" height="2" fill="#ff6b2b" />
          <rect x="3" y="13" width="2" height="2" fill="#ffd166" />
        </>
      )

    case 'rocket':
      return (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#ff3b6b" />
          <rect x="6" y="3" width="4" height="2" fill="#ff3b6b" />
          <rect x="5" y="5" width="6" height="6" fill="#f7f0e1" />
          <rect x="7" y="6" width="2" height="2" fill="#38e59d" />
          <rect x="3" y="8" width="2" height="3" fill="#ff6b2b" />
          <rect x="11" y="8" width="2" height="3" fill="#ff6b2b" />
          <rect x="6" y="11" width="4" height="2" fill="#4c3f75" />
          <rect x="7" y="13" width="2" height="2" fill="#ffd166" />
        </>
      )

    case 'moon':
      return (
        <>
          <rect x="5" y="2" width="6" height="12" fill="#ffd166" />
          <rect x="3" y="4" width="10" height="8" fill="#ffd166" />
          <rect x="2" y="6" width="12" height="4" fill="#ffd166" />
          <rect x="5" y="4" width="2" height="2" fill="#d99b26" />
          <rect x="9" y="8" width="3" height="2" fill="#d99b26" />
          <rect x="6" y="10" width="2" height="2" fill="#d99b26" />
          <rect x="10" y="4" width="2" height="2" fill="#f7f0e1" />
        </>
      )

    case 'clock':
      return (
        <>
          <rect x="6" y="1" width="4" height="2" fill="#ffd166" />
          <rect x="4" y="3" width="8" height="10" fill="#4c3f75" />
          <rect x="3" y="5" width="10" height="6" fill="#4c3f75" />
          <rect x="5" y="4" width="6" height="8" fill="#0e1c36" />
          <rect x="7" y="5" width="2" height="4" fill="#38e59d" />
          <rect x="8" y="8" width="3" height="2" fill="#ffd166" />
        </>
      )

    case 'lock':
      return (
        <>
          <rect x="5" y="2" width="6" height="2" fill="#b8aacf" />
          <rect x="5" y="4" width="2" height="3" fill="#b8aacf" />
          <rect x="9" y="4" width="2" height="3" fill="#b8aacf" />
          <rect x="3" y="7" width="10" height="7" fill="#4c3f75" />
          <rect x="4" y="8" width="8" height="5" fill="#241e3b" />
          <rect x="7" y="9" width="2" height="3" fill="#ffd166" />
        </>
      )

    case 'music':
      return (
        <>
          <rect x="6" y="2" width="7" height="3" fill="#38e59d" />
          <rect x="6" y="5" width="2" height="7" fill="#38e59d" />
          <rect x="11" y="5" width="2" height="6" fill="#38e59d" />
          <rect x="3" y="10" width="4" height="3" fill="#ffd166" />
          <rect x="9" y="9" width="4" height="3" fill="#ffd166" />
        </>
      )

    case 'mute':
      return (
        <>
          <rect x="2" y="6" width="3" height="4" fill="#b8aacf" />
          <rect x="5" y="4" width="3" height="8" fill="#b8aacf" />
          <rect x="10" y="5" width="2" height="2" fill="#ff3b6b" />
          <rect x="13" y="5" width="2" height="2" fill="#ff3b6b" />
          <rect x="11" y="7" width="3" height="2" fill="#ff3b6b" />
          <rect x="10" y="9" width="2" height="2" fill="#ff3b6b" />
          <rect x="13" y="9" width="2" height="2" fill="#ff3b6b" />
        </>
      )

    case 'fullscreen':
      return (
        <>
          <rect x="2" y="2" width="4" height="2" fill="#f7f0e1" />
          <rect x="2" y="2" width="2" height="4" fill="#f7f0e1" />
          <rect x="10" y="2" width="4" height="2" fill="#f7f0e1" />
          <rect x="12" y="2" width="2" height="4" fill="#f7f0e1" />
          <rect x="2" y="12" width="4" height="2" fill="#f7f0e1" />
          <rect x="2" y="10" width="2" height="4" fill="#f7f0e1" />
          <rect x="10" y="12" width="4" height="2" fill="#f7f0e1" />
          <rect x="12" y="10" width="2" height="4" fill="#f7f0e1" />
        </>
      )

    case 'exit-fs':
      return (
        <>
          <rect x="4" y="4" width="2" height="2" fill="#ffd166" />
          <rect x="2" y="5" width="4" height="1" fill="#ffd166" />
          <rect x="10" y="4" width="2" height="2" fill="#ffd166" />
          <rect x="10" y="5" width="4" height="1" fill="#ffd166" />
          <rect x="4" y="10" width="2" height="2" fill="#ffd166" />
          <rect x="2" y="10" width="4" height="1" fill="#ffd166" />
          <rect x="10" y="10" width="2" height="2" fill="#ffd166" />
          <rect x="10" y="10" width="4" height="1" fill="#ffd166" />
        </>
      )

    case 'play':
      return (
        <>
          <rect x="4" y="3" width="2" height="10" fill={customColor ?? '#ffd166'} />
          <rect x="6" y="4" width="2" height="8" fill={customColor ?? '#ffd166'} />
          <rect x="8" y="5" width="2" height="6" fill={customColor ?? '#ffd166'} />
          <rect x="10" y="6" width="2" height="4" fill={customColor ?? '#f7f0e1'} />
          <rect x="12" y="7" width="1" height="2" fill={customColor ?? '#f7f0e1'} />
        </>
      )

    case 'spark':
      return (
        <>
          <rect x="7" y="1" width="2" height="14" fill="#38e59d" />
          <rect x="1" y="7" width="14" height="2" fill="#38e59d" />
          <rect x="5" y="5" width="6" height="6" fill="#ffd166" />
          <rect x="7" y="7" width="2" height="2" fill="#f7f0e1" />
        </>
      )

    case 'key':
      return (
        <>
          <rect x="2" y="5" width="5" height="6" fill="#ffd166" />
          <rect x="3" y="6" width="3" height="4" fill="#090612" />
          <rect x="7" y="7" width="7" height="2" fill="#ffd166" />
          <rect x="11" y="9" width="1" height="2" fill="#ff6b2b" />
          <rect x="13" y="9" width="1" height="3" fill="#ff6b2b" />
        </>
      )

    case 'logout':
      return (
        <>
          <rect x="2" y="2" width="6" height="2" fill="#ff3b6b" />
          <rect x="2" y="4" width="2" height="8" fill="#ff3b6b" />
          <rect x="2" y="12" width="6" height="2" fill="#ff3b6b" />
          <rect x="6" y="7" width="7" height="2" fill="#f7f0e1" />
          <rect x="10" y="5" width="2" height="2" fill="#ffd166" />
          <rect x="10" y="9" width="2" height="2" fill="#ffd166" />
        </>
      )

    case 'ghost':
      return (
        <>
          <rect x="4" y="2" width="8" height="9" fill="#e879f9" />
          <rect x="3" y="4" width="10" height="8" fill="#e879f9" />
          <rect x="5" y="5" width="2" height="3" fill="#090612" />
          <rect x="9" y="5" width="2" height="3" fill="#090612" />
          <rect x="3" y="12" width="2" height="2" fill="#c084fc" />
          <rect x="7" y="12" width="2" height="2" fill="#c084fc" />
          <rect x="11" y="12" width="2" height="2" fill="#c084fc" />
        </>
      )

    case 'skull':
      return (
        <>
          <rect x="4" y="2" width="8" height="7" fill="#ff9eb5" />
          <rect x="3" y="4" width="10" height="4" fill="#ff9eb5" />
          <rect x="5" y="5" width="2" height="2" fill="#1a0614" />
          <rect x="9" y="5" width="2" height="2" fill="#1a0614" />
          <rect x="5" y="9" width="6" height="3" fill="#ff3b6b" />
          <rect x="6" y="10" width="1" height="2" fill="#1a0614" />
          <rect x="9" y="10" width="1" height="2" fill="#1a0614" />
        </>
      )

    case 'home':
      return (
        <>
          <rect x="7" y="2" width="2" height="2" fill="#ff6b2b" />
          <rect x="5" y="4" width="6" height="2" fill="#ff6b2b" />
          <rect x="3" y="6" width="10" height="2" fill="#ffd166" />
          <rect x="4" y="8" width="8" height="6" fill="#f7f0e1" />
          <rect x="7" y="10" width="2" height="4" fill="#4c3f75" />
        </>
      )

    case 'speaker':
      return (
        <>
          <rect x="2" y="6" width="3" height="4" fill="#ffd166" />
          <rect x="5" y="4" width="3" height="8" fill="#ffd166" />
          <rect x="10" y="6" width="1" height="4" fill="#38e59d" />
          <rect x="12" y="4" width="1" height="8" fill="#38e59d" />
        </>
      )

    case 'copy':
      return (
        <>
          <rect x="5" y="2" width="8" height="9" fill="#ffd166" />
          <rect x="6" y="3" width="6" height="7" fill="#1b162d" />
          <rect x="3" y="5" width="8" height="9" fill="#f7f0e1" />
          <rect x="4" y="6" width="6" height="7" fill="#241e3b" />
        </>
      )

    case 'link':
      return (
        <>
          <rect x="2" y="6" width="5" height="4" fill="#38e59d" />
          <rect x="3" y="7" width="3" height="2" fill="#090612" />
          <rect x="9" y="6" width="5" height="4" fill="#38e59d" />
          <rect x="10" y="7" width="3" height="2" fill="#090612" />
          <rect x="6" y="7" width="4" height="2" fill="#ffd166" />
        </>
      )

    case 'cache':
      return (
        <>
          <rect x="3" y="2" width="10" height="3" fill="#38e59d" />
          <rect x="3" y="6" width="10" height="3" fill="#4c3f75" />
          <rect x="3" y="10" width="10" height="3" fill="#4c3f75" />
          <rect x="5" y="3" width="2" height="1" fill="#090612" />
          <rect x="5" y="7" width="2" height="1" fill="#ffd166" />
          <rect x="5" y="11" width="2" height="1" fill="#ffd166" />
        </>
      )

    case 'heart':
      return (
        <>
          <rect x="3" y="3" width="4" height="2" fill="#ff3b6b" />
          <rect x="9" y="3" width="4" height="2" fill="#ff3b6b" />
          <rect x="2" y="5" width="12" height="4" fill="#ff3b6b" />
          <rect x="3" y="5" width="2" height="2" fill="#ff9eb5" />
          <rect x="4" y="9" width="8" height="2" fill="#ff3b6b" />
          <rect x="6" y="11" width="4" height="2" fill="#e11d48" />
          <rect x="7" y="13" width="2" height="1" fill="#9f1239" />
        </>
      )

    case 'boot':
      return (
        <>
          <rect x="1" y="4" width="3" height="2" fill="#f7f0e1" />
          <rect x="2" y="6" width="3" height="2" fill="#ffd166" />
          <rect x="5" y="3" width="5" height="7" fill="#38bdf8" />
          <rect x="5" y="8" width="10" height="4" fill="#0284c7" />
          <rect x="7" y="9" width="5" height="2" fill="#ff3b6b" />
          <rect x="4" y="12" width="11" height="2" fill="#ffd166" />
        </>
      )

    case 'potion':
      return (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#d97706" />
          <rect x="5" y="4" width="6" height="2" fill="#cbd5e1" />
          <rect x="4" y="6" width="8" height="7" fill="#ff3b6b" />
          <rect x="3" y="8" width="10" height="4" fill="#ff3b6b" />
          <rect x="7" y="7" width="2" height="5" fill="#f7f0e1" />
          <rect x="5" y="9" width="6" height="1" fill="#f7f0e1" />
        </>
      )

    case 'asteroid':
      return (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#64748b" />
          <rect x="2" y="5" width="12" height="6" fill="#475569" />
          <rect x="5" y="4" width="3" height="3" fill="#94a3b8" />
          <rect x="4" y="8" width="3" height="3" fill="#1e293b" />
          <rect x="9" y="6" width="3" height="3" fill="#1e293b" />
          <rect x="7" y="9" width="2" height="2" fill="#ff6b2b" />
        </>
      )
  }
}
