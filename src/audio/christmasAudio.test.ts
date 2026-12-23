import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChristmasAudioEngine } from './christmasAudio';

function createMockAudioContext() {
  const createGain = () => ({
    gain: {
      value: 1,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  const createOscillator = () => ({
    type: 'sine',
    frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
    onended: null as null | (() => void),
  });

  return {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    createGain: vi.fn(createGain),
    createOscillator: vi.fn(createOscillator),
  };
}

function createMockMediaElement(src: string) {
  const el = {
    src,
    loop: false,
    muted: false,
    volume: 1,
    currentTime: 0,
    paused: true,
    play: vi.fn(async () => {
      el.paused = false;
    }),
    pause: vi.fn(() => {
      el.paused = true;
    }),
    removeAttribute: vi.fn(),
  };
  return el;
}

describe('ChristmasAudioEngine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not autoplay or create AudioContext or Audio on construction', () => {
    const ctorSpy = vi.fn();
    const mediaSpy = vi.fn();
    const engine = new ChristmasAudioEngine(
      () => {
        ctorSpy();
        return createMockAudioContext() as unknown as AudioContext;
      },
      (src) => {
        mediaSpy(src);
        return createMockMediaElement(src) as unknown as HTMLAudioElement;
      }
    );

    expect(engine.getState().isPlaying).toBe(false);
    expect(ctorSpy).not.toHaveBeenCalled();
    expect(mediaSpy).not.toHaveBeenCalled();
    engine.dispose();
  });

  it('plays /audio/JingleBells.mp3 by default, pauses cleanly, and falls back to synth tracks', async () => {
    const mockCtx = createMockAudioContext();
    const createdMedia: ReturnType<typeof createMockMediaElement>[] = [];
    const engine = new ChristmasAudioEngine(
      () => mockCtx as unknown as AudioContext,
      (src) => {
        const m = createMockMediaElement(src);
        createdMedia.push(m);
        return m as unknown as HTMLAudioElement;
      }
    );
    const listener = vi.fn();
    const unsub = engine.subscribe(listener);

    await engine.play();
    expect(engine.getState().isPlaying).toBe(true);
    expect(engine.getState().trackId).toBe('jingle-bells');
    expect(listener).toHaveBeenCalled();
    expect(createdMedia).toHaveLength(1);
    expect(createdMedia[0].src).toBe('/audio/JingleBells.mp3');
    expect(createdMedia[0].loop).toBe(true);
    expect(createdMedia[0].play).toHaveBeenCalledTimes(1);

    engine.pause();
    expect(engine.getState().isPlaying).toBe(false);
    expect(createdMedia[0].pause).toHaveBeenCalled();

    // Switching to synth track stops MP3 and drives WebAudio oscillators cleanly
    await engine.setTrack('silent-night');
    await engine.play();
    const createdOscs = mockCtx.createOscillator.mock.results.map((r) => r.value);
    expect(createdOscs.length).toBeGreaterThan(0);

    engine.pause();
    expect(createdOscs.every((osc) => osc.stop.mock.calls.length >= 2)).toBe(true);

    unsub();
    engine.dispose();
  });

  it('clamps volume between 0 and 1, syncs MP3 volume, and switches tracks cleanly', async () => {
    const mockCtx = createMockAudioContext();
    const mockMedia = createMockMediaElement('/audio/JingleBells.mp3');
    const engine = new ChristmasAudioEngine(
      () => mockCtx as unknown as AudioContext,
      () => mockMedia as unknown as HTMLAudioElement
    );

    await engine.play();

    engine.setVolume(2.5);
    expect(engine.getState().volume).toBe(1);
    expect(mockMedia.volume).toBe(1);

    engine.setVolume(-0.4);
    expect(engine.getState().volume).toBe(0);
    expect(mockMedia.volume).toBe(0);

    expect(engine.getState().trackId).toBe('jingle-bells');

    await engine.setTrack('silent-night');
    expect(engine.getState().trackId).toBe('silent-night');

    await engine.setTrack('jingle-bells');
    expect(engine.getState().trackId).toBe('jingle-bells');
    engine.dispose();
  });

  it('respects sfxEnabled flag when triggering chimes', () => {
    const mockCtx = createMockAudioContext();
    const engine = new ChristmasAudioEngine(() => mockCtx as unknown as AudioContext);

    engine.setSfxEnabled(false);
    engine.playChime('gift');
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();

    engine.setSfxEnabled(true);
    engine.playChime('gift');
    expect(mockCtx.createOscillator).toHaveBeenCalled();

    const callsBeforePurr = mockCtx.createOscillator.mock.calls.length;
    engine.playCatPurr('tap');
    expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThanOrEqual(
      callsBeforePurr + 3
    );

    const callsBeforeAngry = mockCtx.createOscillator.mock.calls.length;
    engine.playCatAngry();
    expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThanOrEqual(
      callsBeforeAngry + 1
    );

    engine.setMuted(true);
    const callsMuted = mockCtx.createOscillator.mock.calls.length;
    engine.playCatPurr('stroke');
    engine.playCatAngry();
    expect(mockCtx.createOscillator.mock.calls.length).toBe(callsMuted);

    engine.dispose();
  });

  it('starts and stops soft firewood crackling safely via setFireCrackle', () => {
    const mockCtx = createMockAudioContext();
    const engine = new ChristmasAudioEngine(() => mockCtx as unknown as AudioContext);

    expect(() => engine.setFireCrackle(1, true)).not.toThrow();
    expect(() => engine.setFireCrackle(0, false)).not.toThrow();
    engine.dispose();
  });

  it('never starts WebAudio synth Jingle Bells when AudioContext resumes for hearth/SFX while MP3 is playing', async () => {
    const stateListeners: Array<() => void> = [];
    const mockCtx = {
      ...createMockAudioContext(),
      state: 'suspended' as AudioContextState,
      addEventListener: vi.fn((evt: string, fn: () => void) => {
        if (evt === 'statechange') stateListeners.push(fn);
      }),
      resume: vi.fn(async () => {
        mockCtx.state = 'running';
        stateListeners.forEach((fn) => fn());
      }),
    };
    const createdMedia: ReturnType<typeof createMockMediaElement>[] = [];
    const engine = new ChristmasAudioEngine(
      () => mockCtx as unknown as AudioContext,
      (src) => {
        const m = createMockMediaElement(src);
        createdMedia.push(m);
        return m as unknown as HTMLAudioElement;
      }
    );

    await engine.play();
    expect(engine.getState().trackId).toBe('jingle-bells');
    expect(createdMedia).toHaveLength(1);
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();

    // Scrolling to fireplace / unlocking hearth ambience transitions AudioContext to running
    engine.setFireCrackle(1, true);
    await engine.unlockHearthAmbience();

    expect(mockCtx.state).toBe('running');
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();

    // Deduplicates simultaneous play/unlock calls onto the single MP3 element
    await Promise.all([engine.play(), engine.unlockAudio()]);
    expect(createdMedia).toHaveLength(1);

    engine.dispose();
  });

  it('starts playback cleanly on single toggle or unlock after browser blocks initial autoplay', async () => {
    const mockCtx = createMockAudioContext();
    let allowPlay = false;
    const mockMedia = createMockMediaElement('/audio/JingleBells.mp3');
    mockMedia.play = vi.fn(async () => {
      if (!allowPlay) {
        throw new Error('NotAllowedError');
      }
      mockMedia.paused = false;
    });

    const engine = new ChristmasAudioEngine(
      () => mockCtx as unknown as AudioContext,
      () => mockMedia as unknown as HTMLAudioElement
    );

    await engine.play();
    expect(engine.getState().isPlaying).toBe(false);
    expect(engine.getState().awaitingUnlock).toBe(true);

    // Once user clicks/interacts, a single toggle starts playback right away (no off->on double click)
    allowPlay = true;
    await engine.toggle();
    expect(engine.getState().isPlaying).toBe(true);
    expect(engine.getState().awaitingUnlock).toBe(false);
    expect(mockMedia.paused).toBe(false);

    engine.dispose();
  });
});
