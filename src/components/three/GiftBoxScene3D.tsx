import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MYSTERY_GIFTS } from '../../data/christmasContent';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { MysteryGiftData } from '../../types/christmas';
import {
  CinematicEnvironment,
  FrameloopSynchronizer,
  VolumetricLightShaft,
} from './CinematicEnvironment';
import { createGiftAnimState, stepGiftAnimation } from './giftAnimation';
import { getChristmasPBRTextures } from './pbrTextures';

interface CachedGiftGeometries {
  body: RoundedBoxGeometry;
  liner: RoundedBoxGeometry;
  ribbonV1: RoundedBoxGeometry;
  ribbonV2: RoundedBoxGeometry;
  lid: RoundedBoxGeometry;
  lidRibbon1: RoundedBoxGeometry;
  lidRibbon2: RoundedBoxGeometry;
}

let cachedGiftGeometries: CachedGiftGeometries | null = null;

function getGiftGeometries(): CachedGiftGeometries {
  if (!cachedGiftGeometries) {
    cachedGiftGeometries = {
      body: new RoundedBoxGeometry(1, 0.86, 1, 3, 0.032),
      liner: new RoundedBoxGeometry(0.88, 0.1, 0.88, 2, 0.015),
      ribbonV1: new RoundedBoxGeometry(1.028, 0.872, 0.148, 2, 0.012),
      ribbonV2: new RoundedBoxGeometry(0.148, 0.872, 1.028, 2, 0.012),
      lid: new RoundedBoxGeometry(1.08, 0.18, 1.08, 3, 0.03),
      lidRibbon1: new RoundedBoxGeometry(1.104, 0.194, 0.158, 2, 0.012),
      lidRibbon2: new RoundedBoxGeometry(0.158, 0.194, 1.104, 2, 0.012),
    };
  }
  return cachedGiftGeometries;
}

interface GiftBoxScene3DProps {
  openedIds: string[];
  activeId: string | null;
  hoveredId?: string | null;
  onSelectGift: (id: string) => void;
  onHoverGift?: (id: string | null, exitedId?: string) => void;
  inView: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

interface SingleGiftProps {
  gift: MysteryGiftData;
  position: [number, number, number];
  isOpen: boolean;
  isActive: boolean;
  isExternalHover: boolean;
  index: number;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onHoverChange?: (id: string | null, exitedId?: string) => void;
}

function createSparkSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,253,247,1)');
    g.addColorStop(0.45, 'rgba(246,226,157,0.8)');
    g.addColorStop(1, 'rgba(246,226,157,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function BurstParticles({
  active,
  accentHex,
  reducedMotion,
}: {
  active: boolean;
  accentHex: string;
  reducedMotion: boolean;
}) {
  const sprite = useMemo(() => createSparkSprite(), []);
  const pointsRef = useRef<THREE.Points | null>(null);
  const startWallMsRef = useRef<number | null>(null);
  const wasActive = useRef(false);
  const prewarmedRef = useRef(false);

  const count = 76;
  const { velocities, positions, colors } = useMemo(() => {
    const vel: THREE.Vector3[] = [];
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const gold = new THREE.Color('#F6E29D');
    const snow = new THREE.Color('#FFFDF7');
    const accent = new THREE.Color(accentHex);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.22;
      const speed = 1.05 + ((i * 17) % 12) * 0.16;
      vel.push(
        new THREE.Vector3(
          Math.cos(angle) * speed * 0.78,
          1.85 + ((i * 11) % 12) * 0.22,
          Math.sin(angle) * speed * 0.78
        )
      );
      const chosen = i % 3 === 0 ? gold : i % 3 === 1 ? snow : accent;
      col[i * 3] = chosen.r;
      col[i * 3 + 1] = chosen.g;
      col[i * 3 + 2] = chosen.b;
    }

    return { velocities: vel, positions: pos, colors: col };
  }, [accentHex]);

  useEffect(() => {
    return () => sprite.dispose();
  }, [sprite]);

  useFrame(() => {
    if (!pointsRef.current) return;

    if (active && !wasActive.current) {
      startWallMsRef.current = performance.now();
    } else if (!active) {
      startWallMsRef.current = null;
    }
    wasActive.current = active;

    if (!active || reducedMotion || startWallMsRef.current === null) {
      if (!prewarmedRef.current) {
        prewarmedRef.current = true;
        pointsRef.current.visible = true;
        (pointsRef.current.material as THREE.PointsMaterial).opacity = 0;
        return;
      }
      pointsRef.current.visible = false;
      return;
    }

    const t = (performance.now() - startWallMsRef.current) / 1000;
    if (t < 0.14 || t > 2.8) {
      pointsRef.current.visible = false;
      return;
    }

    pointsRef.current.visible = true;
    const localT = t - 0.14;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      const v = velocities[i];
      attr.setXYZ(
        i,
        v.x * localT,
        0.38 + v.y * localT - 1.32 * localT * localT,
        v.z * localT
      );
    }
    attr.needsUpdate = true;

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - localT / 2.4);
  });

  return (
    <points ref={pointsRef} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.22}
        vertexColors
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        alphaTest={0.01}
      />
    </points>
  );
}

const PLINTH_Y = -0.535;

function createPlinthGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
    g.addColorStop(0, 'rgba(96, 165, 250, 0.36)');
    g.addColorStop(0.58, 'rgba(212, 175, 55, 0.2)');
    g.addColorStop(0.84, 'rgba(59, 130, 246, 0.07)');
    g.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const EnchantedGiftPlinth = memo(function EnchantedGiftPlinth({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const glowTex = useMemo(() => createPlinthGlowTexture(), []);
  const bulbsRef = useRef<(THREE.Mesh | null)[]>([]);
  const scaleX = isMobile ? 1.15 : 1.88;
  const scaleZ = isMobile ? 1.15 : 0.84;
  const radius = 2.12;

  useEffect(() => {
    return () => glowTex.dispose();
  }, [glowTex]);

  const fairyBulbs = useMemo(() => {
    const bulbCount = isMobile ? 18 : 26;
    return Array.from({ length: bulbCount }, (_, i) => {
      const angle = (i / bulbCount) * Math.PI * 2;
      const x = Math.cos(angle) * radius * scaleX;
      const z = Math.sin(angle) * radius * scaleZ;
      const color = i % 3 === 0 ? '#FFE299' : i % 3 === 1 ? '#7DD3FC' : '#FCA5A5';
      return { x, z, color, phase: i * 0.55 };
    });
  }, [isMobile, scaleX, scaleZ]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < bulbsRef.current.length; i++) {
      const mesh = bulbsRef.current[i];
      if (!mesh) continue;
      const pulse = 0.78 + Math.sin(t * 2.8 + i * 0.65) * 0.28;
      mesh.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[0, PLINTH_Y, 0]}>
      {/* Deep Navy Velvet & Gold Stepped Base */}
      <mesh position={[0, -0.14, 0]} scale={[scaleX, 1, scaleZ]}>
        <cylinderGeometry args={[radius + 0.08, radius + 0.2, 0.22, 64]} />
        <meshStandardMaterial
          color="#0B1C36"
          roughness={0.5}
          metalness={0.35}
        />
      </mesh>

      {/* Luminous Champagne Gold Rim Collar */}
      <mesh
        position={[0, -0.02, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[scaleX, scaleZ, 1]}
      >
        <torusGeometry args={[radius + 0.06, 0.038, 20, 96]} />
        <meshStandardMaterial
          color="#D4AF37"
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.92}
          roughness={0.18}
          envMapIntensity={1.55}
        />
      </mesh>

      {/* Frosted Alpine Snow Display Top (illuminated cleanly below bloom threshold) */}
      <mesh position={[0, -0.035, 0]} scale={[scaleX, 1, scaleZ]}>
        <cylinderGeometry args={[radius + 0.03, radius + 0.05, 0.07, 64]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.025}
          roughnessMap={textures.snow.roughnessMap}
          color="#B5CEEE"
          emissive="#142C4E"
          emissiveIntensity={0.32}
          roughness={0.58}
          metalness={0.12}
        />
      </mesh>

      {/* Soft Feathered Aurora Undertone Glow beneath the Plinth */}
      <mesh
        position={[0, -0.255, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[scaleX, scaleZ, 1]}
      >
        <planeGeometry args={[(radius + 0.55) * 2, (radius + 0.55) * 2]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Fairy Bulbs Tracing the Plinth Rim */}
      {fairyBulbs.map((bulb, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            bulbsRef.current[idx] = el;
          }}
          position={[bulb.x, 0.015, bulb.z]}
        >
          <sphereGeometry args={[0.042, 14, 14]} />
          <meshBasicMaterial color={bulb.color} toneMapped={false} />
        </mesh>
      ))}

      {/* Decorative Frosted Pine & Bauble Clusters Flanking Desktop Arc */}
      {!isMobile &&
        [-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 3.55, 0.01, 0.25]}
            rotation={[0, side * -0.45, 0]}
          >
            <mesh position={[0, 0.16, 0]} rotation={[0.14 * side, 0, -0.2 * side]}>
              <coneGeometry args={[0.21, 0.52, 7]} />
              <meshStandardMaterial color="#0D5943" roughness={0.74} metalness={0.05} />
            </mesh>
            <mesh
              position={[-side * 0.18, 0.11, 0.16]}
              rotation={[-0.2, 0, 0.24 * side]}
            >
              <coneGeometry args={[0.15, 0.36, 7]} />
              <meshStandardMaterial color="#167054" roughness={0.74} metalness={0.05} />
            </mesh>
            <mesh position={[side * 0.12, 0.08, 0.25]}>
              <sphereGeometry args={[0.08, 14, 14]} />
              <meshStandardMaterial color="#DC2626" metalness={0.68} roughness={0.18} emissive="#7F1D1D" emissiveIntensity={0.22} />
            </mesh>
            <mesh position={[-side * 0.09, 0.065, 0.29]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.16} emissive="#A16207" emissiveIntensity={0.24} />
            </mesh>
          </group>
        ))}
    </group>
  );
});

const InteractiveGiftMesh = memo(function InteractiveGiftMesh({
  gift,
  position,
  isOpen,
  isActive,
  isExternalHover,
  index,
  reducedMotion,
  onSelect,
  onHoverChange,
}: SingleGiftProps) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const rootRef = useRef<THREE.Group | null>(null);
  const lidHingeRef = useRef<THREE.Group | null>(null);
  const beamGroupRef = useRef<THREE.Group | null>(null);
  const innerGemRef = useRef<THREE.Mesh | null>(null);
  const haloRingRef = useRef<THREE.Mesh | null>(null);
  const beamPrewarmedRef = useRef(false);
  const glowLightRef = useRef<THREE.PointLight | null>(null);
  const hoveredRef = useRef(false);
  const animStateRef = useRef(createGiftAnimState(gift.scale));
  const openedAtWallMsRef = useRef<number | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  const isVelvet = gift.id === 'gift-crimson' || gift.id === 'gift-emerald';
  const isMidnight = gift.id === 'gift-midnight';
  const isHighlighted = isExternalHover || isActive || isOpen;

  useEffect(() => {
    if (isOpen) {
      if (openedAtWallMsRef.current === null) {
        openedAtWallMsRef.current = performance.now();
      }
    } else {
      openedAtWallMsRef.current = null;
    }
    invalidate();
  }, [isOpen, isActive, isExternalHover, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    if (!rootRef.current || !lidHingeRef.current) return;

    const combinedHover = hoveredRef.current || isExternalHover;
    const elapsed = state.clock.elapsedTime;
    const wallOpenSec =
      isOpen && openedAtWallMsRef.current !== null
        ? (performance.now() - openedAtWallMsRef.current) / 1000
        : 0;
    const next = stepGiftAnimation(animStateRef.current, {
      isOpen,
      isActive,
      hovered: combinedHover,
      reducedMotion,
      elapsed,
      rawDelta: delta,
      baseScale: gift.scale,
    });
    animStateRef.current = next;

    // Drive lid swing & beams via real wall-clock time when open so low-FPS
    // software renderers still show the lid open and particles burst before popup.
    const wallLidReady = isOpen && (reducedMotion || wallOpenSec >= 0.14);
    const wallLidProgress = reducedMotion
      ? 1
      : wallLidReady
      ? Math.min(1, 1 - Math.exp(-12 * (wallOpenSec - 0.14)))
      : 0;
    const resolvedLidAngle = wallLidReady
      ? Math.min(next.lidAngle, -1.28 * wallLidProgress)
      : next.lidAngle;
    const resolvedLidY = wallLidReady
      ? Math.max(next.lidY, 0.44 + 0.12 * wallLidProgress)
      : next.lidY;
    const resolvedBeamVisible = next.lightVisible || wallLidReady;
    const resolvedShakeZ =
      isOpen && !reducedMotion && wallOpenSec < 0.22
        ? Math.sin(wallOpenSec * 56) * 0.11 * (1 - wallOpenSec / 0.22)
        : next.shakeZ;

    const hoverBoost = combinedHover && !reducedMotion ? 0.065 : 0;
    const floatOffset = reducedMotion
      ? 0
      : Math.sin(elapsed * 1.45 + index * 1.35) * (isOpen ? 0.02 : 0.04) + hoverBoost;
    rootRef.current.position.y = position[1] + floatOffset;
    rootRef.current.rotation.z = resolvedShakeZ;
    rootRef.current.scale.set(next.scale[0], next.scale[1], next.scale[2]);

    lidHingeRef.current.rotation.x = resolvedLidAngle;
    lidHingeRef.current.position.y = resolvedLidY;

    if (beamGroupRef.current) {
      if (!beamPrewarmedRef.current && !resolvedBeamVisible) {
        beamPrewarmedRef.current = true;
        beamGroupRef.current.visible = true;
        beamGroupRef.current.scale.setScalar(0.0001);
      } else {
        beamGroupRef.current.visible = resolvedBeamVisible;
        if (resolvedBeamVisible) {
          beamGroupRef.current.scale.setScalar(1);
        }
      }
    }

    if (innerGemRef.current) {
      const targetGemVisible = isOpen && resolvedLidAngle < -0.2;
      innerGemRef.current.visible = targetGemVisible;
      if (targetGemVisible) {
        const lift = Math.min(1, (-resolvedLidAngle - 0.2) / 0.9);
        innerGemRef.current.position.y = 0.24 + lift * 0.66 + (reducedMotion ? 0 : Math.sin(elapsed * 3.1) * 0.05);
        innerGemRef.current.rotation.y += reducedMotion ? 0 : Math.min(delta, 0.05) * 2.0;
        innerGemRef.current.scale.setScalar(0.82 + lift * 0.34);
      }
    }

    if (haloRingRef.current) {
      const mat = haloRingRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isOpen ? 0.85 : combinedHover ? 0.68 : isMidnight ? 0.42 : 0.26;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, reducedMotion ? 1 : 0.16);
      if (!reducedMotion) {
        const pulse = (combinedHover || isOpen ? 1.12 : 1.0) + Math.sin(elapsed * 2.4 + index) * 0.04;
        haloRingRef.current.scale.setScalar(pulse);
      }
    }

    if (glowLightRef.current) {
      glowLightRef.current.intensity = wallLidReady
        ? Math.max(next.lightIntensity, 3.8 * wallLidProgress)
        : next.lightIntensity;
    }
  });

  const giftGeometries = useMemo(() => getGiftGeometries(), []);

  const renderBoxMaterial = (isLid = false) =>
    isVelvet ? (
      <meshStandardMaterial
        color={gift.boxColor}
        bumpMap={textures.velvet.bumpMap}
        bumpScale={0.009}
        roughnessMap={textures.velvet.roughnessMap}
        roughness={isLid ? 0.68 : 0.74}
        metalness={0.08}
        envMapIntensity={1.15}
        emissive={isHighlighted ? gift.boxColor : '#000000'}
        emissiveIntensity={isActive ? 0.24 : isExternalHover ? 0.12 : 0}
      />
    ) : isMidnight ? (
      <meshStandardMaterial
        color="#1A3F73"
        roughnessMap={textures.gold.roughnessMap}
        bumpMap={textures.gold.bumpMap}
        bumpScale={0.006}
        roughness={0.2}
        metalness={0.62}
        envMapIntensity={1.85}
        emissive="#255AA3"
        emissiveIntensity={isHighlighted ? 0.34 : 0.16}
      />
    ) : (
      <meshStandardMaterial
        color="#E5BC4B"
        roughnessMap={textures.gold.roughnessMap}
        bumpMap={textures.gold.bumpMap}
        bumpScale={0.006}
        roughness={0.2}
        metalness={0.66}
        envMapIntensity={1.85}
        emissive="#8F6A10"
        emissiveIntensity={isHighlighted ? 0.36 : 0.2}
      />
    );

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={[0, gift.rotationY, 0]}
      scale={gift.scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(gift.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        hoveredRef.current = true;
        onHoverChange?.(gift.id);
        document.body.style.cursor = 'pointer';
        invalidate();
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        hoveredRef.current = false;
        onHoverChange?.(null, gift.id);
        document.body.style.cursor = 'auto';
        invalidate();
      }}
    >
      {/* Contact Shadow under Gift Base */}
      <mesh position={[0, -0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.78, 24]} />
        <meshBasicMaterial color="#020710" transparent opacity={0.44} depthWrite={false} />
      </mesh>

      {/* Signature Color Halo Ring Under Each Box */}
      <mesh ref={haloRingRef} position={[0, -0.432, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.56, 0.72, 32]} />
        <meshBasicMaterial
          color={gift.accentHex}
          transparent
          opacity={isMidnight ? 0.42 : 0.26}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh position={[0, 0, 0]} geometry={giftGeometries.body}>
        {renderBoxMaterial(false)}
      </mesh>

      <mesh position={[0, 0.39, 0]} geometry={giftGeometries.liner}>
        <meshBasicMaterial color={isOpen ? '#FFE299' : '#180E0A'} toneMapped={false} />
      </mesh>

      <mesh position={[0, 0, 0]} geometry={giftGeometries.ribbonV1}>
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          bumpMap={textures.gold.bumpMap}
          bumpScale={0.005}
          metalness={0.92}
          roughness={0.16}
          envMapIntensity={1.55}
        />
      </mesh>
      <mesh position={[0, 0, 0]} geometry={giftGeometries.ribbonV2}>
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          bumpMap={textures.gold.bumpMap}
          bumpScale={0.005}
          metalness={0.92}
          roughness={0.16}
          envMapIntensity={1.55}
        />
      </mesh>

      <group ref={lidHingeRef} position={[0, 0.44, -0.54]}>
        <group position={[0, 0.08, 0.54]}>
          <mesh castShadow geometry={giftGeometries.lid}>
            {renderBoxMaterial(true)}
          </mesh>
          <mesh geometry={giftGeometries.lidRibbon1}>
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              bumpMap={textures.gold.bumpMap}
              bumpScale={0.005}
              metalness={0.92}
              roughness={0.16}
              envMapIntensity={1.55}
            />
          </mesh>
          <mesh geometry={giftGeometries.lidRibbon2}>
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              bumpMap={textures.gold.bumpMap}
              bumpScale={0.005}
              metalness={0.92}
              roughness={0.16}
              envMapIntensity={1.55}
            />
          </mesh>

          <group position={[0, 0.15, 0]}>
            <mesh position={[-0.14, 0.04, 0]} rotation={[0.25, 0.35, -0.35]}>
              <torusGeometry args={[0.14, 0.04, 20, 44]} />
              <meshStandardMaterial
                color={gift.ribbonColor}
                metalness={0.92}
                roughness={0.15}
                envMapIntensity={1.55}
              />
            </mesh>
            <mesh position={[0.14, 0.04, 0]} rotation={[0.25, -0.35, 0.35]}>
              <torusGeometry args={[0.14, 0.04, 20, 44]} />
              <meshStandardMaterial
                color={gift.ribbonColor}
                metalness={0.92}
                roughness={0.15}
                envMapIntensity={1.55}
              />
            </mesh>
            <mesh position={[0, 0.04, -0.14]} rotation={[-0.35, 0, 0.25]}>
              <torusGeometry args={[0.12, 0.036, 20, 40]} />
              <meshStandardMaterial
                color={gift.ribbonColor}
                metalness={0.92}
                roughness={0.15}
                envMapIntensity={1.55}
              />
            </mesh>
            <mesh position={[0, 0.04, 0.14]} rotation={[0.35, 0, -0.25]}>
              <torusGeometry args={[0.12, 0.036, 20, 40]} />
              <meshStandardMaterial
                color={gift.ribbonColor}
                metalness={0.92}
                roughness={0.15}
                envMapIntensity={1.55}
              />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <sphereGeometry args={[0.072, 20, 20]} />
              <meshStandardMaterial
                color={gift.ribbonColor}
                metalness={0.94}
                roughness={0.14}
                envMapIntensity={1.6}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Glowing Inner Crystal Emblem Rising on Gift Open */}
      <mesh ref={innerGemRef} position={[0, 0.24, 0]} visible={false}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color={gift.accentHex} toneMapped={false} />
      </mesh>

      {/* Volumetric Accent + Warm Gold Light Beams toggled via ref without setState */}
      <group ref={beamGroupRef} visible={false}>
        <VolumetricLightShaft
          position={[0, 1.12, 0]}
          topRadius={0.26}
          bottomRadius={0.86}
          height={1.72}
          color="#FFDF94"
          opacity={0.48}
        />
        <VolumetricLightShaft
          position={[0, 1.18, 0]}
          topRadius={0.42}
          bottomRadius={1.15}
          height={1.85}
          color={gift.accentHex}
          opacity={0.38}
        />
      </group>

      <pointLight
        ref={glowLightRef}
        position={[0, 0.9, 0.35]}
        color="#FFE599"
        intensity={0}
        distance={6}
        decay={2}
      />

      <BurstParticles active={isOpen} accentHex={gift.accentHex} reducedMotion={reducedMotion} />
    </group>
  );
});

const _lookTarget = new THREE.Vector3();

function ResponsiveGiftCamera({
  isMobile,
  reducedMotion,
  activePos,
  hasActive,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  activePos: [number, number, number] | null;
  hasActive: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const baseY = isMobile ? 3.45 : 1.58;
    const baseZ = isMobile ? 6.8 : 6.0;
    camera.position.set(0, baseY, baseZ);
    camera.lookAt(0, isMobile ? -0.14 : 0.05, 0);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? 44 : 40;
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, invalidate, isMobile, reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const baseY = isMobile ? 3.45 : 1.58;
    const baseZ = isMobile ? 6.8 : 6.0;

    // Keep camera rock-solid centered during hover so gift boxes never shift horizontally;
    // only glide slightly closer when a box is actively clicked open.
    const focusX = hasActive && activePos ? activePos[0] : 0;
    const focusZ = hasActive && activePos ? activePos[2] : 0;

    const targetX = hasActive ? focusX * (isMobile ? 0.1 : 0.14) : 0;
    const targetY = hasActive ? baseY - 0.1 : baseY;
    const targetZ = hasActive ? baseZ - 0.34 : baseZ;

    const alpha = reducedMotion ? 1 : Math.min(1, dt * 4.5);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, alpha);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, alpha);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, alpha);

    _lookTarget.set(
      hasActive ? focusX * 0.1 : 0,
      isMobile ? -0.14 : 0.05,
      hasActive ? focusZ * 0.1 : 0
    );
    camera.lookAt(_lookTarget);
  });

  return null;
}

/**
 * Interactive WebGL 3D stage displaying 4 realistic PBR velvet & lacquer gift boxes
 * arranged along an enchanted snow-and-gold turntable plinth with beams and starbursts.
 */
export const GiftBoxScene3D = memo(function GiftBoxScene3D({
  openedIds,
  activeId,
  hoveredId = null,
  onSelectGift,
  onHoverGift,
  inView,
  reducedMotion,
  onContextLost,
}: GiftBoxScene3DProps) {
  const isMobile = useIsMobile();
  const bindContextLost = useContextLostHandler(onContextLost);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Desktop arranges boxes along a shallow front-facing arc atop the y = -0.52 plinth;
  // Mobile arranges a balanced 2x2 grid so every box stays clear and tap-friendly.
  const responsivePositions: [number, number, number][] = useMemo(
    () =>
      isMobile
        ? [
            [-1.04, -0.04, -0.92],
            [1.04, 0.06, -0.92],
            [-1.04, -0.09, 0.92],
            [1.04, 0.0, 0.92],
          ]
        : [
            [-2.48, -0.04, 0.34],
            [-0.84, 0.06, -0.2],
            [0.84, -0.09, -0.2],
            [2.48, 0.0, 0.34],
          ],
    [isMobile]
  );

  const activeIdx = activeId ? MYSTERY_GIFTS.findIndex((g) => g.id === activeId) : -1;
  const activePos = activeIdx >= 0 ? responsivePositions[activeIdx] : null;

  return (
    <Canvas
      dpr={isMobile ? [1.5, 2] : [1.5, 2]}
      resize={{ scroll: false }}
      camera={{
        position: [0, isMobile ? 3.45 : 1.58, isMobile ? 6.8 : 6.0],
        fov: isMobile ? 44 : 40,
      }}
      frameloop={inView && !reducedMotion ? 'always' : 'demand'}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        bindContextLost(gl.domElement);
      }}
      className="h-full w-full"
    >
      <FrameloopSynchronizer active={inView && !reducedMotion} />
      <ResponsiveGiftCamera
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        activePos={activePos}
        hasActive={Boolean(activeId)}
      />
      <CinematicEnvironment intensity={1.32} resolution={256} />
      <ambientLight intensity={0.48} color="#C4DCF8" />
      <directionalLight position={[4, 8, 6]} intensity={1.45} color="#FFF1D0" />
      <directionalLight position={[-3, 5, 6]} intensity={0.85} color="#FFF5D6" />
      <pointLight position={[-4.2, 2.4, 3.8]} intensity={1.25} color="#D4AF37" distance={14} />
      <pointLight position={[4.2, 2.6, 3.2]} intensity={1.35} color="#7CC4FF" distance={14} />

      <EnchantedGiftPlinth isMobile={isMobile} reducedMotion={reducedMotion} />

      {MYSTERY_GIFTS.map((gift, idx) => (
        <InteractiveGiftMesh
          key={gift.id}
          gift={gift}
          position={responsivePositions[idx]}
          isOpen={openedIds.includes(gift.id)}
          isActive={activeId === gift.id}
          isExternalHover={hoveredId === gift.id}
          index={idx}
          reducedMotion={reducedMotion}
          onSelect={onSelectGift}
          onHoverChange={onHoverGift}
        />
      ))}

      <Sparkles
        count={isMobile ? 20 : 34}
        scale={[8.2, 3.8, 4.2]}
        position={[0, 0.55, 0.25]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.32}
        color="#F6E29D"
        opacity={0.72}
      />
    </Canvas>
  );
});
