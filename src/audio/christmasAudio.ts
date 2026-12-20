import { MUSIC_TRACKS } from '../data/christmasContent';

export type ChimeVariant = 'card' | 'gift' | 'star' | 'globe' | 'letter-open' | 'celebrate';

export interface AudioState {
  isPlaying: boolean;
  trackId: string;
  volume: number;
  sfxEnabled: boolean;
  muted: boolean;
}

interface ScoreNote {
  freq: number;
  beats: number;
  bassFreq?: number;
}

// MIDI-derived frequencies (Hz) for festive music-box arrangements
const N = {
  REST: 0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
};

const SCORES: Record<string, ScoreNote[]> = {
  'silent-night': [
    { freq: N.G4, beats: 1.5, bassFreq: N.C3 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 1 },
    { freq: N.E4, beats: 3, bassFreq: N.G3 },
    { freq: N.G4, beats: 1.5, bassFreq: N.C3 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 1 },
    { freq: N.E4, beats: 3, bassFreq: N.G3 },
    { freq: N.D5, beats: 2, bassFreq: N.G3 },
    { freq: N.D5, beats: 1 },
    { freq: N.B4, beats: 3, bassFreq: N.D3 },
    { freq: N.C5, beats: 2, bassFreq: N.C3 },
    { freq: N.C5, beats: 1 },
    { freq: N.G4, beats: 3, bassFreq: N.E3 },
    { freq: N.A4, beats: 2, bassFreq: N.F3 },
    { freq: N.A4, beats: 1 },
    { freq: N.C5, beats: 1.5 },
    { freq: N.B4, beats: 0.5 },
    { freq: N.A4, beats: 1 },
    { freq: N.G4, beats: 1.5, bassFreq: N.C3 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 1 },
    { freq: N.E4, beats: 3, bassFreq: N.C3 },
    { freq: N.D5, beats: 2, bassFreq: N.G3 },
    { freq: N.D5, beats: 1 },
    { freq: N.F5, beats: 1.5, bassFreq: N.B3 },
    { freq: N.D5, beats: 0.5 },
    { freq: N.B4, beats: 1 },
    { freq: N.C5, beats: 3, bassFreq: N.C3 },
    { freq: N.E5, beats: 3, bassFreq: N.G3 },
    { freq: N.C5, beats: 1.5, bassFreq: N.C3 },
    { freq: N.G4, beats: 0.5 },
    { freq: N.E4, beats: 1 },
    { freq: N.G4, beats: 1.5, bassFreq: N.G3 },
    { freq: N.F4, beats: 0.5 },
    { freq: N.D4, beats: 1 },
    { freq: N.C4, beats: 4, bassFreq: N.C3 },
  ],
  'wish-merry': [
    { freq: N.D4, beats: 1, bassFreq: N.G3 },
    { freq: N.G4, beats: 1, bassFreq: N.G3 },
    { freq: N.G4, beats: 0.5 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 0.5 },
    { freq: N.Fs4, beats: 0.5 },
    { freq: N.E4, beats: 1, bassFreq: N.C3 },
    { freq: N.E4, beats: 1 },
    { freq: N.E4, beats: 1 },
    { freq: N.A4, beats: 1, bassFreq: N.A3 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.B4, beats: 0.5 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 0.5 },
    { freq: N.Fs4, beats: 1, bassFreq: N.D3 },
    { freq: N.D4, beats: 1 },
    { freq: N.D4, beats: 1 },
    { freq: N.B4, beats: 1, bassFreq: N.E3 },
    { freq: N.B4, beats: 0.5 },
    { freq: N.C5, beats: 0.5 },
    { freq: N.B4, beats: 0.5 },
    { freq: N.A4, beats: 0.5 },
    { freq: N.G4, beats: 1, bassFreq: N.C3 },
    { freq: N.E4, beats: 1 },
    { freq: N.D4, beats: 0.5 },
    { freq: N.D4, beats: 0.5 },
    { freq: N.E4, beats: 1, bassFreq: N.A3 },
    { freq: N.A4, beats: 1, bassFreq: N.D3 },
    { freq: N.Fs4, beats: 1 },
    { freq: N.G4, beats: 3, bassFreq: N.G3 },
  ],
  'jingle-bells': [
    { freq: N.E5, beats: 1, bassFreq: N.C3 },
    { freq: N.E5, beats: 1 },
    { freq: N.E5, beats: 2 },
    { freq: N.E5, beats: 1, bassFreq: N.G3 },
    { freq: N.E5, beats: 1 },
    { freq: N.E5, beats: 2 },
    { freq: N.E5, beats: 1, bassFreq: N.C3 },
    { freq: N.G5, beats: 1 },
    { freq: N.C5, beats: 1.5 },
    { freq: N.D5, beats: 0.5 },
    { freq: N.E5, beats: 4, bassFreq: N.E3 },
    { freq: N.F5, beats: 1, bassFreq: N.F3 },
    { freq: N.F5, beats: 1 },
    { freq: N.F5, beats: 1.5 },
    { freq: N.F5, beats: 0.5 },
    { freq: N.F5, beats: 1, bassFreq: N.C3 },
    { freq: N.E5, beats: 1 },
    { freq: N.E5, beats: 1 },
    { freq: N.E5, beats: 0.5 },
    { freq: N.E5, beats: 0.5 },
    { freq: N.E5, beats: 1, bassFreq: N.G3 },
    { freq: N.D5, beats: 1 },
    { freq: N.D5, beats: 1 },
    { freq: N.E5, beats: 1 },
    { freq: N.D5, beats: 2, bassFreq: N.D3 },
    { freq: N.G5, beats: 2, bassFreq: N.G3 },
  ],
};

function defaultContextFactory(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  return new AudioCtx();
}

/**
 * Polyphonic Web Audio synthesizer for holiday celesta & bell chimes.
 * Never instantiates AudioContext prior to explicit user interaction.
 */
export class ChristmasAudioEngine {
  private ctxFactory: () => AudioContext | null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private activeMusicOscs = new Set<OscillatorNode>();
  private state: AudioState = {
    isPlaying: false,
    trackId: MUSIC_TRACKS[0].id,
    volume: 0.55,
    sfxEnabled: true,
    muted: false,
  };
  private listeners = new Set<(state: AudioState) => void>();
  private timerId: number | null = null;
  private crackleTimerId: number | null = null;
  private fireCrackleEnabled = false;
  private fireCrackleIntensity = 1;
  private noiseBuffer: AudioBuffer | null = null;
  private noteIndex = 0;
  private nextNoteTime = 0;

  constructor(ctxFactory: () => AudioContext | null = defaultContextFactory) {
    this.ctxFactory = ctxFactory;
  }

  getState(): AudioState {
    return { ...this.state };
  }

  subscribe(listener: (state: AudioState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private readonly hookedContexts = new WeakSet<AudioContext>();

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      this.ctx = this.ctxFactory();
      if (this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.state.muted ? 0 : this.state.volume;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    return this.ctx;
  }

  private ensureMusicBus(): GainNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    if (!this.musicBus) {
      this.musicBus = ctx.createGain();
      this.musicBus.gain.setValueAtTime(1, ctx.currentTime);
      this.musicBus.connect(this.masterGain);

      // Subtle music-box echo tap (gracefully skipped in minimal test AudioContext mocks)
      if (typeof ctx.createDelay === 'function') {
        try {
          const delay = ctx.createDelay(0.6);
          const echoGain = ctx.createGain();
          delay.delayTime.setValueAtTime(0.24, ctx.currentTime);
          echoGain.gain.setValueAtTime(0.18, ctx.currentTime);
          this.musicBus.connect(delay);
          delay.connect(echoGain);
          echoGain.connect(this.masterGain);
        } catch {
          // Ignore optional echo routing failures
        }
      }
    }
    return this.musicBus;
  }

  private stopActiveMusicNodes(): void {
    const ctx = this.ctx;
    if (this.musicBus && ctx) {
      try {
        this.musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
        this.musicBus.disconnect();
      } catch {
        // Ignore disconnect errors on mock or closed contexts
      }
      this.musicBus = null;
    }

    const stopAt = ctx ? ctx.currentTime + 0.015 : 0;
    this.activeMusicOscs.forEach((osc) => {
      try {
        osc.stop(stopAt);
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    });
    this.activeMusicOscs.clear();
  }

  private registerMusicOscillator(osc: OscillatorNode): void {
    this.activeMusicOscs.add(osc);
    osc.onended = () => {
      this.activeMusicOscs.delete(osc);
    };
  }

  private attachStateChangeHook(ctx: AudioContext): void {
    if (this.hookedContexts.has(ctx)) return;
    this.hookedContexts.add(ctx);
    if (typeof ctx.addEventListener === 'function') {
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'running' && this.state.isPlaying) {
          this.ensureMusicBus();
          this.nextNoteTime = Math.max(ctx.currentTime + 0.04, this.nextNoteTime);
          this.scheduleLoop();
        }
      });
    }
  }

  async play(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.attachStateChangeHook(ctx);

    if (ctx.state === 'suspended') {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => {
            queueMicrotask(resolve);
          }),
        ]);
      } catch {
        // Ignore resume failure if blocked by browser policy
      }
    }

    if (this.state.isPlaying) return;
    this.ensureMusicBus();
    this.state.isPlaying = true;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.scheduleLoop();
    this.emit();
  }

  async unlockAudio(): Promise<boolean> {
    if (!this.state.isPlaying) return true;
    const ctx = this.ensureContext();
    if (!ctx) return true;
    this.attachStateChangeHook(ctx);

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    const isRunning = ctx.state === 'running';
    if (isRunning && this.state.isPlaying) {
      this.ensureMusicBus();
      this.nextNoteTime = Math.max(ctx.currentTime + 0.04, this.nextNoteTime);
      this.scheduleLoop();
    }
    return isRunning;
  }

  pause(): void {
    if (!this.state.isPlaying && this.timerId === null && this.activeMusicOscs.size === 0) {
      return;
    }
    this.state.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.stopActiveMusicNodes();
    this.emit();
  }

  async toggle(): Promise<void> {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
  }

  setVolume(value: number): void {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.5));
    this.state.volume = clamped;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        this.state.muted ? 0 : clamped,
        this.ctx.currentTime
      );
    }
    this.emit();
  }

  setMuted(muted: boolean): void {
    this.state.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        muted ? 0 : this.state.volume,
        this.ctx.currentTime
      );
    }
    if (muted) {
      this.stopCrackleLoop();
    } else if (this.fireCrackleEnabled) {
      this.startCrackleLoop();
    }
    this.emit();
  }

  setSfxEnabled(enabled: boolean): void {
    this.state.sfxEnabled = enabled;
    if (!enabled) {
      this.stopCrackleLoop();
    } else if (this.fireCrackleEnabled && !this.state.muted) {
      this.startCrackleLoop();
    }
    this.emit();
  }

  /**
   * Controls procedural cozy hearth crackling ambient bursts synchronized with fire intensity.
   */
  setFireCrackle(intensity: number, enabled: boolean): void {
    this.fireCrackleIntensity = Math.min(1.8, Math.max(0.1, intensity));
    this.fireCrackleEnabled = enabled;
    if (!enabled || this.state.muted || !this.state.sfxEnabled) {
      this.stopCrackleLoop();
    } else {
      this.startCrackleLoop();
    }
  }

  private getOrCreateNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (
      typeof ctx.createBuffer !== 'function' ||
      typeof ctx.createBufferSource !== 'function'
    ) {
      return null;
    }
    if (!this.noiseBuffer) {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 0.6);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private startCrackleLoop(): void {
    if (this.crackleTimerId !== null || typeof window === 'undefined') return;
    this.crackleTimerId = window.setInterval(() => {
      if (
        !this.fireCrackleEnabled ||
        this.state.muted ||
        !this.state.sfxEnabled ||
        !this.ctx ||
        this.ctx.state !== 'running' ||
        !this.masterGain
      ) {
        return;
      }
      // Probability scales organically with fire intensity
      if (Math.random() > Math.min(0.85, 0.25 + this.fireCrackleIntensity * 0.35)) {
        return;
      }
      const buffer = this.getOrCreateNoiseBuffer(this.ctx);
      if (!buffer || typeof this.ctx.createBiquadFilter !== 'function') return;
      try {
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100 + Math.random() * 2600, now);
        filter.Q.setValueAtTime(3.2, now);

        const gain = this.ctx.createGain();
        const peak = (0.015 + Math.random() * 0.032) * Math.min(1.4, this.fireCrackleIntensity);
        const dur = 0.025 + Math.random() * 0.045;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now, Math.random() * 0.4, dur + 0.02);
        src.stop(now + dur + 0.025);
      } catch {
        // Ignore audio scheduling errors in restricted contexts
      }
    }, 240);
  }

  private stopCrackleLoop(): void {
    if (this.crackleTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.crackleTimerId);
      this.crackleTimerId = null;
    }
  }

  private playPaperRustle(): void {
    if (!this.ctx || !this.masterGain || this.state.muted) return;
    const buffer = this.getOrCreateNoiseBuffer(this.ctx);
    if (!buffer || typeof this.ctx.createBiquadFilter !== 'function') return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(1.1, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.09, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0005, now + 0.19);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);
      src.start(now, 0, 0.22);
      src.stop(now + 0.24);
    } catch {
      // Ignore paper noise fallback
    }
  }

  async setTrack(trackId: string): Promise<void> {
    const exists = MUSIC_TRACKS.some((t) => t.id === trackId);
    if (!exists || trackId === this.state.trackId) return;

    const wasPlaying = this.state.isPlaying;
    this.pause();
    this.state.trackId = trackId;
    this.noteIndex = 0;
    this.emit();

    if (wasPlaying) {
      await this.play();
    }
  }

  playChime(variant: ChimeVariant): void {
    if (!this.state.sfxEnabled || this.state.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const chords: Record<ChimeVariant, number[]> = {
      card: [N.C5, N.E5, N.G5, N.B5],
      gift: [N.G4, N.B4, N.D5, N.Fs5, N.A5],
      star: [N.C5, N.G5, N.D5 * 2, N.E5 * 2],
      globe: [N.G5, N.B5, N.D5 * 2, N.G5 * 2],
      'letter-open': [N.E5, N.G5, N.B5, N.E5 * 2],
      celebrate: [N.C5, N.E5, N.G5, N.C6, N.E5 * 2, N.G5 * 2],
    };

    if (variant === 'letter-open') {
      this.playPaperRustle();
    }

    const notes = chords[variant];
    const now = ctx.currentTime;
    const gap = variant === 'celebrate' ? 0.075 : 0.055;
    notes.forEach((freq, idx) => {
      this.triggerBellNote(freq, now + idx * gap, variant === 'celebrate' ? 1.1 : 0.85, 0.14);
    });
  }

  private scheduleLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
    }

    const tick = () => {
      if (!this.state.isPlaying || !this.ctx) return;
      const track =
        MUSIC_TRACKS.find((t) => t.id === this.state.trackId) ?? MUSIC_TRACKS[0];
      const score = SCORES[track.id] ?? SCORES['silent-night'];
      const secPerBeat = 60 / track.tempoBpm;

      if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
        this.nextNoteTime = this.ctx.currentTime + 0.02;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
        const note = score[this.noteIndex % score.length];
        const dur = note.beats * secPerBeat;
        if (note.freq > 0) {
          this.triggerCelestaNote(note.freq, this.nextNoteTime, Math.max(0.35, dur * 1.15));
        }
        if (note.bassFreq && note.bassFreq > 0) {
          this.triggerPadNote(note.bassFreq, this.nextNoteTime, Math.max(0.9, dur * 2.2));
        }
        this.nextNoteTime += dur;
        this.noteIndex = (this.noteIndex + 1) % score.length;
      }
    };

    tick();
    this.timerId = window.setInterval(tick, 65);
  }

  private triggerCelestaNote(freq: number, startTime: number, duration: number): void {
    const bus = this.musicBus ?? this.masterGain;
    if (!this.ctx || !bus) return;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.18, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(bus);

    this.registerMusicOscillator(osc);
    this.registerMusicOscillator(overtone);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private triggerPadNote(freq: number, startTime: number, duration: number): void {
    const bus = this.musicBus ?? this.masterGain;
    if (!this.ctx || !bus) return;

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.08, startTime + Math.min(0.3, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(env);
    env.connect(bus);

    this.registerMusicOscillator(osc);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private triggerBellNote(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

    osc.connect(env);
    env.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  dispose(): void {
    this.stopCrackleLoop();
    this.pause();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
    this.listeners.clear();
  }
}

export const christmasAudio = new ChristmasAudioEngine();
