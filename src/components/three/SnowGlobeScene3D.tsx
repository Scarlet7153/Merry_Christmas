import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MeshTransmissionMaterial, OrbitControls, useFBO } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SNOW_GLOBES } from '../../data/christmasContent';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { SnowGlobeData } from '../../types/christmas';
import {
  CinematicEnvironment,
  CinematicPostProcessing,
  FrameloopSynchronizer,
} from './CinematicEnvironment';
import { getChristmasPBRTextures } from './pbrTextures';

interface SnowGlobeScene3DProps {
  selectedGlobeId: string;
  shakeCount: number;
  onSelectGlobe: (id: string) => void;
  inView: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

function createGlobeSnowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,253,247,1)');
    g.addColorStop(0.55, 'rgba(235,245,255,0.7)');
    g.addColorStop(1, 'rgba(235,245,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createPedestalGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -1.62),
    new THREE.Vector2(1.06, -1.62),
    new THREE.Vector2(1.06, -1.52),
    new THREE.Vector2(0.98, -1.46),
    new THREE.Vector2(0.92, -1.35),
    new THREE.Vector2(0.76, -1.24),
    new THREE.Vector2(0.72, -1.08),
    new THREE.Vector2(0.84, -0.96),
    new THREE.Vector2(0.92, -0.88),
    new THREE.Vector2(0.88, -0.82),
    new THREE.Vector2(0.0, -0.82),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/**
 * Renders the crystal interior once per frame into a shared low-cost FBO for all 3 spheres,
 * cutting per-frame FBO render passes from 3 down to 1 while preserving IOR 1.52 refraction.
 */
function SharedCrystalCapture({
  sharedFbo,
  glassRefs,
}: {
  sharedFbo: THREE.WebGLRenderTarget;
  glassRefs: React.MutableRefObject<Array<THREE.Mesh | null>>;
}) {
  useFrame((state) => {
    const meshes = glassRefs.current;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      if (m) m.visible = false;
    }

    const oldTone = state.gl.toneMapping;
    const oldAutoClear = state.gl.autoClear;
    state.gl.toneMapping = THREE.NoToneMapping;
    state.gl.autoClear = true;
    state.gl.setRenderTarget(sharedFbo);
    state.gl.clear();
    state.gl.render(state.scene, state.camera);
    state.gl.setRenderTarget(null);
    state.gl.toneMapping = oldTone;
    state.gl.autoClear = oldAutoClear;

    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      if (m) m.visible = true;
    }
  });

  return null;
}

function MiniPine({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.025, 0.038, 0.16, 8]} />
        <meshStandardMaterial map={textures.bark.map} color="#3B2316" roughness={0.9} />
      </mesh>
      {[
        { y: 0.19, r: 0.2, h: 0.24 },
        { y: 0.31, r: 0.15, h: 0.2 },
        { y: 0.42, r: 0.1, h: 0.16 },
      ].map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh>
            <coneGeometry args={[tier.r, tier.h, 10]} />
            <meshStandardMaterial
              map={textures.pine.map}
              bumpMap={textures.pine.bumpMap}
              bumpScale={0.05}
              color="#074232"
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, tier.h * 0.14, 0]}>
            <coneGeometry args={[tier.r * 0.8, tier.h * 0.45, 10]} />
            <meshStandardMaterial
              color="#EBF3FB"
              roughness={0.65}
              transparent
              opacity={0.68}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MiniatureVillageScene() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  return (
    <group position={[0, -0.58, 0]}>
      <mesh position={[0.04, 0.1, -0.06]} castShadow>
        <boxGeometry args={[0.56, 0.18, 0.46]} />
        <meshStandardMaterial map={textures.stone.map} bumpMap={textures.stone.bumpMap} color="#637083" roughness={0.86} />
      </mesh>
      <mesh position={[0.04, 0.3, -0.06]} castShadow>
        <boxGeometry args={[0.5, 0.26, 0.4]} />
        <meshStandardMaterial map={textures.bark.map} bumpMap={textures.bark.bumpMap} color="#5C3A26" roughness={0.82} />
      </mesh>
      <mesh position={[0.04, 0.54, -0.06]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.44, 0.32, 4]} />
        <meshStandardMaterial map={textures.snow.map} color="#EDF4FC" roughness={0.65} />
      </mesh>
      <mesh position={[0.2, 0.58, -0.14]}>
        <boxGeometry args={[0.08, 0.24, 0.08]} />
        <meshStandardMaterial map={textures.stone.map} color="#586375" roughness={0.88} />
      </mesh>
      <mesh position={[-0.08, 0.31, 0.145]}>
        <planeGeometry args={[0.11, 0.12]} />
        <meshBasicMaterial color="#FFD06E" toneMapped={false} />
      </mesh>
      <mesh position={[0.16, 0.31, 0.145]}>
        <planeGeometry args={[0.11, 0.12]} />
        <meshBasicMaterial color="#FFBC4A" toneMapped={false} />
      </mesh>
      <mesh position={[-0.36, 0.18, 0.26]}>
        <cylinderGeometry args={[0.012, 0.016, 0.36, 8]} />
        <meshStandardMaterial color="#1E2530" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position={[-0.36, 0.38, 0.26]}>
        <sphereGeometry args={[0.042, 10, 10]} />
        <meshBasicMaterial color="#FFD67A" toneMapped={false} />
      </mesh>
      <pointLight position={[-0.1, 0.42, 0.32]} color="#FFBE52" intensity={1.7} distance={2.5} decay={2} />

      <MiniPine position={[-0.48, 0.02, -0.22]} scale={1.1} />
      <MiniPine position={[0.52, 0.02, -0.15]} scale={0.95} />
      <MiniPine position={[0.42, 0.02, 0.32]} scale={0.78} />
      <MiniPine position={[-0.56, 0.04, 0.14]} scale={0.72} />
    </group>
  );
}

function MiniatureCastleScene() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  return (
    <group position={[0, -0.58, 0]}>
      <mesh position={[0, 0.08, -0.16]}>
        <cylinderGeometry args={[0.44, 0.56, 0.18, 12]} />
        <meshStandardMaterial map={textures.stone.map} color="#505D70" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.36, -0.16]}>
        <boxGeometry args={[0.38, 0.42, 0.32]} />
        <meshStandardMaterial map={textures.stone.map} bumpMap={textures.stone.bumpMap} color="#7A89A0" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.68, -0.16]}>
        <cylinderGeometry args={[0.12, 0.14, 0.32, 12]} />
        <meshStandardMaterial map={textures.stone.map} color="#8696AE" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.96, -0.16]}>
        <coneGeometry args={[0.16, 0.28, 12]} />
        <meshStandardMaterial color="#E5EFF9" roughness={0.6} />
      </mesh>
      {[-0.24, 0.24].map((tx, i) => (
        <group key={i} position={[tx, 0.4, -0.1]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.09, 0.44, 10]} />
            <meshStandardMaterial map={textures.stone.map} color="#7988A0" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <coneGeometry args={[0.11, 0.22, 10]} />
            <meshStandardMaterial color="#E7F1FB" roughness={0.62} />
          </mesh>
        </group>
      ))}
      {[
        [-0.08, 0.42, 0.01, 0.055, 0.1],
        [0.08, 0.42, 0.01, 0.055, 0.1],
        [0, 0.7, -0.02, 0.05, 0.09],
      ].map(([x, y, z, w, h], i) => (
        <mesh key={i} position={[x, y, z]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#FFD06E" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.015, 0.34]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 24]} />
        <meshPhysicalMaterial
          color="#96BBE0"
          roughness={0.06}
          metalness={0.35}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      <mesh position={[0, 0.06, 0.34]}>
        <boxGeometry args={[0.5, 0.06, 0.11]} />
        <meshStandardMaterial map={textures.stone.map} color="#6E7C90" roughness={0.82} />
      </mesh>

      <pointLight position={[0, 0.56, 0.24]} color="#FFC45E" intensity={1.85} distance={2.8} decay={2} />
      <MiniPine position={[-0.5, 0.02, 0.12]} scale={0.95} />
      <MiniPine position={[0.5, 0.02, 0.14]} scale={0.9} />
    </group>
  );
}

function MiniatureCathedralScene() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  return (
    <group position={[0, -0.58, 0]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.68, 28]} />
        <meshStandardMaterial map={textures.cobble.map} bumpMap={textures.cobble.bumpMap} roughness={0.72} />
      </mesh>

      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.2, 10]} />
        <meshStandardMaterial map={textures.bark.map} color="#3A2215" roughness={0.9} />
      </mesh>
      {[
        { y: 0.26, r: 0.36, h: 0.32 },
        { y: 0.44, r: 0.29, h: 0.29 },
        { y: 0.6, r: 0.22, h: 0.26 },
        { y: 0.74, r: 0.15, h: 0.22 },
        { y: 0.87, r: 0.09, h: 0.17 },
      ].map((t, i) => (
        <mesh key={i} position={[0, t.y, 0]}>
          <coneGeometry args={[t.r, t.h, 12]} />
          <meshStandardMaterial
            map={textures.pine.map}
            bumpMap={textures.pine.bumpMap}
            color="#074B38"
            roughness={0.78}
          />
        </mesh>
      ))}
      <mesh position={[0, 1.0, 0]}>
        <octahedronGeometry args={[0.065, 0]} />
        <meshBasicMaterial color="#FFE599" toneMapped={false} />
      </mesh>

      {[
        [-0.24, 0.08, 0.2, '#8B0000'],
        [0.24, 0.07, 0.18, '#D4AF37'],
        [-0.12, 0.07, -0.26, '#064E3B'],
      ].map(([gx, gy, gz, col], i) => (
        <mesh key={i} position={[gx as number, gy as number, gz as number]}>
          <boxGeometry args={[0.12, 0.11, 0.12]} />
          <meshStandardMaterial color={col as string} roughness={0.45} metalness={0.25} />
        </mesh>
      ))}

      {[-0.46, 0.46].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0.22]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.012, 0.018, 0.36, 8]} />
            <meshStandardMaterial color="#1C232D" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshBasicMaterial color="#FFD67A" toneMapped={false} />
          </mesh>
        </group>
      ))}

      <pointLight position={[0, 0.62, 0.25]} color="#FFD27A" intensity={2.0} distance={2.8} decay={2} />
    </group>
  );
}

function GlobeInternalSnow({
  shakeEnergyRef,
  reducedMotion,
}: {
  shakeEnergyRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const sprite = useMemo(() => createGlobeSnowSprite(), []);
  const pointsRef = useRef<THREE.Points | null>(null);
  const count = 72;

  const { positions, angles, radii, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const ang = new Float32Array(count);
    const rad = new Float32Array(count);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 0.15 + Math.random() * 0.78;
      const a = Math.random() * Math.PI * 2;
      const y = -0.45 + Math.random() * 1.3;
      ang[i] = a;
      rad[i] = r;
      spd[i] = 0.18 + Math.random() * 0.28;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    return { positions: pos, angles: ang, radii: rad, speeds: spd };
  }, []);

  useEffect(() => {
    return () => sprite.dispose();
  }, [sprite]);

  useFrame((_, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const energy = shakeEnergyRef.current;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) - speeds[i] * (1 + energy * 0.4) * dt;
      if (energy > 0.02) {
        angles[i] += (1.8 + energy * 4.5) * dt;
        y += Math.sin(angles[i] * 2) * energy * 0.55 * dt;
      } else {
        angles[i] += 0.35 * dt;
      }

      if (y < -0.52) y = 0.78;
      if (y > 0.85) y = -0.45;

      const maxXZ = Math.sqrt(Math.max(0.04, 0.94 * 0.94 - y * y));
      const r = Math.min(radii[i], maxXZ);
      attr.setXYZ(i, Math.cos(angles[i]) * r, y, Math.sin(angles[i]) * r);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.055}
        transparent
        opacity={0.86}
        depthWrite={false}
        alphaTest={0.01}
      />
    </points>
  );
}

function CrystalSnowGlobe({
  globe,
  globeIndex,
  sharedBuffer,
  glassRefs,
  isSelected,
  shakeCount,
  reducedMotion,
  onSelect,
}: {
  globe: SnowGlobeData;
  globeIndex: number;
  sharedBuffer: THREE.Texture;
  glassRefs: React.MutableRefObject<Array<THREE.Mesh | null>>;
  isSelected: boolean;
  shakeCount: number;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
}) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const pedestalGeo = useMemo(() => createPedestalGeometry(), []);
  const groupRef = useRef<THREE.Group | null>(null);
  const shakeEnergyRef = useRef(0);
  const lastShakeCount = useRef(shakeCount);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    return () => pedestalGeo.dispose();
  }, [pedestalGeo]);

  useEffect(() => {
    if (shakeCount !== lastShakeCount.current) {
      lastShakeCount.current = shakeCount;
      if (isSelected) {
        shakeEnergyRef.current = 1.0;
      }
    }
    invalidate();
  }, [shakeCount, isSelected, invalidate]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);

    if (shakeEnergyRef.current > 0) {
      shakeEnergyRef.current = Math.max(0, shakeEnergyRef.current - dt * 0.22);
    }

    const scaleTarget = isSelected ? 1.08 : 0.96;
    const lerpSpeed = reducedMotion ? 1 : Math.min(1, dt * 6);
    const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, scaleTarget, lerpSpeed);
    groupRef.current.scale.setScalar(nextScale);

    if (!reducedMotion && shakeEnergyRef.current > 0.65 && isSelected) {
      const wobble = (shakeEnergyRef.current - 0.65) * 0.22;
      groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 36) * wobble;
    } else {
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        0,
        lerpSpeed
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={globe.position}
      onClick={(e) => {
        e.stopPropagation();
        shakeEnergyRef.current = 0.85;
        onSelect(globe.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Soft Ambient Contact Grounding on Display Table (no expensive dynamic shadow maps) */}
      <mesh position={[0, -1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.38, 24]} />
        <meshBasicMaterial color="#020710" transparent opacity={0.48} depthWrite={false} />
      </mesh>

      {/* Turned Luxury Mahogany/Obsidian Pedestal */}
      <mesh geometry={pedestalGeo}>
        <meshPhysicalMaterial
          color="#1D120E"
          roughness={0.26}
          metalness={0.15}
          clearcoat={0.8}
          clearcoatRoughness={0.16}
        />
      </mesh>

      {/* Brushed Champagne Gold Collar Bezel & Foot Ring */}
      <mesh position={[0, -0.84, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.048, 12, 28]} />
        <meshStandardMaterial
          color="#D4AF37"
          roughnessMap={textures.gold.roughnessMap}
          bumpMap={textures.gold.bumpMap}
          metalness={0.94}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, -1.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.01, 0.032, 10, 28]} />
        <meshStandardMaterial
          color="#D4AF37"
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.94}
          roughness={0.2}
        />
      </mesh>

      {/* Front Brass Nameplate Accent */}
      <mesh position={[0, -1.16, 0.75]}>
        <boxGeometry args={[0.64, 0.2, 0.04]} />
        <meshStandardMaterial
          color="#DFBE5E"
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.92}
          roughness={0.22}
        />
      </mesh>

      {/* Snow Cushion Floor Inside Sphere */}
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.88, 0.8, 0.26, 24]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.05}
          color="#E7F1FA"
          roughness={0.72}
        />
      </mesh>

      {/* Miniature World Inside Glass */}
      {globe.sceneType === 'village' && <MiniatureVillageScene />}
      {globe.sceneType === 'castle' && <MiniatureCastleScene />}
      {globe.sceneType === 'cathedral' && <MiniatureCathedralScene />}

      <GlobeInternalSnow shakeEnergyRef={shakeEnergyRef} reducedMotion={reducedMotion} />

      {/* Realistic Transparent Crystal Glass Sphere sharing 1 FBO pass across all 3 globes */}
      <mesh
        ref={(el) => {
          glassRefs.current[globeIndex] = el;
        }}
        position={[0, 0.08, 0]}
      >
        <sphereGeometry args={[1.14, 34, 26]} />
        <MeshTransmissionMaterial
          buffer={sharedBuffer}
          resolution={4}
          transmission={1}
          ior={1.52}
          thickness={0.75}
          roughness={0.03}
          chromaticAberration={0.022}
          anisotropy={0}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.95}
          attenuationColor="#DCEFFF"
          attenuationDistance={3.6}
          samples={2}
        />
      </mesh>
    </group>
  );
}

function GlobeCameraController({
  selectedGlobeId,
  isMobile,
  reducedMotion,
}: {
  selectedGlobeId: string;
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const selected = SNOW_GLOBES.find((g) => g.id === selectedGlobeId) ?? SNOW_GLOBES[1];
  const isTransitioningRef = useRef(true);

  const desiredLook = useMemo(
    () =>
      isMobile
        ? new THREE.Vector3(selected.position[0], -0.32, selected.position[2])
        : new THREE.Vector3(selected.position[0] * 0.45, -0.22, 0),
    [isMobile, selected]
  );

  const desiredCam = useMemo(
    () =>
      isMobile
        ? new THREE.Vector3(selected.position[0], 0.72, 4.95)
        : new THREE.Vector3(selected.position[0] * 0.35, 0.68, 6.95),
    [isMobile, selected]
  );

  // Restore vertical touch scrolling on mobile while permitting horizontal drag rotation
  useEffect(() => {
    gl.domElement.style.touchAction = 'pan-y';
  }, [gl]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? 42 : 38;
      camera.updateProjectionMatrix();
    }
    if (reducedMotion) {
      camera.position.copy(desiredCam);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredLook);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
      invalidate();
    } else {
      isTransitioningRef.current = true;
    }
  }, [camera, desiredCam, desiredLook, invalidate, isMobile, reducedMotion]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const lerpSpeed = Math.min(1, dt * 4.2);

    camera.position.lerp(desiredCam, lerpSpeed);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredLook, lerpSpeed);
      controlsRef.current.update();
    }

    if (camera.position.distanceToSquared(desiredCam) < 0.0008) {
      camera.position.copy(desiredCam);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredLook);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={false}
      enablePan={false}
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      minPolarAngle={Math.PI * 0.34}
      maxPolarAngle={Math.PI * 0.54}
      minAzimuthAngle={-Math.PI * 0.25}
      maxAzimuthAngle={Math.PI * 0.25}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

function SnowGlobesInnerStage({
  selectedGlobeId,
  shakeCount,
  isMobile,
  reducedMotion,
  onSelectGlobe,
}: {
  selectedGlobeId: string;
  shakeCount: number;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectGlobe: (id: string) => void;
}) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const glassRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);
  const sharedFbo = useFBO(isMobile ? 256 : 384, isMobile ? 256 : 384);

  return (
    <>
      <color attach="background" args={['#061121']} />
      <CinematicEnvironment intensity={1.35} />
      <ambientLight intensity={0.35} color="#9BB6DF" />
      <directionalLight position={[-6, 9, 7]} intensity={1.35} color="#DCEBFF" />
      <pointLight position={[5, 3, 5]} intensity={1.6} color="#FFD893" distance={14} />

      {/* Frosted Snow & Dark Stone Display Table */}
      <mesh position={[0, -1.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 9]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.05}
          color="#1D2A3F"
          roughness={0.55}
          metalness={0.18}
        />
      </mesh>

      <SharedCrystalCapture sharedFbo={sharedFbo} glassRefs={glassRefs} />

      {SNOW_GLOBES.map((globe, index) => (
        <CrystalSnowGlobe
          key={globe.id}
          globe={globe}
          globeIndex={index}
          sharedBuffer={sharedFbo.texture}
          glassRefs={glassRefs}
          isSelected={globe.id === selectedGlobeId}
          shakeCount={shakeCount}
          reducedMotion={reducedMotion}
          onSelect={onSelectGlobe}
        />
      ))}

      <GlobeCameraController
        selectedGlobeId={selectedGlobeId}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <CinematicPostProcessing reducedMotion={reducedMotion} />
    </>
  );
}

/**
 * Real-time 3D Snow Globes showcase featuring transparent physical glass spheres
 * (`MeshTransmissionMaterial` IOR 1.52 via shared single-pass buffer) with miniature worlds inside.
 */
export function SnowGlobeScene3D({
  selectedGlobeId,
  shakeCount,
  onSelectGlobe,
  inView,
  reducedMotion,
  onContextLost,
}: SnowGlobeScene3DProps) {
  const isMobile = useIsMobile();
  const bindContextLost = useContextLostHandler(onContextLost);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <Canvas
      dpr={isMobile ? [1, 1.2] : [1, 1.35]}
      resize={{ scroll: false }}
      camera={{ position: [0, 0.68, isMobile ? 4.95 : 6.95], fov: isMobile ? 42 : 38 }}
      frameloop={inView && !reducedMotion ? 'always' : 'demand'}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={({ gl }) => bindContextLost(gl.domElement)}
      className="h-full w-full"
    >
      <FrameloopSynchronizer active={inView && !reducedMotion} />
      <SnowGlobesInnerStage
        selectedGlobeId={selectedGlobeId}
        shakeCount={shakeCount}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        onSelectGlobe={onSelectGlobe}
      />
    </Canvas>
  );
}
