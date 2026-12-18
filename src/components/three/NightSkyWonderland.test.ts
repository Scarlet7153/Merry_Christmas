import { describe, expect, it } from 'vitest';
import { advanceDriftingCloudX, generateStarfieldBuffers } from './NightSkyWonderland';

describe('NightSkyWonderland helpers', () => {
  it('generates deterministic multi-scale starfield buffers above the alpine horizon', () => {
    const first = generateStarfieldBuffers(420);
    const second = generateStarfieldBuffers(420);

    expect(first.positions.length).toBe(420 * 3);
    expect(first.sizes.length).toBe(420);
    expect(first.colors.length).toBe(420 * 3);
    expect(first.positions).toEqual(second.positions);

    let minY = Infinity;
    let maxSize = 0;
    for (let i = 0; i < 420; i++) {
      const y = first.positions[i * 3 + 1];
      if (y < minY) minY = y;
      if (first.sizes[i] > maxSize) maxSize = first.sizes[i];
    }

    expect(minY).toBeGreaterThan(1);
    expect(maxSize).toBeGreaterThan(2.5);
  });

  it('wraps drifting night cloud positions cleanly across horizontal sky bounds', () => {
    expect(advanceDriftingCloudX(0, 0.5, 2, -32, 28)).toBe(1);
    expect(advanceDriftingCloudX(27.9, 0.5, 1, -32, 28)).toBe(-32);
    expect(advanceDriftingCloudX(-31.9, -0.5, 1, -32, 28)).toBe(28);
  });
});
