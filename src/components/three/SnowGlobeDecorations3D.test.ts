import { describe, expect, it } from 'vitest';
import {
  computeCastleWindowFlicker,
  computeLedChaseSample,
  computeTreeFairyLightPositions,
  parseRecipientInscription,
} from './SnowGlobeDecorations3D';

describe('SnowGlobeDecorations3D helpers', () => {
  it('parses URL recipient name safely into an uppercased rim inscription', () => {
    expect(parseRecipientInscription('')).toBe('★ MERRY CHRISTMAS 2026 ★');
    expect(parseRecipientInscription('?to=Minh%20Anh')).toBe(
      '★ MERRY CHRISTMAS 2026 · TO MINH ANH ★'
    );
    expect(parseRecipientInscription('?to=   ')).toBe('★ MERRY CHRISTMAS 2026 ★');
  });

  it('computes smooth pedestal LED chase samples within bounded brightness', () => {
    const idle = computeLedChaseSample(3, 42, 10, true);
    expect(idle.brightness).toBeCloseTo(0.72, 2);
    expect(idle.colorIndex).toBe(3);

    for (let i = 0; i < 42; i++) {
      const sample = computeLedChaseSample(i, 42, 4.5, false);
      expect(sample.brightness).toBeGreaterThanOrEqual(0.2);
      expect(sample.brightness).toBeLessThanOrEqual(1.05);
      expect(sample.colorIndex).toBeGreaterThanOrEqual(0);
      expect(sample.colorIndex).toBeLessThan(4);
    }
  });

  it('produces asynchronous warm candle flicker bounds for castle windows', () => {
    expect(computeCastleWindowFlicker(0, 5, true)).toBeCloseTo(0.9, 2);

    const f0 = computeCastleWindowFlicker(0, 3.2, false);
    const f1 = computeCastleWindowFlicker(1, 3.2, false);
    expect(f0).not.toBeCloseTo(f1, 4);
    expect(f0).toBeGreaterThanOrEqual(0.54);
    expect(f0).toBeLessThanOrEqual(1.05);
  });

  it('generates tapering spiral coordinates matching the cathedral pine tree helix', () => {
    const pts = computeTreeFairyLightPositions(32);
    expect(pts).toHaveLength(32);
    const bottomRadius = Math.hypot(pts[0][0], pts[0][2]);
    const topRadius = Math.hypot(pts[31][0], pts[31][2]);
    expect(bottomRadius).toBeGreaterThan(topRadius);
    expect(pts[31][1]).toBeGreaterThan(pts[0][1]);
  });
});
