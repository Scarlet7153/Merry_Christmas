import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SNOW_GLOBES } from '../../data/christmasContent';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import { FrameloopSynchronizer } from './CinematicEnvironment';

interface SnowGlobeScene3DProps {
  selectedGlobeId: string;
  focusTick?: number;
  shakeCount: number;
  autoRotate?: boolean;
  onSelectGlobe: (id: string) => void;
  inView: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

const GRAND_SPHERE_RADIUS = 2.15;

const COLLAR_BEADS = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  return [Math.cos(angle) * 1.755, -1.045, Math.sin(angle) * 1.755] as [number, number, number];
});

const PLAQUE_SECTORS: Array<{ id: string; angle: number }> = [
  { id: 'globe-castle', angle: 0 },
  { id: 'globe-village', angle: (Math.PI * 2) / 3 },
  { id: 'globe-cathedral', angle: -(Math.PI * 2) / 3 },
];

const RING_LAMPS = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
  return [Math.cos(angle) * 1.24, -0.84, Math.sin(angle) * 1.24] as [number, number, number];
});

interface CrispGlobeTextures {
  stoneMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  snowMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2D(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

/**
 * Generates high-definition (192x192, anisotropy=8) procedural textures tailored
 * specifically for close-up inspection of miniature masonry, timber, cobbles, and snow.
 */
function createCrispGlobeTextures(): CrispGlobeTextures {
  const makeTex = (
    size: number,
    repeat: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const stoneMap = makeTex(192, 3, (ctx, s) => {
    ctx.fillStyle = '#5B6A80';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const colW = s / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tone = 82 + Math.floor(hash2D(c + r * 7, r * 3) * 34);
        ctx.fillStyle = `rgb(${tone}, ${tone + 12}, ${tone + 28})`;
        ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
      }
    }
  });

  const woodMap = makeTex(192, 2, (ctx, s) => {
    ctx.fillStyle = '#5F3A24';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      const v = Math.floor(hash2D(y * 0.7, 4.1) * 20 - 10);
      ctx.fillStyle = `rgb(${95 + v}, ${58 + v}, ${36 + Math.floor(v * 0.6)})`;
      ctx.fillRect(0, y, s, 2);
    }
    ctx.fillStyle = 'rgba(28, 14, 8, 0.35)';
    for (let row = 0; row < 6; row++) {
      ctx.fillRect(0, (row * s) / 6, s, 2);
    }
  });

  const cobbleMap = makeTex(192, 4, (ctx, s) => {
    ctx.fillStyle = '#334054';
    ctx.fillRect(0, 0, s, s);
    const grid = 6;
    const step = s / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const shade = 92 + Math.floor(hash2D(c * 5.3, r * 9.1) * 44);
        ctx.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 22})`;
        const cx = c * step + (r % 2 === 0 ? 2 : 6);
        const cy = r * step + 2;
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(cx, cy, step - 5, step - 5, 5);
          ctx.fill();
        } else {
          ctx.fillRect(cx, cy, step - 5, step - 5);
        }
      }
    }
  });

  const snowMap = makeTex(192, 4, (ctx, s) => {
    ctx.fillStyle = '#EEF5FD';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 480; i++) {
      const x = hash2D(i * 1.13, 2.7) * s;
      const y = hash2D(i * 3.17, 7.3) * s;
      const r = 1 + hash2D(i, 9.2) * 2.5;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(205,224,245,0.45)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const gCtx = glowCanvas.getContext('2d');
  if (gCtx) {
    const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(255, 240, 185, 0.92)');
    grad.addColorStop(0.32, 'rgba(255, 200, 95, 0.45)');
    grad.addColorStop(1, 'rgba(255, 175, 60, 0)');
    gCtx.fillStyle = grad;
    gCtx.fillRect(0, 0, 64, 64);
  }
  const glowSprite = new THREE.CanvasTexture(glowCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  glowSprite.needsUpdate = true;

  return {
    stoneMap,
    woodMap,
    cobbleMap,
    snowMap,
    glowSprite,
    dispose: () => {
      stoneMap.dispose();
      woodMap.dispose();
      cobbleMap.dispose();
      snowMap.dispose();
      glowSprite.dispose();
    },
  };
}

function createGrandPedestalGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -2.28),
    new THREE.Vector2(2.04, -2.28),
    new THREE.Vector2(2.04, -2.14),
    new THREE.Vector2(1.94, -2.05),
    new THREE.Vector2(1.86, -1.92),
    new THREE.Vector2(1.56, -1.72),
    new THREE.Vector2(1.38, -1.52),
    new THREE.Vector2(1.4, -1.36),
    new THREE.Vector2(1.58, -1.2),
    new THREE.Vector2(1.78, -1.08),
    new THREE.Vector2(1.7, -0.96),
    new THREE.Vector2(0.0, -0.96),
  ];
  return new THREE.LatheGeometry(pts, 56);
}

function createSnowTerrainGeometry(radius = 1.66): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 52, 26, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const radial = Math.hypot(x, z);
    const angle = Math.atan2(x, z);
    const sectorUndulation = Math.cos(angle * 3) * 0.032;
    const centerPeak = Math.exp(-radial * radial * 2.2) * 0.11;
    const flatten = THREE.MathUtils.lerp(0.14, 0.22, Math.sin(x * 2.4 + z * 2.1) * 0.5 + 0.5);
    pos.setY(i, y * flatten + (sectorUndulation + centerPeak) * (1 - (radial / radius) * 0.35));
  }
  geo.computeVertexNormals();
  return geo;
}

function createHelixGarlandGeometry(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const turns = 3.4;
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const y = 0.16 + t * 0.72;
    const r = THREE.MathUtils.lerp(0.35, 0.085, Math.pow(t, 0.92));
    const sag = Math.sin(t * turns * Math.PI * 2) * 0.015;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y + sag, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 76, 0.014, 8, false);
}

/**
 * High-contrast dark-flagged studio HDR environment with sharp upper catchlights
 * and below-horizon gold light for gleaming brass plaques and crystal curves.
 */
const GlobeStudioEnvironment = memo(function GlobeStudioEnvironment() {
  return (
    <Environment resolution={128} frames={1} environmentIntensity={1.0}>
      <color attach="background" args={['#030812']} />

      <Lightformer
        form="circle"
        intensity={1.7}
        color="#6EA6E8"
        position={[0, 14, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[18, 18, 1]}
      />
      <Lightformer
        form="circle"
        intensity={6.5}
        color="#FFFBF0"
        position={[-6.8, 10.2, 6.2]}
        scale={[2.0, 2.0, 1]}
      />
      <Lightformer
        form="circle"
        intensity={4.2}
        color="#FFEAB8"
        position={[6.8, 9.8, -6.5]}
        scale={[2.2, 2.2, 1]}
      />
      <Lightformer
        form="circle"
        intensity={2.0}
        color="#B8D8FF"
        position={[9.5, 7.2, 5.5]}
        scale={[2.3, 2.3, 1]}
      />
      <Lightformer
        form="circle"
        intensity={2.0}
        color="#FFD98E"
        position={[-9.5, 7.2, -5.5]}
        scale={[2.3, 2.3, 1]}
      />
      <Lightformer
        form="ring"
        intensity={2.2}
        color="#FFE296"
        position={[0, -6.2, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[13, 13, 1]}
      />
    </Environment>
  );
});

/**
 * Full 360° midnight-sapphire studio cyclorama background.
 */
function GalleryCyclorama360() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#040D1B') },
      uMid: { value: new THREE.Color('#0A203E') },
      uHorizon: { value: new THREE.Color('#132E54') },
      uGold: { value: new THREE.Color('#C8922E') },
    }),
    []
  );

  return (
    <mesh position={[0, 0, 0]} renderOrder={-2}>
      <sphereGeometry args={[26, 36, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vLocalDir;
          void main() {
            vLocalDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform vec3 uGold;
          varying vec3 vLocalDir;

          void main() {
            float y = vLocalDir.y * 0.5 + 0.5;
            vec3 col = mix(uHorizon, uMid, smoothstep(0.42, 0.64, y));
            col = mix(col, uTop, smoothstep(0.62, 0.94, y));

            float horizonBand = exp(-pow((vLocalDir.y + 0.05) * 4.4, 2.0));
            float shimmer = 0.65 + 0.35 * cos(atan(vLocalDir.x, vLocalDir.z) * 3.0);
            col += uGold * horizonBand * shimmer * 0.14;
            col += vec3(0.12, 0.34, 0.62) * horizonBand * 0.22;

            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/**
 * Razor-crisp optical crystal shell giving convex museum-glass highlights and
 * perimeter rim thickness without FBO texture blur so interior worlds render
 * at full native GPU MSAA resolution.
 */
function CrystalOpticalEdge({ radius = GRAND_SPHERE_RADIUS + 0.008 }: { radius?: number }) {
  const uniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#E3F1FF') },
      uGoldColor: { value: new THREE.Color('#FFE8AD') },
    }),
    []
  );

  return (
    <mesh position={[0, 0.25, 0]} renderOrder={4}>
      <sphereGeometry args={[radius, 64, 48]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = normalize(position);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vNormalView = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPosition.xyz);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform vec3 uRimColor;
          uniform vec3 uGoldColor;
          varying vec3 vNormalView;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;

          void main() {
            float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
            float outerGlass = pow(1.0 - ndotv, 6.2);
            float crispRim = pow(1.0 - ndotv, 13.0);
            float keyReflect = pow(smoothstep(0.84, 0.99, dot(vLocalPos, normalize(vec3(-0.48, 0.68, 0.55)))), 1.8) * 0.24;

            vec3 tint = mix(uRimColor, uGoldColor, smoothstep(0.12, 0.86, vLocalPos.y * 0.5 + 0.5) * 0.44);
            float alpha = clamp(outerGlass * 0.2 + crispRim * 0.48 + keyReflect, 0.0, 0.48);
            gl_FragColor = vec4(tint, alpha);
          }
        `}
      />
    </mesh>
  );
}

function MiniLampGlow({
  position,
  sprite,
  scale = 0.22,
}: {
  position: [number, number, number];
  sprite: THREE.CanvasTexture;
  scale?: number;
}) {
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={sprite}
        transparent
        opacity={0.78}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}

function MiniPine({
  position,
  scale = 1,
  tex,
}: {
  position: [number, number, number];
  scale?: number;
  tex: CrispGlobeTextures;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.038, 0.16, 10]} />
        <meshStandardMaterial map={tex.woodMap} color="#4A2E1E" roughness={0.86} />
      </mesh>
      {[
        { y: 0.19, r: 0.2, h: 0.24 },
        { y: 0.31, r: 0.15, h: 0.2 },
        { y: 0.42, r: 0.1, h: 0.16 },
      ].map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.002, tier.r, tier.h, 14]} />
            <meshStandardMaterial color="#0A4F3B" roughness={0.74} />
          </mesh>
          <mesh position={[0, tier.h * 0.17, 0]}>
            <cylinderGeometry args={[0.002, tier.r * 0.78, tier.h * 0.38, 14]} />
            <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MiniatureVillageScene({ tex }: { tex: CrispGlobeTextures }) {
  const smokeRef = useRef<THREE.Group | null>(null);

  useFrame((state) => {
    if (!smokeRef.current) return;
    const t = state.clock.elapsedTime;
    smokeRef.current.children.forEach((puff, idx) => {
      const cycle = (t * 0.45 + idx * 0.33) % 1;
      puff.position.y = 0.04 + cycle * 0.24;
      puff.position.x = Math.sin(cycle * Math.PI * 2 + idx) * 0.025;
      puff.scale.setScalar(0.55 + cycle * 0.85);
    });
  });

  return (
    <group>
      {[
        [-0.08, 0.02, 0.24],
        [-0.04, 0.015, 0.36],
        [0.02, 0.012, 0.48],
      ].map(([px, py, pz], idx) => (
        <mesh key={idx} position={[px, py, pz]} rotation={[-Math.PI / 2, 0, idx * 0.3]} receiveShadow>
          <circleGeometry args={[0.058, 10]} />
          <meshStandardMaterial map={tex.cobbleMap} color="#8D9AAF" roughness={0.78} />
        </mesh>
      ))}

      {/* Detailed 3D Alpine Chalet with Crisp Timber Framing & Mullioned Windows */}
      <group position={[0.04, 0.02, -0.06]}>
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 0.16, 0.48]} />
          <meshStandardMaterial map={tex.stoneMap} color="#76859C" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.29, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.28, 0.42]} />
          <meshStandardMaterial map={tex.woodMap} color="#845438" roughness={0.74} />
        </mesh>

        {[
          [-0.265, 0.29, 0.205],
          [0.265, 0.29, 0.205],
          [-0.265, 0.29, -0.205],
          [0.265, 0.29, -0.205],
        ].map(([cx, cy, cz], i) => (
          <mesh key={i} position={[cx, cy, cz]} castShadow>
            <boxGeometry args={[0.036, 0.29, 0.036]} />
            <meshStandardMaterial color="#381E12" roughness={0.84} />
          </mesh>
        ))}

        {/* Steep Roof + Snow Cap + Crisp Roof Trim */}
        <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.45, 0.34, 4]} />
          <meshStandardMaterial color="#4A2A1A" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.585, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.47, 0.32, 4]} />
          <meshStandardMaterial map={tex.snowMap} color="#F4F8FE" roughness={0.55} />
        </mesh>

        {/* Stone Chimney & Smoke */}
        <group position={[0.17, 0.58, -0.09]}>
          <mesh castShadow>
            <boxGeometry args={[0.095, 0.28, 0.095]} />
            <meshStandardMaterial map={tex.stoneMap} color="#6E7C91" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.145, 0]}>
            <boxGeometry args={[0.118, 0.03, 0.118]} />
            <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.58} />
          </mesh>
          <group ref={smokeRef} position={[0, 0.16, 0]}>
            {[0, 1, 2].map((i) => (
              <mesh key={i}>
                <dodecahedronGeometry args={[0.026, 0]} />
                <meshStandardMaterial color="#E5EEFA" roughness={0.9} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Oak Door, Brass Knob & Mullioned Warm Windows */}
        <mesh position={[-0.08, 0.22, 0.214]}>
          <boxGeometry args={[0.11, 0.19, 0.022]} />
          <meshStandardMaterial color="#432214" roughness={0.78} />
        </mesh>
        <mesh position={[-0.04, 0.22, 0.229]}>
          <sphereGeometry args={[0.012, 8, 8]} />
          <meshStandardMaterial color="#F6E29D" metalness={0.92} roughness={0.18} />
        </mesh>
        {[
          { pos: [0.12, 0.3, 0.215] as [number, number, number], rotY: 0 },
          { pos: [0.275, 0.3, 0.0] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-0.275, 0.3, 0.0] as [number, number, number], rotY: -Math.PI / 2 },
          { pos: [0.0, 0.3, -0.215] as [number, number, number], rotY: Math.PI },
        ].map((win, idx) => (
          <group key={idx} position={win.pos} rotation={[0, win.rotY, 0]}>
            <mesh>
              <boxGeometry args={[0.126, 0.126, 0.016]} />
              <meshStandardMaterial color="#361C10" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[0.094, 0.094]} />
              <meshBasicMaterial color="#FFD87D" toneMapped={false} />
            </mesh>
            {/* Window Mullion Crossbar */}
            <mesh position={[0, 0, 0.013]}>
              <boxGeometry args={[0.096, 0.01, 0.004]} />
              <meshStandardMaterial color="#361C10" />
            </mesh>
            <mesh position={[0, 0, 0.013]}>
              <boxGeometry args={[0.01, 0.096, 0.004]} />
              <meshStandardMaterial color="#361C10" />
            </mesh>
          </group>
        ))}

        {[0, 1, 2].map((l) => (
          <mesh key={l} position={[-0.22 + l * 0.032, 0.19, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.08, 8]} />
            <meshStandardMaterial color="#593522" roughness={0.88} />
          </mesh>
        ))}
      </group>

      {/* Cute 3D Snowman */}
      <group position={[0.31, 0.04, 0.27]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <sphereGeometry args={[0.072, 16, 14]} />
          <meshStandardMaterial map={tex.snowMap} color="#F5F9FE" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.15, 0]} castShadow>
          <sphereGeometry args={[0.052, 16, 14]} />
          <meshStandardMaterial map={tex.snowMap} color="#F7FAFF" roughness={0.56} />
        </mesh>
        <mesh position={[0, 0.22, 0]} castShadow>
          <sphereGeometry args={[0.038, 14, 12]} />
          <meshStandardMaterial map={tex.snowMap} color="#FFFFFF" roughness={0.54} />
        </mesh>
        <mesh position={[0, 0.185, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.039, 0.012, 8, 16]} />
          <meshStandardMaterial color="#C81E1E" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.22, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.008, 0.035, 8]} />
          <meshStandardMaterial color="#EA580C" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.258, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.04, 12]} />
          <meshStandardMaterial color="#181F2C" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.242, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.008, 14]} />
          <meshStandardMaterial color="#181F2C" roughness={0.55} />
        </mesh>
      </group>

      {/* Ornate Streetlamp with Tight Radial Glow Halo */}
      <group position={[-0.36, 0.02, 0.25]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.018, 0.36, 10]} />
          <meshStandardMaterial color="#1B222D" metalness={0.85} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshBasicMaterial color="#FFE5A3" toneMapped={false} />
        </mesh>
        <MiniLampGlow position={[0, 0.38, 0]} sprite={tex.glowSprite} scale={0.26} />
      </group>

      <pointLight position={[0.02, 0.48, 0.25]} color="#FFC663" intensity={2.2} distance={3.2} decay={2} />

      <MiniPine position={[-0.46, 0.02, -0.18]} scale={1.05} tex={tex} />
      <MiniPine position={[0.48, 0.02, -0.14]} scale={0.95} tex={tex} />
    </group>
  );
}

function MiniatureCastleScene({ tex }: { tex: CrispGlobeTextures }) {
  const moonCrestRef = useRef<THREE.Mesh | null>(null);

  useFrame((state) => {
    if (!moonCrestRef.current) return;
    moonCrestRef.current.rotation.y = state.clock.elapsedTime * 0.65;
  });

  return (
    <group>
      <mesh position={[0, 0.08, -0.1]} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.56, 0.18, 18]} />
        <meshStandardMaterial map={tex.stoneMap} color="#5D6D85" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.175, -0.1]} receiveShadow>
        <cylinderGeometry args={[0.43, 0.46, 0.035, 18]} />
        <meshStandardMaterial map={tex.snowMap} color="#EFF6FD" roughness={0.56} />
      </mesh>

      <group position={[0, 0.18, -0.1]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.44, 0.34]} />
          <meshStandardMaterial map={tex.stoneMap} color="#8D9EB8" roughness={0.74} />
        </mesh>

        {[-0.21, 0, 0.21].map((bx, i) => (
          <mesh key={i} position={[bx, 0.46, 0.16]} castShadow>
            <boxGeometry args={[0.065, 0.055, 0.045]} />
            <meshStandardMaterial color="#9AAACA" roughness={0.72} />
          </mesh>
        ))}

        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.125, 0.145, 0.36, 16]} />
          <meshStandardMaterial map={tex.stoneMap} color="#96A7C0" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.87, 0]} castShadow>
          <coneGeometry args={[0.165, 0.3, 16]} />
          <meshStandardMaterial map={tex.snowMap} color="#EFF6FD" roughness={0.54} />
        </mesh>
        <mesh position={[0, 1.04, 0]}>
          <octahedronGeometry args={[0.04, 0]} />
          <meshBasicMaterial color="#FFE79E" toneMapped={false} />
        </mesh>
        <MiniLampGlow position={[0, 1.04, 0]} sprite={tex.glowSprite} scale={0.28} />

        <mesh ref={moonCrestRef} position={[0, 0.96, -0.22]}>
          <torusGeometry args={[0.11, 0.015, 10, 26]} />
          <meshStandardMaterial
            color="#F6E29D"
            emissive="#D4AF37"
            emissiveIntensity={0.75}
            metalness={0.92}
            roughness={0.16}
          />
        </mesh>

        {[
          [-0.24, 0.24, 0.14],
          [0.24, 0.24, 0.14],
          [-0.23, 0.22, -0.14],
          [0.23, 0.22, -0.14],
        ].map(([tx, ty, tz], i) => (
          <group key={i} position={[tx, ty, tz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.075, 0.088, 0.46, 14]} />
              <meshStandardMaterial map={tex.stoneMap} color="#8697B2" roughness={0.74} />
            </mesh>
            <mesh position={[0, 0.33, 0]} castShadow>
              <coneGeometry args={[0.108, 0.22, 14]} />
              <meshStandardMaterial map={tex.snowMap} color="#EFF6FD" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshBasicMaterial color="#FFE59E" toneMapped={false} />
            </mesh>
          </group>
        ))}

        <mesh position={[0, 0.09, 0.175]}>
          <boxGeometry args={[0.11, 0.16, 0.016]} />
          <meshBasicMaterial color="#FFD06B" toneMapped={false} />
        </mesh>
        {[
          { pos: [-0.095, 0.27, 0.175] as [number, number, number], size: [0.055, 0.11] as [number, number], rotY: 0 },
          { pos: [0.095, 0.27, 0.175] as [number, number, number], size: [0.055, 0.11] as [number, number], rotY: 0 },
          { pos: [0, 0.56, 0.132] as [number, number, number], size: [0.05, 0.1] as [number, number], rotY: 0 },
          { pos: [0.215, 0.27, 0] as [number, number, number], size: [0.055, 0.1] as [number, number], rotY: Math.PI / 2 },
          { pos: [-0.215, 0.27, 0] as [number, number, number], size: [0.055, 0.1] as [number, number], rotY: -Math.PI / 2 },
        ].map((w, i) => (
          <mesh key={i} position={w.pos} rotation={[0, w.rotY, 0]}>
            <planeGeometry args={w.size} />
            <meshBasicMaterial color="#FFE08C" toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Reflective Frozen Pond & 3D Arched Stone Bridge */}
      <mesh position={[0, 0.016, 0.34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.34, 32]} />
        <meshPhysicalMaterial
          color="#9CCAF7"
          roughness={0.05}
          metalness={0.4}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      <group position={[0, 0.04, 0.34]}>
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.045, 0.12]} />
          <meshStandardMaterial map={tex.stoneMap} color="#78889F" roughness={0.78} />
        </mesh>
        {[-0.055, 0.055].map((rz, i) => (
          <mesh key={i} position={[0, 0.068, rz]} castShadow>
            <boxGeometry args={[0.46, 0.035, 0.016]} />
            <meshStandardMaterial color="#A3B3CB" roughness={0.72} />
          </mesh>
        ))}
      </group>

      <pointLight position={[0, 0.58, 0.28]} color="#FFC866" intensity={2.3} distance={3.4} decay={2} />
      <MiniPine position={[-0.48, 0.02, 0.12]} scale={0.94} tex={tex} />
      <MiniPine position={[0.48, 0.02, 0.14]} scale={0.9} tex={tex} />
    </group>
  );
}

const MINI_TREE_BAUBLES: Array<{ pos: [number, number, number]; color: string }> = [
  { pos: [0.23, 0.24, 0.17], color: '#F6E29D' },
  { pos: [-0.22, 0.28, 0.18], color: '#E11D48' },
  { pos: [0.04, 0.34, 0.28], color: '#FFFDF7' },
  { pos: [-0.24, 0.34, -0.14], color: '#10B981' },
  { pos: [0.19, 0.44, -0.15], color: '#F6E29D' },
  { pos: [-0.17, 0.47, 0.15], color: '#F6E29D' },
  { pos: [0.15, 0.57, 0.14], color: '#E11D48' },
  { pos: [-0.13, 0.61, -0.13], color: '#FFFDF7' },
  { pos: [0.02, 0.71, 0.15], color: '#F6E29D' },
  { pos: [-0.1, 0.75, 0.08], color: '#E11D48' },
  { pos: [0.09, 0.78, -0.08], color: '#10B981' },
  { pos: [0.06, 0.86, 0.04], color: '#F6E29D' },
];

function CathedralGift({
  position,
  boxColor,
  ribbonColor,
  size = 0.12,
  rotY = 0,
}: {
  position: [number, number, number];
  boxColor: string;
  ribbonColor: string;
  size?: number;
  rotY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size, size * 0.9, size]} />
        <meshStandardMaterial color={boxColor} roughness={0.38} metalness={0.24} />
      </mesh>
      <mesh>
        <boxGeometry args={[size * 1.03, size * 0.92, size * 0.18]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh>
        <boxGeometry args={[size * 0.18, size * 0.92, size * 1.03]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, size * 0.5, 0]} rotation={[0, 0, Math.PI / 5]}>
        <torusGeometry args={[size * 0.22, size * 0.055, 8, 14]} />
        <meshStandardMaterial color={ribbonColor} metalness={0.88} roughness={0.18} />
      </mesh>
    </group>
  );
}

function MiniatureCathedralScene({ tex }: { tex: CrispGlobeTextures }) {
  const garlandGeo = useMemo(() => createHelixGarlandGeometry(), []);
  const starRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    return () => garlandGeo.dispose();
  }, [garlandGeo]);

  useFrame((state) => {
    if (starRef.current) {
      starRef.current.rotation.y = state.clock.elapsedTime * 0.7;
    }
  });

  return (
    <group>
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[0.64, 0.68, 0.032, 36]} />
        <meshStandardMaterial map={tex.cobbleMap} color="#8290A5" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.036, 0]} receiveShadow>
        <cylinderGeometry args={[0.4, 0.43, 0.025, 28]} />
        <meshStandardMaterial map={tex.cobbleMap} color="#9BA9BE" roughness={0.68} />
      </mesh>

      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.075, 0.2, 12]} />
        <meshStandardMaterial map={tex.woodMap} color="#4A2D1D" roughness={0.86} />
      </mesh>
      {[
        { y: 0.25, r: 0.37, h: 0.3 },
        { y: 0.41, r: 0.31, h: 0.28 },
        { y: 0.56, r: 0.25, h: 0.25 },
        { y: 0.7, r: 0.19, h: 0.22 },
        { y: 0.82, r: 0.13, h: 0.18 },
        { y: 0.92, r: 0.08, h: 0.14 },
      ].map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.002, t.r, t.h, 18]} />
            <meshStandardMaterial color="#0D6348" roughness={0.7} />
          </mesh>
          <mesh position={[0, t.h * 0.22, 0]}>
            <cylinderGeometry args={[0.002, t.r * 0.68, t.h * 0.32, 18]} />
            <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.55} />
          </mesh>
        </group>
      ))}

      <mesh geometry={garlandGeo}>
        <meshStandardMaterial
          color="#F6E29D"
          emissive="#D4AF37"
          emissiveIntensity={0.62}
          metalness={0.92}
          roughness={0.14}
        />
      </mesh>

      {MINI_TREE_BAUBLES.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.028, 14, 14]} />
          <meshStandardMaterial
            color={b.color}
            emissive={b.color}
            emissiveIntensity={0.52}
            metalness={0.9}
            roughness={0.12}
          />
        </mesh>
      ))}

      <mesh ref={starRef} position={[0, 1.03, 0]}>
        <octahedronGeometry args={[0.074, 0]} />
        <meshBasicMaterial color="#FFF3C4" toneMapped={false} />
      </mesh>
      <MiniLampGlow position={[0, 1.03, 0]} sprite={tex.glowSprite} scale={0.42} />

      <CathedralGift position={[-0.24, 0.1, 0.22]} boxColor="#8B0000" ribbonColor="#F6E29D" size={0.12} rotY={0.3} />
      <CathedralGift position={[0.24, 0.095, 0.19]} boxColor="#D4AF37" ribbonColor="#8B0000" size={0.11} rotY={-0.4} />
      <CathedralGift position={[-0.1, 0.095, -0.26]} boxColor="#064E3B" ribbonColor="#F6E29D" size={0.115} rotY={0.2} />

      {[-0.45, 0.45].map((lx, idx) => (
        <group key={idx} position={[lx, 0.02, 0.22]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.018, 0.36, 10]} />
            <meshStandardMaterial color="#1C232D" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.04, 12, 10]} />
            <meshBasicMaterial color="#FFE5A3" toneMapped={false} />
          </mesh>
          <MiniLampGlow position={[0, 0.38, 0]} sprite={tex.glowSprite} scale={0.24} />
        </group>
      ))}

      <pointLight position={[0, 0.68, 0.25]} color="#FFD47C" intensity={2.3} distance={3.4} decay={2} />
    </group>
  );
}

function CentralAlpineRidge({ tex }: { tex: CrispGlobeTextures }) {
  return (
    <group position={[0, -0.78, 0]}>
      <MiniPine position={[0, 0.04, 0]} scale={1.38} tex={tex} />
      <MiniPine position={[-0.2, 0.0, 0.15]} scale={1.06} tex={tex} />
      <MiniPine position={[0.21, 0.0, -0.14]} scale={1.1} tex={tex} />
      <MiniPine position={[0.04, 0.0, -0.24]} scale={0.96} tex={tex} />

      {RING_LAMPS.map(([lx, , lz], idx) => (
        <group key={idx} position={[lx, -0.06, lz]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.018, 0.28, 10]} />
            <meshStandardMaterial color="#1D2430" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshBasicMaterial color="#FFE5A3" toneMapped={false} />
          </mesh>
          <MiniLampGlow position={[0, 0.3, 0]} sprite={tex.glowSprite} scale={0.22} />
        </group>
      ))}
    </group>
  );
}

function GlobeInternalSnow3D({
  shakeEnergyRef,
  reducedMotion,
}: {
  shakeEnergyRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 160;

  const particles = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        r: 0.2 + Math.random() * 1.65,
        angle: Math.random() * Math.PI * 2,
        y: -0.78 + Math.random() * 2.75,
        speed: 0.22 + Math.random() * 0.34,
        scale: 0.78 + Math.random() * 0.92,
        spin: (Math.random() - 0.5) * 2.6,
      })),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    particles.forEach((p, i) => {
      const dy = p.y - 0.25;
      const maxXZ = Math.sqrt(Math.max(0.08, 1.94 * 1.94 - dy * dy));
      const r = Math.min(p.r, maxXZ);
      dummy.position.set(Math.cos(p.angle) * r, p.y, Math.sin(p.angle) * r);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy, particles]);

  useFrame((state, delta) => {
    if (!meshRef.current || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const energy = shakeEnergyRef.current;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.y -= p.speed * (1 + energy * 0.65) * dt;
      if (energy > 0.02) {
        p.angle += (2.1 + energy * 5.2) * dt;
        p.y += Math.sin(p.angle * 2) * energy * 0.7 * dt;
      } else {
        p.angle += 0.32 * dt;
      }

      if (p.y < -0.78) p.y = 1.96;
      if (p.y > 2.02) p.y = -0.74;

      const dy = p.y - 0.25;
      const maxXZ = Math.sqrt(Math.max(0.08, 1.94 * 1.94 - dy * dy));
      const r = Math.min(p.r, maxXZ);

      dummy.position.set(Math.cos(p.angle) * r, p.y, Math.sin(p.angle) * r);
      dummy.rotation.set(t * p.spin, p.angle, t * 0.4);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.025, 0]} />
      <meshStandardMaterial
        color="#FFFFFF"
        emissive="#DCEEFF"
        emissiveIntensity={0.45}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

const UnifiedCrystalSnowGlobe = memo(function UnifiedCrystalSnowGlobe({
  shakeCount,
  reducedMotion,
  onSelect,
  tex,
}: {
  shakeCount: number;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  tex: CrispGlobeTextures;
}) {
  const pedestalGeo = useMemo(() => createGrandPedestalGeometry(), []);
  const snowTerrainGeo = useMemo(() => createSnowTerrainGeometry(1.66), []);
  const groupRef = useRef<THREE.Group | null>(null);
  const shakeEnergyRef = useRef(0);
  const lastShakeCount = useRef(shakeCount);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    return () => {
      pedestalGeo.dispose();
      snowTerrainGeo.dispose();
    };
  }, [pedestalGeo, snowTerrainGeo]);

  useEffect(() => {
    if (shakeCount !== lastShakeCount.current) {
      lastShakeCount.current = shakeCount;
      shakeEnergyRef.current = 1.0;
    }
    invalidate();
  }, [shakeCount, invalidate]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);

    if (shakeEnergyRef.current > 0) {
      shakeEnergyRef.current = Math.max(0, shakeEnergyRef.current - dt * 0.22);
    }

    if (!reducedMotion && shakeEnergyRef.current > 0.65) {
      const wobble = (shakeEnergyRef.current - 0.65) * 0.14;
      groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 36) * wobble;
    } else {
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        0,
        Math.min(1, dt * 7)
      );
    }
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, -2.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.06, 2.22, 64]} />
        <meshStandardMaterial
          color="#F6E29D"
          emissive="#D4AF37"
          emissiveIntensity={0.62}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      <mesh geometry={pedestalGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#271713" roughness={0.24} metalness={0.25} />
      </mesh>

      <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.735, 0.075, 18, 72]} />
        <meshStandardMaterial
          color="#E8C55A"
          metalness={0.9}
          roughness={0.18}
          envMapIntensity={1.65}
        />
      </mesh>
      {COLLAR_BEADS.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#FFF0B8" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}
      <mesh position={[0, -2.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.93, 0.048, 14, 72]} />
        <meshStandardMaterial
          color="#E8C55A"
          metalness={0.9}
          roughness={0.18}
          envMapIntensity={1.65}
        />
      </mesh>

      {PLAQUE_SECTORS.map((sec) => (
        <group
          key={sec.id}
          rotation={[0, sec.angle, 0]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta > 5) return;
            shakeEnergyRef.current = 0.85;
            onSelect(sec.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <group position={[0, -1.56, 1.43]} rotation={[-0.14, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.98, 0.3, 0.052]} />
              <meshStandardMaterial
                color="#D4AF37"
                metalness={0.85}
                roughness={0.2}
                emissive="#6E4E0D"
                emissiveIntensity={0.28}
                envMapIntensity={1.7}
              />
            </mesh>
            <mesh position={[0, 0, 0.028]}>
              <boxGeometry args={[0.84, 0.2, 0.015]} />
              <meshStandardMaterial
                color="#F7E096"
                metalness={0.78}
                roughness={0.22}
                emissive="#7A5A12"
                emissiveIntensity={0.25}
              />
            </mesh>
          </group>
        </group>
      ))}

      <mesh position={[0, -1.04, 0]} receiveShadow>
        <cylinderGeometry args={[1.66, 1.56, 0.24, 52]} />
        <meshStandardMaterial map={tex.snowMap} color="#DCE8F5" roughness={0.68} />
      </mesh>
      <mesh position={[0, -0.96, 0]} geometry={snowTerrainGeo} receiveShadow>
        <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.6} />
      </mesh>

      <CentralAlpineRidge tex={tex} />

      <group
        rotation={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          shakeEnergyRef.current = 0.85;
          onSelect('globe-castle');
        }}
      >
        <group position={[0, -0.85, 0.78]} scale={1.16}>
          <MiniatureCastleScene tex={tex} />
        </group>
      </group>

      <group
        rotation={[0, (Math.PI * 2) / 3, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          shakeEnergyRef.current = 0.85;
          onSelect('globe-village');
        }}
      >
        <group position={[0, -0.85, 0.84]} scale={1.16}>
          <MiniatureVillageScene tex={tex} />
        </group>
      </group>

      <group
        rotation={[0, -(Math.PI * 2) / 3, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          shakeEnergyRef.current = 0.85;
          onSelect('globe-cathedral');
        }}
      >
        <group position={[0, -0.85, 0.76]} scale={1.18}>
          <MiniatureCathedralScene tex={tex} />
        </group>
      </group>

      <GlobeInternalSnow3D shakeEnergyRef={shakeEnergyRef} reducedMotion={reducedMotion} />

      {/* Direct Native Specular Crystal Shell (no FBO transmission resampling -> razor-sharp 1:1 MSAA optics) */}
      <mesh position={[0, 0.25, 0]} renderOrder={3}>
        <sphereGeometry args={[GRAND_SPHERE_RADIUS, 64, 48]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.08}
          roughness={0}
          metalness={0}
          ior={1.52}
          reflectivity={1}
          clearcoat={1}
          clearcoatRoughness={0}
          specularIntensity={1.3}
          envMapIntensity={1.85}
          depthWrite={false}
        />
      </mesh>

      <CrystalOpticalEdge />
    </group>
  );
});

function StageTableProps() {
  return (
    <group position={[0, -2.3, 0]}>
      <CathedralGift position={[-2.65, 0.14, 1.35]} boxColor="#8B0000" ribbonColor="#F6E29D" size={0.34} rotY={0.42} />
      <CathedralGift position={[2.6, 0.13, 1.3]} boxColor="#064E3B" ribbonColor="#F6E29D" size={0.3} rotY={-0.36} />
      <CathedralGift position={[1.15, 0.12, -2.75]} boxColor="#C59B27" ribbonColor="#8B0000" size={0.28} rotY={0.25} />
      <CathedralGift position={[-2.15, 0.12, -2.1]} boxColor="#122B4C" ribbonColor="#F6E29D" size={0.28} rotY={-0.32} />

      {[
        { pos: [-2.15, 0.09, 1.75] as [number, number, number], r: 0.09, col: '#E8C55A' },
        { pos: [2.2, 0.08, 1.65] as [number, number, number], r: 0.08, col: '#B91C1C' },
        { pos: [2.95, 0.075, -0.8] as [number, number, number], r: 0.075, col: '#F6E29D' },
        { pos: [-2.85, 0.08, -0.9] as [number, number, number], r: 0.08, col: '#D4AF37' },
        { pos: [0.3, 0.08, -2.95] as [number, number, number], r: 0.085, col: '#B91C1C' },
      ].map((b, idx) => (
        <mesh key={idx} position={b.pos} castShadow>
          <sphereGeometry args={[b.r, 16, 16]} />
          <meshStandardMaterial color={b.col} metalness={0.9} roughness={0.12} envMapIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
}

function GlobeCameraController({
  selectedGlobeId,
  focusTick = 0,
  autoRotate,
  isMobile,
  reducedMotion,
}: {
  selectedGlobeId: string;
  focusTick?: number;
  autoRotate: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const selected = SNOW_GLOBES.find((g) => g.id === selectedGlobeId) ?? SNOW_GLOBES[1];
  const isTransitioningRef = useRef(false);
  const mountedRef = useRef(false);

  const lookTarget = useMemo(() => new THREE.Vector3(0, -0.22, 0), []);
  const orbitDist = isMobile ? 8.4 : 7.85;
  const orbitY = isMobile ? 1.02 : 0.92;

  const animState = useRef({
    currentAzimuth: selected.azimuthAngle,
    targetAzimuth: selected.azimuthAngle,
    currentY: orbitY,
    targetY: orbitY,
  });

  useEffect(() => {
    gl.domElement.style.touchAction = 'pan-y';
  }, [gl]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = isMobile ? 44 : 40;
      camera.updateProjectionMatrix();
    }

    const curAz = Math.atan2(camera.position.x - lookTarget.x, camera.position.z - lookTarget.z);
    if (!mountedRef.current || reducedMotion) {
      mountedRef.current = true;
      camera.position.set(
        Math.sin(selected.azimuthAngle) * orbitDist,
        orbitY,
        Math.cos(selected.azimuthAngle) * orbitDist
      );
      if (controlsRef.current) {
        controlsRef.current.target.copy(lookTarget);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
      invalidate();
      return;
    }

    const deltaAngle = Math.atan2(
      Math.sin(selected.azimuthAngle - curAz),
      Math.cos(selected.azimuthAngle - curAz)
    );
    animState.current.currentAzimuth = curAz;
    animState.current.targetAzimuth = curAz + deltaAngle;
    animState.current.currentY = camera.position.y;
    animState.current.targetY = orbitY;
    isTransitioningRef.current = true;
  }, [camera, focusTick, invalidate, isMobile, lookTarget, orbitDist, orbitY, reducedMotion, selected.azimuthAngle]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const lerpSpeed = Math.min(1, dt * 5.2);

    animState.current.currentAzimuth = THREE.MathUtils.lerp(
      animState.current.currentAzimuth,
      animState.current.targetAzimuth,
      lerpSpeed
    );
    animState.current.currentY = THREE.MathUtils.lerp(
      animState.current.currentY,
      animState.current.targetY,
      lerpSpeed
    );

    const az = animState.current.currentAzimuth;
    camera.position.set(
      lookTarget.x + Math.sin(az) * orbitDist,
      animState.current.currentY,
      lookTarget.z + Math.cos(az) * orbitDist
    );

    if (controlsRef.current) {
      controlsRef.current.target.copy(lookTarget);
      controlsRef.current.update();
    }

    if (Math.abs(animState.current.targetAzimuth - animState.current.currentAzimuth) < 0.008) {
      const targetAz = animState.current.targetAzimuth;
      camera.position.set(
        lookTarget.x + Math.sin(targetAz) * orbitDist,
        orbitY,
        lookTarget.z + Math.cos(targetAz) * orbitDist
      );
      if (controlsRef.current) {
        controlsRef.current.target.copy(lookTarget);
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
      autoRotate={autoRotate && !reducedMotion}
      autoRotateSpeed={0.75}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.56}
      minAzimuthAngle={-Infinity}
      maxAzimuthAngle={Infinity}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

function SnowGlobesInnerStage({
  selectedGlobeId,
  focusTick,
  shakeCount,
  autoRotate,
  isMobile,
  reducedMotion,
  onSelectGlobe,
}: {
  selectedGlobeId: string;
  focusTick?: number;
  shakeCount: number;
  autoRotate: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectGlobe: (id: string) => void;
}) {
  const tex = useMemo(() => createCrispGlobeTextures(), []);

  useEffect(() => {
    return () => tex.dispose();
  }, [tex]);

  return (
    <>
      <color attach="background" args={['#051122']} />
      <fog attach="fog" args={['#051122', 13.5, 24.0]} />
      <GlobeStudioEnvironment />

      <hemisphereLight args={['#D0E4FF', '#1C304E', 0.44]} />
      <directionalLight
        position={[-6.0, 10.5, 7.5]}
        intensity={1.6}
        color="#F0F7FF"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-3.8}
        shadow-camera-right={3.8}
        shadow-camera-top={3.8}
        shadow-camera-bottom={-3.8}
        shadow-bias={-0.0003}
      />
      <directionalLight position={[6.5, 7.5, -6.5]} intensity={0.88} color="#FFE0A6" />
      <pointLight position={[0, 2.2, 6.4]} intensity={1.25} color="#FFE5A8" distance={18} decay={2} />

      <GalleryCyclorama360 />

      <mesh position={[0, -2.31, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[20, 64]} />
        <meshStandardMaterial map={tex.snowMap} color="#172A45" roughness={0.54} metalness={0.16} />
      </mesh>
      <StageTableProps />

      <UnifiedCrystalSnowGlobe
        shakeCount={shakeCount}
        reducedMotion={reducedMotion}
        onSelect={onSelectGlobe}
        tex={tex}
      />

      <GlobeCameraController
        selectedGlobeId={selectedGlobeId}
        focusTick={focusTick}
        autoRotate={autoRotate}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

/**
 * Real-time unified 360° Crystal Snow Globe showcase rendered directly with hardware
 * MSAA, high-definition textures, and crisp specular crystal glass without FBO blur.
 */
export const SnowGlobeScene3D = memo(function SnowGlobeScene3D({
  selectedGlobeId,
  focusTick = 0,
  shakeCount,
  autoRotate = false,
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
      shadows
      dpr={isMobile ? [1, 1.75] : [1, 2]}
      resize={{ scroll: false }}
      camera={{ position: [0, isMobile ? 1.02 : 0.92, isMobile ? 8.4 : 7.85], fov: isMobile ? 44 : 40 }}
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
        focusTick={focusTick}
        shakeCount={shakeCount}
        autoRotate={autoRotate}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        onSelectGlobe={onSelectGlobe}
      />
    </Canvas>
  );
});
