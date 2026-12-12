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
  private musicTimer: number | null = null
  private musicStep = 0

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

  isMuted(): boolean {
    return this.muted
  }

  toggleMute(): boolean {
    this.muted = !this.muted
    if (this.muted) {
      this.stopMusicLoop()
    } else if (this.musicEnabled) {
      this.startMusicLoop()
    }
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
    if (this.musicEnabled) {
      this.startMusicLoop()
    } else {
      this.stopMusicLoop()
    }
    return this.isMusicEnabled()
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimer !== null) return
    const scale = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0]
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return
      const freq = scale[this.musicStep % scale.length]!
      this.musicStep++
      this.playSequence([{ freq, duration: 0.14, type: 'triangle', gain: 0.03 }])
    }, 280)
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer)
      this.musicTimer = null
    }
  }
}

export const gameAudio = new RetroAudioEngine()
