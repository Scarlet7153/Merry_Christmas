import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { MYSTERY_GIFTS } from '../../data/christmasContent';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { MysteryGiftData } from '../../types/christmas';
import {
  CinematicEnvironment,
  CinematicPostProcessing,
  FrameloopSynchronizer,
  VolumetricLightShaft,
} from './CinematicEnvironment';
import { createGiftAnimState, stepGiftAnimation } from './giftAnimation';
import { getChristmasPBRTextures } from './pbrTextures';

interface GiftBoxScene3DProps {
  openedIds: string[];
  activeId: string | null;
  onSelectGift: (id: string) => void;
  inView: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

interface SingleGiftProps {
  gift: MysteryGiftData;
  position: [number, number, number];
  isOpen: boolean;
  isActive: boolean;
  index: number;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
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
  const ageRef = useRef(0);
  const wasActive = useRef(false);
  const prewarmedRef = useRef(false);

  const count = 56;
  const { velocities, positions, colors } = useMemo(() => {
    const vel: THREE.Vector3[] = [];
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const gold = new THREE.Color('#F6E29D');
    const snow = new THREE.Color('#FFFDF7');
    const accent = new THREE.Color(accentHex);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.25;
      const speed = 1.05 + ((i * 13) % 10) * 0.16;
      vel.push(
        new THREE.Vector3(
          Math.cos(angle) * speed * 0.72,
          1.75 + ((i * 7) % 10) * 0.2,
          Math.sin(angle) * speed * 0.72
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

  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    if (active && !wasActive.current) {
      ageRef.current = 0;
    }
    wasActive.current = active;

    if (!active || reducedMotion) {
      if (!prewarmedRef.current) {
        prewarmedRef.current = true;
        pointsRef.current.visible = true;
        (pointsRef.current.material as THREE.PointsMaterial).opacity = 0;
        return;
      }
      pointsRef.current.visible = false;
      return;
    }

    const dt = Math.min(delta, 0.05);
    ageRef.current += dt;
    const t = ageRef.current;
    if (t < 0.32 || t > 2.6) {
      pointsRef.current.visible = false;
      return;
    }

    pointsRef.current.visible = true;
    const localT = t - 0.32;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      const v = velocities[i];
      attr.setXYZ(
        i,
        v.x * localT,
        0.35 + v.y * localT - 1.35 * localT * localT,
        v.z * localT
      );
    }
    attr.needsUpdate = true;

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - localT / 2.2);
  });

  return (
    <points ref={pointsRef} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.14}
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

const InteractiveGiftMesh = memo(function InteractiveGiftMesh({
  gift,
  position,
  isOpen,
  isActive,
  index,
  reducedMotion,
  onSelect,
}: SingleGiftProps) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const rootRef = useRef<THREE.Group | null>(null);
  const lidHingeRef = useRef<THREE.Group | null>(null);
  const beamGroupRef = useRef<THREE.Group | null>(null);
  const beamPrewarmedRef = useRef(false);
  const glowLightRef = useRef<THREE.PointLight | null>(null);
  const hoveredRef = useRef(false);
  const animStateRef = useRef(createGiftAnimState(gift.scale));
  const invalidate = useThree((s) => s.invalidate);

  const isVelvet = gift.id === 'gift-crimson' || gift.id === 'gift-emerald';

  useEffect(() => {
    invalidate();
  }, [isOpen, isActive, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    if (!rootRef.current || !lidHingeRef.current) return;

    const elapsed = state.clock.elapsedTime;
    const next = stepGiftAnimation(animStateRef.current, {
      isOpen,
      isActive,
      hovered: hoveredRef.current,
      reducedMotion,
      elapsed,
      rawDelta: delta,
      baseScale: gift.scale,
    });
    animStateRef.current = next;

    const floatOffset = reducedMotion
      ? 0
      : Math.sin(elapsed * 1.35 + index * 1.35) * (isOpen ? 0.02 : 0.045);
    rootRef.current.position.y = position[1] + floatOffset;
    rootRef.current.rotation.z = next.shakeZ;
    rootRef.current.scale.set(next.scale[0], next.scale[1], next.scale[2]);

    lidHingeRef.current.rotation.x = next.lidAngle;
    lidHingeRef.current.position.y = next.lidY;

    if (beamGroupRef.current) {
      if (!beamPrewarmedRef.current && !next.lightVisible) {
        beamPrewarmedRef.current = true;
        beamGroupRef.current.visible = true;
        beamGroupRef.current.scale.setScalar(0.0001);
      } else {
        beamGroupRef.current.visible = next.lightVisible;
        if (next.lightVisible) {
          beamGroupRef.current.scale.setScalar(1);
        }
      }
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = next.lightIntensity;
    }
  });

  const renderBoxMaterial = (isLid = false) =>
    isVelvet ? (
      <meshStandardMaterial
        color={gift.boxColor}
        bumpMap={textures.velvet.bumpMap}
        bumpScale={0.025}
        roughnessMap={textures.velvet.roughnessMap}
        roughness={isLid ? 0.72 : 0.78}
        metalness={0.08}
        emissive={isActive ? gift.boxColor : '#000000'}
        emissiveIntensity={isActive ? 0.22 : 0}
      />
    ) : (
      <meshStandardMaterial
        color={gift.boxColor}
        roughnessMap={textures.gold.roughnessMap}
        bumpMap={textures.gold.bumpMap}
        bumpScale={0.015}
        roughness={0.18}
        metalness={0.78}
        envMapIntensity={1.75}
        emissive={isActive ? gift.boxColor : '#000000'}
        emissiveIntensity={isActive ? 0.2 : 0}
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
        document.body.style.cursor = 'pointer';
        invalidate();
      }}
      onPointerOut={() => {
        hoveredRef.current = false;
        document.body.style.cursor = 'auto';
        invalidate();
      }}
    >
      <mesh position={[0, -0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.78, 22]} />
        <meshBasicMaterial color="#020710" transparent opacity={0.44} depthWrite={false} />
      </mesh>

      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1, 0.86, 1]} />
        {renderBoxMaterial(false)}
      </mesh>

      <mesh position={[0, 0.39, 0]}>
        <boxGeometry args={[0.88, 0.1, 0.88]} />
        <meshBasicMaterial color={isOpen ? '#FFE299' : '#180E0A'} toneMapped={false} />
      </mesh>

      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.025, 0.87, 0.145]} />
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          bumpMap={textures.gold.bumpMap}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.145, 0.87, 1.025]} />
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          bumpMap={textures.gold.bumpMap}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>

      <group ref={lidHingeRef} position={[0, 0.44, -0.54]}>
        <group position={[0, 0.08, 0.54]}>
          <mesh castShadow>
            <boxGeometry args={[1.08, 0.18, 1.08]} />
            {renderBoxMaterial(true)}
          </mesh>
          <mesh>
            <boxGeometry args={[1.1, 0.19, 0.155]} />
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.155, 0.19, 1.1]} />
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>

          <group position={[0, 0.15, 0]}>
            <mesh position={[-0.14, 0.04, 0]} rotation={[0.25, 0.35, -0.35]}>
              <torusGeometry args={[0.14, 0.04, 12, 24]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh position={[0.14, 0.04, 0]} rotation={[0.25, -0.35, 0.35]}>
              <torusGeometry args={[0.14, 0.04, 12, 24]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh position={[0, 0.04, -0.14]} rotation={[-0.35, 0, 0.25]}>
              <torusGeometry args={[0.12, 0.036, 12, 22]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh position={[0, 0.04, 0.14]} rotation={[0.35, 0, -0.25]}>
              <torusGeometry args={[0.12, 0.036, 12, 22]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <sphereGeometry args={[0.07, 14, 14]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.94} roughness={0.14} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Volumetric Golden Light Beam toggled via ref without setState */}
      <group ref={beamGroupRef} visible={false}>
        <VolumetricLightShaft
          position={[0, 1.35, 0]}
          topRadius={0.34}
          bottomRadius={1.08}
          height={2.0}
          color="#FFDF94"
          opacity={0.28}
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

function ResponsiveGiftCamera({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    camera.position.set(0, isMobile ? 3.15 : 1.35, isMobile ? 6.2 : 6.1);
    camera.lookAt(0, isMobile ? 0.05 : 0.2, 0);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? 44 : 40;
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, invalidate, isMobile, reducedMotion]);

  return null;
}

/**
 * Interactive WebGL 3D stage displaying 4 realistic PBR velvet & lacquer gift boxes
 * on a frosted snow-stone plinth with volumetric light beams and particle bursts.
 */
export const GiftBoxScene3D = memo(function GiftBoxScene3D({
  openedIds,
  activeId,
  onSelectGift,
  inView,
  reducedMotion,
  onContextLost,
}: GiftBoxScene3DProps) {
  const isMobile = useIsMobile();
  const bindContextLost = useContextLostHandler(onContextLost);
  const textures = useMemo(() => getChristmasPBRTextures(), []);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Mobile places 2x2 grid cleanly on top of the y = -0.68 snow plinth in XZ depth
  const responsivePositions: [number, number, number][] = useMemo(
    () =>
      isMobile
        ? [
            [-1.12, -0.05, -1.08],
            [1.12, -0.05, -1.08],
            [-1.12, -0.05, 1.08],
            [1.12, -0.05, 1.08],
          ]
        : MYSTERY_GIFTS.map((g) => g.position),
    [isMobile]
  );

  return (
    <Canvas
      dpr={isMobile ? [1, 1.2] : [1, 1.35]}
      resize={{ scroll: false }}
      camera={{
        position: [0, isMobile ? 3.15 : 1.35, isMobile ? 6.2 : 6.1],
        fov: isMobile ? 44 : 40,
      }}
      frameloop={inView && !reducedMotion ? 'always' : 'demand'}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={({ gl }) => bindContextLost(gl.domElement)}
      className="h-full w-full"
    >
      <FrameloopSynchronizer active={inView && !reducedMotion} />
      <ResponsiveGiftCamera isMobile={isMobile} reducedMotion={reducedMotion} />
      <CinematicEnvironment intensity={1.25} />
      <ambientLight intensity={0.35} color="#A6C1EA" />
      <directionalLight position={[4, 8, 6]} intensity={1.35} color="#FFF1D0" />
      <pointLight position={[-4, 2, 4]} intensity={1.2} color="#D4AF37" distance={14} />
      <pointLight position={[4, 2, 4]} intensity={1.0} color="#9A1C1C" distance={14} />

      {/* Crystalline Snow-Dusted Display Surface */}
      <mesh position={[0, -0.68, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 9]} />
        <meshStandardMaterial
          map={textures.snow.map}
          bumpMap={textures.snow.bumpMap}
          bumpScale={0.06}
          roughnessMap={textures.snow.roughnessMap}
          color="#1D2A3F"
          roughness={0.62}
          metalness={0.14}
        />
      </mesh>

      {MYSTERY_GIFTS.map((gift, idx) => (
        <InteractiveGiftMesh
          key={gift.id}
          gift={gift}
          position={responsivePositions[idx]}
          isOpen={openedIds.includes(gift.id)}
          isActive={activeId === gift.id}
          index={idx}
          reducedMotion={reducedMotion}
          onSelect={onSelectGift}
        />
      ))}

      <Sparkles
        count={isMobile ? 16 : 26}
        scale={[8, 4, 4]}
        position={[0, 0.4, 0.5]}
        size={2.1}
        speed={reducedMotion ? 0 : 0.28}
        color="#F6E29D"
        opacity={0.62}
      />

      <CinematicPostProcessing reducedMotion={reducedMotion} />
    </Canvas>
  );
});
