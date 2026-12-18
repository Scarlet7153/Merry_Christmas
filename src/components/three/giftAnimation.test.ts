import { describe, expect, it } from 'vitest';
import { createGiftAnimState, stepGiftAnimation } from './giftAnimation';

describe('stepGiftAnimation', () => {
  it('clamps huge resume deltas so shake and burst timers do not skip instantaneously', () => {
    const state = createGiftAnimState();
    const next = stepGiftAnimation(state, {
      isOpen: true,
      isActive: true,
      hovered: false,
      reducedMotion: false,
      elapsed: 10,
      rawDelta: 4.5, // e.g., tab resumed after 4.5s
      baseScale: [1, 1, 1],
    });

    expect(next.openTimer).toBeLessThanOrEqual(0.05);
    expect(next.inShakePhase).toBe(true);
  });

  it('snaps scale, lid angle, and light intensity immediately under reducedMotion', () => {
    const openedState = createGiftAnimState();
    const opened = stepGiftAnimation(openedState, {
      isOpen: true,
      isActive: true,
      hovered: false,
      reducedMotion: true,
      elapsed: 0,
      rawDelta: 0.016,
      baseScale: [1, 1, 1],
    });

    expect(opened.lidAngle).toBeCloseTo(-1.28, 2);
    expect(opened.lightIntensity).toBeCloseTo(3.8, 2);
    expect(opened.scale[0]).toBeCloseTo(1.07, 2);

    const reset = stepGiftAnimation(opened, {
      isOpen: false,
      isActive: false,
      hovered: false,
      reducedMotion: true,
      elapsed: 1,
      rawDelta: 0.016,
      baseScale: [1, 1, 1],
    });

    expect(reset.lidAngle).toBe(0);
    expect(reset.lightIntensity).toBe(0);
    expect(reset.scale[0]).toBe(1);
  });
});
