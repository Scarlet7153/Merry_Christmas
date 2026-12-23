import { MUSIC_TRACKS } from '../data/christmasContent';

export type ChimeVariant = 'card' | 'gift' | 'star' | 'globe' | 'letter-open' | 'celebrate';

export interface AudioState {
  isPlaying: boolean;
  awaitingUnlock: boolean;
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
};

function defaultContextFactory(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  return new AudioCtx();
}

function defaultMediaFactory(src: string): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  const audio = new Audio(src);
  audio.loop = true;
  audio.preload = 'auto';
  return audio;
}

/**
 * Polyphonic Web Audio synthesizer & MP3 soundtrack player for holiday music and bell chimes.
 * Never instantiates AudioContext or HTMLAudioElement prior to explicit user/playback request.
 */
export class ChristmasAudioEngine {
  private ctxFactory: () => AudioContext | null;
  private mediaFactory: (src: string) => HTMLAudioElement | null;
  private ctx: AudioContext | null = null;
  private mediaEl: HTMLAudioElement | null = null;
  private mediaSrc = '';
  private mediaPendingUnlock = false;
  private mediaPlayPromise: Promise<boolean> | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private activeMusicOscs = new Set<OscillatorNode>();
  private state: AudioState = {
    isPlaying: false,
    awaitingUnlock: false,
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
  private warmFireBuffer: AudioBuffer | null = null;
  private crackleBedSource: AudioBufferSourceNode | null = null;
  private crackleBedGain: GainNode | null = null;
  private noteIndex = 0;
  private nextNoteTime = 0;

  constructor(
    ctxFactory: () => AudioContext | null = defaultContextFactory,
    mediaFactory: (src: string) => HTMLAudioElement | null = defaultMediaFactory
  ) {
    this.ctxFactory = ctxFactory;
    this.mediaFactory = mediaFactory;
  }

  private getCurrentTrack() {
    return MUSIC_TRACKS.find((t) => t.id === this.state.trackId) ?? MUSIC_TRACKS[0];
  }

  private syncMediaVolume(): void {
    if (!this.mediaEl) return;
    this.mediaEl.muted = this.state.muted;
    this.mediaEl.volume = this.state.muted ? 0 : this.state.volume;
  }

  private ensureMediaElement(url: string): HTMLAudioElement | null {
    if (this.mediaEl && this.mediaSrc === url) {
      this.syncMediaVolume();
      return this.mediaEl;
    }
    this.releaseMediaElement();
    const audio = this.mediaFactory(url);
    if (!audio) return null;
    audio.loop = true;
    this.mediaEl = audio;
    this.mediaSrc = url;
    this.syncMediaVolume();
    return this.mediaEl;
  }

  private releaseMediaElement(): void {
    const media = this.mediaEl;
    this.mediaEl = null;
    this.mediaSrc = '';
    this.mediaPendingUnlock = false;
    this.mediaPlayPromise = null;
    if (!media) return;
    try {
      media.pause();
      media.removeAttribute('src');
    } catch {
      // Ignore cleanup errors in headless/mock environments
    }
  }

  private async startMediaPlayback(url: string): Promise<boolean> {
    if (this.mediaPlayPromise && this.mediaSrc === url) {
      return this.mediaPlayPromise;
    }
    const media = this.ensureMediaElement(url);
    if (!media) return false;
    this.syncMediaVolume();

    const runPlay = async (): Promise<boolean> => {
      try {
        const result = media.play();
        if (result && typeof result.then === 'function') {
          await result;
        }
        // If playback was explicitly paused or switched while play() resolved, pause immediately.
        if ((!this.state.isPlaying && !this.state.awaitingUnlock) || this.mediaEl !== media) {
          try {
            media.pause();
          } catch {
            // Ignore pause errors on mock elements
          }
          return false;
        }
        this.mediaPendingUnlock = false;
        const stateChanged = !this.state.isPlaying || this.state.awaitingUnlock;
        this.state.isPlaying = true;
        this.state.awaitingUnlock = false;
        if (stateChanged) {
          this.emit();
        }
        return true;
      } catch {
        // Browser autoplay blocked prior to user activation: report honest paused state + awaitingUnlock
        // so first page click OR single click on the Music button plays immediately without toggling off->on.
        if (this.mediaEl === media && (this.state.isPlaying || this.state.awaitingUnlock)) {
          this.mediaPendingUnlock = true;
          const stateChanged = this.state.isPlaying || !this.state.awaitingUnlock;
          this.state.isPlaying = false;
          this.state.awaitingUnlock = true;
          if (stateChanged) {
            this.emit();
          }
        }
        return false;
      } finally {
        if (this.mediaPlayPromise === pending) {
          this.mediaPlayPromise = null;
        }
      }
    };

    const pending = runPlay();
    this.mediaPlayPromise = pending;
    return pending;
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

  private stopSynthPlayback(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.stopActiveMusicNodes();
  }

  private attachStateChangeHook(ctx: AudioContext): void {
    if (this.hookedContexts.has(ctx)) return;
    this.hookedContexts.add(ctx);
    if (typeof ctx.addEventListener === 'function') {
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'running') {
          if (this.state.isPlaying && !this.getCurrentTrack().audioUrl) {
            this.ensureMusicBus();
            this.nextNoteTime = Math.max(ctx.currentTime + 0.04, this.nextNoteTime);
            this.scheduleLoop();
          }
          if (this.fireCrackleEnabled && !this.state.muted && this.state.sfxEnabled) {
            this.startCrackleBed(ctx);
            this.startCrackleLoop();
          }
        }
      });
    }
  }

  async play(): Promise<void> {
    const track = this.getCurrentTrack();
    if (track.audioUrl) {
      this.stopSynthPlayback();
      const wasPlaying = this.state.isPlaying;
      const wasAwaiting = this.state.awaitingUnlock;
      this.state.isPlaying = true;
      this.state.awaitingUnlock = false;
      if (!wasPlaying || wasAwaiting) {
        this.emit();
      }
      if (this.mediaEl?.paused || this.mediaPendingUnlock || this.mediaSrc !== track.audioUrl) {
        await this.startMediaPlayback(track.audioUrl);
      }
      return;
    }

    if (this.mediaEl) {
      try {
        this.mediaEl.pause();
      } catch {
        // Ignore pause errors on mock elements
      }
    }
    this.mediaPendingUnlock = false;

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

    if (ctx.state === 'suspended') {
      const changed = this.state.isPlaying || !this.state.awaitingUnlock;
      this.state.isPlaying = false;
      this.state.awaitingUnlock = true;
      if (changed) {
        this.emit();
      }
      return;
    }

    if (this.state.isPlaying && !this.state.awaitingUnlock) return;
    this.ensureMusicBus();
    this.state.isPlaying = true;
    this.state.awaitingUnlock = false;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.scheduleLoop();
    this.emit();
  }

  async unlockAudio(): Promise<boolean> {
    if (!this.state.isPlaying && !this.state.awaitingUnlock) return true;
    const track = this.getCurrentTrack();
    if (track.audioUrl) {
      const media = this.ensureMediaElement(track.audioUrl);
      let mediaUnlocked = true;
      if (media && (media.paused || this.mediaPendingUnlock || this.state.awaitingUnlock)) {
        mediaUnlocked = await this.startMediaPlayback(track.audioUrl);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return mediaUnlocked;
    }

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
    if (isRunning && (this.state.isPlaying || this.state.awaitingUnlock)) {
      this.ensureMusicBus();
      const changed = !this.state.isPlaying || this.state.awaitingUnlock;
      this.state.isPlaying = true;
      this.state.awaitingUnlock = false;
      this.nextNoteTime = Math.max(ctx.currentTime + 0.04, this.nextNoteTime);
      this.scheduleLoop();
      if (changed) this.emit();
    }
    if (isRunning && this.fireCrackleEnabled && !this.state.muted && this.state.sfxEnabled) {
      this.startCrackleBed(ctx);
      this.startCrackleLoop();
    }
    return isRunning;
  }

  pause(): void {
    const mediaWasActive =
      this.mediaEl !== null && (!this.mediaEl.paused || this.mediaPendingUnlock);
    if (
      !this.state.isPlaying &&
      !this.state.awaitingUnlock &&
      this.timerId === null &&
      this.activeMusicOscs.size === 0 &&
      !mediaWasActive
    ) {
      return;
    }
    this.state.isPlaying = false;
    this.state.awaitingUnlock = false;
    this.mediaPendingUnlock = false;
    if (this.mediaEl) {
      try {
        this.mediaEl.pause();
      } catch {
        // Ignore pause errors on mock elements
      }
    }
    this.stopSynthPlayback();
    this.emit();
  }

  async toggle(): Promise<void> {
    if (this.state.isPlaying && !this.mediaPendingUnlock && !this.state.awaitingUnlock) {
      this.pause();
    } else {
      await this.play();
    }
  }

  setVolume(value: number): void {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.5));
    this.state.volume = clamped;
    this.syncMediaVolume();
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
    this.syncMediaVolume();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        muted ? 0 : this.state.volume,
        this.ctx.currentTime
      );
    }
    if (muted) {
      this.stopCrackleBed();
      this.stopCrackleLoop();
    } else if (this.fireCrackleEnabled) {
      if (this.ctx && this.ctx.state === 'running') {
        this.startCrackleBed(this.ctx);
      }
      this.startCrackleLoop();
    }
    this.emit();
  }

  setSfxEnabled(enabled: boolean): void {
    this.state.sfxEnabled = enabled;
    if (!enabled) {
      this.stopCrackleBed();
      this.stopCrackleLoop();
    } else if (this.fireCrackleEnabled && !this.state.muted) {
      if (this.ctx && this.ctx.state === 'running') {
        this.startCrackleBed(this.ctx);
      }
      this.startCrackleLoop();
    }
    this.emit();
  }

  /**
   * Controls gentle cozy firewood burning ambiance & crackling pops when hearth is in view.
   */
  setFireCrackle(intensity: number, enabled: boolean): void {
    this.fireCrackleIntensity = Math.min(1.8, Math.max(0.1, intensity));
    this.fireCrackleEnabled = enabled;
    if (!enabled || this.state.muted || !this.state.sfxEnabled) {
      this.stopCrackleBed();
      this.stopCrackleLoop();
      return;
    }

    const ctx = this.ensureContext();
    if (ctx) {
      this.attachStateChangeHook(ctx);
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      if (ctx.state === 'running') {
        this.startCrackleBed(ctx);
      }
    }
    this.startCrackleLoop();
  }

  /**
   * Safely resumes suspended AudioContext on user gesture when hearth crackling is active.
   */
  async unlockHearthAmbience(): Promise<boolean> {
    if (!this.fireCrackleEnabled || this.state.muted || !this.state.sfxEnabled) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.attachStateChangeHook(ctx);
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    const isRunning = ctx.state === 'running';
    if (isRunning) {
      this.startCrackleBed(ctx);
      this.startCrackleLoop();
    }
    return isRunning;
  }

  private getOrCreateWarmFireBuffer(ctx: AudioContext): AudioBuffer | null {
    if (
      typeof ctx.createBuffer !== 'function' ||
      typeof ctx.createBufferSource !== 'function'
    ) {
      return null;
    }
    if (!this.warmFireBuffer) {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 1.8);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      // Integrated warm brown-noise envelope for soft steady wood flame rumble
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = Math.max(-1, Math.min(1, last * 2.6));
      }
      this.warmFireBuffer = buffer;
    }
    return this.warmFireBuffer;
  }

  private startCrackleBed(ctx: AudioContext): void {
    if (
      this.crackleBedSource ||
      !this.masterGain ||
      typeof ctx.createBufferSource !== 'function' ||
      typeof ctx.createBiquadFilter !== 'function'
    ) {
      if (this.crackleBedGain && this.ctx) {
        try {
          const target = Math.min(0.032, 0.018 * this.fireCrackleIntensity);
          this.crackleBedGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.35);
        } catch {
          // Ignore ramp errors on minimal contexts
        }
      }
      return;
    }
    const buffer = this.getOrCreateWarmFireBuffer(ctx);
    if (!buffer) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(360, now);

      const bedGain = ctx.createGain();
      const target = Math.min(0.032, 0.018 * this.fireCrackleIntensity);
      bedGain.gain.setValueAtTime(0.0001, now);
      bedGain.gain.linearRampToValueAtTime(target, now + 0.55);

      src.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(this.masterGain);
      src.start(now);

      this.crackleBedSource = src;
      this.crackleBedGain = bedGain;
    } catch {
      this.crackleBedSource = null;
      this.crackleBedGain = null;
    }
  }

  private stopCrackleBed(): void {
    const src = this.crackleBedSource;
    const gain = this.crackleBedGain;
    this.crackleBedSource = null;
    this.crackleBedGain = null;
    if (!src) return;
    try {
      const now = this.ctx?.currentTime ?? 0;
      if (gain && this.ctx) {
        gain.gain.setValueAtTime(gain.gain.value || 0.01, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        src.stop(now + 0.28);
      } else {
        src.stop();
      }
      src.disconnect();
    } catch {
      // Ignore stop/disconnect on ended source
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
      if (!this.crackleBedSource) {
        this.startCrackleBed(this.ctx);
      }
      // Subtle probability & soft gentle crackle pops ("lép bép be bé")
      if (Math.random() > Math.min(0.82, 0.28 + this.fireCrackleIntensity * 0.32)) {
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
        filter.frequency.setValueAtTime(900 + Math.random() * 1900, now);
        filter.Q.setValueAtTime(3.6, now);

        const gain = this.ctx.createGain();
        const peak = (0.008 + Math.random() * 0.016) * Math.min(1.25, this.fireCrackleIntensity);
        const dur = 0.018 + Math.random() * 0.032;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0008, peak), now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now, Math.random() * 0.4, dur + 0.02);
        src.stop(now + dur + 0.025);
      } catch {
        // Ignore audio scheduling errors in restricted contexts
      }
    }, 190);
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
    if (this.mediaEl) {
      try {
        this.mediaEl.currentTime = 0;
      } catch {
        // Ignore seek errors on unready media elements
      }
    }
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

  /**
   * Synthesizes a cozy hearthside cat purr rumble (and gentle upward chirp on tap)
   * using WebAudio without external sound files.
   */
  playCatPurr(kind: 'stroke' | 'tap' = 'stroke'): void {
    if (!this.state.sfxEnabled || this.state.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.attachStateChangeHook(ctx);

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const rumbleLow = ctx.createOscillator();
      const rumbleOver = ctx.createOscillator();
      const rumbleGain = ctx.createGain();
      const hasFilter = typeof ctx.createBiquadFilter === 'function';
      const destination: AudioNode = hasFilter
        ? (() => {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(195, now);
            filter.connect(this.masterGain!);
            return filter;
          })()
        : this.masterGain;

      rumbleLow.type = 'triangle';
      rumbleLow.frequency.setValueAtTime(26.5, now);
      rumbleOver.type = 'sine';
      rumbleOver.frequency.setValueAtTime(53, now);

      rumbleGain.gain.setValueAtTime(0.0001, now);
      rumbleGain.gain.linearRampToValueAtTime(0.052, now + 0.11);
      rumbleGain.gain.linearRampToValueAtTime(0.036, now + 0.42);
      rumbleGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.68);

      rumbleLow.connect(rumbleGain);
      rumbleOver.connect(rumbleGain);
      rumbleGain.connect(destination);

      rumbleLow.start(now);
      rumbleOver.start(now);
      rumbleLow.stop(now + 0.72);
      rumbleOver.stop(now + 0.72);

      if (kind === 'tap') {
        const chirp = ctx.createOscillator();
        const chirpGain = ctx.createGain();
        chirp.type = 'sine';
        chirp.frequency.setValueAtTime(495, now);
        chirp.frequency.exponentialRampToValueAtTime(675, now + 0.08);
        chirp.frequency.exponentialRampToValueAtTime(565, now + 0.16);

        chirpGain.gain.setValueAtTime(0.0001, now);
        chirpGain.gain.linearRampToValueAtTime(0.038, now + 0.03);
        chirpGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);

        chirp.connect(chirpGain);
        chirpGain.connect(this.masterGain);
        chirp.start(now);
        chirp.stop(now + 0.19);
      }
    } catch {
      // Ignore synthesis fallback in restricted audio environments
    }
  }

  /**
   * Synthesizes a sharp grumpy cat hiss + claw swipe SFX when the cat scratches in annoyance.
   */
  playCatAngry(): void {
    if (!this.state.sfxEnabled || this.state.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.attachStateChangeHook(ctx);

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      // Short grumpy downward meow/snarl
      const yowl = ctx.createOscillator();
      const yowlGain = ctx.createGain();
      yowl.type = 'sawtooth';
      yowl.frequency.setValueAtTime(640, now);
      yowl.frequency.exponentialRampToValueAtTime(290, now + 0.16);
      yowl.frequency.exponentialRampToValueAtTime(210, now + 0.24);

      yowlGain.gain.setValueAtTime(0.0001, now);
      yowlGain.gain.linearRampToValueAtTime(0.034, now + 0.025);
      yowlGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.25);

      if (typeof ctx.createBiquadFilter === 'function') {
        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(980, now);
        bandpass.Q.setValueAtTime(2.2, now);
        yowl.connect(bandpass);
        bandpass.connect(yowlGain);
      } else {
        yowl.connect(yowlGain);
      }
      yowlGain.connect(this.masterGain);
      yowl.start(now);
      yowl.stop(now + 0.27);

      // Filtered white-noise hiss + rapid claw slash whoosh
      const noiseBuf = this.getOrCreateNoiseBuffer(ctx);
      if (noiseBuf) {
        const hiss = ctx.createBufferSource();
        hiss.buffer = noiseBuf;
        const hissGain = ctx.createGain();
        hissGain.gain.setValueAtTime(0.0001, now + 0.02);
        hissGain.gain.linearRampToValueAtTime(0.068, now + 0.07);
        hissGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);

        if (typeof ctx.createBiquadFilter === 'function') {
          const highpass = ctx.createBiquadFilter();
          highpass.type = 'highpass';
          highpass.frequency.setValueAtTime(2350, now + 0.02);
          hiss.connect(highpass);
          highpass.connect(hissGain);
        } else {
          hiss.connect(hissGain);
        }
        hissGain.connect(this.masterGain);
        hiss.start(now + 0.02);
        hiss.stop(now + 0.38);
      }
    } catch {
      // Ignore synthesis fallback in restricted audio environments
    }
  }

  private scheduleLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    const currentTrack = this.getCurrentTrack();
    if (currentTrack.audioUrl || !SCORES[currentTrack.id]) {
      this.stopSynthPlayback();
      return;
    }

    const tick = () => {
      if (!this.state.isPlaying || !this.ctx) return;
      const track = this.getCurrentTrack();
      if (track.audioUrl || !SCORES[track.id]) {
        this.stopSynthPlayback();
        return;
      }
      const score = SCORES[track.id];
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
    this.stopCrackleBed();
    this.stopCrackleLoop();
    this.pause();
    this.releaseMediaElement();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
    this.listeners.clear();
  }
}

export const christmasAudio = new ChristmasAudioEngine();
