import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getChristmasPBRTextures, sampleAlpineHeight } from './pbrTextures';
import { sampleBackgroundSkiSlopeY } from './SkiingSnowman3D';

const PATH_WAYPOINTS: Array<[number, number]> = [
  [-3.2, 1.55],
  [-4.2, -1.2],
  [-4.72, -4.4],
  [-4.68, -8.2],
  [-4.58, -11.4],
  [-4.6, -13.6],
  [-4.6, -15.0],
];

/**
 * Samples seamless terrain elevation along the winding Castle trail so flagstones,
 * bollard lanterns, and ascending castle steps stay grounded with zero floating gaps.
 */
export function sampleCastlePathElevation(x: number, z: number): number {
  const valleyY = -2.56 + sampleAlpineHeight(x, z);
  const skiSlopeY = sampleBackgroundSkiSlopeY(x, z);
  const plazaMin = z > -3.0 && Math.abs(x) < 4.4 ? -2.52 : -2.56;
  const climbBlend = z < -11.6 ? THREE.MathUtils.smoothstep(-z, 11.6, 15.0) * 1.15 : 0;
  return Math.max(plazaMin, valleyY, skiSlopeY) + climbBlend;
}

const STONE_COUNT = 34;
const BOLLARD_COUNT = 12;
const FENCE_POST_COUNT = 8;

/**
 * Scenic cobblestone & lantern-lit winding pathway branching left of the Christmas Tree
 * toward the Illuminated Castle, paired with a rustic winter fence, warm sleigh, and
 * alpine signpost filling the left winter valley.
 */
export function HeroLeftVillageDetails() {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const stonesRef = useRef<THREE.InstancedMesh | null>(null);
  const postsRef = useRef<THREE.InstancedMesh | null>(null);
  const bulbsRef = useRef<THREE.InstancedMesh | null>(null);
  const fenceRef = useRef<THREE.InstancedMesh | null>(null);

  const pathCurve = useMemo(() => {
    const pts = PATH_WAYPOINTS.map(
      ([x, z]) => new THREE.Vector3(x, sampleCastlePathElevation(x, z) + 0.035, z)
    );
    return new THREE.CatmullRomCurve3(pts);
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();

    // 1. Stepping stone flagstones along the curve
    if (stonesRef.current) {
      const darkSlate = new THREE.Color('#6F8199');
      const lightSlate = new THREE.Color('#8BA0BA');

      for (let i = 0; i < STONE_COUNT; i++) {
        const t = i / (STONE_COUNT - 1);
        const pos = pathCurve.getPointAt(t);
        pathCurve.getTangentAt(t, tangent);
        const yaw = Math.atan2(tangent.x, tangent.z);
        const pitch = -Math.asin(THREE.MathUtils.clamp(tangent.y, -0.7, 0.7));
        const lateralJitter = ((i % 2 === 0 ? 1 : -1) * 0.08) + Math.sin(i * 2.1) * 0.04;

        side.set(-tangent.z, 0, tangent.x).normalize();
        dummy.position.set(
          pos.x + side.x * lateralJitter,
          pos.y,
          pos.z + side.z * lateralJitter
        );
        dummy.rotation.set(pitch, yaw + Math.sin(i * 1.7) * 0.14, 0);
        const width = THREE.MathUtils.lerp(0.95, 1.15, t);
        dummy.scale.set(width, 0.075, 0.44);
        dummy.updateMatrix();
        stonesRef.current.setMatrixAt(i, dummy.matrix);
        stonesRef.current.setColorAt(i, i % 2 === 0 ? darkSlate : lightSlate);
      }
      stonesRef.current.instanceMatrix.needsUpdate = true;
      if (stonesRef.current.instanceColor) stonesRef.current.instanceColor.needsUpdate = true;
    }

    // 2. Warm path-side bollard lanterns lining both edges
    if (postsRef.current && bulbsRef.current) {
      for (let i = 0; i < BOLLARD_COUNT; i++) {
        const t = 0.06 + (i / (BOLLARD_COUNT - 1)) * 0.84;
        const pos = pathCurve.getPointAt(t);
        pathCurve.getTangentAt(t, tangent);
        side.set(-tangent.z, 0, tangent.x).normalize();
        const edgeSign = i % 2 === 0 ? -1 : 1;
        const offset = 0.68;
        const bx = pos.x + side.x * edgeSign * offset;
        const bz = pos.z + side.z * edgeSign * offset;
        const by = sampleCastlePathElevation(bx, bz);

        dummy.position.set(bx, by + 0.24, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postsRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bx, by + 0.51, bz);
        dummy.updateMatrix();
        bulbsRef.current.setMatrixAt(i, dummy.matrix);
      }
      postsRef.current.instanceMatrix.needsUpdate = true;
      bulbsRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Snow-dusted timber posts edging the far-left path bend
    if (fenceRef.current) {
      for (let i = 0; i < FENCE_POST_COUNT; i++) {
        const t = 0.1 + (i / (FENCE_POST_COUNT - 1)) * 0.58;
        const pos = pathCurve.getPointAt(t);
        pathCurve.getTangentAt(t, tangent);
        side.set(-tangent.z, 0, tangent.x).normalize();
        const fx = pos.x - side.x * 1.05;
        const fz = pos.z - side.z * 1.05;
        const fy = sampleCastlePathElevation(fx, fz);

        dummy.position.set(fx, fy + 0.34, fz);
        dummy.rotation.set(Math.sin(i * 2.3) * 0.04, 0.2 * i, Math.cos(i) * 0.03);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fenceRef.current.setMatrixAt(i, dummy.matrix);
      }
      fenceRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [pathCurve]);

  return (
    <group name="hero-castle-walkway-and-left-village">
      {/* Winding Flagstone Walkway toward Castle */}
      <instancedMesh ref={stonesRef} args={[undefined, undefined, STONE_COUNT]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          vertexColors
          map={textures.cobble.map}
          bumpMap={textures.cobble.bumpMap}
          bumpScale={0.07}
          roughnessMap={textures.cobble.roughnessMap}
          roughness={0.78}
        />
      </instancedMesh>

      {/* Wrought-Iron Path Bollard Stems */}
      <instancedMesh ref={postsRef} args={[undefined, undefined, BOLLARD_COUNT]}>
        <cylinderGeometry args={[0.035, 0.052, 0.48, 8]} />
        <meshStandardMaterial color="#1E2532" metalness={0.78} roughness={0.35} />
      </instancedMesh>

      {/* Glowing Amber Bollard Lantern Heads */}
      <instancedMesh ref={bulbsRef} args={[undefined, undefined, BOLLARD_COUNT]}>
        <cylinderGeometry args={[0.072, 0.052, 0.14, 8]} />
        <meshBasicMaterial color="#FFD87D" toneMapped={false} />
      </instancedMesh>

      {/* Rustic Snow-Trimmed Pathside Timber Posts */}
      <instancedMesh ref={fenceRef} args={[undefined, undefined, FENCE_POST_COUNT]}>
        <cylinderGeometry args={[0.045, 0.06, 0.68, 7]} />
        <meshStandardMaterial map={textures.bark.map} color="#4A2F20" roughness={0.88} />
      </instancedMesh>

      {/* Royal Crimson & Champagne Gold Christmas Sleigh on Left Open Snow */}
      <group position={[-9.05, -2.48, -0.85]} rotation={[0, 0.56, 0]} scale={0.95}>
        {/* Golden Steel Runners */}
        {[-0.38, 0.38].map((rx, idx) => (
          <group key={idx} position={[rx, 0, 0]}>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.045, 0.045, 1.55]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.14, 0.82]} rotation={[-0.78, 0, 0]}>
              <boxGeometry args={[0.045, 0.045, 0.34]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Crimson Velvet Sleigh Chassis */}
        <mesh position={[0, 0.25, -0.05]} receiveShadow>
          <boxGeometry args={[0.84, 0.36, 1.24]} />
          <meshStandardMaterial
            color="#7F0B0B"
            bumpMap={textures.velvet.bumpMap}
            bumpScale={0.02}
            roughness={0.76}
          />
        </mesh>
        {/* High Curved Sleigh Backrest */}
        <mesh position={[0, 0.52, -0.58]} rotation={[-0.22, 0, 0]}>
          <boxGeometry args={[0.86, 0.42, 0.12]} />
          <meshStandardMaterial color="#8B0000" roughness={0.74} />
        </mesh>
        {/* Gold Top Trim Rail */}
        <mesh position={[0, 0.44, -0.05]}>
          <boxGeometry args={[0.88, 0.05, 1.28]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Emerald Cushion */}
        <mesh position={[0, 0.45, -0.08]}>
          <boxGeometry args={[0.68, 0.1, 0.78]} />
          <meshStandardMaterial color="#064E3B" roughness={0.82} />
        </mesh>
        {/* Front Brass Lantern */}
        <mesh position={[0, 0.48, 0.62]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshBasicMaterial color="#FFE196" toneMapped={false} />
        </mesh>
        {/* Stacked Miniature Gifts Inside Sleigh */}
        <mesh position={[-0.16, 0.6, -0.18]} rotation={[0, 0.25, 0]}>
          <boxGeometry args={[0.28, 0.24, 0.28]} />
          <meshStandardMaterial color="#C59B27" metalness={0.72} roughness={0.22} />
        </mesh>
        <mesh position={[0.18, 0.62, -0.22]} rotation={[0, -0.3, 0]}>
          <boxGeometry args={[0.26, 0.28, 0.26]} />
          <meshStandardMaterial color="#064E3B" roughness={0.78} />
        </mesh>
      </group>

      {/* Cozy Timber Winter Signpost Beside Castle Trailhead */}
      <group position={[-6.05, -2.54, 0.25]} rotation={[0, 0.38, 0]}>
        <mesh position={[0, 0.68, 0]}>
          <cylinderGeometry args={[0.048, 0.068, 1.36, 8]} />
          <meshStandardMaterial map={textures.bark.map} color="#4A2F20" roughness={0.9} />
        </mesh>
        {/* Angled Wooden Sign Board pointing toward Castle */}
        <mesh position={[0.12, 1.12, 0]} rotation={[0, 0.12, 0.05]}>
          <boxGeometry args={[0.64, 0.15, 0.05]} />
          <meshStandardMaterial map={textures.bark.map} color="#633D26" roughness={0.82} />
        </mesh>
        <mesh position={[-0.08, 0.9, 0]} rotation={[0, -0.2, -0.06]}>
          <boxGeometry args={[0.52, 0.14, 0.05]} />
          <meshStandardMaterial map={textures.bark.map} color="#583520" roughness={0.84} />
        </mesh>
        {/* Hanging Warm Golden Lantern */}
        <mesh position={[0.42, 0.98, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshBasicMaterial color="#FFDA82" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
