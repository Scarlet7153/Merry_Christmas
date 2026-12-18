import { describe, expect, it } from 'vitest';
import { sampleCastlePathElevation } from './HeroLeftVillageDetails';
import { createInitialShootingStarPool, stepShootingStarSlot } from './ShootingStarsBackdrop';

describe('HeroLeftVillageDetails & ShootingStarsBackdrop helpers', () => {
  it('computes monotonically rising elevation along the Castle walkway approach', () => {
    const startY = sampleCastlePathElevation(-3.2, 1.55);
    const midY = sampleCastlePathElevation(-4.68, -8.2);
    const approachY = sampleCastlePathElevation(-4.6, -15.0);

    expect(startY).toBeGreaterThan(-2.6);
    expect(midY).toBeGreaterThanOrEqual(-2.6);
    expect(approachY).toBeGreaterThan(startY + 0.8);
  });

  it('cycles shooting stars from idle cooldown to diagonal sky flight and back cleanly', () => {
    const deterministicRng = () => 0.5;
    const pool = createInitialShootingStarPool(2, deterministicRng);
    const star = pool[0];

    expect(star.active).toBe(false);
    // Advance past initial cooldown to launch star
    const launched = stepShootingStarSlot(star, star.cooldown + 0.1, deterministicRng);
    expect(star.active).toBe(true);
    expect(launched.opacity).toBeGreaterThanOrEqual(0);

    // Mid-flight sample moves diagonally downward and becomes luminous
    const mid = stepShootingStarSlot(star, star.duration * 0.4, deterministicRng);
    expect(mid.x).not.toBe(star.startX);
    expect(mid.y).toBeLessThan(star.startY);
    expect(mid.opacity).toBeGreaterThan(0.2);

    // Finish flight -> returns to idle with refreshed random cooldown
    stepShootingStarSlot(star, star.duration, deterministicRng);
    expect(star.active).toBe(false);
    expect(star.cooldown).toBeGreaterThan(2);
  });
});
