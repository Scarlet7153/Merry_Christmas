import { useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { christmasAudio } from '../../audio/christmasAudio';
import { getChristmasPBRTextures } from './pbrTextures';

export interface SkiingSnowman3DProps {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow?: boolean;
}

export interface SnowmanCarvePose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bank: number;
  crouchY: number;
  leanX: number;
  headDropY: number;
  armSwing: number;
}

export interface HatFlapAngles {
  midPitch: number;
  midYaw: number;
  tipPitch: number;
  tipRoll: number;
  scarfPitch: number;
}

export const BACKGROUND_RIDGE_Z = -4.25;

/**
 * Shared heightfield for the sculpted snowy ski ridge behind the Christmas Tree
 * so both terrain geometry and the patrolling skis stay flush on snow.
 */
export function sampleBackgroundSkiSlopeY(x: number, z: number): number {
  const dz = Math.abs(z - BACKGROUND_RIDGE_Z) / 1.45;
  const dx = Math.abs(x) / 5.45;
  if (dz >= 1 || dx >= 1) return -2.56;
  const zBell = Math.pow(Math.cos(dz * Math.PI * 0.5), 1.35);
  const xFade = Math.cos(dx * Math.PI * 0.5);
  return -2.56 + 0.61 * zBell * xFade;
}

/**
 * Computes the snowman's S-curve alpine slalom position along the illuminated
 * background snow ridge behind the Christmas Tree, plus interactive speed-tuck crouch.
 */
export function computeSnowmanCarveTransform(
  phase: number,
  boost: number,
  baseCenter: [number, number, number],
  isMobile: boolean,
  reducedMotion: boolean
): SnowmanCarvePose {
  if (reducedMotion) {
    const restX = isMobile ? -2.35 : -3.15;
    const restZ = baseCenter[2];
    return {
      x: restX,
      y: sampleBackgroundSkiSlopeY(restX, restZ),
      z: restZ,
      yaw: 0.78,
      bank: 0.05,
      crouchY: -0.06 * boost,
      leanX: 0.28 * boost,
      headDropY: -0.028 * boost,
      armSwing: 0.52 * boost,
    };
  }

  const ampX = isMobile ? 2.85 : 3.82;
  const ampZ = 0.28;

  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);
  const x = baseCenter[0] + sinP * ampX;
  const z = baseCenter[2] + Math.sin(phase * 2) * ampZ;
  const slopeY = sampleBackgroundSkiSlopeY(x, z);

  // Face 3/4 forward-tangent so the face, carrot nose, skis & flapping hat read clearly across turns
  const vx = cosP * ampX;
  const vz = 2 * Math.cos(phase * 2) * ampZ;
  const yaw = Math.atan2(vx, 0.48 * Math.abs(vx) + Math.abs(vz) + 0.15);
  const bank = THREE.MathUtils.clamp(-cosP * (0.16 + boost * 0.12), -0.32, 0.32);

  const bob = Math.abs(Math.sin(phase * 2)) * 0.026;

  return {
    x,
    y: slopeY + bob,
    z,
    yaw,
    bank,
    crouchY: -0.1 * boost,
    leanX: 0.08 + boost * 0.32,
    headDropY: -0.034 * boost,
    armSwing: 0.18 * Math.sin(phase * 2.2) + boost * 0.58,
  };
}

/**
 * Computes multi-segment Santa hat and scarf whip angles simulating winter wind
 * acceleration when hovering/boosting speed.
 */
export function computeHatFlapAngles(
  elapsed: number,
  boost: number,
  reducedMotion: boolean
): HatFlapAngles {
  if (reducedMotion) {
    return {
      midPitch: -0.38 - boost * 0.18,
      midYaw: 0.05,
      tipPitch: -0.52 - boost * 0.24,
      tipRoll: 0.04,
      scarfPitch: -0.18 - boost * 0.3,
    };
  }

  const freq = 5.2 + boost * 4.4;
  const whip = Math.sin(elapsed * freq);
  const secondary = Math.cos(elapsed * (freq * 1.18) + 0.7);
  const amp = 0.2 + boost * 0.18;

  return {
    midPitch: -0.44 - boost * 0.24 + whip * amp,
    midYaw: secondary * (0.14 + boost * 0.12),
    tipPitch: -0.62 - boost * 0.3 + secondary * (amp * 1.35),
    tipRoll: whip * 0.22,
    scarfPitch: -0.22 - boost * 0.42 + whip * (0.18 + boost * 0.18),
  };
}

const WAKE_COUNT = 26;

interface WakeSeed {
  offset: number;
  side: number;
  spreadX: number;
  lift: number;
  scale: number;
}

/**
 * Articulated PBR Skiing Snowman inspired by the classic isometric GSAP skier:
 * glides in an S-curve across the Hero snow shoulder with a multi-segment
 * wind-whipped Santa hat, dynamic ski-pole arms, and interactive hover/tap
 * speed-tuck crouch with diagonal snow powder trails.
 */
export function SkiingSnowman3D({
  isMobile,
  reducedMotion,
  ambientGlow = !reducedMotion,
}: SkiingSnowman3DProps) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const rootRef = useRef<THREE.Group | null>(null);
  const crouchGroupRef = useRef<THREE.Group | null>(null);
  const torsoRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const hatMidRef = useRef<THREE.Group | null>(null);
  const hatTipRef = useRef<THREE.Group | null>(null);
  const scarfTailRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const wakeMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const [hovered, setHovered] = useState(false);
  const [toggledBoost, setToggledBoost] = useState(false);
  const hoveredRef = useRef(false);
  const toggledBoostRef = useRef(false);
  const boostFactorRef = useRef(0);
  const carvePhaseRef = useRef(-1.12);

  const baseCenter = useMemo<[number, number, number]>(
    () => [0, -2.51, BACKGROUND_RIDGE_Z],
    []
  );

  const wakeSeeds = useMemo<WakeSeed[]>(() => {
    const arr: WakeSeed[] = [];
    for (let i = 0; i < WAKE_COUNT; i++) {
      arr.push({
        offset: i / WAKE_COUNT,
        side: i % 2 === 0 ? -0.14 : 0.14,
        spreadX: (((i * 37) % 11) / 10 - 0.5) * 0.22,
        lift: 0.24 + ((i * 19) % 7) * 0.055,
        scale: 0.55 + ((i * 13) % 5) * 0.2,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const freezePose = reducedMotion && !ambientGlow;

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    toggledBoostRef.current = toggledBoost;
  }, [toggledBoost]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetBoost = hoveredRef.current || toggledBoostRef.current ? 1 : 0;
    boostFactorRef.current = THREE.MathUtils.lerp(
      boostFactorRef.current,
      targetBoost,
      Math.min(1, dt * 6.5)
    );
    const boost = boostFactorRef.current;

    if (!freezePose) {
      const speedScale = reducedMotion ? 0.32 : 1 + boost * 1.25;
      carvePhaseRef.current += dt * 0.52 * speedScale;
    }

    const pose = computeSnowmanCarveTransform(
      carvePhaseRef.current,
      boost,
      baseCenter,
      isMobile,
      freezePose
    );

    if (rootRef.current) {
      rootRef.current.position.set(pose.x, pose.y, pose.z);
      rootRef.current.rotation.set(0, pose.yaw, pose.bank * 0.45);
    }

    if (crouchGroupRef.current) {
      crouchGroupRef.current.position.y = pose.crouchY;
    }

    if (torsoRef.current) {
      torsoRef.current.rotation.set(pose.leanX, 0, pose.bank);
    }

    if (headRef.current) {
      headRef.current.position.y = 0.96 + pose.headDropY;
      headRef.current.rotation.x = boost * 0.12;
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -0.25 + pose.armSwing;
      leftArmRef.current.rotation.z = -0.22 - boost * 0.18;
    }

    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.2 + pose.armSwing * 0.92;
      rightArmRef.current.rotation.z = 0.22 + boost * 0.18;
    }

    const flap = computeHatFlapAngles(state.clock.elapsedTime, boost, freezePose);
    if (hatMidRef.current) {
      hatMidRef.current.rotation.set(flap.midPitch, flap.midYaw, 0);
    }
    if (hatTipRef.current) {
      hatTipRef.current.rotation.set(flap.tipPitch, 0, flap.tipRoll);
    }
    if (scarfTailRef.current) {
      scarfTailRef.current.rotation.set(flap.scarfPitch, flap.midYaw * 0.5, 0);
    }

    // Update diagonal wind-swept snow powder spray behind skis
    if (wakeMeshRef.current) {
      const wakeSpeed = freezePose ? 0 : 1.05 + boost * 1.35;
      const wakeLen = 0.85 + boost * 0.75;
      const sizeGain = 0.8 + boost * 0.65;

      for (let i = 0; i < WAKE_COUNT; i++) {
        const seed = wakeSeeds[i];
        const age = (state.clock.elapsedTime * wakeSpeed + seed.offset) % 1;
        const arcOut = age * wakeLen;
        const arcUp = Math.sin(age * Math.PI) * seed.lift + age * 0.18;
        const lifeScale = Math.sin(age * Math.PI) * seed.scale * sizeGain * (freezePose ? 0 : 1);

        dummy.position.set(
          seed.side + seed.spreadX * (0.4 + age * 1.4),
          0.07 + arcUp,
          -0.46 - arcOut
        );
        dummy.scale.setScalar(Math.max(0.001, lifeScale));
        dummy.updateMatrix();
        wakeMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      wakeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    setHovered(false);
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'auto';
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setToggledBoost((prev) => !prev);
    christmasAudio.playChime('star');
  };

  return (
    <group
      ref={rootRef}
      name="skiing-snowman-3d"
      position={[baseCenter[0], sampleBackgroundSkiSlopeY(baseCenter[0], baseCenter[2]), baseCenter[2]]}
      scale={isMobile ? 0.86 : 1.04}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Generous invisible pointer volume so hovering the background skier is effortless */}
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[1.05, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Moving Ground Contact Shadow Decal (no stale baked static shadow) */}
      <mesh position={[0, 0.01, -0.02]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.05, 1.45, 1]}>
        <circleGeometry args={[0.48, 20]} />
        <meshBasicMaterial color="#030A14" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      {/* Twin Crimson & Champagne Gold Alpine Skis */}
      {[-0.14, 0.14].map((offsetX, idx) => (
        <group key={idx} position={[offsetX, 0.03, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.11, 0.035, 1.24]} />
            <meshPhysicalMaterial
              color="#7A0B0B"
              roughnessMap={textures.velvet.roughnessMap}
              roughness={0.28}
              metalness={0.18}
              clearcoat={0.85}
              clearcoatRoughness={0.14}
            />
          </mesh>
          {/* Gold Racing Edge Strip */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.04, 0.012, 1.06]} />
            <meshStandardMaterial
              color="#D4AF37"
              roughnessMap={textures.gold.roughnessMap}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          {/* Curved Ski Tip */}
          <mesh position={[0, 0.055, 0.65]} rotation={[-0.48, 0, 0]}>
            <boxGeometry args={[0.11, 0.032, 0.2]} />
            <meshPhysicalMaterial color="#8B0000" roughness={0.26} clearcoat={0.85} />
          </mesh>
        </group>
      ))}

      {/* Snowman Body & Speed-Tuck Rig */}
      <group ref={crouchGroupRef}>
        {/* Lower Snowman Sphere */}
        <mesh position={[0, 0.31, 0]} receiveShadow>
          <sphereGeometry args={[0.31, 20, 18]} />
          <meshPhysicalMaterial
            map={textures.snow.map}
            bumpMap={textures.snow.bumpMap}
            bumpScale={0.04}
            roughnessMap={textures.snow.roughnessMap}
            color="#EDF5FC"
            roughness={0.68}
            sheen={0.45}
            sheenColor="#FFFDF7"
          />
        </mesh>

        {/* Torso + Coat Buttons + Scarf + Arms + Head + Flapping Santa Hat */}
        <group ref={torsoRef}>
          <mesh position={[0, 0.66, 0.02]} receiveShadow>
            <sphereGeometry args={[0.23, 20, 18]} />
            <meshPhysicalMaterial
              map={textures.snow.map}
              bumpMap={textures.snow.bumpMap}
              bumpScale={0.035}
              color="#F2F8FE"
              roughness={0.65}
              sheen={0.45}
              sheenColor="#FFFDF7"
            />
          </mesh>

          {/* 3 Gold-Rimmed Coal Buttons */}
          {[0.57, 0.67, 0.77].map((by, idx) => (
            <mesh key={idx} position={[0, by, 0.24 - idx * 0.015]}>
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshStandardMaterial color="#181D26" metalness={0.55} roughness={0.32} />
            </mesh>
          ))}

          {/* Luxury Emerald & Gold Scarf Collar */}
          <mesh position={[0, 0.83, 0.02]} rotation={[Math.PI / 2 - 0.08, 0, 0]}>
            <torusGeometry args={[0.155, 0.036, 10, 22]} />
            <meshPhysicalMaterial
              color="#064E3B"
              bumpMap={textures.velvet.bumpMap}
              bumpScale={0.025}
              roughness={0.78}
              sheen={0.85}
              sheenColor="#6EE7B7"
            />
          </mesh>

          {/* Fluttering Crimson & Gold Scarf Tail */}
          <group ref={scarfTailRef} position={[0.08, 0.81, -0.11]}>
            <mesh position={[0, -0.02, -0.16]} rotation={[0.15, 0.08, 0]}>
              <boxGeometry args={[0.085, 0.025, 0.34]} />
              <meshPhysicalMaterial color="#8B0000" roughness={0.72} sheen={0.8} sheenColor="#F6E29D" />
            </mesh>
            <mesh position={[0, -0.02, -0.32]}>
              <boxGeometry args={[0.088, 0.026, 0.045]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>

          {/* Left Arm + Birch/Gold Ski Pole */}
          <group ref={leftArmRef} position={[0.21, 0.72, 0.02]}>
            <mesh position={[0.09, -0.09, 0.09]} rotation={[0.55, 0, 0.42]}>
              <cylinderGeometry args={[0.02, 0.026, 0.28, 8]} />
              <meshStandardMaterial map={textures.bark.map} color="#63402A" roughness={0.85} />
            </mesh>
            {/* Pole */}
            <group position={[0.17, -0.18, 0.17]} rotation={[-0.38, 0, 0.08]}>
              <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[0.011, 0.011, 0.72, 8]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.042, 0.008, 6, 14]} />
                <meshStandardMaterial color="#FFFDF7" roughness={0.5} />
              </mesh>
            </group>
          </group>

          {/* Right Arm + Birch/Gold Ski Pole */}
          <group ref={rightArmRef} position={[-0.21, 0.72, 0.02]}>
            <mesh position={[-0.09, -0.09, 0.09]} rotation={[0.55, 0, -0.42]}>
              <cylinderGeometry args={[0.02, 0.026, 0.28, 8]} />
              <meshStandardMaterial map={textures.bark.map} color="#63402A" roughness={0.85} />
            </mesh>
            <group position={[-0.17, -0.18, 0.17]} rotation={[-0.38, 0, -0.08]}>
              <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[0.011, 0.011, 0.72, 8]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.042, 0.008, 6, 14]} />
                <meshStandardMaterial color="#FFFDF7" roughness={0.5} />
              </mesh>
            </group>
          </group>

          {/* Snowman Head & Carrot Nose & Flapping Velvet Santa Hat */}
          <group ref={headRef} position={[0, 0.96, 0.03]}>
            <mesh receiveShadow>
              <sphereGeometry args={[0.175, 18, 16]} />
              <meshPhysicalMaterial
                map={textures.snow.map}
                bumpMap={textures.snow.bumpMap}
                bumpScale={0.03}
                color="#F7FBFF"
                roughness={0.62}
              />
            </mesh>

            {/* Eyes */}
            <mesh position={[-0.06, 0.04, 0.155]}>
              <sphereGeometry args={[0.02, 10, 10]} />
              <meshStandardMaterial color="#181D26" metalness={0.5} roughness={0.28} />
            </mesh>
            <mesh position={[0.06, 0.04, 0.155]}>
              <sphereGeometry args={[0.02, 10, 10]} />
              <meshStandardMaterial color="#181D26" metalness={0.5} roughness={0.28} />
            </mesh>

            {/* Carrot Nose */}
            <mesh position={[0, -0.005, 0.21]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.028, 0.14, 10]} />
              <meshStandardMaterial color="#E87624" roughness={0.64} />
            </mesh>

            {/* Santa Hat Fur Cuff & Gold Band */}
            <group position={[0, 0.125, -0.01]} rotation={[-0.14, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.152, 0.034, 10, 22]} />
                <meshStandardMaterial color="#FFFDF7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.142, 0.011, 8, 22]} />
                <meshStandardMaterial
                  color="#D4AF37"
                  metalness={0.92}
                  roughness={0.2}
                />
              </mesh>

              {/* Base Velvet Hat Cone */}
              <mesh position={[0, 0.11, 0]}>
                <coneGeometry args={[0.14, 0.22, 16]} />
                <meshPhysicalMaterial
                  color="#8B0000"
                  bumpMap={textures.velvet.bumpMap}
                  bumpScale={0.02}
                  roughness={0.76}
                  sheen={0.9}
                  sheenColor="#FCA5A5"
                />
              </mesh>

              {/* Articulated Flapping Tail Segment */}
              <group ref={hatMidRef} position={[0, 0.19, 0]}>
                <mesh position={[0, 0.08, 0]}>
                  <coneGeometry args={[0.072, 0.18, 12]} />
                  <meshPhysicalMaterial
                    color="#8B0000"
                    roughness={0.74}
                    sheen={0.9}
                    sheenColor="#FCA5A5"
                  />
                </mesh>
                <group ref={hatTipRef} position={[0, 0.15, 0]}>
                  <mesh position={[0, 0.06, 0]}>
                    <coneGeometry args={[0.04, 0.13, 10]} />
                    <meshPhysicalMaterial color="#8B0000" roughness={0.74} />
                  </mesh>
                  {/* Bouncing Fluffy Pom-Pom Ball */}
                  <mesh position={[0, 0.13, 0]}>
                    <sphereGeometry args={[0.048, 12, 12]} />
                    <meshStandardMaterial
                      color="#FFFDF7"
                      emissive="#FFFDF7"
                      emissiveIntensity={0.18}
                      roughness={0.82}
                    />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* Diagonal Wind-Swept Snow Powder Wake */}
      <instancedMesh
        ref={wakeMeshRef}
        args={[undefined, undefined, WAKE_COUNT]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.044, 7, 7]} />
        <meshStandardMaterial
          color="#FFFDF7"
          emissive="#CFE2FF"
          emissiveIntensity={0.45}
          transparent
          opacity={0.86}
          roughness={0.75}
        />
      </instancedMesh>
    </group>
  );
}
