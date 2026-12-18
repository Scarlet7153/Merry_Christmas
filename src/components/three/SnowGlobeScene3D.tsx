import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { christmasAudio } from '../../audio/christmasAudio';
import { SNOW_GLOBES } from '../../data/christmasContent';
import { useContextLostHandler } from '../../hooks/useContextLostHandler';
import { useIsMobile } from '../../hooks/useIsMobile';
import { FrameloopSynchronizer } from './CinematicEnvironment';
import {
  CandyCanesCastlePath,
  CastleGateWreath,
  ChaletSnowman3D,
  FrozenIceSkatingPond,
  PedestalChaseLedRing,
  PedestalEngravedRimBand,
  PedestalFrontVelvetBow,
  RestingSleighAndReindeer,
  TreeFairyLightsHelix,
  computeCastleWindowFlicker,
  parseRecipientInscription,
} from './SnowGlobeDecorations3D';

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

const COLLAR_WREATH_CLUSTERS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + Math.PI / 18;
  return {
    pos: [Math.sin(angle) * 1.74, -1.11, Math.cos(angle) * 1.74] as [number, number, number],
    rotY: angle,
  };
});

const PLAQUE_SECTORS: Array<{
  id: string;
  angle: number;
  titleEn: string;
  titleVi: string;
}> = [
  { id: 'globe-castle', angle: 0, titleEn: 'MOONLIT CASTLE', titleVi: 'Lâu Đài Ánh Trăng' },
  {
    id: 'globe-village',
    angle: (Math.PI * 2) / 3,
    titleEn: 'ALPINE VILLAGE',
    titleVi: 'Ngôi Làng Đêm Tuyết',
  },
  {
    id: 'globe-cathedral',
    angle: -(Math.PI * 2) / 3,
    titleEn: 'CATHEDRAL TREE',
    titleVi: 'Quảng Trường Cây Thông',
  },
];

// Decorative vertical fluted brass ribs placed around the pedestal waist, avoiding plaque arcs
const FLUTED_RIB_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2).filter(
  (a) =>
    PLAQUE_SECTORS.every((p) => {
      const diff = Math.abs(Math.atan2(Math.sin(a - p.angle), Math.cos(a - p.angle)));
      return diff > 0.42;
    })
);

const RING_LAMPS = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
  return [Math.cos(angle) * 1.24, -0.84, Math.sin(angle) * 1.24] as [number, number, number];
});

interface CrispGlobeTextures {
  stoneMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  walnutMap: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  snowMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  shadowSprite: THREE.CanvasTexture;
  plaqueMaps: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function hash2D(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function createEngravedPlaqueTexture(titleEn: string, titleVi: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 512, 176);
    bg.addColorStop(0, '#B98E23');
    bg.addColorStop(0.28, '#F6DE8D');
    bg.addColorStop(0.5, '#FFF0B8');
    bg.addColorStop(0.75, '#D9AE3A');
    bg.addColorStop(1, '#9E7618');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 176);

    // Subtle brushed brass horizontal sheen lines
    ctx.fillStyle = 'rgba(255, 252, 235, 0.08)';
    for (let y = 0; y < 176; y += 3) {
      ctx.fillRect(0, y, 512, 1);
    }

    // Engraved dark bronze border
    ctx.strokeStyle = '#4A3106';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 152);

    ctx.strokeStyle = 'rgba(74, 49, 6, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 468, 132);

    // Corner brass rivets
    const rivets: Array<[number, number]> = [
      [34, 34],
      [478, 34],
      [34, 142],
      [478, 142],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#5B3D08';
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF2C2';
      ctx.beginPath();
      ctx.arc(rx - 1.5, ry - 1.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp dark engraved serif title + subtitle
    ctx.fillStyle = '#2B1A03';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 38px Georgia, "Times New Roman", serif';
    ctx.fillText(titleEn, 256, 72);

    ctx.fillStyle = '#4B2F08';
    ctx.font = 'italic 600 24px Georgia, "Times New Roman", serif';
    ctx.fillText(titleVi, 256, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-definition procedural textures (192x192+ with anisotropy=8) for close-up
 * chalet masonry, rich heirloom walnut wood, dark veined marble plinth, and plaques.
 */
function createCrispGlobeTextures(): CrispGlobeTextures {
  const makeTex = (
    size: number,
    repeatX: number,
    repeatY: number,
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
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const stoneMap = makeTex(192, 3, 3, (ctx, s) => {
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

  const woodMap = makeTex(192, 2, 2, (ctx, s) => {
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

  // Rich lacquered walnut grain wrapping pedestal circumference
  const walnutMap = makeTex(256, 4, 1, (ctx, s) => {
    ctx.fillStyle = '#381D13';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      const wave = Math.sin((y / s) * Math.PI * 10) * 8;
      const jitter = (hash2D(y * 0.5, 2.3) - 0.5) * 14;
      const r = Math.min(92, Math.max(36, Math.floor(62 + wave + jitter)));
      const g = Math.min(54, Math.max(18, Math.floor(33 + wave * 0.5 + jitter * 0.5)));
      const b = Math.min(38, Math.max(12, Math.floor(21 + jitter * 0.35)));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(0, y, s, 2);
    }
  });

  // Polished midnight-slate obsidian marble with delicate gold/frost veins
  const marbleMap = makeTex(256, 2, 2, (ctx, s) => {
    ctx.fillStyle = '#111E33';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 42; i++) {
      const y = hash2D(i * 2.1, 4.7) * s;
      const tone = 20 + Math.floor(hash2D(i, 1.3) * 18);
      ctx.fillStyle = `rgba(${tone}, ${tone + 14}, ${tone + 34}, 0.32)`;
      ctx.beginPath();
      ctx.arc(hash2D(i, 8.9) * s, y, 18 + hash2D(i, 3.3) * 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 1.4;
    for (let v = 0; v < 9; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(218, 178, 72, 0.24)' : 'rgba(155, 192, 235, 0.18)';
      ctx.beginPath();
      let vx = hash2D(v * 3.1, 0.7) * s;
      let vy = 0;
      ctx.moveTo(vx, vy);
      for (let step = 1; step <= 10; step++) {
        vx += (hash2D(v, step * 1.9) - 0.45) * 32;
        vy = (step / 10) * s;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
  });

  const cobbleMap = makeTex(192, 4, 4, (ctx, s) => {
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

  const snowMap = makeTex(192, 4, 4, (ctx, s) => {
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

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  if (sCtx) {
    const sGrad = sCtx.createRadialGradient(64, 64, 16, 64, 64, 62);
    sGrad.addColorStop(0, 'rgba(2, 6, 14, 0.78)');
    sGrad.addColorStop(0.55, 'rgba(3, 8, 18, 0.44)');
    sGrad.addColorStop(1, 'rgba(3, 8, 18, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);
  }
  const shadowSprite = new THREE.CanvasTexture(shadowCanvas);
  shadowSprite.colorSpace = THREE.SRGBColorSpace;
  shadowSprite.needsUpdate = true;

  const plaqueMaps: Record<string, THREE.CanvasTexture> = {};
  for (const sector of PLAQUE_SECTORS) {
    plaqueMaps[sector.id] = createEngravedPlaqueTexture(sector.titleEn, sector.titleVi);
  }

  return {
    stoneMap,
    woodMap,
    walnutMap,
    marbleMap,
    cobbleMap,
    snowMap,
    glowSprite,
    shadowSprite,
    plaqueMaps,
    dispose: () => {
      stoneMap.dispose();
      woodMap.dispose();
      walnutMap.dispose();
      marbleMap.dispose();
      cobbleMap.dispose();
      snowMap.dispose();
      glowSprite.dispose();
      shadowSprite.dispose();
      Object.values(plaqueMaps).forEach((t) => t.dispose());
    },
  };
}

function createGrandPedestalGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -1.84),
    new THREE.Vector2(1.98, -1.84),
    new THREE.Vector2(1.98, -1.75),
    new THREE.Vector2(1.88, -1.68),
    new THREE.Vector2(1.78, -1.58),
    new THREE.Vector2(1.54, -1.46),
    new THREE.Vector2(1.46, -1.33),
    new THREE.Vector2(1.52, -1.2),
    new THREE.Vector2(1.68, -1.09),
    new THREE.Vector2(1.78, -1.03),
    new THREE.Vector2(1.7, -0.96),
    new THREE.Vector2(0.0, -0.96),
  ];
  return new THREE.LatheGeometry(pts, 60);
}

function createPlinthGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -2.0),
    new THREE.Vector2(2.86, -2.0),
    new THREE.Vector2(2.88, -1.94),
    new THREE.Vector2(2.81, -1.87),
    new THREE.Vector2(2.74, -1.85),
    new THREE.Vector2(0.0, -1.85),
  ];
  return new THREE.LatheGeometry(pts, 64);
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
 * High-contrast dark-flagged studio HDR environment with crisp upper catchlights
 * and below-horizon gold reflections for walnut wood, engraved brass, and glass.
 */
const GlobeStudioEnvironment = memo(function GlobeStudioEnvironment() {
  return (
    <Environment resolution={128} frames={1} environmentIntensity={1.08}>
      <color attach="background" args={['#030812']} />

      <Lightformer
        form="circle"
        intensity={1.75}
        color="#6EA6E8"
        position={[0, 14, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[18, 18, 1]}
      />
      <Lightformer
        form="circle"
        intensity={6.8}
        color="#FFFBF0"
        position={[-6.8, 10.2, 6.2]}
        scale={[2.0, 2.0, 1]}
      />
      <Lightformer
        form="circle"
        intensity={4.5}
        color="#FFEAB8"
        position={[6.8, 9.8, -6.5]}
        scale={[2.2, 2.2, 1]}
      />
      <Lightformer
        form="circle"
        intensity={2.1}
        color="#B8D8FF"
        position={[9.5, 7.2, 5.5]}
        scale={[2.3, 2.3, 1]}
      />
      <Lightformer
        form="circle"
        intensity={2.1}
        color="#FFD98E"
        position={[-9.5, 7.2, -5.5]}
        scale={[2.3, 2.3, 1]}
      />
      <Lightformer
        form="ring"
        intensity={2.5}
        color="#FFE49C"
        position={[0, -6.0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[14, 14, 1]}
      />
    </Environment>
  );
});

/**
 * Normal-blended optical crystal edge shader (premultiplied-alpha safe over transparent
 * canvas backgrounds) highlighting curved glass wall thickness and upper catchlight arc.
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
    <mesh position={[0, 0.25, 0]} renderOrder={4} raycast={() => null}>
      <sphereGeometry args={[radius, 64, 48]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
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
            float outerGlass = pow(1.0 - ndotv, 6.4);
            float crispRim = pow(1.0 - ndotv, 13.5);
            float keyReflect = pow(smoothstep(0.84, 0.99, dot(vLocalPos, normalize(vec3(-0.48, 0.68, 0.55)))), 1.8) * 0.28;

            vec3 tint = mix(uRimColor, uGoldColor, smoothstep(0.12, 0.86, vLocalPos.y * 0.5 + 0.5) * 0.44);
            float alpha = clamp(outerGlass * 0.22 + crispRim * 0.5 + keyReflect, 0.0, 0.56);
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

function MiniatureVillageScene({
  tex,
  reducedMotion,
}: {
  tex: CrispGlobeTextures;
  reducedMotion: boolean;
}) {
  const smokeMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const smokeDummy = useMemo(() => new THREE.Object3D(), []);
  const smokeCount = 16;

  useFrame((state) => {
    if (!smokeMeshRef.current) return;
    const t = reducedMotion ? 1.2 : state.clock.elapsedTime;
    for (let i = 0; i < smokeCount; i++) {
      const cycle = (t * 0.28 + i / smokeCount) % 1;
      const puffScale = Math.pow(Math.sin(cycle * Math.PI), 0.72) * (0.72 + cycle * 1.15);
      smokeDummy.position.set(
        Math.sin(cycle * Math.PI * 2 + i * 0.85) * (0.015 + cycle * 0.055),
        0.02 + cycle * 0.56,
        Math.cos(cycle * Math.PI * 1.5 + i) * (0.01 + cycle * 0.035)
      );
      smokeDummy.scale.setScalar(Math.max(0.001, puffScale));
      smokeDummy.updateMatrix();
      smokeMeshRef.current.setMatrixAt(i, smokeDummy.matrix);
    }
    smokeMeshRef.current.instanceMatrix.needsUpdate = true;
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

        <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.45, 0.34, 4]} />
          <meshStandardMaterial color="#4A2A1A" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.585, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.47, 0.32, 4]} />
          <meshStandardMaterial map={tex.snowMap} color="#F4F8FE" roughness={0.55} />
        </mesh>

        <group position={[0.17, 0.58, -0.09]}>
          <mesh castShadow>
            <boxGeometry args={[0.095, 0.28, 0.095]} />
            <meshStandardMaterial map={tex.stoneMap} color="#6E7C91" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.145, 0]}>
            <boxGeometry args={[0.118, 0.03, 0.118]} />
            <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.58} />
          </mesh>
          <instancedMesh
            ref={smokeMeshRef}
            args={[undefined, undefined, smokeCount]}
            position={[0, 0.16, 0]}
          >
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial
              color="#F4F8FF"
              emissive="#B8D4F5"
              emissiveIntensity={0.18}
              transparent
              opacity={0.58}
              roughness={0.95}
              depthWrite={false}
            />
          </instancedMesh>
        </group>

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

      <ChaletSnowman3D
        position={[0.31, 0.04, 0.27]}
        rotationY={-0.35}
        snowMap={tex.snowMap}
      />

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

function MiniatureCastleScene({
  tex,
  reducedMotion,
}: {
  tex: CrispGlobeTextures;
  reducedMotion: boolean;
}) {
  const windowMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const warmWindowBase = useMemo(() => new THREE.Color('#FFE08C'), []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    windowMatsRef.current.forEach((mat, idx) => {
      if (!mat) return;
      const flicker = computeCastleWindowFlicker(idx, t, reducedMotion);
      mat.color.copy(warmWindowBase).multiplyScalar(flicker);
    });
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
          <meshStandardMaterial color="#4A2716" roughness={0.78} />
        </mesh>
        <CastleGateWreath position={[0, 0.205, 0.184]} />
        {[
          { pos: [-0.095, 0.27, 0.175] as [number, number, number], size: [0.055, 0.11] as [number, number], rotY: 0 },
          { pos: [0.095, 0.27, 0.175] as [number, number, number], size: [0.055, 0.11] as [number, number], rotY: 0 },
          { pos: [0, 0.56, 0.132] as [number, number, number], size: [0.05, 0.1] as [number, number], rotY: 0 },
          { pos: [0.215, 0.27, 0] as [number, number, number], size: [0.055, 0.1] as [number, number], rotY: Math.PI / 2 },
          { pos: [-0.215, 0.27, 0] as [number, number, number], size: [0.055, 0.1] as [number, number], rotY: -Math.PI / 2 },
        ].map((w, i) => (
          <mesh key={i} position={w.pos} rotation={[0, w.rotY, 0]}>
            <planeGeometry args={w.size} />
            <meshBasicMaterial
              ref={(el) => {
                windowMatsRef.current[i] = el;
              }}
              color="#FFE08C"
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      <CandyCanesCastlePath />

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

function MiniatureCathedralScene({
  tex,
  reducedMotion,
}: {
  tex: CrispGlobeTextures;
  reducedMotion: boolean;
}) {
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
      <TreeFairyLightsHelix reducedMotion={reducedMotion} />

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
  const count = 220;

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
      p.y -= p.speed * (1 + energy * 0.45) * dt;
      if (energy > 0.02) {
        // Vigorous vortex swirl and upward lift when user stirs the crystal globe
        p.angle += (2.5 + energy * 8.2) * dt;
        p.y += (0.72 + Math.sin(p.angle * 3 + t * 4.2) * 0.45) * energy * 1.15 * dt;
      } else {
        p.angle += 0.34 * dt;
      }

      if (p.y < -0.78) p.y = 1.96;
      if (p.y > 2.02) p.y = -0.74;

      const dy = p.y - 0.25;
      const maxXZ = Math.sqrt(Math.max(0.08, 1.94 * 1.94 - dy * dy));
      const swirlRadius = energy > 0.02 ? p.r * (0.85 + Math.sin(p.angle * 2) * 0.14) : p.r;
      const r = Math.min(swirlRadius, maxXZ);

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

/**
 * Gentle orbiting golden star-motes outside the crystal sphere adding atmospheric depth.
 */
function OuterGoldenDust({ reducedMotion }: { reducedMotion: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 28;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const motes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        r: 2.55 + (i % 5) * 0.26,
        angle: (i / count) * Math.PI * 2,
        y: -1.25 + ((i * 0.43) % 3.4),
        speed: 0.1 + (i % 4) * 0.04,
        phase: i * 0.9,
        scale: 0.65 + (i % 3) * 0.3,
      })),
    []
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05);

    for (let i = 0; i < count; i++) {
      const m = motes[i];
      m.angle += m.speed * dt;
      const y = m.y + (reducedMotion ? 0 : Math.sin(t * 1.1 + m.phase) * 0.14);
      dummy.position.set(Math.cos(m.angle) * m.r, y, Math.sin(m.angle) * m.r);
      dummy.rotation.set(t * 0.7, m.angle, t * 0.5);
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.028, 0]} />
      <meshStandardMaterial
        color="#FFF2BD"
        emissive="#F6C856"
        emissiveIntensity={1.25}
        roughness={0.2}
      />
    </instancedMesh>
  );
}

/**
 * Curved engraved brass plaque hugging the heirloom pedestal waist circumference.
 */
function EngravedBrassPlaque({
  sector,
  plaqueTex,
  onSelect,
}: {
  sector: { id: string; angle: number };
  plaqueTex: THREE.CanvasTexture;
  onSelect: (id: string) => void;
}) {
  return (
    <group
      rotation={[0, sector.angle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        onSelect(sector.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Curved Engraved Front Face Plate */}
      <mesh position={[0, -1.37, 0]} castShadow>
        <cylinderGeometry args={[1.5, 1.5, 0.28, 18, 1, true, -0.34, 0.68]} />
        <meshStandardMaterial
          map={plaqueTex}
          metalness={0.72}
          roughness={0.26}
          emissive="#5C410C"
          emissiveIntensity={0.22}
          envMapIntensity={1.55}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Top & Bottom Curved Brass Beveled Trim Bars */}
      <mesh position={[0, -1.23, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2 - 0.35]}>
        <torusGeometry args={[1.505, 0.015, 8, 18, 0.7]} />
        <meshStandardMaterial color="#F2D272" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, -1.51, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2 - 0.35]}>
        <torusGeometry args={[1.505, 0.015, 8, 18, 0.7]} />
        <meshStandardMaterial color="#F2D272" metalness={0.9} roughness={0.18} />
      </mesh>
    </group>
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
  const [rimInscription, setRimInscription] = useState(() => parseRecipientInscription());
  const groupRef = useRef<THREE.Group | null>(null);
  const shakeEnergyRef = useRef(0);
  const lastShakeCount = useRef(shakeCount);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const onRecipientChange = (ev: Event) => {
      const search = (ev as CustomEvent<string>).detail ?? '';
      setRimInscription(parseRecipientInscription(search));
    };
    window.addEventListener('xmas-recipient-change', onRecipientChange);
    return () => window.removeEventListener('xmas-recipient-change', onRecipientChange);
  }, []);

  const triggerSnowSwirl = useCallback((energy = 1.0) => {
    shakeEnergyRef.current = Math.max(shakeEnergyRef.current, energy);
    christmasAudio.playChime('globe');
  }, []);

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

  const handlePlaqueSelect = (id: string) => {
    shakeEnergyRef.current = 0.85;
    onSelect(id);
  };

  return (
    <group ref={groupRef}>
      {/* Heirloom Grained Walnut Pedestal (tap to shake snowflakes) */}
      <mesh
        geometry={pedestalGeo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          triggerSnowSwirl(1.0);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial
          map={tex.walnutMap}
          color="#6A4230"
          roughness={0.34}
          metalness={0.14}
          envMapIntensity={1.25}
        />
      </mesh>

      {/* Turned Champagne Brass Collar & Waist Moldings */}
      <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.735, 0.072, 18, 72]} />
        <meshStandardMaterial color="#E8C55A" metalness={0.9} roughness={0.18} envMapIntensity={1.65} />
      </mesh>
      <PedestalChaseLedRing reducedMotion={reducedMotion} />
      <PedestalFrontVelvetBow />
      <PedestalEngravedRimBand inscription={rimInscription} />

      {/* Miniature Evergreen & Red Winter Berry Collar Garland */}
      {COLLAR_WREATH_CLUSTERS.map((c, idx) => (
        <group key={idx} position={c.pos} rotation={[0, c.rotY, 0]}>
          <mesh rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.055, 0.11, 7]} />
            <meshStandardMaterial color="#09523D" roughness={0.76} />
          </mesh>
          {idx % 2 === 0 && (
            <mesh position={[0.025, 0.01, 0.042]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#C81E1E" roughness={0.28} metalness={0.2} />
            </mesh>
          )}
        </group>
      ))}

      {/* Upper & Lower Waist Molding Rings + Architectural Fluted Brass Ribs */}
      <mesh position={[0, -1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.56, 0.022, 12, 72]} />
        <meshStandardMaterial color="#E8C55A" metalness={0.9} roughness={0.18} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, -1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.72, 0.024, 12, 72]} />
        <meshStandardMaterial color="#E8C55A" metalness={0.9} roughness={0.18} envMapIntensity={1.6} />
      </mesh>
      {FLUTED_RIB_ANGLES.map((angle, i) => (
        <mesh
          key={i}
          position={[Math.sin(angle) * 1.48, -1.37, Math.cos(angle) * 1.48]}
          castShadow
        >
          <cylinderGeometry args={[0.022, 0.028, 0.38, 10]} />
          <meshStandardMaterial color="#DFBA52" metalness={0.88} roughness={0.2} envMapIntensity={1.5} />
        </mesh>
      ))}

      {/* Stepped Brass Base Foot Rim */}
      <mesh position={[0, -1.77, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.94, 0.038, 14, 72]} />
        <meshStandardMaterial color="#E8C55A" metalness={0.9} roughness={0.18} envMapIntensity={1.65} />
      </mesh>

      {/* 3 Curved Engraved Brass Nameplate Plaques Around 360° */}
      {PLAQUE_SECTORS.map((sec) => (
        <EngravedBrassPlaque
          key={sec.id}
          sector={sec}
          plaqueTex={tex.plaqueMaps[sec.id]}
          onSelect={handlePlaqueSelect}
        />
      ))}

      <mesh position={[0, -1.04, 0]} receiveShadow>
        <cylinderGeometry args={[1.66, 1.56, 0.24, 52]} />
        <meshStandardMaterial map={tex.snowMap} color="#DCE8F5" roughness={0.68} />
      </mesh>
      <mesh
        position={[0, -0.96, 0]}
        geometry={snowTerrainGeo}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          triggerSnowSwirl(1.0);
        }}
      >
        <meshStandardMaterial map={tex.snowMap} color="#F2F7FD" roughness={0.6} />
      </mesh>

      <CentralAlpineRidge tex={tex} />

      <group
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          triggerSnowSwirl(1.0);
        }}
      >
        <FrozenIceSkatingPond snowMap={tex.snowMap} glowSprite={tex.glowSprite} />
        <RestingSleighAndReindeer />
      </group>

      <group
        rotation={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          handlePlaqueSelect('globe-castle');
        }}
      >
        <group position={[0, -0.85, 0.78]} scale={1.16}>
          <MiniatureCastleScene tex={tex} reducedMotion={reducedMotion} />
        </group>
      </group>

      <group
        rotation={[0, (Math.PI * 2) / 3, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          handlePlaqueSelect('globe-village');
        }}
      >
        <group position={[0, -0.85, 0.84]} scale={1.16}>
          <MiniatureVillageScene tex={tex} reducedMotion={reducedMotion} />
        </group>
      </group>

      <group
        rotation={[0, -(Math.PI * 2) / 3, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 5) return;
          handlePlaqueSelect('globe-cathedral');
        }}
      >
        <group position={[0, -0.85, 0.76]} scale={1.18}>
          <MiniatureCathedralScene tex={tex} reducedMotion={reducedMotion} />
        </group>
      </group>

      <GlobeInternalSnow3D shakeEnergyRef={shakeEnergyRef} reducedMotion={reducedMotion} />

      <mesh position={[0, 0.25, 0]} renderOrder={3} raycast={() => null}>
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

/**
 * Compact dark-veined marble exhibition plinth with crimson velvet cushion pad,
 * brass edge molding, anchored gifts, and soft floor shadow blending into the page backdrop.
 */
function ExhibitionPlinth({ tex }: { tex: CrispGlobeTextures }) {
  const plinthGeo = useMemo(() => createPlinthGeometry(), []);

  useEffect(() => {
    return () => plinthGeo.dispose();
  }, [plinthGeo]);

  return (
    <group>
      {/* Soft Grounded Ambient Contact Shadow Beneath Plinth */}
      <mesh position={[0, -2.015, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
        <planeGeometry args={[5.9, 5.9]} />
        <meshBasicMaterial map={tex.shadowSprite} transparent depthWrite={false} opacity={0.9} />
      </mesh>

      {/* Veined Midnight Obsidian Marble Platter Base */}
      <mesh geometry={plinthGeo} receiveShadow castShadow>
        <meshStandardMaterial
          map={tex.marbleMap}
          color="#243859"
          roughness={0.28}
          metalness={0.2}
          envMapIntensity={1.3}
        />
      </mesh>

      {/* Brushed Gold Platter Rim Molding */}
      <mesh position={[0, -1.885, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.81, 0.036, 14, 72]} />
        <meshStandardMaterial color="#E6C258" metalness={0.9} roughness={0.18} envMapIntensity={1.6} />
      </mesh>

      {/* Inlaid Deep Crimson Velvet Cushion Pad & Gold Inlay Bezel */}
      <mesh position={[0, -1.845, 0]} receiveShadow>
        <cylinderGeometry args={[2.06, 2.06, 0.014, 60]} />
        <meshStandardMaterial color="#590D16" roughness={0.86} metalness={0.05} />
      </mesh>
      <mesh position={[0, -1.838, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.07, 0.02, 10, 64]} />
        <meshStandardMaterial color="#E6C258" metalness={0.88} roughness={0.2} envMapIntensity={1.5} />
      </mesh>

      {/* Wrapped Velvet Gifts & Glass Baubles Seated Neatly Around Plinth Rim */}
      <group position={[0, -1.84, 0]}>
        <CathedralGift position={[-1.92, 0.14, 1.44]} boxColor="#8B0000" ribbonColor="#F6E29D" size={0.3} rotY={0.42} />
        <CathedralGift position={[1.92, 0.13, 1.4]} boxColor="#064E3B" ribbonColor="#F6E29D" size={0.28} rotY={-0.36} />
        <CathedralGift position={[1.25, 0.12, -2.05]} boxColor="#C59B27" ribbonColor="#8B0000" size={0.26} rotY={0.25} />
        <CathedralGift position={[-1.6, 0.12, -1.8]} boxColor="#122B4C" ribbonColor="#F6E29D" size={0.26} rotY={-0.32} />

        {[
          { pos: [-1.5, 0.08, 1.9] as [number, number, number], r: 0.075, col: '#E8C55A' },
          { pos: [1.55, 0.075, 1.86] as [number, number, number], r: 0.072, col: '#B91C1C' },
          { pos: [2.36, 0.07, -0.52] as [number, number, number], r: 0.068, col: '#F6E29D' },
          { pos: [-2.36, 0.075, -0.5] as [number, number, number], r: 0.072, col: '#D4AF37' },
          { pos: [0.16, 0.08, -2.4] as [number, number, number], r: 0.075, col: '#B91C1C' },
        ].map((b, idx) => (
          <mesh key={idx} position={b.pos} castShadow>
            <sphereGeometry args={[b.r, 16, 16]} />
            <meshStandardMaterial color={b.col} metalness={0.9} roughness={0.12} envMapIntensity={1.6} />
          </mesh>
        ))}

        {/* Small Evergreen Sprig Clusters Accenting the Marble Rim */}
        {[
          [-2.24, 0.04, 0.8, 0.5],
          [2.26, 0.04, 0.76, -0.5],
          [-0.75, 0.04, -2.26, 2.5],
          [0.82, 0.04, -2.22, -2.4],
        ].map(([sx, sy, sz, rot], idx) => (
          <group key={idx} position={[sx, sy, sz]} rotation={[0, rot, 0]}>
            <mesh rotation={[Math.PI / 2.2, 0, 0]} castShadow>
              <coneGeometry args={[0.11, 0.34, 7]} />
              <meshStandardMaterial color="#09523D" roughness={0.75} />
            </mesh>
            <mesh position={[0.04, 0.03, 0.04]}>
              <sphereGeometry args={[0.03, 8, 8]} />
              <meshStandardMaterial color="#C81E1E" roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>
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

  const lookTarget = useMemo(() => new THREE.Vector3(0, -0.36, 0), []);
  const orbitDist = isMobile ? 8.9 : 8.15;
  const orbitY = isMobile ? 3.6 : 3.3;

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
      camera.fov = isMobile ? 49 : 45;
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
    if (controlsRef.current) {
      controlsRef.current.autoRotate =
        autoRotate && !reducedMotion && !isTransitioningRef.current;
    }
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
      autoRotateSpeed={0.42}
      minPolarAngle={Math.PI * 0.18}
      maxPolarAngle={Math.PI * 0.5}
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
      <GlobeStudioEnvironment />

      <hemisphereLight args={['#D0E4FF', '#1F314D', 0.52]} />
      <directionalLight
        position={[-6.0, 10.5, 7.5]}
        intensity={1.65}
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
      <directionalLight position={[6.5, 7.5, -6.5]} intensity={0.92} color="#FFE0A6" />
      <pointLight position={[0, 1.8, 6.4]} intensity={1.35} color="#FFE5A8" distance={18} decay={2} />

      <ExhibitionPlinth tex={tex} />

      <OuterGoldenDust reducedMotion={reducedMotion} />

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
 * Transparent-stage 360° Crystal Snow Globe with an heirloom walnut-and-brass
 * pedestal, curved engraved nameplates, and a marble velvet platter blending
 * directly into the surrounding night sky without horizon cutoffs.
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
      camera={{ position: [0, isMobile ? 3.6 : 3.3, isMobile ? 8.9 : 8.15], fov: isMobile ? 49 : 45 }}
      frameloop={inView && !reducedMotion ? 'always' : 'demand'}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        bindContextLost(gl.domElement);
      }}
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
