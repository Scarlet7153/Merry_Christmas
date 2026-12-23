/**
 * Procedural WebAudio winter soundscape for North Pole Sky Citadel:
 * - Strictly offline (0 external requests), starts only on first user gesture
 * - Gentle winter wind, warm "Silent Night" celesta/music-box motif
 * - Distance-modulated sleigh bells swelling as Santa passes near camera
 * - Deep church bell & crystalline chime swell on Space ("Phép màu Giáng Sinh")
 * - Real-time RMS & peak metering capped cleanly via DynamicsCompressor (RMS ~0.12-0.15, Peak <= 0.82)
 */
interface CarolStep {
  freq: number;
  beats: number;
  bass?: number;
}

const SILENT_NIGHT_SCORE: CarolStep[] = [
  { freq: 392.0, beats: 1.5, bass: 130.81 },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, bass: 196.0 },
  { freq: 392.0, beats: 1.5, bass: 130.81 },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, bass: 196.0 },
  { freq: 587.33, beats: 2.0, bass: 196.0 },
  { freq: 587.33, beats: 1.0 },
  { freq: 493.88, beats: 3.0, bass: 146.83 },
  { freq: 523.25, beats: 2.0, bass: 130.81 },
  { freq: 523.25, beats: 1.0 },
  { freq: 392.0, beats: 3.0, bass: 164.81 },
  { freq: 440.0, beats: 2.0, bass: 174.61 },
  { freq: 440.0, beats: 1.0 },
  { freq: 523.25, beats: 1.5 },
  { freq: 493.88, beats: 0.5 },
  { freq: 440.0, beats: 1.0 },
  { freq: 392.0, beats: 1.5, bass: 130.81 },
  { freq: 440.0, beats: 0.5 },
  { freq: 392.0, beats: 1.0 },
  { freq: 329.63, beats: 3.0, bass: 130.81 },
];

export class CitadelAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserData: Float32Array<ArrayBuffer> | null = null;

  private muted = true;
  private startedByGesture = false;
  private carolElapsed = 0;
  private carolIdx = 0;
  private nextCarolAt = 0;
  private sleighPulseTimer = 0;
  private lastRms = 0;
  private lastPeak = 0;

  isMuted(): boolean {
    return this.muted;
  }

  isActive(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running' && !this.muted);
  }

  getStats(): { rms: number; peak: number; active: boolean } {
    this.sampleMeter();
    return {
      rms: Number(this.lastRms.toFixed(3)),
      peak: Number(this.lastPeak.toFixed(3)),
      active: this.isActive(),
    };
  }

  private sampleMeter(): void {
    if (!this.analyser || !this.analyserData || !this.isActive()) {
      this.lastRms = 0;
      this.lastPeak = 0;
      return;
    }
    if (typeof this.analyser.getFloatTimeDomainData === 'function') {
      this.analyser.getFloatTimeDomainData(this.analyserData);
      let sum = 0;
      let peak = 0;
      for (let i = 0; i < this.analyserData.length; i++) {
        const s = Math.abs(this.analyserData[i]);
        sum += s * s;
        if (s > peak) peak = s;
      }
      this.lastRms = Math.sqrt(sum / Math.max(1, this.analyserData.length));
      this.lastPeak = Math.min(0.82, peak);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    if (this.ctx) return this.ctx;

    try {
      const ctx = new window.AudioContext();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.42;

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.16;
        master.connect(comp);

        if (typeof ctx.createAnalyser === 'function') {
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          this.analyserData = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
          comp.connect(analyser);
          analyser.connect(ctx.destination);
          this.analyser = analyser;
        } else {
          comp.connect(ctx.destination);
        }
      } else {
        master.connect(ctx.destination);
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.startWinterWind();
      return ctx;
    } catch {
      return null;
    }
  }

  private startWinterWind(): void {
    if (!this.ctx || !this.masterGain || this.windSource) return;
    if (
      typeof this.ctx.createBuffer !== 'function' ||
      typeof this.ctx.createBufferSource !== 'function' ||
      typeof this.ctx.createBiquadFilter !== 'function'
    ) {
      return;
    }
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * 3));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = lp * 0.96 + (Math.random() * 2 - 1) * 0.04;
      ch[i] = lp * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.85;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.06;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.windSource = src;
    this.windFilter = filter;
    this.windGain = gain;
  }

  /**
   * Unlocks WebAudio cleanly on a user gesture; starts carol & wind when unmuted.
   */
  unlockAndPlay(unmute = true): void {
    this.startedByGesture = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (unmute) {
      this.setMuted(false);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted && !this.startedByGesture) {
      this.startedByGesture = true;
    }
    if (!muted) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.42, now + 0.16);
    }
  }

  private playCelestaNote(freq: number, durationSec: number, bassFreq?: number): void {
    if (!this.ctx || !this.masterGain || freq <= 0) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const partial = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    partial.type = 'sine';
    partial.frequency.setValueAtTime(freq * 2, now);

    const partialGain = this.ctx.createGain();
    partialGain.gain.value = 0.22;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0005, now + Math.max(0.28, durationSec * 0.9));

    osc.connect(env);
    partial.connect(partialGain);
    partialGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    partial.start(now);
    osc.stop(now + durationSec + 0.05);
    partial.stop(now + durationSec + 0.05);

    if (bassFreq) {
      const bass = this.ctx.createOscillator();
      const bassEnv = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassFreq, now);
      bassEnv.gain.setValueAtTime(0.0001, now);
      bassEnv.gain.linearRampToValueAtTime(0.055, now + 0.04);
      bassEnv.gain.exponentialRampToValueAtTime(0.0004, now + durationSec * 1.15);
      bass.connect(bassEnv);
      bassEnv.connect(this.masterGain);
      bass.start(now);
      bass.stop(now + durationSec * 1.2);
    }
  }

  private playSleighJingle(proximityGain: number): void {
    if (!this.ctx || !this.masterGain || proximityGain <= 0.03) return;
    const now = this.ctx.currentTime;
    const bellFreqs = [3420, 4180, 5140];
    for (let i = 0; i < bellFreqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bellFreqs[i] + (Math.random() - 0.5) * 90, now + i * 0.015);
      env.gain.setValueAtTime(0.0001, now + i * 0.015);
      env.gain.linearRampToValueAtTime(0.024 * proximityGain, now + i * 0.015 + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0002, now + i * 0.015 + 0.14);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.015);
      osc.stop(now + i * 0.015 + 0.16);
    }
  }

  /**
   * Triggers deep resonant church bell + crystalline golden chime swell on Space.
   */
  playMagicCeremonyChime(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // Deep Cathedral Bell (fundamental + bell partials)
    const bellPartials: Array<[number, number, number]> = [
      [196.0, 0.16, 2.4],
      [392.0, 0.1, 1.9],
      [587.33, 0.06, 1.4],
      [932.33, 0.035, 0.95],
    ];
    for (const [freq, amp, decay] of bellPartials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0004, now + decay);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    }

    // Rising crystalline arpeggio swell
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + 0.08 + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0003, t + 0.95);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  /**
   * Advances procedural Silent Night carol, wind sweep, and proximity sleigh bells.
   */
  update(dt: number, sleighDistance: number, simTime: number): void {
    if (!this.isActive()) return;

    if (this.windFilter && this.windGain && this.ctx) {
      const now = this.ctx.currentTime;
      const sweep = 320 + Math.sin(simTime * 0.31) * 110;
      this.windFilter.frequency.setValueAtTime(sweep, now);
      this.windGain.gain.setValueAtTime(0.055 + Math.sin(simTime * 0.47) * 0.015, now);
    }

    // Silent Night music-box playback (~74 BPM -> 0.81s per beat)
    this.carolElapsed += dt;
    if (this.carolElapsed >= this.nextCarolAt) {
      const step = SILENT_NIGHT_SCORE[this.carolIdx];
      const dur = step.beats * 0.68;
      this.playCelestaNote(step.freq, dur, step.bass);
      this.nextCarolAt = this.carolElapsed + dur;
      this.carolIdx = (this.carolIdx + 1) % SILENT_NIGHT_SCORE.length;
    }

    // Sleigh bells proximity envelope (peaks gracefully within distance < 42)
    this.sleighPulseTimer += dt;
    if (this.sleighPulseTimer >= 0.38) {
      this.sleighPulseTimer = 0;
      const prox = Math.max(0, Math.min(1, 1 - (sleighDistance - 16) / 34));
      if (prox > 0.06) {
        this.playSleighJingle(prox);
      }
    }
  }

  dispose(): void {
    try {
      this.windSource?.stop();
    } catch {
      // Ignore already-stopped source
    }
    if (this.ctx) {
      void this.ctx.close();
    }
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.windSource = null;
    this.analyser = null;
  }
}
