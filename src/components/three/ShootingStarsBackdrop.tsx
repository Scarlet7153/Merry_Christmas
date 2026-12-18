import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface ShootingStarSlot {
  active: boolean;
  progress: number;
  duration: number;
  cooldown: number;
  startX: number;
  startY: number;
  startZ: number;
  velX: number;
  velY: number;
  length: number;
}

export function createInitialShootingStarPool(
  count = 4,
  rng: () => number = Math.random
): ShootingStarSlot[] {
  return Array.from({ length: count }, (_, idx) => ({
    active: false,
    progress: 0,
    duration: 0.78 + rng() * 0.35,
    // Stagger startup so a first shooting star appears within ~1.6s, then randomly afterwards
    cooldown: idx === 0 ? 1.4 + rng() * 1.1 : 3.2 + idx * 2.1 + rng() * 4.2,
    startX: -12 + rng() * 24,
    startY: 5.2 + rng() * 5.2,
    startZ: -24 + rng() * 5,
    velX: 9.5 + rng() * 4.5,
    velY: -4.2 - rng() * 2.4,
    length: 2.1 + rng() * 1.2,
  }));
}

/**
 * Advances a single shooting star slot through random idle cooldown and diagonal
 * night-sky flight with zero heap allocations.
 */
export function stepShootingStarSlot(
  slot: ShootingStarSlot,
  dt: number,
  rng: () => number = Math.random
): { x: number; y: number; z: number; angle: number; opacity: number; scaleLen: number } {
  if (!slot.active) {
    slot.cooldown -= dt;
    if (slot.cooldown <= 0) {
      slot.active = true;
      slot.progress = 0;
      slot.duration = 0.72 + rng() * 0.42;
      const dir = rng() > 0.35 ? 1 : -1;
      slot.startX = dir > 0 ? -15 + rng() * 16 : -2 + rng() * 14;
      slot.startY = 5.4 + rng() * 5.4;
      slot.startZ = -25 + rng() * 6;
      slot.velX = dir * (9.2 + rng() * 5.5);
      slot.velY = -(3.8 + rng() * 2.8);
      slot.length = 2.1 + rng() * 1.3;
    }
    return { x: slot.startX, y: slot.startY, z: slot.startZ, angle: 0, opacity: 0, scaleLen: 0.01 };
  }

  slot.progress += dt / slot.duration;
  if (slot.progress >= 1) {
    slot.active = false;
    slot.progress = 0;
    slot.cooldown = 2.6 + rng() * 6.4;
    return { x: slot.startX, y: slot.startY, z: slot.startZ, angle: 0, opacity: 0, scaleLen: 0.01 };
  }

  const p = slot.progress;
  // Ease out quickly at launch, then stretch gently while fading out
  const travel = 1 - Math.pow(1 - p, 1.8);
  const fade = Math.sin(p * Math.PI);
  const x = slot.startX + slot.velX * travel;
  const y = slot.startY + slot.velY * travel;
  const angle = Math.atan2(slot.velY, slot.velX);

  return {
    x,
    y,
    z: slot.startZ,
    angle,
    opacity: fade * 0.95,
    scaleLen: slot.length * (0.45 + fade * 0.65),
  };
}

/**
 * Pooled random shooting stars streaking periodically across the dark winter sky
 * behind the Illuminated Castle and snow-capped mountains.
 */
export function ShootingStarsBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  const poolRef = useRef<ShootingStarSlot[] | null>(null);
  if (!poolRef.current) {
    poolRef.current = createInitialShootingStarPool(4);
  }

  const tailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const headRefs = useRef<Array<THREE.Mesh | null>>([]);
  const slotIndices = useMemo(() => [0, 1, 2, 3], []);

  useFrame((_, delta) => {
    const pool = poolRef.current;
    if (!pool) return;
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05);

    for (let i = 0; i < pool.length; i++) {
      const slot = pool[i];
      const out = stepShootingStarSlot(slot, dt);
      const tailMesh = tailRefs.current[i];
      const headMesh = headRefs.current[i];

      if (tailMesh) {
        if (!slot.active || out.opacity <= 0.01) {
          tailMesh.visible = false;
        } else {
          tailMesh.visible = true;
          const half = out.scaleLen * 0.5;
          tailMesh.position.set(
            out.x - Math.cos(out.angle) * half,
            out.y - Math.sin(out.angle) * half,
            out.z
          );
          tailMesh.rotation.set(0, 0, out.angle);
          tailMesh.scale.set(out.scaleLen, 1, 1);
          const mat = tailMesh.material as THREE.MeshBasicMaterial;
          mat.opacity = out.opacity * 0.85;
        }
      }

      if (headMesh) {
        if (!slot.active || out.opacity <= 0.01) {
          headMesh.visible = false;
        } else {
          headMesh.visible = true;
          headMesh.position.set(out.x, out.y, out.z + 0.05);
          headMesh.scale.setScalar(0.65 + out.opacity * 0.55);
          const mat = headMesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.min(1, out.opacity * 1.15);
        }
      }
    }
  });

  if (reducedMotion) return null;

  return (
    <group name="night-sky-shooting-stars">
      {slotIndices.map((idx) => (
        <group key={idx}>
          <mesh
            ref={(el) => {
              tailRefs.current[idx] = el;
            }}
            visible={false}
          >
            <planeGeometry args={[1, 0.045]} />
            <meshBasicMaterial
              color="#FFE7A3"
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              headRefs.current[idx] = el;
            }}
            visible={false}
          >
            <circleGeometry args={[0.075, 10]} />
            <meshBasicMaterial
              color="#FFFDF7"
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
