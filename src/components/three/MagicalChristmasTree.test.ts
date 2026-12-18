import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  INITIAL_TREE_SEQUENCE,
  TREE_BOUGHS,
  buildTreeOrnaments,
  computeOrnamentSwing,
  createAmbientOccludedBoughGeometry,
} from './MagicalChristmasTree';

describe('MagicalChristmasTree helpers', () => {
  it('splits ornaments cleanly into metallic gold, glossy red, and silver groups', () => {
    const groups = buildTreeOrnaments(156);
    expect(groups.gold.length + groups.red.length + groups.silver.length).toBe(156);
    expect(groups.gold.length).toBe(52);
    expect(groups.red.length).toBe(52);
    expect(groups.silver.length).toBe(52);
    expect(groups.allPositions).toHaveLength(156);

    for (const item of [...groups.gold, ...groups.red, ...groups.silver]) {
      expect(item.swingAmp).toBeGreaterThan(0);
      expect(item.swingAmp).toBeLessThan(0.1); // Gentle hanging movement only
      expect(item.pos[1]).toBeGreaterThan(-2);
      expect(item.pos[1]).toBeLessThan(3.6);
    }
  });

  it('computes bounded gentle ornament swing and resets motion under reducedMotion', () => {
    const groups = buildTreeOrnaments(12);
    const sample = groups.gold[0];

    const animated = computeOrnamentSwing(sample, 4.2, 0.8, false);
    expect(Math.abs(animated.rotZ)).toBeLessThan(0.15);
    expect(Math.abs(animated.rotX)).toBeLessThan(0.1);
    expect(animated.rotY).not.toBe(sample.phase);

    const staticPose = computeOrnamentSwing(sample, 4.2, 0.8, true);
    expect(staticPose).toEqual({ rotX: 0, rotY: sample.phase, rotZ: 0, dx: 0, dz: 0 });
  });

  it('bakes radial and vertical ambient occlusion vertex colors on pine boughs', () => {
    const geo = createAmbientOccludedBoughGeometry(TREE_BOUGHS[0].radius, TREE_BOUGHS[0].height, 12);
    const colorAttr = geo.getAttribute('color') as THREE.BufferAttribute;
    expect(colorAttr).toBeDefined();
    expect(colorAttr.count).toBeGreaterThan(0);

    let minGreen = 1;
    let maxGreen = 0;
    for (let i = 0; i < colorAttr.count; i++) {
      const g = colorAttr.getY(i);
      if (g < minGreen) minGreen = g;
      if (g > maxGreen) maxGreen = g;
    }
    expect(maxGreen).toBeGreaterThan(minGreen);
    geo.dispose();
  });

  it('initializes GSAP lighting sequence with top-to-bottom reveal threshold', () => {
    expect(INITIAL_TREE_SEQUENCE.starGlow).toBe(0);
    expect(INITIAL_TREE_SEQUENCE.lightsReveal).toBeGreaterThan(1);
    expect(INITIAL_TREE_SEQUENCE.garlandFlow).toBe(0);
    expect(INITIAL_TREE_SEQUENCE.fullAura).toBe(0);
  });
});
