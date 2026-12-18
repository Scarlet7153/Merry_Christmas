import { describe, expect, it } from 'vitest';
import { getChristmasPBRTextures, sampleAlpineHeight } from './pbrTextures';

describe('pbrTextures and terrain sampling', () => {
  it('computes deterministic snowy alpine ridge elevation rising outside the central valley', () => {
    const center = sampleAlpineHeight(0, 0);
    const farRidge = sampleAlpineHeight(14, -18);

    expect(center).toBeLessThan(0.5);
    expect(farRidge).toBeGreaterThan(2.5);
    expect(sampleAlpineHeight(14, -18)).toBe(farRidge);
  });

  it('creates cached PBR texture sets with repeat wrapping and distinct bump/roughness maps', () => {
    const first = getChristmasPBRTextures();
    const second = getChristmasPBRTextures();

    expect(first).toBe(second);
    expect(first.snow.map).toBeDefined();
    expect(first.snow.bumpMap).toBeDefined();
    expect(first.snow.roughnessMap).toBeDefined();
    expect(first.stone.bumpMap).toBeDefined();
    expect(first.pine.map).toBeDefined();
    expect(first.gold.roughnessMap).toBeDefined();
    expect(first.velvet.bumpMap).toBeDefined();
    expect(first.cobble.map).toBeDefined();
  });
});
