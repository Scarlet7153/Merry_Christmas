import { describe, expect, it } from 'vitest';
import {
  ALL_HERO_TREE_GIFTS,
  BACKGROUND_RIDGE_GIFTS,
  HERO_TREE_GIFTS,
  computeHeroGiftMotion,
} from './HeroBaseGifts';

describe('HeroBaseGifts helpers', () => {
  it('defines distinct interactive gifts around the Christmas tree plaza and ridge', () => {
    expect(HERO_TREE_GIFTS.length).toBeGreaterThanOrEqual(10);
    expect(ALL_HERO_TREE_GIFTS.length).toBe(HERO_TREE_GIFTS.length + BACKGROUND_RIDGE_GIFTS.length);

    const ids = new Set(ALL_HERO_TREE_GIFTS.map((g) => g.id));
    expect(ids.size).toBe(ALL_HERO_TREE_GIFTS.length);

    for (const gift of HERO_TREE_GIFTS) {
      expect(gift.pos[1]).toBeGreaterThan(-2.51);
      expect(gift.wishVi.length).toBeGreaterThan(10);
      expect(gift.wishEn.length).toBeGreaterThan(10);
    }
  });

  it('computes hover lift, lid peek, wiggle, and reducedMotion safety bounds', () => {
    const scale: [number, number, number] = [0.6, 0.5, 0.6];
    const baseY = -2.29;

    const rest = computeHeroGiftMotion(scale, baseY, false, false, false, 1.2, 0);
    const hovered = computeHeroGiftMotion(scale, baseY, true, false, false, 1.2, 0);
    const opened = computeHeroGiftMotion(scale, baseY, false, true, false, 1.2, 0);

    expect(hovered.posY).toBeGreaterThan(rest.posY);
    expect(hovered.hoverScale).toBeGreaterThan(1);
    expect(hovered.lidRestAngle).toBeLessThan(0);
    expect(opened.hoverScale).toBeGreaterThan(1);

    const staticA = computeHeroGiftMotion(scale, baseY, true, false, true, 0.5, 0);
    const staticB = computeHeroGiftMotion(scale, baseY, true, false, true, 4.9, 0);
    expect(staticA).toEqual(staticB);
    expect(staticA.hoverWiggleZ).toBe(0);
  });
});
