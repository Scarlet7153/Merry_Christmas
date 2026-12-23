import { memo, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';

/**
 * Procedural HDR-like reflection environment using Lightformers so glass snow globes,
 * champagne-gold filigree, and polished surfaces exhibit realistic winter sky and
 * warm hearth reflections without external network HDR dependencies.
 */
export const CinematicEnvironment = memo(function CinematicEnvironment({
  intensity = 1.05,
  resolution = 128,
}: {
  intensity?: number;
  resolution?: number;
}) {
  return (
    <Environment resolution={resolution} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={['#050D1A']} />

      {/* Cool Midnight Alpine Sky Dome */}
      <Lightformer
        form="rect"
        intensity={1.5}
        color="#23487A"
        position={[0, 12, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[30, 30, 1]}
      />

      {/* Crisp Icy Moonlight Key Highlight */}
      <Lightformer
        form="circle"
        intensity={3.6}
        color="#E6F2FF"
        position={[-9, 8, 6]}
        scale={[5, 5, 1]}
      />

      {/* Warm Golden Practical Rim & Horizon Bounce */}
      <Lightformer
        form="rect"
        intensity={3.2}
        color="#FFE09C"
        position={[8, 2.2, 5]}
        rotation={[0, -Math.PI / 3, 0]}
        scale={[8, 3.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#FFB85C"
        position={[-7, 1.4, 4]}
        rotation={[0, Math.PI / 3, 0]}
        scale={[6, 2.6, 1]}
      />

      {/* Subtle Cool Snow Ground Bounce */}
      <Lightformer
        form="rect"
        intensity={0.9}
        color="#8EB4E6"
        position={[0, -8, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[28, 28, 1]}
      />
    </Environment>
  );
});

interface VolumetricLightShaftProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  topRadius?: number;
  bottomRadius?: number;
  height?: number;
  color?: string;
  opacity?: number;
}

/**
 * Custom GLSL volumetric atmospheric cone simulating light scattering through cold mist.
 */
export function VolumetricLightShaft({
  position,
  rotation = [0, 0, 0],
  topRadius = 0.14,
  bottomRadius = 1.65,
  height = 4.6,
  color = '#FFE299',
  opacity = 0.22,
}: VolumetricLightShaftProps) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    }),
    [color, opacity]
  );

  return (
    <mesh position={position} rotation={rotation}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 22, 1, true]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPosition.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.75);
            float alpha = verticalFade * fresnel * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

interface PostProcessingProps {
  reducedMotion: boolean;
}

/**
 * Ensures React Three Fiber resumes its animation loop immediately whenever
 * `frameloop` switches from `"demand"` back to `"always"` (e.g., on viewport entry).
 */
export function FrameloopSynchronizer({ active }: { active: boolean }) {
  const frameloop = useThree((s) => s.frameloop);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  const target = active ? 'always' : 'demand';

  useEffect(() => {
    if (frameloop !== target) {
      setFrameloop(target);
      invalidate();
    }
  }, [frameloop, invalidate, setFrameloop, target]);

  return null;
}

/**
 * Lightweight Unreal-inspired post-processing pipeline: soft golden halation bloom,
 * vignette, and ACES Filmic tone mapping with multisampling disabled for 60 FPS scroll.
 */
export const CinematicPostProcessing = memo(function CinematicPostProcessing({
  reducedMotion,
}: PostProcessingProps) {
  if (reducedMotion) return null;

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.86}
        luminanceSmoothing={0.22}
        intensity={0.72}
        levels={4}
      />
      <Vignette offset={0.26} darkness={0.46} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
});
