import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import {
  CinematicEnvironment,
  CinematicPostProcessing,
  FrameloopSynchronizer,
  VolumetricLightShaft,
} from './CinematicEnvironment';
import {
  HeroBaseGifts,
  type HeroTreeGiftSpec,
} from './HeroBaseGifts';
import { HeroLeftVillageDetails } from './HeroLeftVillageDetails';
import { MagicalChristmasTree, createAmbientOccludedBoughGeometry } from './MagicalChristmasTree';
import { NightSkyWonderland } from './NightSkyWonderland';
import { ShootingStarsBackdrop } from './ShootingStarsBackdrop';
import { SantaSleigh3D } from './SantaSleigh3D';
import { getChristmasPBRTextures, sampleAlpineHeight } from './pbrTextures';
import {
  BACKGROUND_RIDGE_Z,
  SkiingSnowman3D,
  sampleBackgroundSkiSlopeY,
} from './SkiingSnowman3D';

interface HeroScene3DProps {
  inView: boolean;
  reducedMotion: boolean;
  ambientGlow?: boolean;
  openedGiftIds?: string[];
  selectedGiftId?: string | null;
  onToggleGift?: (gift: HeroTreeGiftSpec) => void;
  onContextLost?: () => void;
  onSceneReady?: () => void;
}

const VILLAGE_CHALETS: Array<{
  pos: [number, number, number];
  rot: number;
  scale: number;
}> = [
  { pos: [-7.15, -2.5, -6.9], rot: 0.55, scale: 1.08 },
  { pos: [-9.6, -2.1, -3.5], rot: 0.62, scale: 1.04 },
  { pos: [-8.4, -2.28, -10.8], rot: 0.28, scale: 1.24 },
  { pos: [-2.45, -2.46, -10.5], rot: -0.34, scale: 0.94 },
  { pos: [5.9, -2.45, -8.5], rot: -0.52, scale: 1.02 },
  { pos: [8.8, -2.18, -11.2], rot: -0.35, scale: 1.15 },
];

const STREET_LAMPS: Array<[number, number, number]> = [
  [-2.45, -2.52, 0.85],
  [2.45, -2.52, 0.9],
  [-5.55, -2.5, -4.6],
  [4.3, -2.5, -5.0],
];

const PINE_LOCATIONS: Array<[number, number, number, number]> = [
  [-6.2, -2.42, -2.1, 1.05],
  [-7.2, -2.25, -4.6, 1.28],
  [-7.8, -2.2, -8.8, 1.22],
  [-11.8, -1.6, -2.2, 1.45],
  [-12.6, -1.3, -7.4, 1.6],
  [-11.0, -1.2, -11.5, 1.65],
  [-1.8, -2.1, -12.6, 1.22],
  [4.8, -2.4, -2.6, 1.1],
  [6.9, -2.15, -4.8, 1.38],
  [9.4, -1.8, -7.1, 1.52],
  [4.1, -2.35, -6.1, 0.9],
  [11.4, -1.1, -12.0, 1.72],
  [1.9, -2.1, -12.9, 1.26],
  [-8.6, -2.42, 1.4, 1.12],
  [6.4, -2.45, 2.0, 1.08],
];

function createSoftSnowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 253, 247, 1)');
    g.addColorStop(0.4, 'rgba(226, 240, 255, 0.75)');
    g.addColorStop(1, 'rgba(226, 240, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function AlpineTerrainAndPlaza() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(76, 66, 44, 38);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const worldZ = pos.getZ(i) - 8;
      pos.setY(i, sampleAlpineHeight(x, worldZ));
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const snowCol = new THREE.Color('#E6EFF8');
    const graniteCol = new THREE.Color('#27364B');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const ny = norm.getY(i);
      const slopeSnow = THREE.MathUtils.smoothstep(ny, 0.56, 0.86);
      tmp.copy(graniteCol).lerp(snowCol, slopeSnow);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const skiRidgeGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(11.0, 3.2, 36, 16);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) + BACKGROUND_RIDGE_Z;
      pos.setY(i, sampleBackgroundSkiSlopeY(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const snowPlazaGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(11.4, 11.4, 24, 24);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      // Plush flat snow plateau at -2.51 under tree/gifts that feathers cleanly under -2.56 terrain
      const t = THREE.MathUtils.smoothstep(r, 3.7, 5.5);
      pos.setY(i, THREE.MathUtils.lerp(-2.51, -2.57, t));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      skiRidgeGeo.dispose();
      snowPlazaGeo.dispose();
    };
  }, [skiRidgeGeo, snowPlazaGeo, terrainGeo]);

  return (
    <group>
      {/* Displaced Snowy Mountains & Valley Floor */}
      <mesh geometry={terrainGeo} position={[0, -2.56, -8]} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.14}
          roughnessMap={textures.snow.roughnessMap}
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* Sculpted Moonlit Snow Ridge Behind Christmas Tree for Skiing Snowman */}
      <mesh geometry={skiRidgeGeo} position={[0, 0, BACKGROUND_RIDGE_Z]} receiveShadow>
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.1}
          roughnessMap={textures.snow.roughnessMap}
          color="#DCE8F4"
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* Full Pure-Snow Blanket Surrounding the Christmas Tree & Gifts */}
      <mesh geometry={snowPlazaGeo} position={[0, 0, 0.4]} receiveShadow>
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.09}
          roughnessMap={textures.snow.roughnessMap}
          color="#E4EFFA"
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>
    </group>
  );
}

function IlluminatedCastle() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);

  return (
    <group position={[-4.6, 1.35, -16.0]} rotation={[0, 0.34, 0]}>
      {/* Rocky Snow-Capped Outcrop Base */}
      <mesh position={[0, -1.65, 0]} receiveShadow>
        <cylinderGeometry args={[3.1, 4.4, 2.4, 12]} />
        <meshStandardMaterial
          map={textures.stone.map}
          bumpMap={textures.stone.bumpMap}
          bumpScale={0.22}
          roughness={0.85}
          color="#46566D"
        />
      </mesh>

      {/* Main Stone Keep */}
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 3.0, 2.0]} />
        <meshStandardMaterial
          map={textures.stone.map}
          bumpMap={textures.stone.bumpMap}
          bumpScale={0.12}
          roughness={0.78}
          color="#76859C"
        />
      </mesh>

      {/* Central Grand Spire */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.85, 2.1, 16]} />
        <meshStandardMaterial
          map={textures.stone.map}
          bumpMap={textures.stone.bumpMap}
          bumpScale={0.1}
          roughness={0.76}
          color="#8292AA"
        />
      </mesh>
      <mesh position={[0, 4.45, 0]} castShadow>
        <coneGeometry args={[0.92, 1.85, 16]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.08}
          color="#DCE8F5"
          roughness={0.62}
        />
      </mesh>
      <mesh position={[0, 5.45, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial
          color="#F6E29D"
          emissive="#F6C85F"
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </mesh>

      {/* Flanking Turrets */}
      {[
        [-1.38, 1.25, 0.78, 2.6, 0.45],
        [1.38, 1.4, 0.78, 2.9, 0.45],
        [-1.22, 1.5, -0.82, 2.9, 0.42],
        [1.22, 1.25, -0.82, 2.5, 0.42],
      ].map(([x, y, z, h, r], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh castShadow>
            <cylinderGeometry args={[r, r * 1.08, h, 14]} />
            <meshStandardMaterial
              map={textures.stone.map}
              bumpMap={textures.stone.bumpMap}
              bumpScale={0.1}
              color="#77879E"
              roughness={0.8}
            />
          </mesh>
          <mesh position={[0, h / 2 + 0.58, 0]}>
            <coneGeometry args={[r * 1.26, 1.2, 14]} />
            <meshStandardMaterial
              map={textures.snow.map}
              color="#DFECF8"
              roughness={0.65}
            />
          </mesh>
        </group>
      ))}

      {/* Illuminated Arched Castle Windows */}
      {[
        [-0.6, 1.2, 1.01, 0.24, 0.46],
        [0.0, 1.35, 1.01, 0.26, 0.55],
        [0.6, 1.2, 1.01, 0.24, 0.46],
        [0.0, 2.55, 0.85, 0.22, 0.42],
        [-1.38, 1.75, 1.22, 0.16, 0.34],
        [1.38, 1.9, 1.22, 0.16, 0.34],
      ].map(([wx, wy, wz, ww, wh], idx) => (
        <mesh key={idx} position={[wx, wy, wz]}>
          <planeGeometry args={[ww, wh]} />
          <meshBasicMaterial color="#FFD073" toneMapped={false} />
        </mesh>
      ))}

      <pointLight position={[0, 1.8, 2.6]} color="#FFBE55" intensity={3.2} distance={10} decay={2} />
      <VolumetricLightShaft
        position={[0, 3.2, 0.8]}
        topRadius={0.28}
        bottomRadius={2.4}
        height={6.5}
        color="#FFCA6B"
        opacity={0.12}
      />
    </group>
  );
}

function AlpineChalet({
  position,
  rotationY,
  scale,
}: {
  position: [number, number, number];
  rotationY: number;
  scale: number;
}) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Stone Plinth */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.5, 1.65]} />
        <meshStandardMaterial
          map={textures.stone.map}
          bumpMap={textures.stone.bumpMap}
          bumpScale={0.1}
          color="#5F6B7C"
          roughness={0.86}
        />
      </mesh>

      {/* Aged Timber Walls */}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.98, 0.95, 1.48]} />
        <meshStandardMaterial
          map={textures.bark.map}
          bumpMap={textures.bark.bumpMap}
          bumpScale={0.08}
          color="#5A3928"
          roughness={0.82}
        />
      </mesh>

      {/* Thick Snow-Blanketed Gabled Roof */}
      <mesh position={[0, 1.82, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.66, 1.15, 4]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.1}
          color="#EAF2FA"
          roughness={0.68}
        />
      </mesh>

      {/* Stone Chimney */}
      <mesh position={[0.56, 2.08, -0.25]} castShadow>
        <boxGeometry args={[0.28, 0.95, 0.28]} />
        <meshStandardMaterial
          map={textures.stone.map}
          bumpMap={textures.stone.bumpMap}
          color="#5A6473"
          roughness={0.9}
        />
      </mesh>

      {/* Warm Mullioned Glowing Windows & Timber Door */}
      <mesh position={[-0.46, 0.96, 0.75]}>
        <planeGeometry args={[0.38, 0.42]} />
        <meshBasicMaterial color="#FFC966" toneMapped={false} />
      </mesh>
      <mesh position={[0.46, 0.96, 0.75]}>
        <planeGeometry args={[0.38, 0.42]} />
        <meshBasicMaterial color="#FFBA47" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.66, 0.75]}>
        <planeGeometry args={[0.32, 0.56]} />
        <meshStandardMaterial color="#3A1E12" roughness={0.85} />
      </mesh>
    </group>
  );
}

function WroughtIronLamp({ position }: { position: [number, number, number] }) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);

  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 1.9, 10]} />
        <meshStandardMaterial
          color="#1D2430"
          metalness={0.75}
          roughnessMap={textures.gold.roughnessMap}
          roughness={0.45}
        />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <cylinderGeometry args={[0.14, 0.09, 0.24, 6]} />
        <meshStandardMaterial
          color="#FFE39E"
          emissive="#FFB94D"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 2.16, 0]}>
        <coneGeometry args={[0.18, 0.14, 6]} />
        <meshStandardMaterial color="#1A202B" metalness={0.8} roughness={0.35} />
      </mesh>
      <VolumetricLightShaft
        position={[0, 1.05, 0]}
        topRadius={0.1}
        bottomRadius={0.85}
        height={1.9}
        color="#FFCF78"
        opacity={0.14}
      />
    </group>
  );
}

const PINE_TIERS = [
  { y: 1.05, r: 1.08, h: 1.35, rot: 0.1 },
  { y: 1.65, r: 0.9, h: 1.25, rot: 0.65 },
  { y: 2.22, r: 0.72, h: 1.15, rot: 1.2 },
  { y: 2.75, r: 0.52, h: 1.0, rot: 1.85 },
  { y: 3.22, r: 0.34, h: 0.85, rot: 2.4 },
];

/**
 * Renders all 14 alpine pine trees via 2 InstancedMesh batches (trunks + AO frosted needles),
 * eliminating zebra-stripe sub-cones and rendering crisp forest silhouettes in 2 draw calls.
 */
function OrganicPineForest() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const foliageRef = useRef<THREE.InstancedMesh | null>(null);
  const pineTierGeo = useMemo(() => createAmbientOccludedBoughGeometry(1, 1, 10), []);

  const treeCount = PINE_LOCATIONS.length;
  const tierCount = treeCount * PINE_TIERS.length;

  useEffect(() => {
    return () => pineTierGeo.dispose();
  }, [pineTierGeo]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (trunkRef.current) {
      PINE_LOCATIONS.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y + 0.6 * s, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (foliageRef.current) {
      const lushTint = new THREE.Color('#BFE0D2');
      const frostTint = new THREE.Color('#E3F2EF');
      let idx = 0;

      PINE_LOCATIONS.forEach(([x, y, z, s]) => {
        PINE_TIERS.forEach((tier, tIdx) => {
          dummy.position.set(x, y + tier.y * s, z);
          dummy.rotation.set(0, tier.rot, 0);
          dummy.scale.set(tier.r * s, tier.h * s, tier.r * s);
          dummy.updateMatrix();
          foliageRef.current!.setMatrixAt(idx, dummy.matrix);
          foliageRef.current!.setColorAt(idx, tIdx >= 3 ? frostTint : lushTint);
          idx += 1;
        });
      });

      foliageRef.current.instanceMatrix.needsUpdate = true;
      if (foliageRef.current.instanceColor) foliageRef.current.instanceColor.needsUpdate = true;
    }
  }, []);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeCount]}>
        <cylinderGeometry args={[0.1, 0.18, 1.3, 8]} />
        <meshStandardMaterial
          map={textures.bark.map}
          bumpMap={textures.bark.bumpMap}
          color="#3A2519"
          roughness={0.92}
        />
      </instancedMesh>
      <instancedMesh ref={foliageRef} args={[pineTierGeo, undefined, tierCount]} castShadow>
        <meshStandardMaterial
          vertexColors
          map={textures.pine.map}
          bumpMap={textures.pine.bumpMap}
          bumpScale={0.12}
          roughness={0.82}
        />
      </instancedMesh>
    </group>
  );
}

const MAX_SNOW_COUNT = 260;

function RealisticSnowParticles({
  isMobile,
  reducedMotion,
  ambientGlow,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow: boolean;
}) {
  const freezeSnow = reducedMotion && !ambientGlow;
  const speedScale = !reducedMotion ? 1 : ambientGlow ? 0.42 : 0;
  const sprite = useMemo(() => createSoftSnowSprite(), []);
  const geoRef = useRef<THREE.BufferGeometry | null>(null);
  const activeCount = isMobile ? 120 : MAX_SNOW_COUNT;

  const { positions, speeds, phases, sizes } = useMemo(() => {
    const pos = new Float32Array(MAX_SNOW_COUNT * 3);
    const spd = new Float32Array(MAX_SNOW_COUNT);
    const ph = new Float32Array(MAX_SNOW_COUNT);
    const sz = new Float32Array(MAX_SNOW_COUNT);
    for (let i = 0; i < MAX_SNOW_COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = -2.5 + Math.random() * 14;
      pos[i * 3 + 2] = -13 + Math.random() * 19;
      const depthFactor = 0.55 + Math.random() * 0.9;
      spd[i] = 0.62 * depthFactor;
      ph[i] = Math.random() * Math.PI * 2;
      sz[i] = 0.14 + depthFactor * 0.16;
    }
    return { positions: pos, speeds: spd, phases: ph, sizes: sz };
  }, []);

  const snowUniforms = useMemo(
    () => ({
      uMap: { value: sprite },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.35) : 1 },
    }),
    [sprite]
  );

  useEffect(() => {
    if (geoRef.current) {
      geoRef.current.setDrawRange(0, activeCount);
    }
  }, [activeCount]);

  useEffect(() => {
    return () => sprite.dispose();
  }, [sprite]);

  useFrame((state, delta) => {
    if (!geoRef.current || freezeSnow) return;
    const dt = Math.min(delta, 0.05) * speedScale;
    const elapsed = state.clock.elapsedTime;
    const attr = geoRef.current.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < activeCount; i++) {
      const idx = i * 3;
      let x = arr[idx];
      let y = arr[idx + 1] - speeds[i] * dt;
      let z = arr[idx + 2];

      // Subtle atmospheric drift
      x += Math.sin(elapsed * 0.65 + phases[i]) * 0.22 * dt;

      // Gentle circular swirl for snow flakes passing near the magical Christmas tree
      const rSq = x * x + z * z;
      if (rSq > 0.2 && rSq < 13.5 && y > -2.3 && y < 4.8) {
        const swirl = (1 - rSq / 13.5) * 0.55 * dt;
        const nextX = x * Math.cos(swirl) - z * Math.sin(swirl);
        const nextZ = x * Math.sin(swirl) + z * Math.cos(swirl);
        x = nextX;
        z = nextZ;
      }

      if (y < -2.6) {
        y = 11.5;
        x = (Math.random() - 0.5) * 26;
        z = -13 + Math.random() * 19;
      }
      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
    }
    attr.needsUpdate = true;
  });

  return (
    <points>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute
          attach="attributes-position"
          count={MAX_SNOW_COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={MAX_SNOW_COUNT}
          array={sizes}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={snowUniforms}
        vertexShader={`
          attribute float aSize;
          varying float vAlpha;
          uniform float uPixelRatio;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            float dist = max(1.0, -mvPosition.z);
            vAlpha = clamp(1.1 - dist * 0.025, 0.32, 0.85);
            gl_PointSize = aSize * uPixelRatio * (185.0 / dist);
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          varying float vAlpha;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            if (tex.a < 0.02) discard;
            gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
          }
        `}
      />
    </points>
  );
}

const MAX_WIND_STREAK_COUNT = 54;

/**
 * Diagonal wind-swept snow & champagne-gold powder streams drifting across the
 * starry night sky behind the Christmas Tree, adapting CodeTap's diagonal
 * looping snow bursts into the luxury 3D Hero backdrop.
 */
function DiagonalWindSnow({
  isMobile,
  reducedMotion,
  ambientGlow,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow: boolean;
}) {
  const freezeWind = reducedMotion && !ambientGlow;
  const speedScale = !reducedMotion ? 1 : ambientGlow ? 0.45 : 0;
  const sprite = useMemo(() => createSoftSnowSprite(), []);
  const geoRef = useRef<THREE.BufferGeometry | null>(null);
  const activeCount = isMobile ? 28 : MAX_WIND_STREAK_COUNT;

  const { positions, seeds, colors, sizes } = useMemo(() => {
    const pos = new Float32Array(MAX_WIND_STREAK_COUNT * 3);
    const sd = new Float32Array(MAX_WIND_STREAK_COUNT * 2); // [phaseOffset, speed]
    const col = new Float32Array(MAX_WIND_STREAK_COUNT * 3);
    const sz = new Float32Array(MAX_WIND_STREAK_COUNT);
    const snowCol = new THREE.Color('#FFFDF7');
    const goldCol = new THREE.Color('#F6E29D');

    for (let i = 0; i < MAX_WIND_STREAK_COUNT; i++) {
      pos[i * 3] = -9.5 + Math.random() * 19;
      pos[i * 3 + 1] = -1.6 + Math.random() * 6.8;
      pos[i * 3 + 2] = -8.8 + Math.random() * 5.2; // Behind the Christmas tree
      sd[i * 2] = Math.random();
      sd[i * 2 + 1] = 0.28 + Math.random() * 0.22;
      sz[i] = 0.14 + Math.random() * 0.18;

      const c = i % 4 === 0 ? goldCol : snowCol;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, seeds: sd, colors: col, sizes: sz };
  }, []);

  const windUniforms = useMemo(
    () => ({
      uMap: { value: sprite },
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.35) : 1,
      },
    }),
    [sprite]
  );

  useEffect(() => {
    if (geoRef.current) {
      geoRef.current.setDrawRange(0, activeCount);
    }
  }, [activeCount]);

  useEffect(() => {
    return () => sprite.dispose();
  }, [sprite]);

  useFrame((_, delta) => {
    if (freezeWind) return;
    windUniforms.uTime.value += Math.min(delta, 0.05) * speedScale;
  });

  return (
    <points>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute
          attach="attributes-position"
          count={MAX_WIND_STREAK_COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSeed"
          count={MAX_WIND_STREAK_COUNT}
          array={seeds}
          itemSize={2}
        />
        <bufferAttribute
          attach="attributes-color"
          count={MAX_WIND_STREAK_COUNT}
          array={colors}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={MAX_WIND_STREAK_COUNT}
          array={sizes}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexColors
        uniforms={windUniforms}
        vertexShader={`
          attribute vec2 aSeed;
          attribute float aSize;
          uniform float uTime;
          uniform float uPixelRatio;
          varying float vAlpha;
          varying vec3 vColor;
          void main() {
            vColor = color;
            float life = fract(aSeed.x + uTime * aSeed.y);
            vec3 p = position;
            p.x += (life - 0.5) * 4.4;
            p.y += (life - 0.5) * 1.9 + sin(life * 6.28318) * 0.14;
            vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            float dist = max(1.0, -mvPosition.z);
            vAlpha = sin(life * 3.14159265) * 0.85;
            gl_PointSize = aSize * uPixelRatio * (190.0 / dist) * (0.7 + sin(life * 3.14159) * 0.5);
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          varying float vAlpha;
          varying vec3 vColor;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            if (tex.a < 0.02) discard;
            gl_FragColor = vec4(tex.rgb * vColor, tex.a * vAlpha);
          }
        `}
      />
    </points>
  );
}

function CinematicCameraRig({
  reducedMotion,
  isMobile,
}: {
  reducedMotion: boolean;
  isMobile: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const craneProgress = useRef(reducedMotion ? 1 : 0);
  const frameReadyRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      craneProgress.current = 1;
      pointerTarget.current.x = 0;
      pointerTarget.current.y = 0;
      camera.position.set(isMobile ? 0 : -2.05, isMobile ? 0.72 : 0.85, isMobile ? 17.5 : 12.2);
      camera.lookAt(isMobile ? 0 : -2.35, isMobile ? -0.25 : 0.52, -0.5);
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? 46 : 42;
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, invalidate, isMobile, reducedMotion]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotion) return;
      pointerTarget.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [reducedMotion]);

  useFrame((state, delta) => {
    const dt = frameReadyRef.current ? Math.min(delta, 0.033) : 0;
    frameReadyRef.current = true;
    if (craneProgress.current < 1) {
      craneProgress.current = Math.min(1, craneProgress.current + dt * 0.42);
    }

    const ease = 1 - Math.pow(1 - craneProgress.current, 3);
    const restX = isMobile ? 0 : -2.05;
    const lookX = isMobile ? 0 : -2.35;
    const lookY = isMobile ? -0.25 : 0.52;
    const restZ = isMobile ? 17.5 : 12.2;
    const startZ = restZ + 3.4;
    const restY = isMobile ? 0.72 : 0.85;
    const startY = 2.35;

    const driftX = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.25) * 0.26;
    const driftY = reducedMotion ? 0 : Math.cos(state.clock.elapsedTime * 0.2) * 0.08;

    const targetX = restX + (reducedMotion ? 0 : pointerTarget.current.x * 0.95) + driftX;
    const targetY =
      THREE.MathUtils.lerp(startY, restY, ease) +
      (reducedMotion ? 0 : -pointerTarget.current.y * 0.32) +
      driftY;
    const targetZ = THREE.MathUtils.lerp(startZ, restZ, ease);

    const smooth = reducedMotion ? 1 : Math.min(1, dt * 3.0);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, smooth);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, smooth);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, smooth);
    camera.lookAt(lookX, lookY, -0.5);
  });

  return null;
}

function StaticShadowBaker() {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl]);

  return null;
}

function FirstFrameReveal({ onReady }: { onReady?: () => void }) {
  const gl = useThree((s) => s.gl);
  const revealedRef = useRef(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!revealedRef.current) {
        revealedRef.current = true;
        gl.domElement.style.opacity = '1';
        onReadyRef.current?.();
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [gl]);

  useFrame(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    window.requestAnimationFrame(() => {
      gl.domElement.style.opacity = '1';
      onReadyRef.current?.();
    });
  });

  return null;
}

/**
 * Unreal-inspired cinematic 3D Christmas winter valley featuring displaced snowy mountains,
 * illuminated stone castle, alpine Christmas village, instanced pine forest, monumental tree,
 * volumetric light shafts, physical materials, and lightweight golden halation bloom.
 */
const HeroStaticBackdropWorld = memo(function HeroStaticBackdropWorld({
  isMobile,
  reducedMotion,
  ambientGlow,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow: boolean;
}) {
  return (
    <>
      <NightSkyWonderland isMobile={isMobile} reducedMotion={reducedMotion} />
      <CinematicEnvironment intensity={1.1} />

      {/* Cool Midnight Moonlight Key vs Warm Practical Fill */}
      <ambientLight intensity={0.28} color="#7DA3D6" />
      <directionalLight
        position={[-10, 14, 10]}
        intensity={1.35}
        color="#CFE2FF"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <pointLight position={[0, 1.2, 4.5]} intensity={1.9} color="#FFCF78" distance={16} decay={2} />
      <pointLight position={[-5.2, -0.4, -4.2]} intensity={2.4} color="#FFB84D" distance={14} decay={2} />

      <AlpineTerrainAndPlaza />
      <HeroLeftVillageDetails />
      <IlluminatedCastle />

      {VILLAGE_CHALETS.map((chalet, idx) => (
        <AlpineChalet
          key={idx}
          position={chalet.pos}
          rotationY={chalet.rot}
          scale={chalet.scale}
        />
      ))}

      {STREET_LAMPS.map((pos, idx) => (
        <WroughtIronLamp key={idx} position={pos} />
      ))}

      <OrganicPineForest />

      <MagicalChristmasTree
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />
      <SkiingSnowman3D
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />
      <RealisticSnowParticles
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />
      <DiagonalWindSnow
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />
      <ShootingStarsBackdrop reducedMotion={reducedMotion} />
      <SantaSleigh3D
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />

      <CinematicCameraRig reducedMotion={reducedMotion} isMobile={isMobile} />
      <StaticShadowBaker />
      <CinematicPostProcessing reducedMotion={reducedMotion && !ambientGlow} />
    </>
  );
});

export const HeroScene3D = memo(function HeroScene3D({
  inView,
  reducedMotion,
  ambientGlow = !reducedMotion,
  openedGiftIds = [],
  selectedGiftId = null,
  onToggleGift = () => {},
  onContextLost,
  onSceneReady,
}: HeroScene3DProps) {
  const isMobile = useIsMobile();
  const bindContextLost = useContextLostHandler(onContextLost);
  const renderContinuously = inView && (!reducedMotion || ambientGlow);

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={isMobile ? [1, 1.15] : [1, 1.25]}
      resize={{ scroll: false }}
      camera={{
        position: [isMobile ? 0 : -2.05, reducedMotion ? 0.85 : 2.35, isMobile ? 17.5 : 15.6],
        fov: isMobile ? 46 : 42,
        near: 0.1,
        far: 120,
      }}
      frameloop={renderContinuously ? 'always' : 'demand'}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={({ gl }) => {
        gl.domElement.style.opacity = '0';
        gl.domElement.style.transition = 'opacity 220ms ease-out';
        bindContextLost(gl.domElement);
      }}
      className="h-full w-full"
    >
      <FrameloopSynchronizer active={renderContinuously} />
      <FirstFrameReveal onReady={onSceneReady} />
      <color attach="background" args={['#040A18']} />
      <fogExp2 attach="fog" args={['#071526', 0.032]} />

      <HeroStaticBackdropWorld
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        ambientGlow={ambientGlow}
      />

      <HeroBaseGifts
        openedIds={openedGiftIds}
        selectedGiftId={selectedGiftId}
        reducedMotion={reducedMotion}
        onToggleGift={onToggleGift}
      />
    </Canvas>
  );
});
