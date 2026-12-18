import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { christmasAudio } from '../../audio/christmasAudio';

export interface SantaSleigh3DProps {
  isMobile: boolean;
  reducedMotion: boolean;
  ambientGlow?: boolean;
}

export interface SantaFlightPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  bank: number;
}

export interface ReindeerGallopPose {
  bodyPitch: number;
  bodyBob: number;
  headPitch: number;
  frontLegAngle: number;
  backLegAngle: number;
}

const STARDUST_COUNT = 36;
const MIN_SKY_ALTITUDE = 4.2;
const STATIC_SHOWCASE_THETA = -0.52;
const FLIGHT_ANGULAR_SPEED = 0.22;

function sampleSkyCoords(theta: number, isMobile: boolean): {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
} {
  const xScale = isMobile ? 4.4 : 7.8;
  const xCenter = isMobile ? 0 : -1.2;

  const x = xCenter + Math.sin(theta) * xScale;
  const z = -9.9 + Math.sin(theta * 2) * 1.45;
  const y = 5.35 + Math.sin(theta * 2 + 0.55) * 0.58 + Math.cos(theta) * 0.32;

  const dx = Math.cos(theta) * xScale;
  const dz = 2 * Math.cos(theta * 2) * 1.45;
  const dy = 2 * Math.cos(theta * 2 + 0.55) * 0.58 - Math.sin(theta) * 0.32;

  return { x, y: Math.max(MIN_SKY_ALTITUDE, y), z, dx, dy, dz };
}

/**
 * Pure sky trajectory math for Santa's sleigh and reindeer team.
 * Ensures the entire assembly glides cleanly above castle spires and pine trees.
 */
export function computeSantaSleighFlightPose(
  elapsedSeconds: number,
  reducedMotion: boolean,
  isMobile: boolean
): SantaFlightPose {
  const safeElapsed = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0;
  const theta = reducedMotion ? STATIC_SHOWCASE_THETA : safeElapsed * FLIGHT_ANGULAR_SPEED;

  const { x, y, z, dx, dy, dz } = sampleSkyCoords(theta, isMobile);
  const yaw = Math.atan2(dx, dz);
  const horizSpeed = Math.max(0.001, Math.hypot(dx, dz));
  const pitch = -Math.atan2(dy, horizSpeed);
  const bank = reducedMotion
    ? -0.08
    : Math.max(-0.28, Math.min(0.28, -Math.sin(theta) * 0.22));

  return { x, y, z, yaw, pitch, bank };
}

/**
 * Pure galloping kinematics for each reindeer leg pair, head, and torso bound.
 */
export function computeReindeerGallopPose(phase: number): ReindeerGallopPose {
  const safePhase = Number.isFinite(phase) ? phase : 0;
  return {
    bodyPitch: -Math.sin(safePhase) * 0.14,
    bodyBob: Math.sin(safePhase) * 0.045,
    headPitch: Math.sin(safePhase + 0.6) * 0.12,
    frontLegAngle: Math.sin(safePhase) * 0.62,
    backLegAngle: -Math.sin(safePhase - 0.55) * 0.58,
  };
}

interface ReindeerUnitProps {
  position: [number, number, number];
  scale: number;
  phaseOffset: number;
  isLeader?: boolean;
  reducedMotion: boolean;
  boostRef: { current: number };
}

function ReindeerUnit({
  position,
  scale,
  phaseOffset,
  isLeader = false,
  reducedMotion,
  boostRef,
}: ReindeerUnitProps) {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const frontLeftRef = useRef<THREE.Group>(null);
  const frontRightRef = useRef<THREE.Group>(null);
  const backLeftRef = useRef<THREE.Group>(null);
  const backRightRef = useRef<THREE.Group>(null);
  const noseMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const t = reducedMotion ? 0.35 : state.clock.elapsedTime * (4.4 + boostRef.current * 2.2);
    const pose = computeReindeerGallopPose(t + phaseOffset);

    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.y = pose.bodyBob;
      bodyGroupRef.current.rotation.x = pose.bodyPitch;
    }
    if (headGroupRef.current) {
      headGroupRef.current.rotation.x = pose.headPitch;
    }
    if (frontLeftRef.current) {
      frontLeftRef.current.rotation.x = pose.frontLegAngle;
    }
    if (frontRightRef.current) {
      frontRightRef.current.rotation.x = pose.frontLegAngle * 0.86 - 0.12;
    }
    if (backLeftRef.current) {
      backLeftRef.current.rotation.x = pose.backLegAngle;
    }
    if (backRightRef.current) {
      backRightRef.current.rotation.x = pose.backLegAngle * 0.86 + 0.12;
    }

    if (isLeader && noseMatRef.current) {
      const pulse = reducedMotion
        ? 2.8
        : 2.6 + Math.sin(state.clock.elapsedTime * 5.2) * 0.7 + boostRef.current * 1.4;
      noseMatRef.current.emissiveIntensity = pulse;
    }
  });

  return (
    <group position={position} scale={scale}>
      <group ref={bodyGroupRef}>
        {/* Torso */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.13, 0.32, 6, 12]} />
          <meshStandardMaterial color="#7C4A2D" roughness={0.62} metalness={0.05} />
        </mesh>

        {/* Cream chest tuff */}
        <mesh position={[0, -0.02, 0.2]} scale={[0.85, 0.95, 0.9]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial color="#D8C3A5" roughness={0.78} />
        </mesh>

        {/* Golden festive harness collar & bell */}
        <mesh position={[0, 0.04, 0.17]} rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[0.115, 0.02, 8, 16]} />
          <meshStandardMaterial
            color="#B91C1C"
            roughness={0.4}
            emissive="#4C0505"
            emissiveIntensity={0.4}
          />
        </mesh>
        <mesh position={[0, -0.09, 0.25]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial
            color="#F6E29D"
            metalness={0.92}
            roughness={0.18}
            emissive="#F59E0B"
            emissiveIntensity={0.8}
          />
        </mesh>

        {/* Short cream-tipped tail */}
        <mesh position={[0, 0.09, -0.24]} rotation={[-0.6, 0, 0]}>
          <coneGeometry args={[0.042, 0.1, 8]} />
          <meshStandardMaterial color="#E6D5BE" roughness={0.75} />
        </mesh>

        {/* Neck & Articulated Head */}
        <group position={[0, 0.12, 0.21]} ref={headGroupRef}>
          <mesh position={[0, 0.08, 0.05]} rotation={[0.42, 0, 0]}>
            <cylinderGeometry args={[0.068, 0.092, 0.22, 10]} />
            <meshStandardMaterial color="#7C4A2D" roughness={0.62} />
          </mesh>

          {/* Cranium */}
          <mesh position={[0, 0.2, 0.1]}>
            <sphereGeometry args={[0.092, 12, 12]} />
            <meshStandardMaterial color="#7C4A2D" roughness={0.6} />
          </mesh>

          {/* Muzzle */}
          <mesh position={[0, 0.175, 0.195]} rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.046, 0.075, 6, 10]} />
            <meshStandardMaterial color="#966141" roughness={0.62} />
          </mesh>

          {/* Glowing Rudolph red nose OR dark winter nose */}
          {isLeader ? (
            <mesh position={[0, 0.185, 0.265]}>
              <sphereGeometry args={[0.042, 12, 12]} />
              <meshStandardMaterial
                ref={noseMatRef}
                color="#FF2D20"
                emissive="#FF2D20"
                emissiveIntensity={2.8}
                roughness={0.2}
                toneMapped={false}
              />
            </mesh>
          ) : (
            <mesh position={[0, 0.182, 0.26]}>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshStandardMaterial color="#1F1612" roughness={0.45} />
            </mesh>
          )}

          {/* Ears */}
          <mesh position={[-0.085, 0.24, 0.06]} rotation={[0.1, 0.3, 0.65]}>
            <coneGeometry args={[0.028, 0.085, 6]} />
            <meshStandardMaterial color="#7C4A2D" roughness={0.65} />
          </mesh>
          <mesh position={[0.085, 0.24, 0.06]} rotation={[0.1, -0.3, -0.65]}>
            <coneGeometry args={[0.028, 0.085, 6]} />
            <meshStandardMaterial color="#7C4A2D" roughness={0.65} />
          </mesh>

          {/* Branched golden-ivory antlers */}
          {([-1, 1] as const).map((side) => (
            <group
              key={side}
              position={[side * 0.055, 0.27, 0.08]}
              rotation={[-0.18, 0, side * -0.36]}
            >
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.012, 0.018, 0.22, 6]} />
                <meshStandardMaterial
                  color="#E8D2A6"
                  roughness={0.45}
                  metalness={0.25}
                  emissive="#78582A"
                  emissiveIntensity={0.25}
                />
              </mesh>
              <mesh position={[side * 0.035, 0.12, 0.03]} rotation={[0.35, 0, side * -0.6]}>
                <cylinderGeometry args={[0.008, 0.012, 0.1, 6]} />
                <meshStandardMaterial color="#E8D2A6" roughness={0.45} metalness={0.25} />
              </mesh>
              <mesh position={[side * -0.02, 0.18, -0.02]} rotation={[-0.3, 0, side * 0.45]}>
                <cylinderGeometry args={[0.007, 0.011, 0.09, 6]} />
                <meshStandardMaterial color="#E8D2A6" roughness={0.45} metalness={0.25} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Four Articulated Galloping Legs */}
        {[
          { ref: frontLeftRef, pos: [-0.075, -0.09, 0.15] as [number, number, number] },
          { ref: frontRightRef, pos: [0.075, -0.09, 0.15] as [number, number, number] },
          { ref: backLeftRef, pos: [-0.075, -0.09, -0.15] as [number, number, number] },
          { ref: backRightRef, pos: [0.075, -0.09, -0.15] as [number, number, number] },
        ].map((leg, idx) => (
          <group key={idx} position={leg.pos} ref={leg.ref}>
            <mesh position={[0, -0.11, 0]}>
              <cylinderGeometry args={[0.024, 0.018, 0.22, 8]} />
              <meshStandardMaterial color="#6B3E23" roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.225, 0.012]}>
              <cylinderGeometry args={[0.02, 0.022, 0.04, 8]} />
              <meshStandardMaterial color="#1E1713" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * 3D Santa Claus driving a crimson-and-gold sleigh pulled by 3 galloping reindeer,
 * soaring smoothly across the aurora sky with an instanced golden stardust wake.
 */
export function SantaSleigh3D({
  isMobile,
  reducedMotion,
  ambientGlow = true,
}: SantaSleigh3DProps) {
  const flightRootRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const lanternMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const hoveredRef = useRef(false);
  const boostRef = useRef(0);
  const acceleratedTimeRef = useRef(0);
  const lastSpawnDistRef = useRef(0);
  const nextParticleIdxRef = useRef(0);

  const prevWorldPos = useRef(new THREE.Vector3(-4, 5.4, -10));
  const worldPos = useRef(new THREE.Vector3());
  const localTailAnchor = useRef(new THREE.Vector3(0, -0.04, -1.02));
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Pre-allocated flat typed buffers for the 36 golden stardust wake motes
  const particleState = useMemo(() => {
    const px = new Float32Array(STARDUST_COUNT);
    const py = new Float32Array(STARDUST_COUNT);
    const pz = new Float32Array(STARDUST_COUNT);
    const vx = new Float32Array(STARDUST_COUNT);
    const vy = new Float32Array(STARDUST_COUNT);
    const vz = new Float32Array(STARDUST_COUNT);
    const age = new Float32Array(STARDUST_COUNT);
    const life = new Float32Array(STARDUST_COUNT);
    const seed = new Float32Array(STARDUST_COUNT);

    for (let i = 0; i < STARDUST_COUNT; i++) {
      age[i] = 99;
      life[i] = 1.6 + (i % 5) * 0.28;
      seed[i] = ((i * 73) % 100) / 100;
    }

    return { px, py, pz, vx, vy, vz, age, life, seed };
  }, []);

  // Seed initial stationary stardust wake when reducedMotion is active
  useEffect(() => {
    if (!reducedMotion) return;
    const pose = computeSantaSleighFlightPose(0, true, isMobile);
    const euler = new THREE.Euler(pose.pitch, pose.yaw, pose.bank, 'YXZ');
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(euler);
    const origin = new THREE.Vector3(pose.x, pose.y, pose.z).addScaledVector(dir, 1.0);

    for (let i = 0; i < STARDUST_COUNT; i++) {
      const dist = i * 0.16;
      const spreadX = Math.sin(i * 2.1) * 0.18;
      const spreadY = Math.cos(i * 1.7) * 0.14;
      particleState.px[i] = origin.x + dir.x * dist + spreadX;
      particleState.py[i] = origin.y + dir.y * dist + spreadY;
      particleState.pz[i] = origin.z + dir.z * dist;
      particleState.age[i] = (i / STARDUST_COUNT) * particleState.life[i];
    }
  }, [isMobile, particleState, reducedMotion]);

  // Curved brass sleigh runners & golden rein harnesses
  const customGeometries = useMemo(() => {
    const createRunnerGeometry = (xOffset: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOffset, -0.25, -0.98),
        new THREE.Vector3(xOffset, -0.34, -0.58),
        new THREE.Vector3(xOffset, -0.34, 0.05),
        new THREE.Vector3(xOffset, -0.22, 0.42),
        new THREE.Vector3(xOffset, -0.02, 0.56),
        new THREE.Vector3(xOffset, 0.1, 0.44),
      ]);
      return new THREE.TubeGeometry(curve, 24, 0.022, 7, false);
    };

    const createReinGeometry = (
      start: [number, number, number],
      mid: [number, number, number],
      end: [number, number, number]
    ) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...start),
        new THREE.Vector3(...mid),
        new THREE.Vector3(...end),
      ]);
      return new THREE.TubeGeometry(curve, 14, 0.0085, 5, false);
    };

    return {
      leftRunner: createRunnerGeometry(-0.27),
      rightRunner: createRunnerGeometry(0.27),
      leftWingRein: createReinGeometry([-0.14, 0.12, -0.15], [-0.22, 0.02, 0.48], [-0.34, 0.07, 1.24]),
      rightWingRein: createReinGeometry([0.14, 0.12, -0.15], [0.22, 0.02, 0.48], [0.34, 0.07, 1.24]),
      leftLeadRein: createReinGeometry([-0.34, 0.07, 1.32], [-0.18, 0.05, 1.62], [-0.06, 0.17, 1.94]),
      rightLeadRein: createReinGeometry([0.34, 0.07, 1.32], [0.18, 0.05, 1.62], [0.06, 0.17, 1.94]),
    };
  }, []);

  useEffect(() => {
    return () => {
      customGeometries.leftRunner.dispose();
      customGeometries.rightRunner.dispose();
      customGeometries.leftWingRein.dispose();
      customGeometries.rightWingRein.dispose();
      customGeometries.leftLeadRein.dispose();
      customGeometries.rightLeadRein.dispose();
    };
  }, [customGeometries]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    boostRef.current = 1.0;
    christmasAudio.playChime('star');
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);

    // Decay click speed/glow boost smoothly
    const targetBoost = hoveredRef.current ? 0.35 : 0;
    boostRef.current = THREE.MathUtils.lerp(boostRef.current, targetBoost, Math.min(1, dt * 3.5));

    if (!reducedMotion) {
      acceleratedTimeRef.current += dt * (1 + boostRef.current * 0.9);
    }

    const pose = computeSantaSleighFlightPose(
      acceleratedTimeRef.current,
      reducedMotion,
      isMobile
    );

    if (flightRootRef.current) {
      flightRootRef.current.position.set(pose.x, pose.y, pose.z);
      flightRootRef.current.rotation.set(pose.pitch, pose.yaw, pose.bank, 'YXZ');
      const sleighScale = isMobile ? 0.64 : 0.78;
      flightRootRef.current.scale.setScalar(sleighScale);

      if (trailRef.current) {
        if (!reducedMotion) {
          // Convert sleigh tail anchor into world space for stardust spawning
          worldPos.current.copy(localTailAnchor.current);
          flightRootRef.current.localToWorld(worldPos.current);

          const moved = prevWorldPos.current.distanceTo(worldPos.current);
          lastSpawnDistRef.current += moved;
          prevWorldPos.current.copy(worldPos.current);

          const spawnSpacing = boostRef.current > 0.25 ? 0.08 : 0.16;
          if (lastSpawnDistRef.current >= spawnSpacing) {
            lastSpawnDistRef.current = 0;
            const idx = nextParticleIdxRef.current;
            nextParticleIdxRef.current = (idx + 1) % STARDUST_COUNT;

            const jitterSeed = particleState.seed[idx];
            particleState.px[idx] = worldPos.current.x + (jitterSeed - 0.5) * 0.26;
            particleState.py[idx] = worldPos.current.y + ((jitterSeed * 3.7) % 1 - 0.5) * 0.22;
            particleState.pz[idx] = worldPos.current.z + ((jitterSeed * 5.3) % 1 - 0.5) * 0.2;
            particleState.vx[idx] = (jitterSeed - 0.5) * 0.35;
            particleState.vy[idx] = 0.08 + jitterSeed * 0.22;
            particleState.vz[idx] = (jitterSeed - 0.5) * 0.28;
            particleState.age[idx] = 0;
            particleState.life[idx] = 1.45 + jitterSeed * 0.75;
          }
        }

        for (let i = 0; i < STARDUST_COUNT; i++) {
          if (!reducedMotion) {
            particleState.age[i] += dt;
          }
          const age = particleState.age[i];
          const life = particleState.life[i];

          if (age >= life) {
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.0001);
          } else {
            if (!reducedMotion) {
              particleState.px[i] += particleState.vx[i] * dt;
              particleState.py[i] += particleState.vy[i] * dt;
              particleState.pz[i] += particleState.vz[i] * dt;
            }
            const progress = age / life;
            const fade = Math.sin(Math.min(1, progress) * Math.PI);
            const starSize = (0.045 + boostRef.current * 0.025) * fade * (0.7 + particleState.seed[i] * 0.7);
            dummy.position.set(particleState.px[i], particleState.py[i], particleState.pz[i]);
            dummy.rotation.set(
              age * 2.2 + particleState.seed[i] * 4,
              age * 1.8,
              particleState.seed[i] * 3
            );
            dummy.scale.setScalar(Math.max(0.001, starSize));
          }
          dummy.updateMatrix();
          trailRef.current.setMatrixAt(i, dummy.matrix);
        }
        trailRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    if (lanternMatRef.current) {
      const shimmer = reducedMotion
        ? 2.2
        : (ambientGlow ? 2.3 : 1.7) + Math.sin(state.clock.elapsedTime * 3.8) * 0.45 + boostRef.current;
      lanternMatRef.current.emissiveIntensity = shimmer;
    }
  });

  return (
    <group>
      {/* Golden Stardust Ribbon Trail */}
      <instancedMesh ref={trailRef} args={[undefined, undefined, STARDUST_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#FFF3C4"
          emissive="#F6D365"
          emissiveIntensity={2.6}
          roughness={0.2}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Moving Flight Group (local +Z is forward direction) */}
      <group
        ref={flightRootRef}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hoveredRef.current = false;
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Sleigh Assembly */}
        <group position={[0, 0, -0.52]}>
          {/* Twin Curved Gold Runners & Struts */}
          <mesh geometry={customGeometries.leftRunner}>
            <meshStandardMaterial
              color="#F6E29D"
              metalness={0.92}
              roughness={0.18}
              emissive="#9C6E18"
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh geometry={customGeometries.rightRunner}>
            <meshStandardMaterial
              color="#F6E29D"
              metalness={0.92}
              roughness={0.18}
              emissive="#9C6E18"
              emissiveIntensity={0.45}
            />
          </mesh>

          {([-0.27, 0.27] as const).map((rx) =>
            ([-0.34, 0.14] as const).map((rz) => (
              <mesh key={`${rx}-${rz}`} position={[rx, -0.24, rz]}>
                <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
                <meshStandardMaterial color="#E5BE5C" metalness={0.88} roughness={0.22} />
              </mesh>
            ))
          )}

          {/* Crimson Lacquered Sleigh Chassis */}
          <mesh position={[0, -0.05, -0.06]}>
            <boxGeometry args={[0.56, 0.24, 0.88]} />
            <meshStandardMaterial
              color="#9E121B"
              roughness={0.24}
              metalness={0.22}
              emissive="#3F060A"
              emissiveIntensity={0.35}
            />
          </mesh>

          {/* Elevated Swept Backrest */}
          <mesh position={[0, 0.16, -0.42]} rotation={[-0.28, 0, 0]}>
            <boxGeometry args={[0.58, 0.34, 0.11]} />
            <meshStandardMaterial
              color="#9E121B"
              roughness={0.24}
              metalness={0.22}
              emissive="#3F060A"
              emissiveIntensity={0.35}
            />
          </mesh>

          {/* Curved Front Prow */}
          <mesh position={[0, 0.05, 0.39]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.56, 0.28, 0.1]} />
            <meshStandardMaterial color="#9E121B" roughness={0.24} metalness={0.22} />
          </mesh>

          {/* Champagne Gold Rim Trim Rails */}
          {([-0.29, 0.29] as const).map((sideX) => (
            <mesh key={sideX} position={[sideX, 0.08, -0.06]}>
              <boxGeometry args={[0.036, 0.045, 0.92]} />
              <meshStandardMaterial
                color="#F6E29D"
                metalness={0.92}
                roughness={0.18}
                emissive="#9C6E18"
                emissiveIntensity={0.45}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.33, -0.47]} rotation={[-0.28, 0, 0]}>
            <boxGeometry args={[0.62, 0.045, 0.12]} />
            <meshStandardMaterial color="#F6E29D" metalness={0.92} roughness={0.18} />
          </mesh>

          {/* Front Brass Bow Lantern */}
          <mesh position={[0, 0.2, 0.44]}>
            <cylinderGeometry args={[0.052, 0.044, 0.11, 8]} />
            <meshStandardMaterial
              ref={lanternMatRef}
              color="#FFE599"
              emissive="#FFB732"
              emissiveIntensity={2.3}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>

          {/* Overflowing Gift Sack & Wrapped Presents */}
          <mesh position={[-0.08, 0.18, -0.25]} scale={[1.1, 1.22, 1.0]}>
            <sphereGeometry args={[0.21, 12, 12]} />
            <meshStandardMaterial color="#6D1225" roughness={0.68} />
          </mesh>
          <mesh position={[0.14, 0.2, -0.26]} rotation={[0.2, 0.4, -0.15]}>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshStandardMaterial color="#0D6E4E" roughness={0.35} metalness={0.15} />
          </mesh>
          <mesh position={[0.04, 0.28, -0.18]} rotation={[-0.15, -0.35, 0.2]}>
            <boxGeometry args={[0.13, 0.13, 0.13]} />
            <meshStandardMaterial color="#E5BE5C" roughness={0.25} metalness={0.75} />
          </mesh>

          {/* Seated Santa Claus */}
          <group position={[0.02, 0.1, 0.09]}>
            {/* Torso / Coat */}
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.13, 0.17, 0.3, 12]} />
              <meshStandardMaterial color="#B91C1C" roughness={0.55} />
            </mesh>
            {/* White fur collar */}
            <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.12, 0.036, 8, 16]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.8} />
            </mesh>
            {/* Gold buckle belt */}
            <mesh position={[0, 0.07, 0]}>
              <cylinderGeometry args={[0.162, 0.166, 0.055, 12]} />
              <meshStandardMaterial color="#181210" roughness={0.45} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.36, 0.01]}>
              <sphereGeometry args={[0.11, 12, 12]} />
              <meshStandardMaterial color="#F7C7A3" roughness={0.62} />
            </mesh>
            {/* Fluffy White Beard */}
            <mesh position={[0, 0.29, 0.085]} rotation={[0.35, 0, 0]}>
              <coneGeometry args={[0.095, 0.16, 10]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.82} />
            </mesh>
            {/* Red Santa Hat & Pompom */}
            <mesh position={[0, 0.44, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.105, 0.03, 8, 14]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.52, -0.03]} rotation={[-0.45, 0, 0]}>
              <coneGeometry args={[0.105, 0.22, 10]} />
              <meshStandardMaterial color="#B91C1C" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.59, -0.1]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.82} />
            </mesh>
            {/* Left & Right Reins-Holding Arms */}
            {([-1, 1] as const).map((side) => (
              <group
                key={side}
                position={[side * 0.15, 0.22, 0.04]}
                rotation={[0.75, 0, side * -0.18]}
              >
                <mesh position={[0, -0.08, 0.06]}>
                  <cylinderGeometry args={[0.042, 0.036, 0.2, 8]} />
                  <meshStandardMaterial color="#B91C1C" roughness={0.55} />
                </mesh>
                <mesh position={[0, -0.18, 0.08]}>
                  <sphereGeometry args={[0.04, 8, 8]} />
                  <meshStandardMaterial color="#FFFDF7" roughness={0.78} />
                </mesh>
              </group>
            ))}
          </group>
        </group>

        {/* Golden Harness Reins connecting Sleigh to Reindeer Team */}
        <mesh geometry={customGeometries.leftWingRein}>
          <meshStandardMaterial color="#F6E29D" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh geometry={customGeometries.rightWingRein}>
          <meshStandardMaterial color="#F6E29D" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh geometry={customGeometries.leftLeadRein}>
          <meshStandardMaterial color="#F6E29D" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh geometry={customGeometries.rightLeadRein}>
          <meshStandardMaterial color="#F6E29D" metalness={0.85} roughness={0.22} />
        </mesh>

        {/* 3 Galloping Reindeer in V-Formation (+Z Ahead) */}
        <ReindeerUnit
          position={[-0.34, 0.02, 1.12]}
          scale={0.94}
          phaseOffset={0.4}
          reducedMotion={reducedMotion}
          boostRef={boostRef}
        />
        <ReindeerUnit
          position={[0.34, 0.02, 1.12]}
          scale={0.94}
          phaseOffset={1.35}
          reducedMotion={reducedMotion}
          boostRef={boostRef}
        />
        <ReindeerUnit
          position={[0, 0.12, 1.84]}
          scale={1.04}
          phaseOffset={2.2}
          isLeader
          reducedMotion={reducedMotion}
          boostRef={boostRef}
        />
      </group>
    </group>
  );
}
