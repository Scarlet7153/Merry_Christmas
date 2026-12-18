import { useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { christmasAudio } from '../../audio/christmasAudio';
import { VolumetricLightShaft } from './CinematicEnvironment';
import { getChristmasPBRTextures } from './pbrTextures';

export interface MagicalChristmasTreeProps {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow?: boolean;
}

export interface OrnamentItem {
  pos: [number, number, number];
  scale: number;
  phase: number;
  swingSpeed: number;
  swingAmp: number;
  spinSpeed: number;
}

export interface TreeSequenceState {
  starGlow: number;
  lightsReveal: number; // Sweeps from 1.15 (top) down to -0.15 (bottom)
  garlandFlow: number;
  ornamentSparkle: number;
  particlesAppear: number;
  fullAura: number;
}

export const INITIAL_TREE_SEQUENCE: TreeSequenceState = {
  starGlow: 0,
  lightsReveal: 1.15,
  garlandFlow: 0,
  ornamentSparkle: 0,
  particlesAppear: 0,
  fullAura: 0,
};

export const TREE_BOUGHS = [
  { y: -1.45, radius: 2.38, height: 1.45, rot: 0.1 },
  { y: -0.82, radius: 2.12, height: 1.38, rot: 0.55 },
  { y: -0.18, radius: 1.85, height: 1.3, rot: 1.02 },
  { y: 0.45, radius: 1.58, height: 1.24, rot: 1.48 },
  { y: 1.08, radius: 1.32, height: 1.16, rot: 1.95 },
  { y: 1.66, radius: 1.05, height: 1.08, rot: 2.42 },
  { y: 2.22, radius: 0.8, height: 0.98, rot: 2.9 },
  { y: 2.74, radius: 0.56, height: 0.88, rot: 3.35 },
  { y: 3.18, radius: 0.34, height: 0.72, rot: 3.8 },
] as const;

export interface TreeOrnamentGroups {
  gold: OrnamentItem[];
  red: OrnamentItem[];
  silver: OrnamentItem[];
  allPositions: Array<[number, number, number]>;
}

/**
 * Generates deterministic ornament clusters split into gold, red, and silver
 * material classes with subtle hanging speed & swing variations.
 */
export function buildTreeOrnaments(count = 156): TreeOrnamentGroups {
  const gold: OrnamentItem[] = [];
  const red: OrnamentItem[] = [];
  const silver: OrnamentItem[] = [];
  const allPositions: Array<[number, number, number]> = [];

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const angle = i * 2.39996;
    const y = -1.85 + t * 5.15;
    const radius = THREE.MathUtils.lerp(2.18, 0.28, t);
    const pos: [number, number, number] = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];

    const item: OrnamentItem = {
      pos,
      scale: 0.068 + ((i * 7) % 5) * 0.01,
      phase: (i * 1.73) % (Math.PI * 2),
      swingSpeed: 0.95 + ((i * 13) % 7) * 0.14,
      swingAmp: 0.032 + ((i * 11) % 5) * 0.008,
      spinSpeed: ((i % 2 === 0 ? 1 : -1) * (0.22 + ((i * 5) % 4) * 0.08)),
    };

    allPositions.push(pos);
    const bucket = i % 3;
    if (bucket === 0) gold.push(item);
    else if (bucket === 1) red.push(item);
    else silver.push(item);
  }

  return { gold, red, silver, allPositions };
}

/**
 * Computes bounded hanging pendulum tilt and spin angle for an ornament.
 */
export function computeOrnamentSwing(
  item: OrnamentItem,
  elapsed: number,
  mouseOffsetX: number,
  reducedMotion: boolean
): { rotX: number; rotY: number; rotZ: number; dx: number; dz: number } {
  if (reducedMotion) {
    return { rotX: 0, rotY: item.phase, rotZ: 0, dx: 0, dz: 0 };
  }
  const sway = Math.sin(elapsed * item.swingSpeed + item.phase) * item.swingAmp;
  const microRoll = Math.cos(elapsed * (item.swingSpeed * 0.82) + item.phase) * item.swingAmp * 0.65;
  const rotZ = sway + mouseOffsetX * 0.038;
  const rotX = microRoll;
  const rotY = item.phase + elapsed * item.spinSpeed;
  return {
    rotX,
    rotY,
    rotZ,
    dx: -Math.sin(rotZ) * item.scale * 0.42,
    dz: Math.sin(rotX) * item.scale * 0.42,
  };
}

function createStarShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 5;
  const outer = 0.43;
  const inner = 0.17;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a pine cone geometry with baked radial/vertical vertex ambient occlusion
 * so inner bough undersides look deep & sheltered without dynamic extra shadows.
 */
export function createAmbientOccludedBoughGeometry(
  radius: number,
  height: number,
  radialSegments = 16
): THREE.CylinderGeometry {
  // Use tiny 0.002 top radius instead of 0: Three.js ConeGeometry(r,h,seg,heightSeg>1)
  // omits upper quad triangles on all rows when radiusTop === 0.
  const geo = new THREE.CylinderGeometry(0.002, radius, height, radialSegments, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const innerShade = new THREE.Color('#093226');
  const outerNeedle = new THREE.Color('#167559');
  const frostTip = new THREE.Color('#BFE0E2');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = THREE.MathUtils.clamp((pos.getY(i) + height * 0.5) / height, 0, 1);
    const rNorm = THREE.MathUtils.clamp(Math.hypot(pos.getX(i), pos.getZ(i)) / radius, 0, 1);
    const aoFactor = THREE.MathUtils.clamp(0.28 + yNorm * 0.42 + rNorm * 0.35, 0, 1);
    const tipFrost = THREE.MathUtils.smoothstep(rNorm, 0.72, 1.0) * THREE.MathUtils.smoothstep(yNorm, 0.08, 0.48) * 0.24;
    tmp.copy(innerShade).lerp(outerNeedle, aoFactor).lerp(frostTip, tipFrost);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function createStarSparkleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 253, 240, 1)');
    g.addColorStop(0.28, 'rgba(255, 224, 140, 0.85)');
    g.addColorStop(1, 'rgba(255, 210, 100, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFloorGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 216, 130, 0.65)');
    g.addColorStop(0.45, 'rgba(235, 174, 68, 0.24)');
    g.addColorStop(1, 'rgba(235, 174, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hero 3D Christmas Tree featuring GPU shader twinkling fairy lights & traveling golden waves,
 * flowing emissive garland ribbon, swinging PBR gold/red/silver ornaments, coronal starburst
 * crown star, spiraling magic dust, star-shaped ornament sparkles, energy trails,
 * subtle mouse parallax, star-click starburst SFX, and a GSAP lighting sequence.
 */
export function MagicalChristmasTree({
  isMobile,
  reducedMotion,
  ambientGlow = !reducedMotion,
}: MagicalChristmasTreeProps) {
  const invalidate = useThree((s) => s.invalidate);
  const animSpeed = !reducedMotion ? 1 : ambientGlow ? 0.35 : 0;
  const freezeTree = reducedMotion && !ambientGlow;
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const starSparkleTex = useMemo(() => createStarSparkleTexture(), []);
  const floorGlowTex = useMemo(() => createFloorGlowTexture(), []);

  const treeGroupRef = useRef<THREE.Group | null>(null);
  const goldOrnamentsRef = useRef<THREE.InstancedMesh | null>(null);
  const redOrnamentsRef = useRef<THREE.InstancedMesh | null>(null);
  const silverOrnamentsRef = useRef<THREE.InstancedMesh | null>(null);

  const starSpinRef = useRef<THREE.Group | null>(null);
  const starGroupRef = useRef<THREE.Group | null>(null);
  const starCoronaRef = useRef<THREE.Mesh | null>(null);
  const starLightRef = useRef<THREE.PointLight | null>(null);
  const groundLightPoolRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const garlandBeadsRef = useRef<THREE.Points | null>(null);
  const starBurstPtsRef = useRef<THREE.Points | null>(null);

  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerSmooth = useRef({ x: 0, y: 0 });
  const treeHoveredRef = useRef(false);
  const hoverSmoothRef = useRef(0);
  const starHoveredRef = useRef(false);

  const starburstClockRef = useRef(-10);
  const burstBoostRef = useRef(0);
  const nextAutoBurstRef = useRef(7.5);
  const seqTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const seqTimeRef = useRef(0);
  const firstFrameRenderedRef = useRef(false);

  const seqRef = useRef<TreeSequenceState>({
    ...INITIAL_TREE_SEQUENCE,
    ...(reducedMotion
      ? {
          starGlow: 1,
          lightsReveal: -0.15,
          garlandFlow: 1,
          ornamentSparkle: 1,
          particlesAppear: 1,
          fullAura: 1,
        }
      : {}),
  });

  // 1. Baked AO Bough Geometries
  const boughGeometries = useMemo(
    () =>
      TREE_BOUGHS.map((tier) => createAmbientOccludedBoughGeometry(tier.radius, tier.height, 18)),
    []
  );

  // 2. Crown Star & Garland Curve / Geometry (preserved spiral position)
  const starGeometry = useMemo(() => {
    const shape = createStarShape();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.026,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  const { garlandCurve, garlandGeometry } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 7.2;
    const steps = 190;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * 2 * turns;
      const y = -1.95 + t * 5.35;
      const radius = THREE.MathUtils.lerp(2.28, 0.28, t) + Math.sin(t * 34) * 0.03;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return {
      garlandCurve: curve,
      garlandGeometry: new THREE.TubeGeometry(curve, 150, 0.025, 8, false),
    };
  }, []);

  // Custom flowing emissive shader injection on metallic gold PBR garland
  const garlandUniforms = useMemo(
    () => ({
      uFlowTime: { value: 0 },
      uGarlandReveal: { value: reducedMotion ? 1 : 0 },
      uGarlandBoost: { value: 1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const garlandMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      roughnessMap: textures.gold.roughnessMap,
      bumpMap: textures.gold.bumpMap,
      bumpScale: 0.022,
      emissive: '#7A5A12',
      emissiveIntensity: 0.4,
      metalness: 0.92,
      roughness: 0.2,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFlowTime = garlandUniforms.uFlowTime;
      shader.uniforms.uGarlandReveal = garlandUniforms.uGarlandReveal;
      shader.uniforms.uGarlandBoost = garlandUniforms.uGarlandBoost;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vGarlandT;`
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          #ifdef USE_UV
            vGarlandT = uv.x;
          #else
            vGarlandT = 0.5;
          #endif`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vGarlandT;
          uniform float uFlowTime;
          uniform float uGarlandReveal;
          uniform float uGarlandBoost;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float revealMask = smoothstep(vGarlandT - 0.14, vGarlandT + 0.04, uGarlandReveal);
          float travelWave = pow(0.5 + 0.5 * sin(vGarlandT * 28.0 - uFlowTime * 3.1), 4.0);
          float fineWave = pow(0.5 + 0.5 * sin(vGarlandT * 54.0 - uFlowTime * 5.6 + 1.5), 8.0);
          float pinpoint = pow(max(0.0, sin(vGarlandT * 185.0 - uFlowTime * 2.7) * cos(vGarlandT * 88.0 + uFlowTime * 1.9)), 18.0);
          float goldFlow = (0.28 + travelWave * 1.15 + fineWave * 1.4 + pinpoint * 2.6) * revealMask * uGarlandBoost;
          totalEmissiveRadiance += vec3(1.0, 0.82, 0.36) * goldFlow;`
        );
    };
    mat.customProgramCacheKey = () => 'flowing-gold-garland-v1';
    return mat;
  }, [garlandUniforms, textures.gold.bumpMap, textures.gold.roughnessMap]);

  // Moving particles along the spiral garland curve
  const beadCount = isMobile ? 28 : 54;
  const { beadGeo, beadBases, beadSpeeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(beadCount * 3);
    const bases = new Float32Array(beadCount);
    const spds = new Float32Array(beadCount);
    for (let i = 0; i < beadCount; i++) {
      const t = i / beadCount;
      bases[i] = t;
      spds[i] = 0.028 + ((i * 7) % 5) * 0.008;
      const p = garlandCurve.getPointAt(t);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { beadGeo: geo, beadBases: bases, beadSpeeds: spds };
  }, [beadCount, garlandCurve]);

  // 3. Separated Gold, Crimson Gloss, Silver Metallic Ornaments
  const ornaments = useMemo(() => buildTreeOrnaments(156), []);

  // 4. GPU-Driven Multi-Layer Twinkling Fairy Lights (420 desktop / 220 mobile in 1 draw call!)
  const ledCount = isMobile ? 220 : 420;
  const { ledGeo, ledUniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(ledCount * 3);
    const phase = new Float32Array(ledCount);
    const speed = new Float32Array(ledCount);
    const heightT = new Float32Array(ledCount);
    const angleArr = new Float32Array(ledCount);
    const sizeArr = new Float32Array(ledCount);
    const colorSeed = new Float32Array(ledCount);

    for (let i = 0; i < ledCount; i++) {
      const t = (i + 0.35) / ledCount;
      // Golden angle + helical wrapping mixes natural cluster distribution + spiral garlands
      const helical = i % 3 === 0 ? t * Math.PI * 2 * 9.5 : i * 2.399963 + (i % 7) * 0.25;
      const depthBias = i % 4 === 0 ? 0.88 : 1.01;
      const radius = THREE.MathUtils.lerp(2.26, 0.24, t) * depthBias;
      const y = -1.9 + t * 5.26 + Math.sin(i * 1.9) * 0.04;

      pos[i * 3] = Math.cos(helical) * radius;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(helical) * radius;

      heightT[i] = t;
      angleArr[i] = helical;
      phase[i] = (i * 1.618033) * Math.PI * 2;
      speed[i] = 1.45 + ((i * 19) % 13) * 0.21;
      sizeArr[i] = i % 6 === 0 ? 1.45 : 0.92 + ((i * 5) % 4) * 0.14;
      colorSeed[i] = ((i * 37) % 100) / 100;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geo.setAttribute('aHeightT', new THREE.BufferAttribute(heightT, 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angleArr, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizeArr, 1));
    geo.setAttribute('aColorSeed', new THREE.BufferAttribute(colorSeed, 1));

    const uniforms = {
      uTime: { value: 0 },
      uLightReveal: { value: reducedMotion ? -0.15 : 1.15 },
      uBoost: { value: 1.0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
    };

    return { ledGeo: geo, ledUniforms: uniforms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ledCount]);

  // 5. Spiraling Golden Magic Dust Particles (GPU Shader)
  const dustCount = isMobile ? 48 : 96;
  const { dustGeo, dustUniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(dustCount * 3);
    const seed = new Float32Array(dustCount);
    const speed = new Float32Array(dustCount);
    const size = new Float32Array(dustCount);

    for (let i = 0; i < dustCount; i++) {
      seed[i] = i / dustCount + (i * 0.13) % 1;
      speed[i] = 0.045 + ((i * 11) % 7) * 0.011;
      size[i] = 0.75 + ((i * 17) % 6) * 0.18;
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

    const uniforms = {
      uTime: { value: 0 },
      uAppear: { value: reducedMotion ? 1 : 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uBurst: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
    };

    return { dustGeo: geo, dustUniforms: uniforms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dustCount]);

  // 6. Star-Shaped Ornament & Canopy Sparkles (GPU Shader)
  const sparkleCount = isMobile ? 34 : 68;
  const { sparkleGeo, sparkleUniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(sparkleCount * 3);
    const phase = new Float32Array(sparkleCount);
    const size = new Float32Array(sparkleCount);

    for (let i = 0; i < sparkleCount; i++) {
      const orn = ornaments.allPositions[(i * 3) % ornaments.allPositions.length];
      pos[i * 3] = orn[0] * 1.05;
      pos[i * 3 + 1] = orn[1] + 0.03;
      pos[i * 3 + 2] = orn[2] * 1.05;
      phase[i] = i * 2.31;
      size[i] = 0.85 + ((i * 7) % 4) * 0.25;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

    const uniforms = {
      uTime: { value: 0 },
      uAppear: { value: reducedMotion ? 1 : 0 },
      uBoost: { value: 1 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
    };

    return { sparkleGeo: geo, sparkleUniforms: uniforms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ornaments.allPositions, sparkleCount]);

  // 7. Crown Star Orbit Sparkles & Starburst Explosion Particles
  const crownSparkleCount = isMobile ? 24 : 44;
  const { crownSparkleGeo, crownSparkleUniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(crownSparkleCount * 3);
    const phase = new Float32Array(crownSparkleCount);
    for (let i = 0; i < crownSparkleCount; i++) {
      const r = 0.28 + ((i * 7) % 10) * 0.045;
      const th = i * 2.39996;
      const ph = (((i * 13) % 11) / 11) * Math.PI;
      pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
      pos[i * 3 + 1] = Math.cos(ph) * r * 0.85;
      pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
      phase[i] = i * 1.45;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const uniforms = {
      uTime: { value: 0 },
      uStarGlow: { value: reducedMotion ? 1 : 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
    };
    return { crownSparkleGeo: geo, crownSparkleUniforms: uniforms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crownSparkleCount]);

  // Interactive Click / Periodic Starburst Shockwave Particles
  const starBurstCount = isMobile ? 36 : 64;
  const { starBurstGeo, starBurstDirs } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(starBurstCount * 3);
    const dirs = new Float32Array(starBurstCount * 3);
    for (let i = 0; i < starBurstCount; i++) {
      const th = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / starBurstCount);
      const speed = 1.2 + ((i * 11) % 7) * 0.32;
      dirs[i * 3] = Math.sin(phi) * Math.cos(th) * speed;
      dirs[i * 3 + 1] = Math.cos(phi) * speed * 0.85;
      dirs[i * 3 + 2] = Math.sin(phi) * Math.sin(th) * speed;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { starBurstGeo: geo, starBurstDirs: dirs };
  }, [starBurstCount]);

  // 8. Delicate Spiraling Energy Trails (2 helical GLSL ribbons)
  const { energyTrailsGeo, energyUniforms } = useMemo(() => {
    const curves = [0, Math.PI].map((offsetAngle) => {
      const pts: THREE.Vector3[] = [];
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = offsetAngle + t * Math.PI * 2 * 4.5;
        const y = -2.1 + t * 5.75;
        const radius = THREE.MathUtils.lerp(2.72, 0.42, t);
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 88, 0.015, 5, false);
    });
    const uniforms = {
      uTime: { value: 0 },
      uAppear: { value: reducedMotion ? 1 : 0 },
      uBurst: { value: 0 },
    };
    return { energyTrailsGeo: curves, energyUniforms: uniforms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Star Volumetric Corona Flare Uniforms
  const starCoronaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGlow: { value: reducedMotion ? 1 : 0 },
      uBurst: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Clean GPU Resource Disposal
  useEffect(() => {
    return () => {
      boughGeometries.forEach((b) => {
        b.dispose();
      });
      starGeometry.dispose();
      garlandGeometry.dispose();
      garlandMaterial.dispose();
      beadGeo.dispose();
      ledGeo.dispose();
      dustGeo.dispose();
      sparkleGeo.dispose();
      crownSparkleGeo.dispose();
      starBurstGeo.dispose();
      energyTrailsGeo.forEach((g) => g.dispose());
      starSparkleTex.dispose();
      floorGlowTex.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [
    beadGeo,
    boughGeometries,
    crownSparkleGeo,
    dustGeo,
    energyTrailsGeo,
    floorGlowTex,
    garlandGeometry,
    garlandMaterial,
    ledGeo,
    sparkleGeo,
    starBurstGeo,
    starGeometry,
    starSparkleTex,
  ]);

  // GSAP Automatic Cinematic Lighting Ignition Sequence -> Continuous Idle
  useEffect(() => {
    const seq = seqRef.current;
    if (reducedMotion) {
      seq.starGlow = 1;
      seq.lightsReveal = -0.15;
      seq.garlandFlow = 1;
      seq.ornamentSparkle = 1;
      seq.particlesAppear = 1;
      seq.fullAura = 1;

      garlandUniforms.uGarlandReveal.value = 1;
      ledUniforms.uLightReveal.value = -0.15;
      dustUniforms.uAppear.value = ambientGlow ? 1 : 0.7;
      sparkleUniforms.uAppear.value = ambientGlow ? 0.65 : 0.4;
      crownSparkleUniforms.uStarGlow.value = 1;
      energyUniforms.uAppear.value = ambientGlow ? 0.6 : 0;
      starCoronaUniforms.uGlow.value = 1;

      if (treeGroupRef.current) treeGroupRef.current.rotation.set(0, 0, 0);
      if (starSpinRef.current) {
        starSpinRef.current.scale.setScalar(1);
        starSpinRef.current.rotation.set(0, 0, 0);
      }
      if (starGroupRef.current) starGroupRef.current.position.y = 3.74;
      invalidate();
      return;
    }

    Object.assign(seq, INITIAL_TREE_SEQUENCE);
    seqTimeRef.current = 0;
    firstFrameRenderedRef.current = false;

    const tl = gsap.timeline({ paused: true });
    tl.to(seq, { starGlow: 1, duration: 0.55, ease: 'power2.out' }, 0)
      .to(seq, { lightsReveal: -0.15, duration: 1.05, ease: 'power2.inOut' }, 0.18)
      .to(seq, { garlandFlow: 1, duration: 0.85, ease: 'power2.out' }, 0.55)
      .to(seq, { ornamentSparkle: 1, duration: 0.7, ease: 'power2.out' }, 0.85)
      .to(seq, { particlesAppear: 1, duration: 0.8, ease: 'power2.out' }, 1.05)
      .to(seq, { fullAura: 1, duration: 0.65, ease: 'sine.inOut' }, 1.4);

    seqTimelineRef.current = tl;

    return () => {
      if (seqTimelineRef.current === tl) {
        seqTimelineRef.current = null;
      }
      tl.kill();
    };
  }, [
    ambientGlow,
    crownSparkleUniforms,
    dustUniforms,
    energyUniforms,
    garlandUniforms,
    invalidate,
    ledUniforms,
    reducedMotion,
    sparkleUniforms,
    starCoronaUniforms,
  ]);

  // Subtle Mouse Tracking for Tree Parallax & Sway
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotion) return;
      pointerTarget.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [reducedMotion]);

  // Populate initial ornament instances cleanly (also renders static state under reducedMotion)
  const tempObj = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const applyGroup = (mesh: THREE.InstancedMesh | null, list: OrnamentItem[]) => {
      if (!mesh) return;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        tempObj.position.set(o.pos[0], o.pos[1], o.pos[2]);
        tempObj.rotation.set(0, o.phase, 0);
        tempObj.scale.setScalar(o.scale);
        tempObj.updateMatrix();
        mesh.setMatrixAt(i, tempObj.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    applyGroup(goldOrnamentsRef.current, ornaments.gold);
    applyGroup(redOrnamentsRef.current, ornaments.red);
    applyGroup(silverOrnamentsRef.current, ornaments.silver);
  }, [ornaments, tempObj]);

  const handleStarClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    starburstClockRef.current = 0;
    burstBoostRef.current = 1.0;
    christmasAudio.playChime('star');
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const shaderTime = elapsed * (animSpeed || 1);
    const seq = seqRef.current;

    if (!reducedMotion && seqTimelineRef.current) {
      if (!firstFrameRenderedRef.current) {
        firstFrameRenderedRef.current = true;
      } else if (seqTimeRef.current < 2.1) {
        seqTimeRef.current = Math.min(2.1, seqTimeRef.current + Math.min(delta, 0.033));
        seqTimelineRef.current.time(seqTimeRef.current);
      }
    }

    // Smooth mouse & hover weights
    pointerSmooth.current.x = THREE.MathUtils.lerp(pointerSmooth.current.x, pointerTarget.current.x, Math.min(1, dt * 4));
    pointerSmooth.current.y = THREE.MathUtils.lerp(pointerSmooth.current.y, pointerTarget.current.y, Math.min(1, dt * 4));
    hoverSmoothRef.current = THREE.MathUtils.lerp(
      hoverSmoothRef.current,
      treeHoveredRef.current ? 1 : 0,
      Math.min(1, dt * 5)
    );

    // Subtle Mouse Parallax Rotation on Tree Group
    if (treeGroupRef.current && !reducedMotion) {
      treeGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        treeGroupRef.current.rotation.y,
        pointerSmooth.current.x * 0.065,
        Math.min(1, dt * 3.5)
      );
      treeGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        treeGroupRef.current.rotation.z,
        -pointerSmooth.current.x * 0.012,
        Math.min(1, dt * 3.5)
      );
    }

    // Periodic Ambient Starburst + Click Decay
    if (!reducedMotion) {
      nextAutoBurstRef.current -= dt;
      if (nextAutoBurstRef.current <= 0) {
        nextAutoBurstRef.current = 12 + Math.random() * 6;
        if (starburstClockRef.current < 0 || starburstClockRef.current > 1.8) {
          starburstClockRef.current = 0;
          burstBoostRef.current = Math.max(burstBoostRef.current, 0.55);
        }
      }
      if (starburstClockRef.current >= 0) {
        starburstClockRef.current += dt;
        if (starburstClockRef.current > 2.2) {
          starburstClockRef.current = -10;
        }
      }
      burstBoostRef.current = Math.max(0, burstBoostRef.current - dt * 0.55);
    }

    const activeBoost = 1 + hoverSmoothRef.current * 0.42 + burstBoostRef.current * 0.85;

    // 1. Crown Star Rotation, Corona & Starburst Update
    if (starSpinRef.current && !freezeTree) {
      if (!reducedMotion) {
        starSpinRef.current.rotation.y = elapsed * (0.45 + burstBoostRef.current * 0.85);
        const starScale = (1 + Math.sin(elapsed * 2.4) * 0.035 + burstBoostRef.current * 0.22) * (0.45 + 0.55 * seq.starGlow);
        starSpinRef.current.scale.setScalar(starScale);
      } else {
        starSpinRef.current.rotation.y = elapsed * 0.16;
      }
    }
    if (starGroupRef.current && !reducedMotion) {
      starGroupRef.current.position.y = 3.74 + Math.sin(elapsed * 1.25) * 0.035;
    }
    if (starCoronaRef.current) {
      starCoronaRef.current.lookAt(state.camera.position);
    }
    if (starLightRef.current) {
      const pulse = freezeTree ? 0 : Math.sin(shaderTime * 2.2) * (reducedMotion ? 0.25 : 0.55);
      starLightRef.current.intensity =
        (4.4 + pulse + hoverSmoothRef.current * 1.2 + burstBoostRef.current * 4.5) * seq.starGlow;
    }
    if (groundLightPoolRef.current) {
      groundLightPoolRef.current.opacity =
        (0.32 + seq.fullAura * 0.2 + hoverSmoothRef.current * 0.14 + burstBoostRef.current * 0.26) *
        (0.4 + 0.6 * seq.starGlow);
    }

    starCoronaUniforms.uTime.value = shaderTime;
    starCoronaUniforms.uGlow.value = seq.starGlow;
    starCoronaUniforms.uBurst.value = burstBoostRef.current;

    // Starburst Particle Burst Expansion
    if (starBurstPtsRef.current) {
      const mat = starBurstPtsRef.current.material as THREE.PointsMaterial;
      if (starburstClockRef.current >= 0 && !reducedMotion) {
        const t = starburstClockRef.current / 1.8;
        const posAttr = starBurstGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const radialEase = 1 - Math.pow(1 - Math.min(1, t), 2.2);
        for (let i = 0; i < starBurstCount; i++) {
          const idx = i * 3;
          arr[idx] = starBurstDirs[idx] * radialEase;
          arr[idx + 1] = starBurstDirs[idx + 1] * radialEase - t * t * 0.35;
          arr[idx + 2] = starBurstDirs[idx + 2] * radialEase;
        }
        posAttr.needsUpdate = true;
        mat.opacity = Math.max(0, (1 - t) * 0.95);
        starBurstPtsRef.current.visible = t < 1;
      } else {
        starBurstPtsRef.current.visible = false;
      }
    }

    // 2. Garland Flow Shader & Moving Curve Particles
    garlandUniforms.uFlowTime.value = shaderTime;
    garlandUniforms.uGarlandReveal.value = seq.garlandFlow;
    garlandUniforms.uGarlandBoost.value = activeBoost;

    if (garlandBeadsRef.current && !freezeTree) {
      const attr = beadGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < beadCount; i++) {
        const u = (beadBases[i] + shaderTime * beadSpeeds[i]) % 1;
        const p = garlandCurve.getPointAt(u);
        arr[i * 3] = p.x;
        arr[i * 3 + 1] = p.y;
        arr[i * 3 + 2] = p.z;
      }
      attr.needsUpdate = true;
      (garlandBeadsRef.current.material as THREE.PointsMaterial).opacity = 0.85 * seq.garlandFlow;
    }

    // 3. Gently Swinging & Spinning Gold/Red/Silver Ornaments
    if (!reducedMotion) {
      const updateOrnaments = (mesh: THREE.InstancedMesh | null, list: OrnamentItem[]) => {
        if (!mesh) return;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          const pose = computeOrnamentSwing(o, elapsed, pointerSmooth.current.x, false);
          tempObj.position.set(o.pos[0] + pose.dx, o.pos[1], o.pos[2] + pose.dz);
          tempObj.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
          tempObj.scale.setScalar(o.scale);
          tempObj.updateMatrix();
          mesh.setMatrixAt(i, tempObj.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      updateOrnaments(goldOrnamentsRef.current, ornaments.gold);
      updateOrnaments(redOrnamentsRef.current, ornaments.red);
      updateOrnaments(silverOrnamentsRef.current, ornaments.silver);
    }

    // 4. GPU Uniform Updates for Fairy Lights, Magic Dust, Sparkles & Energy Trails
    ledUniforms.uTime.value = shaderTime;
    ledUniforms.uLightReveal.value = seq.lightsReveal;
    ledUniforms.uBoost.value = activeBoost;

    dustUniforms.uTime.value = shaderTime;
    dustUniforms.uAppear.value = seq.particlesAppear;
    dustUniforms.uPointer.value.set(
      reducedMotion ? 0 : pointerSmooth.current.x,
      reducedMotion ? 0 : pointerSmooth.current.y
    );
    dustUniforms.uBurst.value = burstBoostRef.current + hoverSmoothRef.current * 0.4;

    sparkleUniforms.uTime.value = shaderTime;
    sparkleUniforms.uAppear.value = seq.ornamentSparkle;
    sparkleUniforms.uBoost.value = activeBoost;

    crownSparkleUniforms.uTime.value = shaderTime;
    crownSparkleUniforms.uStarGlow.value = seq.starGlow;
    crownSparkleUniforms.uBurst.value = burstBoostRef.current;

    energyUniforms.uTime.value = shaderTime;
    energyUniforms.uAppear.value = seq.particlesAppear;
    energyUniforms.uBurst.value = burstBoostRef.current + hoverSmoothRef.current * 0.4;
  });

  return (
    <group ref={treeGroupRef} position={[0, 0.2, 0]}>
      {/* Soft Golden Bounced Ground Illumination Pool Under Tree Skirt */}
      <mesh position={[0, -2.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.9, 32]} />
        <meshBasicMaterial
          ref={groundLightPoolRef}
          map={floorGlowTex}
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Organic Bark Trunk */}
      <mesh position={[0, -2.02, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.38, 1.25, 16]} />
        <meshStandardMaterial
          map={textures.bark.map}
          bumpMap={textures.bark.bumpMap}
          bumpScale={0.14}
          roughness={0.9}
        />
      </mesh>

      {/* Multi-Whorl Detailed Pine Foliage with Baked Radial Ambient Occlusion + Tip Frost */}
      {TREE_BOUGHS.map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]} rotation={[0, tier.rot, 0]}>
          <mesh geometry={boughGeometries[idx]} castShadow receiveShadow>
            <meshStandardMaterial
              vertexColors
              map={textures.pine.map}
              bumpMap={textures.pine.bumpMap}
              bumpScale={0.15}
              roughnessMap={textures.pine.roughnessMap}
              roughness={0.78}
              metalness={0.04}
            />
          </mesh>
        </group>
      ))}

      {/* Invisible Low-Cost Tree Hover Hit Cone */}
      <mesh
        position={[0, 0.8, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          treeHoveredRef.current = true;
        }}
        onPointerOut={() => {
          treeHoveredRef.current = false;
        }}
      >
        <coneGeometry args={[2.55, 5.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Flowing Emissive Metallic Gold Garland (Preserved Spiral) */}
      <mesh geometry={garlandGeometry} material={garlandMaterial} />

      {/* Tiny Luminous Beads Traveling Bottom-to-Top Along Garland */}
      <points ref={garlandBeadsRef} geometry={beadGeo}>
        <pointsMaterial
          map={starSparkleTex}
          color="#FFE79A"
          size={0.13}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      {/* Brushed Metallic Gold Ornaments */}
      <instancedMesh ref={goldOrnamentsRef} args={[undefined, undefined, ornaments.gold.length]}>
        <sphereGeometry args={[1, 16, 14]} />
        <meshStandardMaterial
          color="#E8BC44"
          bumpMap={textures.gold.bumpMap}
          bumpScale={0.015}
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.95}
          roughness={0.14}
          envMapIntensity={2.35}
        />
      </instancedMesh>

      {/* Deep Glossy Lacquer Ruby Red Ornaments */}
      <instancedMesh ref={redOrnamentsRef} args={[undefined, undefined, ornaments.red.length]}>
        <sphereGeometry args={[1, 16, 14]} />
        <meshStandardMaterial
          color="#A60B0B"
          metalness={0.38}
          roughness={0.1}
          envMapIntensity={2.45}
        />
      </instancedMesh>

      {/* Polished Sterling Silver Ornaments */}
      <instancedMesh ref={silverOrnamentsRef} args={[undefined, undefined, ornaments.silver.length]}>
        <sphereGeometry args={[1, 16, 14]} />
        <meshStandardMaterial
          color="#ECF2F9"
          metalness={0.97}
          roughness={0.1}
          envMapIntensity={2.5}
        />
      </instancedMesh>

      {/* Independent Twinkling LED Fairy Lights & Ascending Golden Wave Shader (1 Draw Call) */}
      <points geometry={ledGeo}>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={ledUniforms}
          vertexShader={`
            attribute float aPhase;
            attribute float aSpeed;
            attribute float aHeightT;
            attribute float aAngle;
            attribute float aSize;
            attribute float aColorSeed;

            varying float vAlpha;
            varying float vIntensity;
            varying float vColorSeed;

            uniform float uTime;
            uniform float uLightReveal;
            uniform float uBoost;
            uniform float uPixelRatio;

            void main() {
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mvPosition;

              // Cascade top-to-bottom illumination during GSAP sequence
              float seqMask = smoothstep(uLightReveal - 0.04, uLightReveal + 0.16, aHeightT);

              // Independent natural multi-harmonic twinkling
              float twinkleA = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
              float twinkleB = 0.5 + 0.5 * sin(uTime * (aSpeed * 0.43) + aPhase * 2.1);
              float shimmer = mix(0.28, 1.0, twinkleA * 0.65 + twinkleB * 0.35);

              // Bottom-to-top golden wave + subtle helical sweep
              float verticalWave = pow(0.5 + 0.5 * sin(aHeightT * 6.5 - uTime * 1.65), 3.0);
              float helixWave = pow(0.5 + 0.5 * sin(aAngle * 2.0 + aHeightT * 8.0 - uTime * 2.0), 4.0);

              // Occasional sparkling bulb flash
              float spark = pow(max(0.0, sin(uTime * 1.35 + aPhase * 11.0) * cos(uTime * 0.78 + aPhase * 7.0)), 14.0);

              float power = (shimmer * 0.8 + verticalWave * 0.65 + helixWave * 0.45 + spark * 1.9) * seqMask * uBoost;
              vIntensity = power;
              vAlpha = clamp(power * 0.95, 0.0, 1.35);
              vColorSeed = aColorSeed;

              float distScale = clamp(18.0 / max(1.0, -mvPosition.z), 0.75, 2.4);
              gl_PointSize = aSize * uPixelRatio * distScale * (6.8 + spark * 7.5 + verticalWave * 2.2) * seqMask;
            }
          `}
          fragmentShader={`
            varying float vAlpha;
            varying float vIntensity;
            varying float vColorSeed;

            void main() {
              if (vAlpha <= 0.01) discard;
              vec2 uv = gl_PointCoord - 0.5;
              float d = length(uv) * 2.0;
              if (d > 1.0) discard;

              // Intense warm filament center + glowing halo aura
              float core = smoothstep(0.36, 0.0, d);
              float halo = exp(-d * d * 4.5);

              vec3 warmGold = vec3(1.0, 0.83, 0.44);
              vec3 champagneWhite = vec3(1.0, 0.97, 0.86);
              vec3 rubyWarm = vec3(1.0, 0.48, 0.28);

              vec3 bulbColor = mix(warmGold, champagneWhite, smoothstep(0.45, 0.95, vColorSeed));
              if (vColorSeed < 0.14) bulbColor = rubyWarm;

              vec3 finalCol = mix(bulbColor, vec3(1.0, 0.99, 0.94), core * 0.75) * (0.9 + vIntensity * 0.65);
              float alpha = (core * 0.95 + halo * 0.52) * clamp(vAlpha, 0.0, 1.0);
              gl_FragColor = vec4(finalCol, alpha);
            }
          `}
        />
      </points>

      {/* Ornate Star-Shaped Ornament & Canopy Sparkles (1 Draw Call) */}
      <points geometry={sparkleGeo}>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={sparkleUniforms}
          vertexShader={`
            attribute float aPhase;
            attribute float aSize;
            varying float vSpark;
            uniform float uTime;
            uniform float uAppear;
            uniform float uBoost;
            uniform float uPixelRatio;

            void main() {
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mvPosition;
              float flash = pow(max(0.0, sin(uTime * 1.4 + aPhase) * cos(uTime * 0.91 + aPhase * 1.7)), 9.0);
              vSpark = flash * uAppear * uBoost;
              float distScale = clamp(16.0 / max(1.0, -mvPosition.z), 0.7, 2.2);
              gl_PointSize = aSize * uPixelRatio * distScale * (4.0 + vSpark * 15.0);
            }
          `}
          fragmentShader={`
            varying float vSpark;
            void main() {
              if (vSpark <= 0.03) discard;
              vec2 uv = (gl_PointCoord - 0.5) * 2.0;
              float d = length(uv);
              if (d > 1.0) discard;
              // Crisp 4-point star cross + soft center glint
              float crossRay = exp(-abs(uv.x) * 8.0) * exp(-abs(uv.y) * 1.8) +
                               exp(-abs(uv.y) * 8.0) * exp(-abs(uv.x) * 1.8);
              float core = exp(-d * d * 12.0);
              float intensity = clamp(crossRay * 0.65 + core, 0.0, 1.4) * min(1.8, vSpark);
              gl_FragColor = vec4(vec3(1.0, 0.94, 0.72) * (1.2 + vSpark * 0.5), intensity);
            }
          `}
        />
      </points>

      {/* Spiraling Golden Magical Dust Particles Rising Around Tree (1 GPU Draw Call) */}
      <points geometry={dustGeo}>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={dustUniforms}
          vertexShader={`
            attribute float aSeed;
            attribute float aSpeed;
            attribute float aSize;

            varying float vAlpha;
            varying float vWarmth;

            uniform float uTime;
            uniform float uAppear;
            uniform vec2 uPointer;
            uniform float uBurst;
            uniform float uPixelRatio;

            void main() {
              float life = fract(aSeed + uTime * aSpeed);
              float y = mix(-2.25, 3.85, life);
              float radius = mix(2.72, 0.52, life) + sin(life * 12.56 + aSeed * 18.0) * 0.24;
              float theta = aSeed * 25.1327 + life * 12.566 + uTime * 0.45;

              vec3 worldPos = vec3(
                cos(theta) * radius + uPointer.x * 0.16 * (1.0 - life * 0.35),
                y + uPointer.y * 0.08,
                sin(theta) * radius
              );

              vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
              gl_Position = projectionMatrix * mvPosition;

              float edgeFade = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.78, life);
              float pulse = 0.65 + 0.35 * sin(uTime * 2.6 + aSeed * 40.0);
              vAlpha = edgeFade * pulse * uAppear * (0.78 + uBurst * 0.45);
              vWarmth = fract(aSeed * 7.3);

              float distScale = clamp(16.0 / max(1.0, -mvPosition.z), 0.75, 2.2);
              gl_PointSize = aSize * uPixelRatio * distScale * (8.5 + uBurst * 3.0);
            }
          `}
          fragmentShader={`
            varying float vAlpha;
            varying float vWarmth;
            void main() {
              if (vAlpha <= 0.01) discard;
              float d = length(gl_PointCoord - 0.5) * 2.0;
              if (d > 1.0) discard;
              float glow = exp(-d * d * 4.2);
              vec3 col = mix(vec3(1.0, 0.84, 0.42), vec3(1.0, 0.96, 0.82), vWarmth);
              gl_FragColor = vec4(col * 1.25, glow * vAlpha);
            }
          `}
        />
      </points>

      {/* Delicate Spiraling Golden Energy Trails (2 Ethereal Ribbons) */}
      {energyTrailsGeo.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            uniforms={energyUniforms}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              varying vec2 vUv;
              uniform float uTime;
              uniform float uAppear;
              uniform float uBurst;
              void main() {
                float head = fract(uTime * 0.16);
                float dist = fract(head - vUv.x);
                float tail = smoothstep(0.45, 0.0, dist) * smoothstep(0.0, 0.03, dist);
                float softBand = 0.08 + tail * 0.75;
                float edgeFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
                float alpha = softBand * edgeFade * uAppear * (0.28 + uBurst * 0.25);
                if (alpha <= 0.005) discard;
                gl_FragColor = vec4(vec3(1.0, 0.85, 0.45), alpha);
              }
            `}
          />
        </mesh>
      ))}

      {/* Crystalline Crown Star, Volumetric Corona Flare Rays, Crown Sparkles & Click Starburst */}
      <group ref={starGroupRef} position={[0, 3.74, 0]}>
        {/* Clickable Hit Sphere for Interactive Starburst */}
        <mesh
          onClick={handleStarClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            starHoveredRef.current = true;
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            starHoveredRef.current = false;
            document.body.style.cursor = 'auto';
          }}
        >
          <sphereGeometry args={[0.68, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Rotating Beveled Golden Star Core */}
        <group ref={starSpinRef}>
          <mesh geometry={starGeometry}>
            <meshStandardMaterial
              color="#FFF2C2"
              emissive="#F4BE46"
              emissiveIntensity={2.5}
              metalness={0.92}
              roughness={0.1}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Anisotropic Extending Golden Star Rays */}
        <mesh ref={starCoronaRef} position={[0, 0, -0.02]}>
          <planeGeometry args={[2.5, 2.5]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            uniforms={starCoronaUniforms}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              varying vec2 vUv;
              uniform float uTime;
              uniform float uGlow;
              uniform float uBurst;
              void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float d = length(p);
                if (d > 1.0) discard;

                float pulse = 0.88 + 0.12 * sin(uTime * 2.3);
                float a = atan(p.y, p.x);
                float rays4 = pow(abs(cos(a * 2.0 + uTime * 0.18)), 10.0);
                float rays8 = pow(abs(cos(a * 4.0 - uTime * 0.25)), 16.0);
                float rayMask = (rays4 * 0.65 + rays8 * 0.45) * smoothstep(0.95, 0.08, d);
                float halo = exp(-d * d * 5.2) * 0.55;

                float intensity = (halo + rayMask * (0.65 + uBurst * 0.9)) * pulse * uGlow;
                vec3 col = mix(vec3(1.0, 0.82, 0.4), vec3(1.0, 0.98, 0.9), exp(-d * 4.0));
                gl_FragColor = vec4(col * (1.0 + uBurst * 0.55), clamp(intensity, 0.0, 1.0));
              }
            `}
          />
        </mesh>

        {/* Orbiting Star Crown Sparkles */}
        <points geometry={crownSparkleGeo}>
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            uniforms={crownSparkleUniforms}
            vertexShader={`
              attribute float aPhase;
              varying float vAlpha;
              uniform float uTime;
              uniform float uStarGlow;
              uniform float uBurst;
              uniform float uPixelRatio;
              void main() {
                float theta = uTime * 0.55 + aPhase * 0.2;
                mat2 rot = mat2(cos(theta), -sin(theta), sin(theta), cos(theta));
                vec3 p = position;
                p.xz = rot * p.xz;
                vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                float twinkle = pow(0.5 + 0.5 * sin(uTime * 3.1 + aPhase), 3.0);
                vAlpha = twinkle * uStarGlow * (0.75 + uBurst * 0.6);
                gl_PointSize = uPixelRatio * clamp(14.0 / max(1.0, -mvPosition.z), 0.7, 2.2) * (6.0 + twinkle * 7.0);
              }
            `}
            fragmentShader={`
              varying float vAlpha;
              void main() {
                if (vAlpha <= 0.02) discard;
                float d = length(gl_PointCoord - 0.5) * 2.0;
                if (d > 1.0) discard;
                float g = exp(-d * d * 5.0);
                gl_FragColor = vec4(vec3(1.0, 0.95, 0.76) * 1.4, g * vAlpha);
              }
            `}
          />
        </points>

        {/* Click / Ambient Starburst Shockwave Particles */}
        <points ref={starBurstPtsRef} geometry={starBurstGeo} visible={false}>
          <pointsMaterial
            map={starSparkleTex}
            color="#FFEFA8"
            size={0.26}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </points>

        {/* Focal Practical Star Light & Subtle Volumetric Canopy Cone */}
        <VolumetricLightShaft
          position={[0, -2.1, 0]}
          topRadius={0.15}
          bottomRadius={1.95}
          height={4.8}
          color="#FFDF94"
          opacity={0.15}
        />
        <pointLight ref={starLightRef} color="#FFE599" intensity={4.6} distance={15} decay={2} />
      </group>
    </group>
  );
}
