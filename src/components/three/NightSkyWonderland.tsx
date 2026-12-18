import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface NightSkyWonderlandProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

const MAX_STAR_COUNT = 420;

/**
 * Generates deterministic deep-sky starfield buffers distributed across the upper
 * celestial hemisphere behind the snowy mountains and Castle.
 */
export function generateStarfieldBuffers(count = MAX_STAR_COUNT): {
  positions: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
  sizes: Float32Array;
  colors: Float32Array;
} {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);

  const whiteStar = new THREE.Color('#FFFDF7');
  const blueStar = new THREE.Color('#BFDFFF');
  const goldStar = new THREE.Color('#F6E29D');

  for (let i = 0; i < count; i++) {
    // Golden-ratio spherical distribution across upper backdrop sky
    const u = ((i * 0.6180339887) % 1);
    const v = (i + 0.5) / count;
    const azimuth = -Math.PI * 0.92 + u * Math.PI * 0.84; // Mainly rear hemisphere (-Z)
    const elevation = 0.04 + Math.pow(v, 0.78) * 0.95; // Above mountain horizon
    const radius = 52 + ((i * 17) % 9);

    positions[i * 3] = Math.cos(azimuth) * Math.cos(elevation) * radius;
    positions[i * 3 + 1] = 1.5 + Math.sin(elevation) * radius * 0.72;
    positions[i * 3 + 2] = -6 + Math.sin(azimuth) * Math.cos(elevation) * radius;

    phases[i] = (i * 1.91) % (Math.PI * 2);
    speeds[i] = 1.1 + ((i * 13) % 7) * 0.34;
    sizes[i] = i % 11 === 0 ? 3.2 : 1.1 + ((i * 7) % 5) * 0.34;

    const palettePick = i % 7 === 0 ? goldStar : i % 3 === 0 ? blueStar : whiteStar;
    colors[i * 3] = palettePick.r;
    colors[i * 3 + 1] = palettePick.g;
    colors[i * 3 + 2] = palettePick.b;
  }

  return { positions, phases, speeds, sizes, colors };
}

/**
 * Wraps a drifting night cloud's horizontal X position smoothly within sky bounds.
 */
export function advanceDriftingCloudX(
  currentX: number,
  speed: number,
  dt: number,
  minX = -32,
  maxX = 28
): number {
  const next = currentX + speed * dt;
  if (next > maxX) return minX;
  if (next < minX) return maxX;
  return next;
}

function createMoonSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(54, 50, 8, 64, 64, 62);
    grad.addColorStop(0, '#FFFDF7');
    grad.addColorStop(0.65, '#F5E8C8');
    grad.addColorStop(1, '#D3DFEF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Soft lunar maria shading
    const patches = [
      [48, 44, 18, 0.08],
      [76, 58, 22, 0.09],
      [56, 78, 15, 0.07],
      [82, 40, 12, 0.06],
    ];
    for (const [cx, cy, r, a] of patches) {
      const p = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      p.addColorStop(0, `rgba(110, 128, 156, ${a})`);
      p.addColorStop(1, 'rgba(110, 128, 156, 0)');
      ctx.fillStyle = p;
      ctx.fillRect(0, 0, 128, 128);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftGlowSpriteTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.35, midColor);
    g.addColorStop(1, 'rgba(15, 35, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCloudPuffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 64);
    const puffs = [
      [34, 38, 22],
      [56, 28, 26],
      [78, 32, 24],
      [96, 40, 18],
    ];
    for (const [cx, cy, r] of puffs) {
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, 'rgba(205, 224, 248, 0.34)');
      g.addColorStop(0.55, 'rgba(148, 180, 220, 0.14)');
      g.addColorStop(1, 'rgba(110, 145, 192, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 64);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface CloudSeed {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  speed: number;
  opacity: number;
}

const NIGHT_CLOUDS: CloudSeed[] = [
  { x: -18, y: 12.2, z: -42, scaleX: 11.5, scaleY: 3.4, speed: 0.24, opacity: 0.14 },
  { x: -4, y: 10.6, z: -40, scaleX: 9.2, scaleY: 2.8, speed: 0.18, opacity: 0.11 },
  { x: 10, y: 13.4, z: -43, scaleX: 12.5, scaleY: 3.6, speed: 0.21, opacity: 0.12 },
  { x: -24, y: 9.1, z: -39, scaleX: 8.6, scaleY: 2.6, speed: 0.28, opacity: 0.09 },
  { x: 20, y: 11.0, z: -41, scaleX: 10.0, scaleY: 3.1, speed: 0.16, opacity: 0.11 },
];

/**
 * Combines 4 lightweight GPU celestial layers behind the Hero Winter Valley:
 * 1. Smooth twilight-to-midnight sky dome gradient + faint horizon glow
 * 2. Deep twinkling starfield across the upper sky
 * 3. Scrolling GLSL Aurora Borealis northern lights ribbons
 * 4. Textured Full Moon with soft halo and slowly drifting translucent night clouds
 */
export function NightSkyWonderland({ isMobile, reducedMotion }: NightSkyWonderlandProps) {
  const starGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const cloudRefs = useRef<Array<THREE.Mesh | null>>([]);
  const cloudPositionsXRef = useRef<number[]>(NIGHT_CLOUDS.map((c) => c.x));

  const moonTex = useMemo(() => createMoonSurfaceTexture(), []);
  const moonHaloTex = useMemo(
    () => createSoftGlowSpriteTexture('rgba(220, 232, 250, 0.36)', 'rgba(110, 148, 200, 0.1)'),
    []
  );
  const cloudTex = useMemo(() => createCloudPuffTexture(), []);

  const starData = useMemo(() => generateStarfieldBuffers(MAX_STAR_COUNT), []);
  const activeStars = isMobile ? 240 : MAX_STAR_COUNT;

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.35) : 1,
      },
    }),
    []
  );

  const auroraUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.24 },
    }),
    []
  );

  // Curved backdrop ribbon mesh for Aurora Borealis behind Castle & ridges
  const auroraGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(54, 15, 48, 12);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const curveZ = -Math.pow(x / 27, 2) * 6.5 + Math.sin(x * 0.18) * 1.8;
      pos.setZ(i, curveZ);
      pos.setY(i, y + Math.sin(x * 0.12) * 0.9);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    if (starGeoRef.current) {
      starGeoRef.current.setDrawRange(0, activeStars);
    }
  }, [activeStars]);

  useEffect(() => {
    return () => {
      moonTex.dispose();
      moonHaloTex.dispose();
      cloudTex.dispose();
      auroraGeo.dispose();
    };
  }, [auroraGeo, cloudTex, moonHaloTex, moonTex]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    skyUniforms.uTime.value += dt;
    starUniforms.uTime.value += dt;
    auroraUniforms.uTime.value += dt;

    for (let i = 0; i < NIGHT_CLOUDS.length; i++) {
      const cloud = NIGHT_CLOUDS[i];
      const nextX = advanceDriftingCloudX(cloudPositionsXRef.current[i], cloud.speed, dt);
      cloudPositionsXRef.current[i] = nextX;
      const mesh = cloudRefs.current[i];
      if (mesh) {
        mesh.position.x = nextX;
      }
    }
  });

  const moonPos: [number, number, number] = isMobile ? [-5.8, 14.5, -45] : [-15.8, 12.4, -45];

  return (
    <group name="hero-celestial-night-sky">
      {/* 1. 3D Gradient Night Sky Dome + Faint Horizon & Milky Way Band */}
      <mesh position={[0, 0, -8]} frustumCulled={false}>
        <sphereGeometry args={[62, 32, 24]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vWorldDir;
            void main() {
              vWorldDir = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vWorldDir;
            uniform float uTime;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }

            float noise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                u.y
              );
            }

            void main() {
              float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);

              // Gentle multi-harmonic waving undulation across the night sky dome
              float waveA = sin(vWorldDir.x * 4.2 + uTime * 0.42 + vWorldDir.z * 1.4);
              float waveB = cos(vWorldDir.x * 7.6 - uTime * 0.30 + vWorldDir.y * 2.4);
              float ribbonRipple = waveA * 0.032 + waveB * 0.015;

              float hWave = clamp(h + ribbonRipple, 0.0, 1.0);
              float skyT = smoothstep(0.45, 0.92, hWave);

              // True linear-space colors calibrated for ACES + sRGB output (dark #040A18 -> #0C2242)
              vec3 horizonCol = vec3(0.006, 0.022, 0.058);
              vec3 midCol = vec3(0.002, 0.007, 0.022);
              vec3 zenithCol = vec3(0.0005, 0.0018, 0.0065);

              vec3 col = mix(horizonCol, midCol, smoothstep(0.0, 0.38, skyT));
              col = mix(col, zenithCol, smoothstep(0.3, 0.95, skyT));

              // Subtle breathing horizon rim behind snowy mountains
              float horizonBand = exp(-pow((h - 0.5 + ribbonRipple * 0.45) * 10.5, 2.0));
              col += vec3(0.01, 0.02, 0.042) * horizonBand * 0.45;

              // Undulating linear sky color ribbons gliding slowly across the dome
              float upperSkyMask = smoothstep(0.49, 0.57, h) * smoothstep(0.88, 0.64, h);
              float silkCenterA = 0.615
                + sin(vWorldDir.x * 4.0 + uTime * 0.38) * 0.040
                + cos(vWorldDir.x * 7.4 - uTime * 0.26) * 0.018;
              float silkCenterB = 0.655
                + cos(vWorldDir.x * 3.5 - uTime * 0.33 + 1.2) * 0.038
                + sin(vWorldDir.x * 6.8 + uTime * 0.22) * 0.016;

              float silkBandA = exp(-pow((h - silkCenterA) * 11.5, 2.0)) * upperSkyMask;
              float silkBandB = exp(-pow((h - silkCenterB) * 10.5, 2.0)) * upperSkyMask;
              float shimmerA = 0.68 + 0.32 * sin(vWorldDir.x * 6.5 - uTime * 0.46);
              float shimmerB = 0.68 + 0.32 * cos(vWorldDir.x * 5.2 + uTime * 0.41);

              col += vec3(0.004, 0.018, 0.042) * silkBandA * shimmerA * 0.68;
              col += vec3(0.010, 0.008, 0.028) * silkBandB * shimmerB * 0.62;

              // Curving, undulating Milky Way star-dust whisper in dark sky
              float diagWave = sin(vWorldDir.x * 4.6 + uTime * 0.34) * 0.052
                             + cos(vWorldDir.x * 8.2 - uTime * 0.22) * 0.024;
              float diag = vWorldDir.x * 0.54 + vWorldDir.y * 0.82 - 0.25 + diagWave;
              float bandMask = exp(-diag * diag * 11.5) * smoothstep(0.48, 0.72, h);
              float neb = noise(vWorldDir.xy * 7.5 + vec2(uTime * 0.018, sin(uTime * 0.18) * 0.1));
              float nebFine = noise(vWorldDir.xy * 18.0 - vec2(uTime * 0.012, 0.0));
              col += vec3(0.006, 0.014, 0.032) * bandMask * (0.45 + neb * 0.55);
              col += vec3(0.009, 0.007, 0.018) * bandMask * nebFine * 0.28;

              gl_FragColor = vec4(col, 1.0);
              #include <colorspace_fragment>
            }
          `}
        />
      </mesh>

      {/* 2. 420-Star Deep Night Sky Starfield */}
      <points frustumCulled={false}>
        <bufferGeometry ref={starGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            count={MAX_STAR_COUNT}
            array={starData.positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aPhase"
            count={MAX_STAR_COUNT}
            array={starData.phases}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aSpeed"
            count={MAX_STAR_COUNT}
            array={starData.speeds}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={MAX_STAR_COUNT}
            array={starData.sizes}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-color"
            count={MAX_STAR_COUNT}
            array={starData.colors}
            itemSize={3}
          />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
          uniforms={starUniforms}
          vertexShader={`
            attribute float aPhase;
            attribute float aSpeed;
            attribute float aSize;
            uniform float uTime;
            uniform float uPixelRatio;
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
              vColor = color;
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mvPosition;
              float twinkle = 0.5 + 0.5 * sin(uTime * aSpeed + aPhase);
              vAlpha = mix(0.28, 0.95, twinkle * twinkle);
              gl_PointSize = aSize * uPixelRatio * (0.85 + twinkle * 0.35);
            }
          `}
          fragmentShader={`
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
              vec2 p = gl_PointCoord - vec2(0.5);
              float d = length(p);
              if (d > 0.5) discard;
              float core = smoothstep(0.5, 0.04, d);
              gl_FragColor = vec4(vColor, core * vAlpha);
            }
          `}
        />
      </points>

      {/* 3. Animated 3D Aurora Borealis Curtain High Behind Mountains & Castle */}
      <mesh geometry={auroraGeo} position={[-2.5, 11.4, -36]} frustumCulled={false}>
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          uniforms={auroraUniforms}
          vertexShader={`
            uniform float uTime;
            varying vec2 vUv;
            void main() {
              vUv = uv;
              vec3 displaced = position;
              float sway = sin(uv.x * 7.5 + uTime * 0.48) * 0.42
                         + cos(uv.x * 13.0 - uTime * 0.34) * 0.20;
              displaced.y += sway * 0.55;
              displaced.z += sway;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
            }
          `}
          fragmentShader={`
            varying vec2 vUv;
            uniform float uTime;
            uniform float uIntensity;

            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float noise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                u.y
              );
            }

            void main() {
              float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
              float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

              float wave = sin(vUv.x * 11.0 + uTime * 0.28) * 0.12;
              float rayNoise = noise(vec2(vUv.x * 14.0 + uTime * 0.11, vUv.y * 1.4 - uTime * 0.08));
              float fineRays = noise(vec2(vUv.x * 34.0 - uTime * 0.18, vUv.y * 2.1 + wave * 3.0));
              float curtain = smoothstep(0.28, 0.86, rayNoise * 0.65 + fineRays * 0.45);

              vec3 emerald = vec3(0.015, 0.28, 0.18);
              vec3 cyanIce = vec3(0.035, 0.24, 0.45);
              vec3 goldHint = vec3(0.32, 0.24, 0.10);

              vec3 col = mix(emerald, cyanIce, smoothstep(0.15, 0.78, vUv.y + wave));
              col = mix(col, goldHint, smoothstep(0.65, 1.0, vUv.y) * 0.18);

              float alpha = edgeX * edgeY * curtain * uIntensity;
              gl_FragColor = vec4(col, alpha);
              #include <colorspace_fragment>
            }
          `}
        />
      </mesh>

      {/* 4. Luminous Full Moon with Soft Atmospheric Halo */}
      <group position={moonPos}>
        <mesh>
          <circleGeometry args={[1.95, 32]} />
          <meshBasicMaterial map={moonTex} color="#DCE6F2" fog={false} />
        </mesh>
        <mesh position={[0, 0, -0.2]}>
          <planeGeometry args={[6.8, 6.8]} />
          <meshBasicMaterial
            map={moonHaloTex}
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>

      {/* Drifting Translucent Night Clouds Lit by Moonlight */}
      {NIGHT_CLOUDS.map((cloud, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          position={[cloud.x, cloud.y, cloud.z]}
        >
          <planeGeometry args={[cloud.scaleX, cloud.scaleY]} />
          <meshBasicMaterial
            map={cloudTex}
            color="#88A4CA"
            transparent
            opacity={cloud.opacity}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
}
