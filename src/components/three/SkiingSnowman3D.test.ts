import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_RIDGE_Z,
  computeHatFlapAngles,
  computeSnowmanCarveTransform,
  sampleBackgroundSkiSlopeY,
} from './SkiingSnowman3D';

describe('SkiingSnowman3D kinematics', () => {
  it('computes bounded S-curve carve pose along the background ridge and aero crouch when boost is active', () => {
    const base: [number, number, number] = [0, -2.51, BACKGROUND_RIDGE_Z];

    const relaxed = computeSnowmanCarveTransform(1.25, 0, base, false, false);
    const boosted = computeSnowmanCarveTransform(1.25, 1, base, false, false);

    expect(Math.abs(relaxed.x - base[0])).toBeLessThanOrEqual(3.82 + 1e-6);
    expect(Math.abs(relaxed.z - base[2])).toBeLessThanOrEqual(0.28 + 1e-6);
    expect(Math.abs(relaxed.bank)).toBeLessThanOrEqual(0.32 + 1e-6);
    expect(relaxed.y).toBeGreaterThanOrEqual(sampleBackgroundSkiSlopeY(relaxed.x, relaxed.z));

    // Boost lowers the crouch, pitches forward deeper, and drives arms & poles further back
    expect(boosted.crouchY).toBeLessThan(relaxed.crouchY);
    expect(boosted.leanX).toBeGreaterThan(relaxed.leanX);
    expect(boosted.armSwing).toBeGreaterThan(relaxed.armSwing);
    expect(boosted.headDropY).toBeLessThan(0);
  });

  it('narrows horizontal carve amplitude on mobile viewports', () => {
    const base: [number, number, number] = [0, -2.51, BACKGROUND_RIDGE_Z];
    const peakMobile = computeSnowmanCarveTransform(Math.PI / 2, 0, base, true, false);
    const peakDesktop = computeSnowmanCarveTransform(Math.PI / 2, 0, base, false, false);

    expect(Math.abs(peakMobile.x - base[0])).toBeLessThan(Math.abs(peakDesktop.x - base[0]));
  });

  it('locks carve position under reducedMotion while still supporting static crouch toggle', () => {
    const base: [number, number, number] = [0, -2.51, BACKGROUND_RIDGE_Z];
    const frozenA = computeSnowmanCarveTransform(0.2, 0, base, false, true);
    const frozenB = computeSnowmanCarveTransform(2.8, 0, base, false, true);

    expect(frozenA).toEqual(frozenB);

    const frozenBoosted = computeSnowmanCarveTransform(2.8, 1, base, false, true);
    expect(frozenBoosted.crouchY).toBeLessThan(0);
    expect(frozenBoosted.leanX).toBeGreaterThan(0);
  });

  it('increases Santa hat whip amplitude and scarf flare with speed boost', () => {
    let maxSwingIdle = 0;
    let maxSwingBoost = 0;

    for (let t = 0; t < 4; t += 0.1) {
      const idle = computeHatFlapAngles(t, 0, false);
      const fast = computeHatFlapAngles(t, 1, false);
      maxSwingIdle = Math.max(maxSwingIdle, Math.abs(idle.tipPitch));
      maxSwingBoost = Math.max(maxSwingBoost, Math.abs(fast.tipPitch));
    }

    expect(maxSwingBoost).toBeGreaterThan(maxSwingIdle);

    const staticHat = computeHatFlapAngles(1.5, 0, true);
    const staticHatLater = computeHatFlapAngles(9.5, 0, true);
    expect(staticHat).toEqual(staticHatLater);
  });
});
