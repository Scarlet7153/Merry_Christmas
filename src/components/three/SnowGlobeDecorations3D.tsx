import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Resolves the pedestal rim inscription from the URL `?to=` query parameter,
 * falling back to a classic celebratory inscription when none is provided.
 */
export function parseRecipientInscription(search = ''): string {
  const safeSearch =
    search || (typeof window !== 'undefined' ? window.location.search : '');
  const params = new URLSearchParams(safeSearch);
  const rawRecipient = (params.get('to') ?? '').trim();
  if (!rawRecipient) {
    return '★ MERRY CHRISTMAS 2026 ★';
  }
  const cleanName = rawRecipient.replace(/\s+/g, ' ').slice(0, 18).toUpperCase();
  return `★ MERRY CHRISTMAS 2026 · TO ${cleanName} ★`;
}

/**
 * Computes chase illumination wave (0..1) and RGB hex palette index for pedestal LEDs.
 */
export function computeLedChaseSample(
  ledIndex: number,
  totalLeds: number,
  elapsedSeconds: number,
  reducedMotion: boolean
): { brightness: number; colorIndex: number } {
  const safeTotal = Math.max(1, totalLeds);
  const norm = ledIndex / safeTotal;
  const colorIndex = ledIndex % 4;
  if (reducedMotion) {
    return { brightness: 0.72, colorIndex };
  }
  // Double-headed smooth chase wave revolving slowly around 360°
  const phase = norm * Math.PI * 4 - elapsedSeconds * 2.2;
  const primaryWave = 0.5 + 0.5 * Math.sin(phase);
  const shimmer = 0.85 + 0.15 * Math.sin(elapsedSeconds * 3.1 + ledIndex * 0.8);
  return {
    brightness: (0.34 + Math.pow(primaryWave, 2.4) * 0.66) * shimmer,
    colorIndex,
  };
}

/**
 * Asynchronous warm candle flicker intensity (0.55..1.05) for castle windows.
 */
export function computeCastleWindowFlicker(
  windowIndex: number,
  elapsedSeconds: number,
  reducedMotion: boolean
): number {
  if (reducedMotion) return 0.9;
  const t = elapsedSeconds;
  const waveA = Math.sin(t * 2.7 + windowIndex * 1.93);
  const waveB = Math.sin(t * 5.9 + windowIndex * 3.47) * 0.45;
  return THREE.MathUtils.clamp(0.82 + (waveA + waveB) * 0.16, 0.54, 1.05);
}

/**
 * Computes spiral coordinates along the cathedral tree helix for fairy lights.
 */
export function computeTreeFairyLightPositions(count = 32): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  const turns = 3.4;
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const angle = t * turns * Math.PI * 2 + 0.18;
    const y = 0.16 + t * 0.72;
    const r = THREE.MathUtils.lerp(0.358, 0.088, Math.pow(t, 0.92));
    const sag = Math.sin(t * turns * Math.PI * 2) * 0.015;
    pts.push([Math.cos(angle) * r, y + sag, Math.sin(angle) * r]);
  }
  return pts;
}

function createCandyCaneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = '#C81E2B';
    for (let y = -64; y < 192; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(64, y + 32);
      ctx.lineTo(64, y + 48);
      ctx.lineTo(0, y + 16);
      ctx.lineTo(0, y);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEngravedRimBandTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 112);
    bg.addColorStop(0, '#B88D22');
    bg.addColorStop(0.25, '#F6DE8D');
    bg.addColorStop(0.5, '#FFF0BA');
    bg.addColorStop(0.78, '#D7AB38');
    bg.addColorStop(1, '#A67D1A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 112);

    ctx.strokeStyle = '#4B3107';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(1024, 12);
    ctx.moveTo(0, 100);
    ctx.lineTo(1024, 100);
    ctx.stroke();

    ctx.fillStyle = '#2B1903';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 34px Georgia, "Times New Roman", serif';
    ctx.fillText(text, 512, 57);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Upgraded classic Snow Globe Snowman with charcoal eyes, smile dots, coal coat buttons,
 * carrot nose, layered flowing red wool scarf, twig arms, and top hat with crimson band.
 */
export function ChaletSnowman3D({
  position,
  rotationY = 0,
  scale = 1,
  snowMap,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  snowMap?: THREE.Texture;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Snow body tiers */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <sphereGeometry args={[0.074, 16, 14]} />
        <meshStandardMaterial map={snowMap} color="#F5F9FE" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <sphereGeometry args={[0.053, 16, 14]} />
        <meshStandardMaterial map={snowMap} color="#F7FAFF" roughness={0.56} />
      </mesh>
      <mesh position={[0, 0.222, 0]} castShadow>
        <sphereGeometry args={[0.039, 14, 12]} />
        <meshStandardMaterial map={snowMap} color="#FFFFFF" roughness={0.54} />
      </mesh>

      {/* Charcoal eyes */}
      {([-0.014, 0.014] as const).map((ex, i) => (
        <mesh key={i} position={[ex, 0.232, 0.035]}>
          <sphereGeometry args={[0.0055, 8, 8]} />
          <meshStandardMaterial color="#111827" roughness={0.5} />
        </mesh>
      ))}
      {/* Rosy winter cheeks */}
      {([-0.022, 0.022] as const).map((cx, i) => (
        <mesh key={i} position={[cx, 0.218, 0.032]}>
          <sphereGeometry args={[0.005, 6, 6]} />
          <meshStandardMaterial color="#F87171" roughness={0.65} />
        </mesh>
      ))}
      {/* Charcoal coat buttons */}
      {[0.158, 0.132, 0.095].map((by, i) => (
        <mesh key={i} position={[0, by, i < 2 ? 0.051 : 0.068]}>
          <sphereGeometry args={[0.006, 8, 8]} />
          <meshStandardMaterial color="#111827" roughness={0.55} />
        </mesh>
      ))}

      {/* Red knitted scarf ring + draped tail */}
      <mesh position={[0, 0.186, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.04, 0.012, 8, 16]} />
        <meshStandardMaterial color="#C81E1E" roughness={0.62} />
      </mesh>
      <mesh position={[0.025, 0.145, 0.036]} rotation={[0.2, 0, -0.22]}>
        <boxGeometry args={[0.02, 0.068, 0.012]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.62} />
      </mesh>

      {/* Carrot nose */}
      <mesh position={[0, 0.222, 0.047]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.008, 0.035, 8]} />
        <meshStandardMaterial color="#EA580C" roughness={0.58} />
      </mesh>

      {/* Twig arms */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * 0.068, 0.165, 0.01]}
          rotation={[0.2, 0, side * -0.82]}
        >
          <cylinderGeometry args={[0.0035, 0.005, 0.075, 6]} />
          <meshStandardMaterial color="#4A2E1B" roughness={0.85} />
        </mesh>
      ))}

      {/* Top hat with crimson ribbon band */}
      <mesh position={[0, 0.244, 0]}>
        <cylinderGeometry args={[0.044, 0.044, 0.008, 14]} />
        <meshStandardMaterial color="#181F2C" roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.252, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.012, 12]} />
        <meshStandardMaterial color="#C81E1E" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.268, 0]}>
        <cylinderGeometry args={[0.025, 0.026, 0.038, 12]} />
        <meshStandardMaterial color="#181F2C" roughness={0.52} />
      </mesh>
    </group>
  );
}

/**
 * Six glossy red-and-white striped candy canes lining the cobblestone approach to the castle gate.
 */
export function CandyCanesCastlePath() {
  const candyTex = useMemo(() => createCandyCaneTexture(), []);
  const caneGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.105, 0),
      new THREE.Vector3(0.012, 0.145, 0),
      new THREE.Vector3(0.036, 0.15, 0),
      new THREE.Vector3(0.052, 0.125, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.012, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      candyTex.dispose();
      caneGeo.dispose();
    };
  }, [candyTex, caneGeo]);

  const placements: Array<{ pos: [number, number, number]; rotY: number; tilt: number }> = [
    { pos: [-0.21, 0.02, 0.16], rotY: 0.35, tilt: 0.06 },
    { pos: [0.21, 0.02, 0.16], rotY: Math.PI - 0.35, tilt: -0.06 },
    { pos: [-0.26, 0.01, 0.31], rotY: 0.18, tilt: 0.05 },
    { pos: [0.26, 0.01, 0.31], rotY: Math.PI - 0.18, tilt: -0.05 },
    { pos: [-0.24, 0.01, 0.46], rotY: 0.28, tilt: 0.04 },
    { pos: [0.24, 0.01, 0.46], rotY: Math.PI - 0.28, tilt: -0.04 },
  ];

  return (
    <group>
      {placements.map((c, idx) => (
        <mesh
          key={idx}
          geometry={caneGeo}
          position={c.pos}
          rotation={[0, c.rotY, c.tilt]}
          castShadow
        >
          <meshPhysicalMaterial
            map={candyTex}
            roughness={0.22}
            clearcoat={0.85}
            clearcoatRoughness={0.14}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Evergreen Christmas wreath with red winter berries & crimson bow mounted over the castle gate.
 */
export function CastleGateWreath({
  position = [0, 0.195, 0.186],
}: {
  position?: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh>
        <torusGeometry args={[0.046, 0.015, 10, 18]} />
        <meshStandardMaterial color="#0A5C43" roughness={0.72} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.012]}>
            <sphereGeometry args={[0.0085, 8, 8]} />
            <meshStandardMaterial color="#D91E2A" roughness={0.26} metalness={0.15} />
          </mesh>
        );
      })}
      {/* Tiny crimson ribbon bow at bottom of wreath */}
      <mesh position={[-0.014, -0.052, 0.014]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.026, 0.014, 0.008]} />
        <meshStandardMaterial color="#C81E1E" roughness={0.45} />
      </mesh>
      <mesh position={[0.014, -0.052, 0.014]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.026, 0.014, 0.008]} />
        <meshStandardMaterial color="#C81E1E" roughness={0.45} />
      </mesh>
    </group>
  );
}

/**
 * Mirror-like glowing frozen skating pond nestled in the snow with skate etchings and perimeter lamps.
 */
export function FrozenIceSkatingPond({
  snowMap,
  glowSprite,
}: {
  snowMap: THREE.Texture;
  glowSprite: THREE.Texture;
}) {
  return (
    <group position={[0, -0.84, 0]} rotation={[0, -Math.PI / 3, 0]}>
      <group position={[0, 0.015, 0.88]}>
        {/* Raised snow rim hugging the pond */}
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.38, 0.92, 1]} receiveShadow>
          <ringGeometry args={[0.25, 0.31, 32]} />
          <meshStandardMaterial map={snowMap} color="#EEF5FD" roughness={0.6} />
        </mesh>

        {/* Reflective alpine ice surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.34, 0.88, 1]} receiveShadow>
          <circleGeometry args={[0.26, 32]} />
          <meshPhysicalMaterial
            color="#8ECAF8"
            roughness={0.04}
            metalness={0.42}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={2.3}
          />
        </mesh>

        {/* Delicate white figure-eight skate marks on ice */}
        <mesh position={[0.04, 0.003, -0.02]} rotation={[-Math.PI / 2, 0, 0.3]}>
          <ringGeometry args={[0.068, 0.074, 24]} />
          <meshBasicMaterial color="#DDF2FF" transparent opacity={0.48} />
        </mesh>
        <mesh position={[-0.06, 0.003, 0.025]} rotation={[-Math.PI / 2, 0, -0.2]}>
          <ringGeometry args={[0.054, 0.059, 24]} />
          <meshBasicMaterial color="#DDF2FF" transparent opacity={0.42} />
        </mesh>

        {/* Pond-side lantern lighting up ice reflections */}
        <group position={[-0.31, 0, -0.08]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.015, 0.28, 8]} />
            <meshStandardMaterial color="#1D2430" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.29, 0]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshBasicMaterial color="#FFE5A3" toneMapped={false} />
          </mesh>
          <sprite position={[0, 0.29, 0]} scale={[0.22, 0.22, 0.22]}>
            <spriteMaterial map={glowSprite} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>

        {/* Happy Snowman skating beside the frozen pond */}
        <ChaletSnowman3D position={[0.28, 0.01, 0.09]} rotationY={-0.6} scale={0.92} snowMap={snowMap} />
      </group>
    </group>
  );
}

/**
 * Miniature parked red-and-gold Santa sleigh with 2 reindeer resting on the snow
 * between the Castle and Alpine Village sectors.
 */
export function RestingSleighAndReindeer() {
  const runnerGeo = useMemo(() => {
    const createRunner = (xOffset: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOffset, 0.015, -0.11),
        new THREE.Vector3(xOffset, 0.012, 0.02),
        new THREE.Vector3(xOffset, 0.04, 0.095),
        new THREE.Vector3(xOffset, 0.075, 0.075),
      ]);
      return new THREE.TubeGeometry(curve, 14, 0.007, 6, false);
    };
    return {
      left: createRunner(-0.07),
      right: createRunner(0.07),
    };
  }, []);

  useEffect(() => {
    return () => {
      runnerGeo.left.dispose();
      runnerGeo.right.dispose();
    };
  }, [runnerGeo]);

  return (
    <group position={[0, -0.84, 0]} rotation={[0, Math.PI / 3, 0]}>
      <group position={[0, 0.02, 0.88]} rotation={[0, 0.52, 0]}>
        {/* Parked Crimson & Gold Sleigh */}
        <group position={[-0.08, 0, -0.04]}>
          <mesh geometry={runnerGeo.left}>
            <meshStandardMaterial color="#F6E29D" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh geometry={runnerGeo.right}>
            <meshStandardMaterial color="#F6E29D" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.068, -0.01]} castShadow>
            <boxGeometry args={[0.14, 0.068, 0.19]} />
            <meshStandardMaterial color="#9E121B" roughness={0.3} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.105, -0.09]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.145, 0.08, 0.032]} />
            <meshStandardMaterial color="#9E121B" roughness={0.3} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.102, -0.01]}>
            <boxGeometry args={[0.148, 0.012, 0.198]} />
            <meshStandardMaterial color="#F6E29D" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* Mini wrapped gift & toy sack inside parked sleigh */}
          <mesh position={[-0.02, 0.118, -0.03]} scale={[1, 1.15, 1]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color="#6D1225" roughness={0.68} />
          </mesh>
          <mesh position={[0.032, 0.12, -0.015]} rotation={[0.1, 0.4, 0]}>
            <boxGeometry args={[0.042, 0.042, 0.042]} />
            <meshStandardMaterial color="#0D6E4E" roughness={0.38} />
          </mesh>
        </group>

        {/* Two Miniature Resting Reindeer */}
        {[
          { pos: [0.02, 0, 0.16] as [number, number, number], headPitch: 0.35, isRudolph: false },
          { pos: [0.15, 0, 0.18] as [number, number, number], headPitch: -0.05, isRudolph: true },
        ].map((deer, idx) => (
          <group key={idx} position={deer.pos} rotation={[0, idx === 0 ? -0.15 : 0.1, 0]}>
            {/* Torso */}
            <mesh position={[0, 0.068, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.028, 0.065, 6, 10]} />
              <meshStandardMaterial color="#7C4A2D" roughness={0.65} />
            </mesh>
            {/* Red Collar */}
            <mesh position={[0, 0.078, 0.036]} rotation={[Math.PI / 2.4, 0, 0]}>
              <torusGeometry args={[0.024, 0.006, 6, 12]} />
              <meshStandardMaterial color="#C81E1E" roughness={0.45} />
            </mesh>
            {/* Neck & Head */}
            <group position={[0, 0.088, 0.042]} rotation={[deer.headPitch, 0, 0]}>
              <mesh position={[0, 0.024, 0.012]} rotation={[0.35, 0, 0]}>
                <cylinderGeometry args={[0.015, 0.02, 0.046, 8]} />
                <meshStandardMaterial color="#7C4A2D" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.048, 0.024]}>
                <sphereGeometry args={[0.021, 10, 10]} />
                <meshStandardMaterial color="#7C4A2D" roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.045, 0.044]}>
                <sphereGeometry args={[0.009, 8, 8]} />
                {deer.isRudolph ? (
                  <meshStandardMaterial
                    color="#FF2D20"
                    emissive="#FF2D20"
                    emissiveIntensity={2.4}
                    toneMapped={false}
                  />
                ) : (
                  <meshStandardMaterial color="#1F1612" roughness={0.5} />
                )}
              </mesh>
              {/* Small branched gold antlers */}
              {([-1, 1] as const).map((side) => (
                <mesh
                  key={side}
                  position={[side * 0.014, 0.075, 0.02]}
                  rotation={[-0.15, 0, side * -0.42]}
                >
                  <cylinderGeometry args={[0.003, 0.004, 0.045, 6]} />
                  <meshStandardMaterial color="#E8D2A6" roughness={0.45} />
                </mesh>
              ))}
            </group>
            {/* 4 Standing Legs */}
            {[-0.016, 0.016].map((lx) =>
              [-0.03, 0.03].map((lz) => (
                <mesh key={`${lx}-${lz}`} position={[lx, 0.03, lz]}>
                  <cylinderGeometry args={[0.0055, 0.0045, 0.055, 6]} />
                  <meshStandardMaterial color="#6B3E23" roughness={0.68} />
                </mesh>
              ))
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Multi-color twinkling fairy lights spiraling cleanly along the giant cathedral pine tree.
 */
export function TreeFairyLightsHelix({ reducedMotion }: { reducedMotion: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const points = useMemo(() => computeTreeFairyLightPositions(32), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const palette = useMemo(
    () => [
      new THREE.Color('#FFD966'), // Warm Gold
      new THREE.Color('#FF4D6D'), // Ruby Red
      new THREE.Color('#34D399'), // Emerald Green
      new THREE.Color('#7DD3FC'), // Winter Cyan
    ],
    []
  );

  useEffect(() => {
    if (!meshRef.current) return;
    points.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, palette[i % palette.length]);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [dummy, palette, points]);

  useFrame((state) => {
    if (!meshRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < points.length; i++) {
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.8 + i * 1.45));
      tempColor.copy(palette[i % palette.length]).multiplyScalar(0.75 + pulse * 1.55);
      meshRef.current.setColorAt(i, tempColor);
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[0.016, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Rich crimson velvet ribbon bow with gold trim centered at the front brass collar of the pedestal.
 */
export function PedestalFrontVelvetBow() {
  const ribbonTails = useMemo(() => {
    const mkTail = (side: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, 0, 0),
        new THREE.Vector3(side * 0.11, -0.09, 0.025),
        new THREE.Vector3(side * 0.17, -0.21, -0.045),
      ]);
      return new THREE.TubeGeometry(curve, 12, 0.024, 6, false);
    };
    return { left: mkTail(-1), right: mkTail(1) };
  }, []);

  useEffect(() => {
    return () => {
      ribbonTails.left.dispose();
      ribbonTails.right.dispose();
    };
  }, [ribbonTails]);

  return (
    <group position={[0, -1.03, 1.805]}>
      {/* Left & Right Sculpted Velvet Loops */}
      <mesh position={[-0.125, 0.028, 0.012]} rotation={[0.15, 0.28, -0.24]} scale={[1.35, 0.88, 0.65]} castShadow>
        <torusGeometry args={[0.085, 0.036, 12, 22]} />
        <meshStandardMaterial color="#8B0018" roughness={0.62} metalness={0.08} />
      </mesh>
      <mesh position={[0.125, 0.028, 0.012]} rotation={[0.15, -0.28, 0.24]} scale={[1.35, 0.88, 0.65]} castShadow>
        <torusGeometry args={[0.085, 0.036, 12, 22]} />
        <meshStandardMaterial color="#8B0018" roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Center Velvet Knot & Champagne Gold Jewelled Buckle */}
      <mesh position={[0, 0.016, 0.042]} castShadow>
        <sphereGeometry args={[0.062, 14, 14]} />
        <meshStandardMaterial color="#9E0B22" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.016, 0.098]}>
        <octahedronGeometry args={[0.022, 0]} />
        <meshStandardMaterial color="#F6E29D" metalness={0.92} roughness={0.14} />
      </mesh>

      {/* Draped Velvet Tails */}
      <mesh geometry={ribbonTails.left} castShadow>
        <meshStandardMaterial color="#7D0015" roughness={0.64} />
      </mesh>
      <mesh geometry={ribbonTails.right} castShadow>
        <meshStandardMaterial color="#7D0015" roughness={0.64} />
      </mesh>
    </group>
  );
}

/**
 * Engraved brushed-brass ring band wrapping the pedestal's lower flare
 * with "MERRY CHRISTMAS 2026" (and optional recipient name).
 */
export function PedestalEngravedRimBand({ inscription }: { inscription: string }) {
  const rimTex = useMemo(() => createEngravedRimBandTexture(inscription), [inscription]);

  useEffect(() => {
    return () => rimTex.dispose();
  }, [rimTex]);

  return (
    <mesh position={[0, -1.665, 0]}>
      <cylinderGeometry args={[1.805, 1.915, 0.145, 72, 1, true]} />
      <meshStandardMaterial
        map={rimTex}
        metalness={0.76}
        roughness={0.26}
        envMapIntensity={1.55}
      />
    </mesh>
  );
}

/**
 * 42 warm festive micro-LED bulbs chasing slowly around the pedestal collar rim.
 */
export function PedestalChaseLedRing({ reducedMotion }: { reducedMotion: boolean }) {
  const count = 42;
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const palette = useMemo(
    () => [
      new THREE.Color('#FFF0B8'), // Warm Champagne
      new THREE.Color('#F59E0B'), // Amber Gold
      new THREE.Color('#FB7185'), // Festive Rose
      new THREE.Color('#34D399'), // Emerald Pine
    ],
    []
  );

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.812, -1.022, Math.sin(a) * 1.812);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, palette[i % palette.length]);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [count, dummy, palette]);

  useFrame((state) => {
    if (!meshRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const sample = computeLedChaseSample(i, count, t, reducedMotion);
      tempColor
        .copy(palette[sample.colorIndex])
        .multiplyScalar(0.55 + sample.brightness * 1.45);
      meshRef.current.setColorAt(i, tempColor);
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.022, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
