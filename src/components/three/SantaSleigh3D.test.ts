import { describe, expect, it } from 'vitest';
import {
  computeReindeerGallopPose,
  computeSantaSleighFlightPose,
} from './SantaSleigh3D';

describe('SantaSleigh3D flight and gallop math', () => {
  it('keeps Santa sleigh flying cleanly above castle spires and pine treetops across a full loop', () => {
    for (let t = 0; t <= 36; t += 0.5) {
      const desktopPose = computeSantaSleighFlightPose(t, false, false);
      const mobilePose = computeSantaSleighFlightPose(t, false, true);

      expect(Number.isFinite(desktopPose.x)).toBe(true);
      expect(Number.isFinite(desktopPose.y)).toBe(true);
      expect(Number.isFinite(desktopPose.z)).toBe(true);
      expect(Number.isFinite(desktopPose.yaw)).toBe(true);
      expect(Number.isFinite(desktopPose.pitch)).toBe(true);
      expect(Number.isFinite(desktopPose.bank)).toBe(true);

      expect(desktopPose.y).toBeGreaterThanOrEqual(4.2);
      expect(mobilePose.y).toBeGreaterThanOrEqual(4.2);
      expect(Math.abs(mobilePose.x)).toBeLessThanOrEqual(5.5);
    }
  });

  it('returns a calm deterministic upper-sky pose when reducedMotion is enabled', () => {
    const a = computeSantaSleighFlightPose(0, true, false);
    const b = computeSantaSleighFlightPose(25, true, false);

    expect(a).toEqual(b);
    expect(a.y).toBeGreaterThanOrEqual(4.2);
    expect(a.z).toBeLessThan(-8);
  });

  it('produces opposing galloping leg phases for leaping reindeer animation', () => {
    const p0 = computeReindeerGallopPose(Math.PI / 2);
    expect(p0.frontLegAngle).toBeGreaterThan(0.4);
    expect(p0.backLegAngle).toBeLessThan(-0.3);
    expect(Math.abs(p0.bodyPitch)).toBeLessThanOrEqual(0.2);
  });
});
