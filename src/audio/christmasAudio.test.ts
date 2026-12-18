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

describe('ChristmasAudioEngine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not autoplay or create AudioContext on construction', () => {
    const ctorSpy = vi.fn();
    const engine = new ChristmasAudioEngine(() => {
      ctorSpy();
      return createMockAudioContext() as unknown as AudioContext;
    });

    expect(engine.getState().isPlaying).toBe(false);
    expect(ctorSpy).not.toHaveBeenCalled();
    engine.dispose();
  });

  it('toggles play/pause, stops active music oscillators on pause, and notifies subscribers', async () => {
    const mockCtx = createMockAudioContext();
    const engine = new ChristmasAudioEngine(() => mockCtx as unknown as AudioContext);
    const listener = vi.fn();
    const unsub = engine.subscribe(listener);

    await engine.play();
    expect(engine.getState().isPlaying).toBe(true);
    expect(listener).toHaveBeenCalled();

    const createdOscs = mockCtx.createOscillator.mock.results.map((r) => r.value);
    expect(createdOscs.length).toBeGreaterThan(0);

    engine.pause();
    expect(engine.getState().isPlaying).toBe(false);
    expect(createdOscs.every((osc) => osc.stop.mock.calls.length >= 2)).toBe(true);

    unsub();
    engine.dispose();
  });

  it('clamps volume between 0 and 1 and switches tracks cleanly', async () => {
    const mockCtx = createMockAudioContext();
    const engine = new ChristmasAudioEngine(() => mockCtx as unknown as AudioContext);

    engine.setVolume(2.5);
    expect(engine.getState().volume).toBe(1);

    engine.setVolume(-0.4);
    expect(engine.getState().volume).toBe(0);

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
    engine.dispose();
  });
});
