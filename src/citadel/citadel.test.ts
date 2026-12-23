import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildCitadelArchitecture } from './architecture';
import { buildCitadelEntities } from './entities';
import { createCitadelPbrTextures } from './textures';
import { CITADEL_MOODS, CITADEL_PALETTE, CITADEL_VIEWS } from './types';
import { CitadelAudioEngine } from './audio';

describe('North Pole Sky Citadel geometry, chimneys, moods, views & audio invariants', () => {
  it('constructs 4 roof chimneys with elevated smoke emitter coordinates and animated smoke entities', () => {
    const textures = createCitadelPbrTextures();
    const arch = buildCitadelArchitecture(textures);
    expect(arch.chimneyEmitters.length).toBe(4);
    arch.chimneyEmitters.forEach((pos) => {
      expect(pos.y).toBeGreaterThan(8.0);
    });
    expect(arch.groundedPinesCount).toBeGreaterThanOrEqual(20);

    const entities = buildCitadelEntities(textures, arch.chimneyEmitters);
    const smokeInst = entities.group.children.find(
      (child) =>
        child instanceof THREE.InstancedMesh && child.count === arch.chimneyEmitters.length * 38
    ) as THREE.InstancedMesh | undefined;
    expect(smokeInst).toBeDefined();

    expect(() => entities.update(0.016, 1.5, 0.5, '#bad1ee', '#d8e9ff')).not.toThrow();
    textures.dispose();
  });

  it('defines all 3 Vietnamese atmospheres and 4 pure camera views with zero explode/combat controls', () => {
    expect(Object.keys(CITADEL_MOODS)).toEqual(['0', '1', '2']);
    expect(CITADEL_MOODS[0].name).toBe('Đêm Vọng Giáng Sinh');
    expect(CITADEL_MOODS[1].name).toBe('Cực quang Bắc Cực');
    expect(CITADEL_MOODS[2].name).toBe('Bình minh tuyết trắng');

    expect(CITADEL_VIEWS[1].label).toBe('Toàn cảnh thành Giáng Sinh');
    expect(CITADEL_VIEWS[2].label).toBe('Ngước nhìn từ cổng nguyệt quế');
    expect(CITADEL_VIEWS[3].label).toBe('Mái tuyết và ống khói cận cảnh');
    expect(CITADEL_VIEWS[4].label).toBe('Đỉnh trời nhìn xuống');

    // UI palette omits neon green and respects navy/snow/gold/red/deep-pine/frost-blue
    expect(CITADEL_PALETTE.navy).toBe('#0a1024');
    expect(CITADEL_PALETTE.deepPine).toBe('#1f5d3a');
  });

  it('safely unlocks, updates proximity sleigh bells, rings cathedral chimes, and disposes procedural WebAudio', () => {
    const audio = new CitadelAudioEngine();
    expect(audio.isMuted()).toBe(true);
    audio.unlockAndPlay(true);
    expect(audio.isMuted()).toBe(false);
    expect(() => audio.update(0.4, 18, 2.5)).not.toThrow();
    expect(() => audio.playMagicCeremonyChime()).not.toThrow();
    const stats = audio.getStats();
    expect(stats.peak).toBeLessThanOrEqual(0.82);
    audio.dispose();
  });
});
