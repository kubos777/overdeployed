import type { LevelSoundtrack } from '../../shared/level-spec'
import {
  MAP_ADVENTURE_TRACK,
  SECTOR_SOUNDTRACKS,
  VICTORY_FINALE_TRACK,
  toDualVoiceFromAiTrack,
  type DualVoiceTrack,
} from './soundtracks'

type OscillatorKind = OscillatorType

interface NoteStep {
  freq: number
  duration: number
  type?: OscillatorKind
  gain?: number
  delay?: number
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null
  private muted = false
  private musicEnabled = false
  private levelMusicUserDisabled = false
  private musicTimer: number | null = null
  private musicStep = 0
  private musicSpeedMultiplier = 1
  private activeLevelTrack: DualVoiceTrack | null = null
  private titleAmbienceEnabled = true
  private titleTimer: number | null = null
  private titleStep = 0
  private mapMusicEnabled = true
  private mapMusicTimer: number | null = null
  private mapMusicStep = 0
  private finaleTimer: number | null = null
  private finaleStep = 0
  private musicListeners: Set<() => void> = new Set()

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    if (!this.ctx) {
      this.ctx = new Ctor()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined)
    }
    return this.ctx
  }

  private playSequence(steps: readonly NoteStep[]): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    for (const step of steps) {
      const start = now + (step.delay ?? 0)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = step.type ?? 'square'
      osc.frequency.setValueAtTime(step.freq, start)

      const vol = step.gain ?? 0.08
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(vol, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + step.duration)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + step.duration + 0.02)
    }
  }

  private playNoiseBurst(duration: number, filterType: BiquadFilterType, startFreq: number, endFreq: number, volume: number): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = filterType
    const now = ctx.currentTime
    filter.frequency.setValueAtTime(startFreq, now)
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start(now)
    src.stop(now + duration + 0.02)
  }

  playPickup(): void {
    this.playSequence([
      { freq: 440, duration: 0.06, type: 'square', gain: 0.07 },
      { freq: 660, duration: 0.08, type: 'square', gain: 0.07, delay: 0.05 },
    ])
  }

  playPlace(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.07, type: 'triangle', gain: 0.1 },
      { freq: 783.99, duration: 0.1, type: 'square', gain: 0.06, delay: 0.06 },
    ])
  }

  playDrop(): void {
    this.playSequence([
      { freq: 330, duration: 0.06, type: 'triangle', gain: 0.08 },
      { freq: 220, duration: 0.08, type: 'triangle', gain: 0.06, delay: 0.05 },
    ])
  }

  playOrb(): void {
    this.playSequence([
      { freq: 587.33, duration: 0.07, type: 'sine', gain: 0.09 },
      { freq: 880, duration: 0.08, type: 'sine', gain: 0.09, delay: 0.06 },
      { freq: 1174.66, duration: 0.14, type: 'triangle', gain: 0.09, delay: 0.12 },
    ])
  }

  playError(): void {
    this.playSequence([
      { freq: 196, duration: 0.12, type: 'sawtooth', gain: 0.08 },
      { freq: 146.83, duration: 0.18, type: 'sawtooth', gain: 0.08, delay: 0.11 },
    ])
  }

  playSuccess(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.08, type: 'square', gain: 0.07 },
      { freq: 659.25, duration: 0.08, type: 'square', gain: 0.07, delay: 0.07 },
      { freq: 783.99, duration: 0.14, type: 'square', gain: 0.08, delay: 0.14 },
    ])
  }

  playVictory(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.09, type: 'square', gain: 0.08 },
      { freq: 659.25, duration: 0.09, type: 'square', gain: 0.08, delay: 0.09 },
      { freq: 783.99, duration: 0.09, type: 'square', gain: 0.08, delay: 0.18 },
      { freq: 1046.5, duration: 0.28, type: 'square', gain: 0.09, delay: 0.27 },
    ])
  }

  playLaunch(): void {
    this.playNoiseBurst(0.65, 'bandpass', 220, 1400, 0.14)
    this.playSequence([
      { freq: 140, duration: 0.15, type: 'sawtooth', gain: 0.07 },
      { freq: 220, duration: 0.2, type: 'sawtooth', gain: 0.07, delay: 0.12 },
      { freq: 340, duration: 0.28, type: 'triangle', gain: 0.06, delay: 0.28 },
    ])
  }

  playExplosion(): void {
    this.playNoiseBurst(0.55, 'lowpass', 950, 90, 0.22)
    this.playSequence([
      { freq: 110, duration: 0.25, type: 'sawtooth', gain: 0.1 },
      { freq: 65, duration: 0.35, type: 'square', gain: 0.09, delay: 0.1 },
    ])
  }

  playCrashLanding(): void {
    this.playNoiseBurst(0.3, 'lowpass', 700, 140, 0.14)
    this.playSequence([
      { freq: 440, duration: 0.09, type: 'square', gain: 0.07, delay: 0.18 },
      { freq: 523.25, duration: 0.14, type: 'square', gain: 0.07, delay: 0.28 },
      { freq: 493.88, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0.42 },
    ])
  }

  playMoonLanding(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.08, type: 'square', gain: 0.08 },
      { freq: 659.25, duration: 0.08, type: 'square', gain: 0.08, delay: 0.08 },
      { freq: 783.99, duration: 0.08, type: 'square', gain: 0.08, delay: 0.16 },
      { freq: 1046.5, duration: 0.14, type: 'square', gain: 0.09, delay: 0.24 },
      { freq: 1318.5, duration: 0.28, type: 'square', gain: 0.09, delay: 0.36 },
    ])
  }

  playCountdownTick(): void {
    this.playSequence([{ freq: 880, duration: 0.05, type: 'square', gain: 0.05 }])
  }

  playHintForService(serviceId: string, category = 'computo'): void {
    // Deterministic 32-bit FNV-1a hash so every AWS service has a unique 8-bit motif.
    let hash = 2166136261
    for (let i = 0; i < serviceId.length; i++) {
      hash ^= serviceId.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    const u = hash >>> 0

    const categoryBaseFreq: Record<string, number> = {
      gestion: 392.0,
      seguridad: 329.63,
      costos: 440.0,
      integracion: 523.25,
      ia: 698.46,
      computo: 493.88,
      almacenamiento: 349.23,
      'base-de-datos': 293.66,
      redes: 587.33,
      frontend: 659.25,
      operaciones: 554.37,
    }
    const categoryWave: Record<string, OscillatorKind> = {
      gestion: 'triangle',
      seguridad: 'square',
      costos: 'triangle',
      integracion: 'square',
      ia: 'triangle',
      computo: 'square',
      almacenamiento: 'triangle',
      'base-de-datos': 'sawtooth',
      redes: 'square',
      frontend: 'square',
      operaciones: 'triangle',
    }

    const base = categoryBaseFreq[category] ?? 440
    const wave = categoryWave[category] ?? 'square'
    const pentatonic = [1, 1.125, 1.25, 1.5, 1.667, 2.0, 2.25]
    const n1 = pentatonic[u % pentatonic.length]!
    const n2 = pentatonic[(u >>> 4) % pentatonic.length]!
    const n3 = pentatonic[(u >>> 8) % pentatonic.length]!
    const n4 = pentatonic[((u >>> 12) % 4) + 3]!
    const speed = 0.055 + ((u >>> 16) % 3) * 0.012

    this.playSequence([
      { freq: base * n1, duration: 0.07, type: wave, gain: 0.075 },
      { freq: base * n2, duration: 0.07, type: wave, gain: 0.075, delay: speed },
      { freq: base * n3, duration: 0.08, type: wave, gain: 0.08, delay: speed * 2 },
      { freq: base * n4, duration: 0.16, type: 'triangle', gain: 0.09, delay: speed * 3 },
    ])
  }

  playEmptyHandWarn(): void {
    this.playSequence([
      { freq: 240, duration: 0.08, type: 'sawtooth', gain: 0.07 },
      { freq: 180, duration: 0.14, type: 'square', gain: 0.06, delay: 0.08 },
    ])
  }

  playPlaceHoldTick(progress: number): void {
    const p = Math.max(0, Math.min(1, progress))
    const freq = 340 + p * 480
    this.playSequence([{ freq, duration: 0.045, type: 'square', gain: 0.045 }])
  }

  playPlaceSlot(category = 'computo'): void {
    const categoryAccent: Record<string, number> = {
      gestion: 587.33,
      seguridad: 493.88,
      costos: 659.25,
      integracion: 783.99,
      ia: 1046.5,
      computo: 739.99,
      almacenamiento: 523.25,
      'base-de-datos': 440.0,
      redes: 880.0,
      frontend: 987.77,
      operaciones: 830.61,
    }
    const accent = categoryAccent[category] ?? 659.25
    this.playSequence([
      { freq: 220, duration: 0.05, type: 'triangle', gain: 0.09 },
      { freq: accent * 0.75, duration: 0.07, type: 'square', gain: 0.075, delay: 0.03 },
      { freq: accent, duration: 0.14, type: 'square', gain: 0.085, delay: 0.09 },
    ])
  }

  playSlotSwap(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.05, type: 'square', gain: 0.07 },
      { freq: 392.0, duration: 0.05, type: 'triangle', gain: 0.07, delay: 0.045 },
      { freq: 659.25, duration: 0.09, type: 'square', gain: 0.075, delay: 0.09 },
    ])
  }

  playUnplace(): void {
    this.playSequence([
      { freq: 587.33, duration: 0.05, type: 'square', gain: 0.065 },
      { freq: 440.0, duration: 0.07, type: 'triangle', gain: 0.065, delay: 0.045 },
    ])
  }

  playDeployChargeTick(progress: number): void {
    const p = Math.max(0, Math.min(1, progress))
    const freq = 220 + p * 740
    this.playSequence([
      { freq, duration: 0.06, type: 'sawtooth', gain: 0.055 },
      { freq: freq * 1.5, duration: 0.04, type: 'square', gain: 0.035, delay: 0.015 },
    ])
  }

  playDeployTrigger(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.06, type: 'square', gain: 0.085 },
      { freq: 659.25, duration: 0.06, type: 'square', gain: 0.085, delay: 0.055 },
      { freq: 783.99, duration: 0.07, type: 'square', gain: 0.09, delay: 0.11 },
      { freq: 1046.5, duration: 0.14, type: 'square', gain: 0.095, delay: 0.17 },
    ])
  }

  playCutsceneIntro(): void {
    this.playSequence([
      { freq: 330, duration: 0.055, type: 'square', gain: 0.07 },
      { freq: 494, duration: 0.055, type: 'square', gain: 0.07, delay: 0.05 },
      { freq: 659, duration: 0.055, type: 'square', gain: 0.075, delay: 0.1 },
      { freq: 988, duration: 0.08, type: 'square', gain: 0.08, delay: 0.15 },
      { freq: 784, duration: 0.12, type: 'triangle', gain: 0.075, delay: 0.23 },
      { freq: 1046.5, duration: 0.18, type: 'square', gain: 0.085, delay: 0.34 },
    ])
  }

  playDialogueBlip(step = 0): void {
    const freq = 660 + (step % 4) * 55
    this.playSequence([{ freq, duration: 0.025, type: 'square', gain: 0.03 }])
  }

  playMenuMove(): void {
    this.playSequence([{ freq: 740, duration: 0.035, type: 'square', gain: 0.05 }])
  }

  playMenuSelect(): void {
    this.playSequence([
      { freq: 659.25, duration: 0.05, type: 'square', gain: 0.075 },
      { freq: 987.77, duration: 0.1, type: 'square', gain: 0.08, delay: 0.05 },
    ])
  }

  playHurryUp(): void {
    this.playSequence([
      { freq: 587.33, duration: 0.07, type: 'square', gain: 0.09 },
      { freq: 783.99, duration: 0.07, type: 'square', gain: 0.09, delay: 0.07 },
      { freq: 987.77, duration: 0.08, type: 'square', gain: 0.09, delay: 0.14 },
      { freq: 1174.66, duration: 0.14, type: 'square', gain: 0.1, delay: 0.22 },
      { freq: 1396.91, duration: 0.2, type: 'square', gain: 0.1, delay: 0.36 },
    ])
  }

  playAntiSpawn(): void {
    this.playNoiseBurst(0.28, 'bandpass', 520, 140, 0.12)
    this.playSequence([
      { freq: 329.63, duration: 0.1, type: 'sawtooth', gain: 0.085 },
      { freq: 277.18, duration: 0.1, type: 'sawtooth', gain: 0.085, delay: 0.1 },
      { freq: 220.0, duration: 0.14, type: 'square', gain: 0.09, delay: 0.2 },
      { freq: 164.81, duration: 0.26, type: 'sawtooth', gain: 0.095, delay: 0.34 },
    ])
  }

  playSpiritSpawn(): void {
    this.playSequence([
      { freq: 740.0, duration: 0.08, type: 'sine', gain: 0.045 },
      { freq: 622.25, duration: 0.11, type: 'triangle', gain: 0.045, delay: 0.06 },
      { freq: 523.25, duration: 0.14, type: 'sine', gain: 0.04, delay: 0.13 },
    ])
  }

  playPlayerCaught(): void {
    this.playNoiseBurst(0.32, 'lowpass', 720, 110, 0.16)
    this.playSequence([
      { freq: 392.0, duration: 0.1, type: 'square', gain: 0.09 },
      { freq: 349.23, duration: 0.1, type: 'square', gain: 0.09, delay: 0.1 },
      { freq: 293.66, duration: 0.12, type: 'sawtooth', gain: 0.09, delay: 0.2 },
      { freq: 196.0, duration: 0.28, type: 'square', gain: 0.1, delay: 0.32 },
    ])
  }

  playTurboBoost(): void {
    this.playSequence([
      { freq: 440, duration: 0.055, type: 'triangle', gain: 0.08 },
      { freq: 659.25, duration: 0.06, type: 'square', gain: 0.07, delay: 0.04 },
      { freq: 987.77, duration: 0.1, type: 'square', gain: 0.08, delay: 0.085 },
    ])
  }

  playLaserBlocked(): void {
    this.playSequence([
      { freq: 150, duration: 0.09, type: 'sawtooth', gain: 0.075 },
      { freq: 220, duration: 0.07, type: 'square', gain: 0.055, delay: 0.02 },
    ])
  }

  playDroneZap(): void {
    this.playNoiseBurst(0.14, 'bandpass', 620, 180, 0.09)
    this.playSequence([
      { freq: 520, duration: 0.05, type: 'sawtooth', gain: 0.08 },
      { freq: 260, duration: 0.07, type: 'square', gain: 0.08, delay: 0.045 },
      { freq: 140, duration: 0.12, type: 'sawtooth', gain: 0.085, delay: 0.1 },
    ])
  }

  playAsteroidHit(): void {
    this.playNoiseBurst(0.24, 'lowpass', 420, 75, 0.18)
    this.playSequence([
      { freq: 190, duration: 0.08, type: 'sawtooth', gain: 0.1 },
      { freq: 110, duration: 0.12, type: 'square', gain: 0.09, delay: 0.07 },
      { freq: 68, duration: 0.18, type: 'sawtooth', gain: 0.1, delay: 0.16 },
    ])
  }

  playMeteorWarn(): void {
    this.playSequence([
      { freq: 1180, duration: 0.08, type: 'sine', gain: 0.04 },
      { freq: 880, duration: 0.12, type: 'triangle', gain: 0.035, delay: 0.07 },
    ])
  }

  playMeteorHit(): void {
    this.playNoiseBurst(0.22, 'bandpass', 900, 140, 0.15)
    this.playSequence([
      { freq: 620, duration: 0.06, type: 'sawtooth', gain: 0.085 },
      { freq: 210, duration: 0.12, type: 'square', gain: 0.09, delay: 0.05 },
      { freq: 95, duration: 0.16, type: 'sawtooth', gain: 0.09, delay: 0.14 },
    ])
  }

  playBootPickup(): void {
    this.playSequence([
      { freq: 523.25, duration: 0.045, type: 'square', gain: 0.07 },
      { freq: 659.25, duration: 0.045, type: 'square', gain: 0.07, delay: 0.04 },
      { freq: 783.99, duration: 0.05, type: 'square', gain: 0.075, delay: 0.08 },
      { freq: 1046.5, duration: 0.06, type: 'square', gain: 0.08, delay: 0.125 },
      { freq: 1318.51, duration: 0.12, type: 'triangle', gain: 0.085, delay: 0.18 },
    ])
  }

  playPotionHeal(): void {
    this.playSequence([
      { freq: 440, duration: 0.06, type: 'triangle', gain: 0.08 },
      { freq: 554.37, duration: 0.06, type: 'sine', gain: 0.08, delay: 0.055 },
      { freq: 659.25, duration: 0.07, type: 'triangle', gain: 0.085, delay: 0.11 },
      { freq: 880, duration: 0.15, type: 'sine', gain: 0.09, delay: 0.17 },
    ])
  }

  playDukeHit(): void {
    this.playNoiseBurst(0.14, 'bandpass', 580, 160, 0.1)
    this.playSequence([
      { freq: 340, duration: 0.06, type: 'square', gain: 0.08 },
      { freq: 220, duration: 0.08, type: 'sawtooth', gain: 0.085, delay: 0.05 },
      { freq: 140, duration: 0.14, type: 'square', gain: 0.09, delay: 0.11 },
    ])
  }

  playSnakeSteal(): void {
    this.playNoiseBurst(0.22, 'highpass', 2200, 750, 0.12)
    this.playSequence([
      { freq: 780, duration: 0.06, type: 'sawtooth', gain: 0.08 },
      { freq: 440, duration: 0.07, type: 'sawtooth', gain: 0.08, delay: 0.05 },
      { freq: 195, duration: 0.14, type: 'square', gain: 0.09, delay: 0.11 },
    ])
  }

  subscribeMusicChange(listener: () => void): () => void {
    this.musicListeners.add(listener)
    return () => {
      this.musicListeners.delete(listener)
    }
  }

  private notifyMusicChange(): void {
    for (const listener of this.musicListeners) {
      listener()
    }
  }

  setMusicSpeed(multiplier: number): void {
    const clamped = Math.max(0.5, Math.min(2.5, multiplier))
    if (Math.abs(clamped - this.musicSpeedMultiplier) < 0.01) return
    this.musicSpeedMultiplier = clamped
    if (this.musicEnabled && !this.muted) {
      this.stopMusicLoop()
      this.startMusicLoop()
    }
  }

  isMuted(): boolean {
    return this.muted
  }

  toggleMute(): boolean {
    this.muted = !this.muted
    if (this.muted) {
      this.stopMusicLoop()
      this.stopTitleAmbience()
      this.stopMapAdventureMusic()
      this.stopFinaleMusic()
    } else if (this.musicEnabled) {
      this.startMusicLoop()
    }
    this.notifyMusicChange()
    return this.muted
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled && !this.muted
  }

  toggleMusic(): boolean {
    if (this.muted) {
      this.muted = false
      this.musicEnabled = true
    } else {
      this.musicEnabled = !this.musicEnabled
    }
    this.levelMusicUserDisabled = !this.musicEnabled
    if (this.musicEnabled) {
      this.startMusicLoop()
    } else {
      this.stopMusicLoop()
    }
    this.notifyMusicChange()
    return this.isMusicEnabled()
  }

  setLevelTrack(track: DualVoiceTrack | null): void {
    this.activeLevelTrack = track
    this.musicStep = 0
    if (this.musicEnabled && !this.muted) {
      this.stopMusicLoop()
      this.startMusicLoop()
    }
  }

  setCustomTrack(track: LevelSoundtrack | null): void {
    this.setLevelTrack(track ? toDualVoiceFromAiTrack(track) : null)
  }

  startLevelMusicIfAllowed(): boolean {
    if (typeof window === 'undefined' || this.muted || this.levelMusicUserDisabled) {
      this.musicEnabled = false
      this.notifyMusicChange()
      return false
    }
    this.musicEnabled = true
    const ctx = this.ensureContext()
    if (ctx && ctx.state !== 'suspended') {
      this.startMusicLoop()
    }
    this.notifyMusicChange()
    return true
  }

  stopLevelMusic(): void {
    this.musicEnabled = false
    this.stopMusicLoop()
    this.notifyMusicChange()
  }

  isMapMusicEnabled(): boolean {
    return this.mapMusicEnabled && !this.muted
  }

  toggleMapMusic(): boolean {
    if (this.muted) {
      this.muted = false
      this.mapMusicEnabled = true
    } else {
      this.mapMusicEnabled = !this.mapMusicEnabled
    }
    if (this.mapMusicEnabled) {
      this.startMapAdventureMusic()
    } else {
      this.stopMapAdventureMusic()
    }
    this.notifyMusicChange()
    return this.isMapMusicEnabled()
  }

  startMapAdventureMusic(): void {
    if (typeof window === 'undefined' || this.muted || !this.mapMusicEnabled) return
    this.stopTitleAmbience()
    this.stopMusicLoop()
    this.stopFinaleMusic()
    const ctx = this.ensureContext()
    if (!ctx || ctx.state === 'suspended') {
      return
    }
    if (this.mapMusicTimer !== null) return

    const track = MAP_ADVENTURE_TRACK
    const intervalMs = Math.max(90, Math.round(60_000 / track.bpm / 2))

    const tick = () => {
      if (this.muted || !this.mapMusicEnabled) return
      const activeCtx = this.ensureContext()
      if (!activeCtx || activeCtx.state === 'suspended') return
      this.playDualVoiceStep(track, this.mapMusicStep, intervalMs)
      this.mapMusicStep++
    }

    tick()
    this.mapMusicTimer = window.setInterval(tick, intervalMs)
  }

  stopMapAdventureMusic(): void {
    if (this.mapMusicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.mapMusicTimer)
      this.mapMusicTimer = null
    }
  }

  startFinaleMusic(): void {
    if (typeof window === 'undefined' || this.muted) return
    this.stopTitleAmbience()
    this.stopMapAdventureMusic()
    this.stopMusicLoop()
    const ctx = this.ensureContext()
    if (!ctx || ctx.state === 'suspended') {
      return
    }
    if (this.finaleTimer !== null) return

    const track = VICTORY_FINALE_TRACK
    const intervalMs = Math.max(95, Math.round(60_000 / track.bpm / 2))

    const tick = () => {
      if (this.muted) return
      const activeCtx = this.ensureContext()
      if (!activeCtx || activeCtx.state === 'suspended') return
      this.playDualVoiceStep(track, this.finaleStep, intervalMs)
      this.finaleStep++
    }

    tick()
    this.finaleTimer = window.setInterval(tick, intervalMs)
  }

  stopFinaleMusic(): void {
    if (this.finaleTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.finaleTimer)
      this.finaleTimer = null
    }
  }

  playSoundtrackFanfare(track: LevelSoundtrack): void {
    const preview = track.notes.slice(0, 8)
    if (preview.length === 0) return
    const stepSec = Math.max(0.065, Math.min(0.11, 30 / track.bpm / 2))
    const steps: NoteStep[] = preview.map((freq, idx) => ({
      freq,
      duration: stepSec * 1.4,
      type: track.waveform,
      gain: idx === preview.length - 1 ? 0.085 : 0.065,
      delay: idx * stepSec,
    }))
    this.playSequence(steps)
  }

  isTitleAmbienceEnabled(): boolean {
    return this.titleAmbienceEnabled && !this.muted
  }

  toggleTitleAmbience(): boolean {
    if (this.muted) {
      this.muted = false
      this.titleAmbienceEnabled = true
    } else {
      this.titleAmbienceEnabled = !this.titleAmbienceEnabled
    }
    if (this.titleAmbienceEnabled) {
      this.startTitleAmbience()
    } else {
      this.stopTitleAmbience()
    }
    return this.isTitleAmbienceEnabled()
  }

  startTitleAmbience(): void {
    if (typeof window === 'undefined' || this.muted || !this.titleAmbienceEnabled) return
    this.stopMusicLoop()
    this.stopMapAdventureMusic()
    this.stopFinaleMusic()
    const ctx = this.ensureContext()
    if (!ctx || ctx.state === 'suspended') {
      return
    }
    if (this.titleTimer !== null) return

    // Progresión espacial tranquila (~70 BPM, inspirada en acordes maj7/m7 flotantes)
    const chords: ReadonlyArray<readonly number[]> = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [196.0, 246.94, 293.66, 329.63], // G6
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 261.63, 293.66, 392.0], // Gsus4
    ]
    const melody: readonly number[] = [
      659.25, 587.33, 523.25, 493.88, 659.25, 783.99, 587.33, 523.25,
      659.25, 523.25, 493.88, 392.0, 523.25, 587.33, 659.25, 587.33,
    ]

    const tick = () => {
      if (this.muted || !this.titleAmbienceEnabled) return
      const activeCtx = this.ensureContext()
      if (!activeCtx || activeCtx.state === 'suspended') return

      if (this.titleStep % 2 === 0) {
        const chord = chords[Math.floor(this.titleStep / 2) % chords.length]!
        this.playPadChord(chord, 1.75, 0.022)
      }
      const leadFreq = melody[this.titleStep % melody.length]!
      this.playSequence([
        { freq: leadFreq, duration: 0.55, type: 'sine', gain: 0.024 },
        { freq: leadFreq * 2, duration: 0.32, type: 'triangle', gain: 0.009, delay: 0.28 },
      ])
      this.titleStep++
    }

    tick()
    this.titleTimer = window.setInterval(tick, 860)
  }

  stopTitleAmbience(): void {
    if (this.titleTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.titleTimer)
      this.titleTimer = null
    }
  }

  private playPadChord(freqs: readonly number[], duration: number, gainPeak: number): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(760, now)

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, now)
    master.gain.linearRampToValueAtTime(gainPeak, now + 0.35)
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    filter.connect(master)
    master.connect(ctx.destination)

    for (const f of freqs) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now)
      osc.connect(filter)
      osc.start(now)
      osc.stop(now + duration + 0.05)
    }
  }

  private playDualVoiceStep(track: DualVoiceTrack, stepIndex: number, intervalMs: number): void {
    const leadFreq = track.leadNotes[stepIndex % track.leadNotes.length]
    const bassFreq = track.bassNotes.length > 0 ? track.bassNotes[stepIndex % track.bassNotes.length] : null
    const duration = Math.min(0.24, (intervalMs / 1000) * 1.15)
    const steps: NoteStep[] = []
    if (typeof leadFreq === 'number' && leadFreq > 0) {
      steps.push({
        freq: leadFreq,
        duration,
        type: track.leadWave,
        gain: track.leadGain ?? 0.026,
      })
    }
    if (typeof bassFreq === 'number' && bassFreq > 0) {
      steps.push({
        freq: bassFreq,
        duration: duration * 1.05,
        type: track.bassWave,
        gain: track.bassGain ?? 0.025,
      })
    }
    if (steps.length > 0) {
      this.playSequence(steps)
    }
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimer !== null) return
    this.stopTitleAmbience()
    this.stopMapAdventureMusic()
    this.stopFinaleMusic()
    const track = this.activeLevelTrack ?? SECTOR_SOUNDTRACKS['level-01']!
    const baseMs = Math.round(60_000 / track.bpm / 2)
    const intervalMs = Math.max(75, Math.round(baseMs / this.musicSpeedMultiplier))
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return
      this.playDualVoiceStep(track, this.musicStep, intervalMs)
      this.musicStep++
    }, intervalMs)
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer)
      this.musicTimer = null
    }
  }
}

export const gameAudio = new RetroAudioEngine()
