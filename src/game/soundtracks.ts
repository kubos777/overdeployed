import type { LevelSoundtrack } from '../../shared/level-spec'

export interface DualVoiceTrack {
  id: string
  name: string
  bpm: number
  leadWave: OscillatorType
  bassWave: OscillatorType
  leadGain?: number
  bassGain?: number
  /** Eighth-note steps; null = rest for rhythmic phrasing */
  leadNotes: ReadonlyArray<number | null>
  /** Matching-length bassline (or shorter, wrapped modulo length); null = rest */
  bassNotes: ReadonlyArray<number | null>
}

// Frequency table (Hz) for crisp retro 8-bit synthesis
const N = {
  E2: 82.41,
  F2: 87.31,
  Fs2: 92.5,
  G2: 98.0,
  Gs2: 103.83,
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Gs3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
} as const

/** Heroic upbeat D Major / Mixolydian 8-bit overworld march for the Sector Map. */
export const MAP_ADVENTURE_TRACK: DualVoiceTrack = {
  id: 'map-adventure',
  name: 'Carta Estelar (Aventura)',
  bpm: 132,
  leadWave: 'square',
  bassWave: 'triangle',
  leadGain: 0.026,
  bassGain: 0.032,
  leadNotes: [
    N.D4, N.A4, N.B4, N.D5, N.Fs5, null, N.E5, N.D5,
    N.A4, N.B4, N.D5, N.B4, N.A4, null, N.Fs4, N.A4,
    N.G4, N.B4, N.D5, N.G5, N.Fs5, N.E5, N.D5, null,
    N.C5, N.B4, N.A4, N.G4, N.A4, null, N.E4, N.A4,
  ],
  bassNotes: [
    N.D3, null, N.A3, null, N.D3, N.D3, N.A3, null,
    N.B2, null, N.Fs3, null, N.A2, null, N.E3, null,
    N.G2, null, N.D3, null, N.D3, null, N.A3, null,
    N.C3, null, N.G3, null, N.A2, N.E3, N.A3, null,
  ],
}

/** Himno triunfal 8-bit para la cinemática final "Guardianes de AWS". */
export const VICTORY_FINALE_TRACK: DualVoiceTrack = {
  id: 'victory-finale',
  name: 'Guardianes de AWS (Final)',
  bpm: 118,
  leadWave: 'square',
  bassWave: 'triangle',
  leadGain: 0.028,
  bassGain: 0.032,
  leadNotes: [
    N.F4, N.A4, N.C5, N.F5, null, N.E5, N.D5, N.C5,
    N.Bb4, N.D5, N.F5, N.E5, N.C5, null, N.G4, N.A4,
    N.Bb4, N.C5, N.D5, N.G5, N.F5, N.E5, N.D5, N.C5,
    N.A4, N.C5, N.F5, N.G5, N.A5, null, N.F5, null,
  ],
  bassNotes: [
    N.F2, null, N.C3, null, N.A2, null, N.C3, null,
    N.Bb2, null, N.F3, null, N.C3, null, N.G3, null,
    N.G2, null, N.D3, null, N.C3, null, N.G3, null,
    N.F2, null, N.C3, null, N.F2, N.C3, N.F3, null,
  ],
}

export const SECTOR_SOUNDTRACKS: Record<string, DualVoiceTrack> = {
  // Sector 01 — Playful C Major orbital alarm chiptune
  'level-01': {
    id: 'level-01',
    name: 'Alarma 3:00 AM',
    bpm: 128,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.025,
    bassGain: 0.03,
    leadNotes: [
      N.C5, N.G4, N.E4, N.G4, N.A4, null, N.G4, N.E4,
      N.F4, N.A4, N.C5, N.B4, N.G4, null, N.D5, null,
      N.E5, N.C5, N.G4, N.E4, N.F4, N.G4, N.A4, N.B4,
      N.C5, null, N.G4, null, N.E4, N.G4, N.C5, null,
    ],
    bassNotes: [
      N.C3, null, N.G3, null, N.A2, null, N.E3, null,
      N.F2, null, N.C3, null, N.G2, null, N.D3, null,
      N.C3, null, N.G3, null, N.F2, null, N.G2, null,
      N.C3, N.G2, N.C3, null, N.G2, null, N.C3, null,
    ],
  },

  // Sector 02 — A Minor mysterious AI autopilot arpeggio
  'level-02': {
    id: 'level-02',
    name: 'Piloto Nebulosa',
    bpm: 124,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    leadGain: 0.03,
    bassGain: 0.018,
    leadNotes: [
      N.A4, N.C5, N.E5, null, N.G5, N.E5, N.C5, N.B4,
      N.A4, null, N.E4, N.G4, N.B4, N.E5, N.D5, null,
      N.F4, N.A4, N.C5, N.E5, N.D5, null, N.B4, N.G4,
      N.A4, N.E4, N.C5, N.B4, N.A4, null, N.E5, null,
    ],
    bassNotes: [
      N.A2, null, N.E3, N.A2, N.G2, null, N.D3, N.G2,
      N.F2, null, N.C3, N.F2, N.E2, null, N.B2, N.E2,
      N.D3, null, N.A3, N.D3, N.G2, null, N.D3, N.G2,
      N.A2, null, N.E3, null, N.A2, null, N.E2, null,
    ],
  },

  // Sector 03 — E Minor driving rock-arcade riff
  'level-03': {
    id: 'level-03',
    name: 'Turbina de Cómputo',
    bpm: 144,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadGain: 0.024,
    bassGain: 0.02,
    leadNotes: [
      N.E4, N.E4, N.G4, N.B4, N.E5, null, N.D5, N.B4,
      N.C5, N.B4, N.A4, N.G4, N.Fs4, null, N.D4, null,
      N.E4, N.G4, N.B4, N.E5, N.G5, N.Fs5, N.E5, N.B4,
      N.C5, N.D5, N.B4, N.A4, N.G4, N.Fs4, N.E4, null,
    ],
    bassNotes: [
      N.E2, N.E2, N.E3, N.E2, N.E2, N.B2, N.D3, N.B2,
      N.C3, N.C3, N.G2, N.C3, N.B2, N.B2, N.Fs3, N.B2,
      N.E2, N.E2, N.B2, N.E3, N.G2, N.G2, N.D3, N.B2,
      N.C3, N.D3, N.B2, N.A2, N.B2, null, N.E2, null,
    ],
  },

  // Sector 04 — D Dorian groovy stealth vault groove
  'level-04': {
    id: 'level-04',
    name: 'Bóveda Cifrada',
    bpm: 130,
    leadWave: 'triangle',
    bassWave: 'square',
    leadGain: 0.03,
    bassGain: 0.02,
    leadNotes: [
      N.D4, null, N.F4, N.A4, N.C5, null, N.B4, N.A4,
      N.G4, N.F4, N.D4, null, N.F4, N.G4, N.A4, null,
      N.D5, null, N.C5, N.A4, N.B4, N.G4, N.A4, N.F4,
      N.E4, N.G4, N.F4, N.E4, N.D4, null, N.A4, null,
    ],
    bassNotes: [
      N.D3, N.D3, null, N.A3, N.C3, null, N.G3, null,
      N.G2, N.G2, null, N.D3, N.A2, null, N.E3, null,
      N.D3, null, N.C3, null, N.G2, null, N.F2, null,
      N.A2, null, N.E3, N.A2, N.D3, null, N.A2, null,
    ],
  },

  // Sector 05 — F# Minor cyber-defense pulse
  'level-05': {
    id: 'level-05',
    name: 'Escudo Orbital',
    bpm: 148,
    leadWave: 'sawtooth',
    bassWave: 'square',
    leadGain: 0.021,
    bassGain: 0.022,
    leadNotes: [
      N.Fs4, N.A4, N.Cs5, N.Fs5, N.E5, N.Cs5, N.A4, null,
      N.D5, N.Cs5, N.B4, N.A4, N.Gs4, null, N.E4, N.Gs4,
      N.Fs4, N.Cs5, N.Fs5, N.Cs5, N.D5, N.E5, N.Fs5, null,
      N.E5, N.D5, N.Cs5, N.B4, N.Cs5, null, N.Fs4, null,
    ],
    bassNotes: [
      N.Fs2, N.Fs2, N.Cs3, N.Fs2, N.E2, N.E2, N.B2, N.E2,
      N.D3, N.D3, N.A2, N.D3, N.Cs3, N.Cs3, N.Gs2, N.Cs3,
      N.Fs2, N.Fs2, N.Cs3, N.Fs2, N.D3, N.D3, N.A2, N.D3,
      N.E2, N.B2, N.Cs3, N.Gs2, N.Fs2, null, N.Cs3, null,
    ],
  },

  // Sector 06 — G Major upbeat hackathon synthpop
  'level-06': {
    id: 'level-06',
    name: 'Sprint 24 Horas',
    bpm: 152,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.024,
    bassGain: 0.032,
    leadNotes: [
      N.G4, N.B4, N.D5, N.G5, null, N.E5, N.D5, N.B4,
      N.C5, N.E5, N.G5, N.E5, N.D5, null, N.A4, N.B4,
      N.C5, N.D5, N.E5, N.Fs5, N.G5, null, N.D5, N.B4,
      N.A4, N.C5, N.B4, N.A4, N.G4, null, N.D5, null,
    ],
    bassNotes: [
      N.G2, null, N.D3, null, N.B2, null, N.D3, null,
      N.C3, null, N.G3, null, N.D3, null, N.A3, null,
      N.C3, null, N.G3, null, N.G2, null, N.D3, null,
      N.D3, N.A2, N.D3, N.Fs3, N.G2, null, N.D3, null,
    ],
  },

  // Sector 07 — C Minor crystalline vector arpeggios
  'level-07': {
    id: 'level-07',
    name: 'Biblioteca Cuántica',
    bpm: 134,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.034,
    bassGain: 0.03,
    leadNotes: [
      N.C5, N.Eb5, N.G5, N.Eb5, N.Bb4, N.D5, N.F5, N.D5,
      N.Gs4, N.C5, N.Eb5, N.C5, N.G4, N.B4, N.D5, null,
      N.C5, N.G5, N.Eb5, N.C5, N.F5, N.C5, N.Gs4, N.C5,
      N.G4, N.D5, N.B4, N.G4, N.C5, null, N.G4, null,
    ],
    bassNotes: [
      N.C3, null, N.G3, null, N.Bb2, null, N.F3, null,
      N.Gs2, null, N.Eb3, null, N.G2, null, N.D3, null,
      N.C3, null, N.Eb3, null, N.F2, null, N.C3, null,
      N.G2, null, N.D3, null, N.C3, null, N.G2, null,
    ],
  },

  // Sector 08 — Bb Major confident production march
  'level-08': {
    id: 'level-08',
    name: 'Certificación Prod',
    bpm: 140,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.024,
    bassGain: 0.032,
    leadNotes: [
      N.Bb4, N.Bb4, N.D5, N.F5, N.Eb5, null, N.D5, N.C5,
      N.D5, N.Bb4, N.G4, N.Bb4, N.C5, null, N.F4, null,
      N.Eb5, N.D5, N.C5, N.Bb4, N.C5, N.D5, N.Eb5, N.F5,
      N.D5, N.C5, N.Bb4, N.A4, N.Bb4, null, N.F5, null,
    ],
    bassNotes: [
      N.Bb2, null, N.F3, null, N.Eb3, null, N.Bb2, null,
      N.G2, null, N.D3, null, N.F2, null, N.C3, null,
      N.Eb3, null, N.Bb2, null, N.C3, null, N.F3, null,
      N.Bb2, N.F2, N.F3, null, N.Bb2, null, N.F2, null,
    ],
  },

  // Sector 09 — G Minor urgent Boss Battle theme
  'level-09': {
    id: 'level-09',
    name: 'Tormenta de Eventos (Jefe)',
    bpm: 160,
    leadWave: 'sawtooth',
    bassWave: 'square',
    leadGain: 0.022,
    bassGain: 0.022,
    leadNotes: [
      N.G4, N.Bb4, N.D5, N.G5, N.Fs5, N.G5, N.Eb5, N.D5,
      N.C5, N.Eb5, N.D5, N.C5, N.Bb4, N.A4, N.Fs4, N.D4,
      N.G4, N.D5, N.Bb4, N.G5, N.F5, N.Eb5, N.D5, N.C5,
      N.Bb4, N.D5, N.Fs5, N.A5, N.G5, null, N.D5, null,
    ],
    bassNotes: [
      N.G2, N.G2, N.D3, N.G2, N.Eb3, N.Eb3, N.Bb2, N.D3,
      N.C3, N.C3, N.G2, N.C3, N.D3, N.D3, N.A2, N.D3,
      N.G2, N.G2, N.Bb2, N.D3, N.F2, N.F2, N.C3, N.Eb3,
      N.D3, N.A2, N.D3, N.Fs3, N.G2, null, N.D3, null,
    ],
  },

  // Sector 10 — E Phrygian epic final boss anthem
  'level-10': {
    id: 'level-10',
    name: 'Órbita Final: Overdeployed',
    bpm: 168,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadGain: 0.024,
    bassGain: 0.02,
    leadNotes: [
      N.E5, N.F5, N.E5, N.D5, N.C5, N.B4, N.C5, N.E5,
      N.G5, N.F5, N.E5, N.D5, N.E5, null, N.B4, N.Gs4,
      N.E4, N.F4, N.G4, N.A4, N.B4, N.C5, N.D5, N.E5,
      N.F5, N.E5, N.D5, N.C5, N.B4, N.Gs4, N.E5, null,
    ],
    bassNotes: [
      N.E2, N.E2, N.E3, N.E2, N.F2, N.F2, N.C3, N.F2,
      N.G2, N.G2, N.D3, N.G2, N.E2, N.B2, N.E3, N.B2,
      N.A2, N.A2, N.E3, N.A2, N.D3, N.D3, N.A2, N.D3,
      N.F2, N.C3, N.E2, N.B2, N.E2, N.B2, N.E2, null,
    ],
  },
}

export function getSectorSoundtrack(levelId: string): DualVoiceTrack {
  const match = SECTOR_SOUNDTRACKS[levelId]
  if (match) return match

  // Deterministic fallback derived from levelId hash for custom IDs
  let hash = 0
  for (let i = 0; i < levelId.length; i++) {
    hash = (hash * 31 + levelId.charCodeAt(i)) >>> 0
  }
  const keys = Object.keys(SECTOR_SOUNDTRACKS)
  const fallbackKey = keys[hash % keys.length] ?? 'level-01'
  return SECTOR_SOUNDTRACKS[fallbackKey]!
}

export function toDualVoiceFromAiTrack(track: LevelSoundtrack): DualVoiceTrack {
  const leadNotes: Array<number | null> = track.notes.length > 0 ? [...track.notes] : [...SECTOR_SOUNDTRACKS['level-02']!.leadNotes]
  const bassNotes: Array<number | null> = leadNotes.map((freq, idx) => {
    if (freq === null || idx % 2 === 1) return null
    return Math.max(65.41, Number((freq * 0.5).toFixed(2)))
  })
  return {
    id: `ai-${track.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: track.name,
    bpm: track.bpm,
    leadWave: track.waveform,
    bassWave: 'triangle',
    leadGain: 0.026,
    bassGain: 0.028,
    leadNotes,
    bassNotes,
  }
}
