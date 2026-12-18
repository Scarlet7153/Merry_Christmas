import { memo, useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { christmasAudio } from '../../audio/christmasAudio';
import { createGiftAnimState, stepGiftAnimation } from './giftAnimation';
import { sampleBackgroundSkiSlopeY } from './SkiingSnowman3D';
import { getChristmasPBRTextures } from './pbrTextures';

export interface HeroTreeGiftSpec {
  id: string;
  titleVi: string;
  wishVi: string;
  wishEn: string;
  accentHex: string;
  pos: [number, number, number];
  scale: [number, number, number];
  rot: number;
  boxColor: string;
  ribbonColor: string;
  isVelvet: boolean;
}

const PLAZA_Y = -2.51;

const plazaGiftY = (scaleY: number, baseElevation = PLAZA_Y) => baseElevation + scaleY * 0.43;

export const HERO_TREE_GIFTS: HeroTreeGiftSpec[] = [
  // Left Cluster under & flanking tree boughs
  {
    id: 'tree-gift-royal-crimson',
    titleVi: 'Hộp Nhung Đỏ Hoàng Gia',
    wishVi: 'Chúc gia đình luôn quây quần bên ánh lửa ấm áp và tiếng cười giòn tan đêm Giáng Sinh.',
    wishEn: 'Warm hearth, joyful laughter, and love that lingers.',
    accentHex: '#F6E29D',
    pos: [-2.56, plazaGiftY(0.58), 0.92],
    scale: [0.74, 0.58, 0.72],
    rot: 0.36,
    boxColor: '#8B0000',
    ribbonColor: '#D4AF37',
    isVelvet: true,
  },
  {
    id: 'tree-gift-emerald-tall',
    titleVi: 'Hộp Lục Bảo Rừng Thông',
    wishVi: 'Mong năm mới gõ cửa mang theo bình an xanh tươi và mọi dự định đều nảy nở rực rỡ.',
    wishEn: 'Evergreen peace and bright horizons in the coming year.',
    accentHex: '#6EE7B7',
    pos: [-1.74, plazaGiftY(0.68), 1.38],
    scale: [0.54, 0.68, 0.54],
    rot: -0.24,
    boxColor: '#064E3B',
    ribbonColor: '#F3DF98',
    isVelvet: true,
  },
  {
    id: 'tree-gift-ruby-front',
    titleVi: 'Hộp Hồng Ngọc Pha Lê',
    wishVi: 'Gửi tặng bạn những khoảnh khắc dịu dàng nhất, để trái tim luôn nhẹ nhàng và tràn đầy hy vọng.',
    wishEn: 'Tender moments and gentle warmth under the winter stars.',
    accentHex: '#FCA5A5',
    pos: [-1.02, plazaGiftY(0.46), 1.98],
    scale: [0.5, 0.46, 0.5],
    rot: 0.48,
    boxColor: '#7A0A0A',
    ribbonColor: '#FFFDF7',
    isVelvet: true,
  },
  {
    id: 'tree-gift-midnight-left',
    titleVi: 'Hộp Bầu Trời Đêm Sao',
    wishVi: 'Dù bạn đang ở phương trời nào, chúc ánh sao đêm Noel sẽ dẫn lối mọi điều tốt đẹp đến bên bạn.',
    wishEn: 'May guiding starlight bring magic wherever you are.',
    accentHex: '#93C5FD',
    pos: [-2.98, plazaGiftY(0.48), 0.16],
    scale: [0.56, 0.48, 0.56],
    rot: -0.58,
    boxColor: '#0D213B',
    ribbonColor: '#D4AF37',
    isVelvet: false,
  },
  {
    id: 'tree-gift-stacked-gold-left',
    titleVi: 'Hộp Báu Vật Ánh Kim',
    wishVi: 'Một điều ước nhỏ bé nhưng lấp lánh như vàng ròng: chúc bạn luôn hạnh phúc với lựa chọn của mình.',
    wishEn: 'Pure golden joy tucked inside a tiny sparkling ribbon.',
    accentHex: '#FFE299',
    pos: [-2.22, plazaGiftY(0.36), 1.72],
    scale: [0.42, 0.36, 0.42],
    rot: 0.72,
    boxColor: '#C59B27',
    ribbonColor: '#8B0000',
    isVelvet: false,
  },

  // Center-front & Right Cluster under tree boughs
  {
    id: 'tree-gift-champagne-wide',
    titleVi: 'Hộp Vàng Champagne Quý Phái',
    wishVi: 'Chúc mọi nỗ lực suốt năm qua của bạn đều hóa thành thành công rực rỡ và tự hào.',
    wishEn: 'Golden celebrations for every dream you carried this year.',
    accentHex: '#FDE68A',
    pos: [1.14, plazaGiftY(0.48), 1.92],
    scale: [0.68, 0.48, 0.58],
    rot: -0.44,
    boxColor: '#B89124',
    ribbonColor: '#7A0A0A',
    isVelvet: false,
  },
  {
    id: 'tree-gift-ivory-front',
    titleVi: 'Hộp Ngọc Trai Tuyết Trắng',
    wishVi: 'Chúc bạn một giấc ngủ thật ngon, một buổi sáng an yên và thật nhiều cái ôm ấm áp.',
    wishEn: 'Soft snowfall, quiet nights, and cherished embraces.',
    accentHex: '#E0F2FE',
    pos: [0.22, plazaGiftY(0.44), 2.18],
    scale: [0.48, 0.44, 0.48],
    rot: 0.28,
    boxColor: '#DCE6F2',
    ribbonColor: '#8B0000',
    isVelvet: false,
  },
  {
    id: 'tree-gift-emerald-right',
    titleVi: 'Hộp Thông Xanh Cổ Điển',
    wishVi: 'Nguyện chúc sức khỏe dồi dào, tâm trí an nhiên và nụ cười luôn rạng rỡ trên môi bạn.',
    wishEn: 'Timeless health, serenity, and bright winter smiles.',
    accentHex: '#6EE7B7',
    pos: [1.98, plazaGiftY(0.72), 1.32],
    scale: [0.54, 0.72, 0.54],
    rot: 0.22,
    boxColor: '#0A3D2E',
    ribbonColor: '#D4AF37',
    isVelvet: true,
  },
  {
    id: 'tree-gift-crimson-right',
    titleVi: 'Hộp Đỏ Nhung Phép Màu',
    wishVi: 'Chúc đêm Giáng Sinh mang đến một bất ngờ kỳ diệu khiến bạn nhớ mãi không quên.',
    wishEn: 'Unforgettable Christmas wonder wrapped in crimson velvet.',
    accentHex: '#FCA5A5',
    pos: [2.74, plazaGiftY(0.54), 0.72],
    scale: [0.68, 0.54, 0.64],
    rot: -0.34,
    boxColor: '#8B0000',
    ribbonColor: '#F6E29D',
    isVelvet: true,
  },
  {
    id: 'tree-gift-sapphire-right',
    titleVi: 'Hộp Lam Bảo Hoàng Hôn',
    wishVi: 'Mong mọi hành trình sắp tới của bạn đều hanh thông, gặp toàn người thương và điều lành.',
    wishEn: 'Fortunate journeys ahead filled with kindness and grace.',
    accentHex: '#93C5FD',
    pos: [3.08, plazaGiftY(0.46), -0.02],
    scale: [0.54, 0.46, 0.54],
    rot: 0.52,
    boxColor: '#112D4E',
    ribbonColor: '#D4AF37',
    isVelvet: false,
  },
  {
    id: 'tree-gift-stacked-crimson-right',
    titleVi: 'Hộp Quà Nhỏ Đoàn Viên',
    wishVi: 'Quà đẹp nhất đêm Noel chính là khoảnh khắc được ở bên những người bạn yêu quý nhất.',
    wishEn: 'The brightest gift is sharing the season together.',
    accentHex: '#F6E29D',
    pos: [2.34, plazaGiftY(0.38), 1.62],
    scale: [0.44, 0.38, 0.44],
    rot: 0.14,
    boxColor: '#064E3B',
    ribbonColor: '#D4AF37',
    isVelvet: true,
  },
];

export const BACKGROUND_RIDGE_GIFTS: HeroTreeGiftSpec[] = [
  {
    id: 'ridge-gift-crimson',
    titleVi: 'Hộp Quà Sườn Tuyết Đỏ',
    wishVi: 'Chúc từng bước đường năm mới của bạn luôn rực rỡ sắc màu lễ hội.',
    wishEn: 'Festive wonder glinting along every snowy trail.',
    accentHex: '#F6E29D',
    pos: [-4.45, plazaGiftY(0.44, sampleBackgroundSkiSlopeY(-4.45, -3.9)), -3.9],
    scale: [0.52, 0.44, 0.52],
    rot: 0.42,
    boxColor: '#8B0000',
    ribbonColor: '#D4AF37',
    isVelvet: true,
  },
  {
    id: 'ridge-gift-emerald',
    titleVi: 'Hộp Quà Sườn Tuyết Xanh',
    wishVi: 'An lành từ đỉnh tuyết trắng lan tỏa đến mọi ngóc ngách trái tim bạn.',
    wishEn: 'Peace echoing across moonlit alpine peaks.',
    accentHex: '#6EE7B7',
    pos: [-4.15, plazaGiftY(0.5, sampleBackgroundSkiSlopeY(-4.15, -4.6)), -4.6],
    scale: [0.46, 0.5, 0.46],
    rot: -0.32,
    boxColor: '#064E3B',
    ribbonColor: '#F3DF98',
    isVelvet: true,
  },
  {
    id: 'ridge-gift-sapphire',
    titleVi: 'Hộp Quà Sườn Tuyết Lam',
    wishVi: 'Ước mơ lấp lánh như ánh vàng soi sáng bầu trời đêm Noel.',
    wishEn: 'Starlit wishes gleaming under the midnight aurora.',
    accentHex: '#93C5FD',
    pos: [4.15, plazaGiftY(0.48, sampleBackgroundSkiSlopeY(4.15, -4.6)), -4.6],
    scale: [0.48, 0.48, 0.48],
    rot: 0.28,
    boxColor: '#0D213B',
    ribbonColor: '#D4AF37',
    isVelvet: false,
  },
  {
    id: 'ridge-gift-gold',
    titleVi: 'Hộp Quà Sườn Tuyết Vàng',
    wishVi: 'Một mùa Noel rạng ngời, may mắn và đủ đầy niềm vui.',
    wishEn: 'Golden radiance and abundant seasonal cheer.',
    accentHex: '#FDE68A',
    pos: [4.45, plazaGiftY(0.44, sampleBackgroundSkiSlopeY(4.45, -3.9)), -3.9],
    scale: [0.54, 0.44, 0.54],
    rot: -0.45,
    boxColor: '#B89124',
    ribbonColor: '#8B0000',
    isVelvet: false,
  },
];

export const ALL_HERO_TREE_GIFTS: HeroTreeGiftSpec[] = [
  ...HERO_TREE_GIFTS,
  ...BACKGROUND_RIDGE_GIFTS,
];

/**
 * Pure helper computing interactive hover/opened transform deltas for a tree-base gift.
 */
export function computeHeroGiftMotion(
  baseScale: [number, number, number],
  baseY: number,
  hovered: boolean,
  isOpen: boolean,
  reducedMotion: boolean,
  elapsed: number,
  index: number
): {
  posY: number;
  hoverWiggleZ: number;
  hoverScale: number;
  lidRestAngle: number;
} {
  const bob = reducedMotion
    ? 0
    : Math.sin(elapsed * 1.15 + index * 0.9) * (isOpen ? 0.008 : 0.015);
  const lift = hovered && !isOpen ? 0.045 : 0;
  const hoverWiggleZ =
    hovered && !reducedMotion && !isOpen ? Math.sin(elapsed * 16 + index) * 0.035 : 0;
  const hoverScale = hovered ? 1.075 : isOpen ? 1.04 : 1.0;

  return {
    posY: baseY + bob + lift + (baseScale[1] * (hoverScale - 1)) * 0.42,
    hoverWiggleZ,
    hoverScale,
    lidRestAngle: hovered && !isOpen ? -0.18 : 0,
  };
}

function createGiftSparkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,253,247,1)');
    g.addColorStop(0.42, 'rgba(246,226,157,0.85)');
    g.addColorStop(1, 'rgba(246,226,157,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const SPARK_BURST_COUNT = 22;

function GiftSparkleBurst({
  active,
  accentHex,
  reducedMotion,
  sprite,
}: {
  active: boolean;
  accentHex: string;
  reducedMotion: boolean;
  sprite: THREE.CanvasTexture;
}) {
  const pointsRef = useRef<THREE.Points | null>(null);
  const ageRef = useRef(0);
  const wasActive = useRef(false);
  const prewarmedRef = useRef(false);

  const { velocities, positions, colors } = useMemo(() => {
    const vel: THREE.Vector3[] = [];
    const pos = new Float32Array(SPARK_BURST_COUNT * 3);
    const col = new Float32Array(SPARK_BURST_COUNT * 3);
    const gold = new THREE.Color('#F6E29D');
    const snow = new THREE.Color('#FFFDF7');
    const accent = new THREE.Color(accentHex);

    for (let i = 0; i < SPARK_BURST_COUNT; i++) {
      const angle = (i / SPARK_BURST_COUNT) * Math.PI * 2 + (i % 3) * 0.25;
      const spd = 0.8 + ((i * 11) % 7) * 0.14;
      vel.push(
        new THREE.Vector3(
          Math.cos(angle) * spd * 0.65,
          1.4 + ((i * 7) % 6) * 0.22,
          Math.sin(angle) * spd * 0.65
        )
      );
      const chosen = i % 3 === 0 ? gold : i % 3 === 1 ? snow : accent;
      col[i * 3] = chosen.r;
      col[i * 3 + 1] = chosen.g;
      col[i * 3 + 2] = chosen.b;
    }
    return { velocities: vel, positions: pos, colors: col };
  }, [accentHex]);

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
    if (t < 0.22 || t > 2.2) {
      pointsRef.current.visible = false;
      return;
    }

    pointsRef.current.visible = true;
    const localT = t - 0.22;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < SPARK_BURST_COUNT; i++) {
      const v = velocities[i];
      attr.setXYZ(
        i,
        v.x * localT,
        0.42 + v.y * localT - 1.25 * localT * localT,
        v.z * localT
      );
    }
    attr.needsUpdate = true;

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - localT / 1.98);
  });

  return (
    <points ref={pointsRef} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={SPARK_BURST_COUNT} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={SPARK_BURST_COUNT} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.13}
        vertexColors
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

interface SingleHeroGiftProps {
  gift: HeroTreeGiftSpec;
  index: number;
  isOpen: boolean;
  isSelected: boolean;
  reducedMotion: boolean;
  sparkSprite: THREE.CanvasTexture;
  onToggleGift: (gift: HeroTreeGiftSpec) => void;
}

const SingleInteractiveHeroGift = memo(function SingleInteractiveHeroGift({
  gift,
  index,
  isOpen,
  isSelected,
  reducedMotion,
  sparkSprite,
  onToggleGift,
}: SingleHeroGiftProps) {
  const textures = useMemo(() => getChristmasPBRTextures(), []);
  const rootRef = useRef<THREE.Group | null>(null);
  const lidHingeRef = useRef<THREE.Group | null>(null);
  const coreGlowMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const hoveredRef = useRef(false);
  const animRef = useRef(createGiftAnimState(gift.scale));
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    invalidate();
  }, [isOpen, isSelected, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    if (!rootRef.current || !lidHingeRef.current) return;

    const elapsed = state.clock.elapsedTime;
    const next = stepGiftAnimation(animRef.current, {
      isOpen,
      isActive: isSelected,
      hovered: hoveredRef.current,
      reducedMotion,
      elapsed,
      rawDelta: delta,
      baseScale: gift.scale,
    });
    animRef.current = next;

    const motion = computeHeroGiftMotion(
      gift.scale,
      gift.pos[1],
      hoveredRef.current,
      isOpen,
      reducedMotion,
      elapsed,
      index
    );

    rootRef.current.position.y = motion.posY;
    rootRef.current.rotation.z = next.shakeZ + motion.hoverWiggleZ;
    rootRef.current.scale.set(next.scale[0], next.scale[1], next.scale[2]);

    // Blend lid opening with playful hover peek
    const targetLidAngle = isOpen ? next.lidAngle : motion.lidRestAngle;
    lidHingeRef.current.rotation.x = THREE.MathUtils.lerp(
      lidHingeRef.current.rotation.x,
      targetLidAngle,
      reducedMotion ? 1 : Math.min(1, Math.min(delta, 0.05) * 10)
    );
    lidHingeRef.current.position.y = next.lidY;

    if (coreGlowMatRef.current) {
      coreGlowMatRef.current.opacity = isOpen ? 0.92 : hoveredRef.current ? 0.52 : 0.08;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    christmasAudio.playChime(isOpen ? 'card' : 'gift');
    onToggleGift(gift);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredRef.current = true;
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'pointer';
    }
    invalidate();
  };

  const handlePointerOut = () => {
    hoveredRef.current = false;
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'auto';
    }
    invalidate();
  };

  const renderSurfaceMaterial = (isLid = false) =>
    gift.isVelvet ? (
      <meshStandardMaterial
        color={gift.boxColor}
        bumpMap={textures.velvet.bumpMap}
        bumpScale={0.03}
        roughnessMap={textures.velvet.roughnessMap}
        roughness={isLid ? 0.72 : 0.8}
        metalness={0.08}
        emissive={isSelected || isOpen ? gift.boxColor : '#000000'}
        emissiveIntensity={isSelected ? 0.28 : isOpen ? 0.16 : 0}
      />
    ) : (
      <meshStandardMaterial
        color={gift.boxColor}
        roughnessMap={textures.gold.roughnessMap}
        roughness={0.22}
        metalness={0.72}
        emissive={isSelected || isOpen ? gift.boxColor : '#000000'}
        emissiveIntensity={isSelected ? 0.24 : isOpen ? 0.14 : 0}
      />
    );

  return (
    <group
      ref={rootRef}
      name={gift.id}
      position={gift.pos}
      rotation={[0, gift.rot, 0]}
      scale={gift.scale}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Soft Snowy Ground Contact Shadow */}
      <mesh position={[0, -0.425, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.74, 18]} />
        <meshBasicMaterial color="#182C46" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Main Box Body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1, 0.86, 1]} />
        {renderSurfaceMaterial(false)}
      </mesh>

      {/* Glowing Inner Surprise Core visible when lid opens or peeks */}
      <mesh position={[0, 0.39, 0]}>
        <boxGeometry args={[0.88, 0.09, 0.88]} />
        <meshBasicMaterial
          ref={coreGlowMatRef}
          color={isOpen ? '#FFE299' : gift.accentHex}
          transparent
          opacity={0.08}
          toneMapped={false}
        />
      </mesh>

      {/* Cross Metallic Ribbons on Box Body */}
      <mesh>
        <boxGeometry args={[1.025, 0.87, 0.15]} />
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[0.15, 0.87, 1.025]} />
        <meshStandardMaterial
          color={gift.ribbonColor}
          roughnessMap={textures.gold.roughnessMap}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Articulated Hinged Lid & Twin Bow Loops */}
      <group ref={lidHingeRef} position={[0, 0.44, -0.52]}>
        <group position={[0, 0.075, 0.52]}>
          <mesh castShadow>
            <boxGeometry args={[1.07, 0.17, 1.07]} />
            {renderSurfaceMaterial(true)}
          </mesh>
          <mesh>
            <boxGeometry args={[1.09, 0.18, 0.155]} />
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.155, 0.18, 1.09]} />
            <meshStandardMaterial
              color={gift.ribbonColor}
              roughnessMap={textures.gold.roughnessMap}
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
          {/* Twin Luxury Silk Bow Loops */}
          <mesh position={[-0.1, 0.14, 0]} rotation={[0.16, 0.38, 0.28]}>
            <torusGeometry args={[0.11, 0.032, 8, 18]} />
            <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0.1, 0.14, 0]} rotation={[0.16, -0.38, -0.28]}>
            <torusGeometry args={[0.11, 0.032, 8, 18]} />
            <meshStandardMaterial color={gift.ribbonColor} metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      </group>

      {/* Sparkle Fountain on Open */}
      <GiftSparkleBurst
        active={isOpen}
        accentHex={gift.accentHex}
        reducedMotion={reducedMotion}
        sprite={sparkSprite}
      />
    </group>
  );
});

interface HeroBaseGiftsProps {
  openedIds: string[];
  selectedGiftId: string | null;
  reducedMotion: boolean;
  onToggleGift: (gift: HeroTreeGiftSpec) => void;
}

/**
 * Interactive multi-cluster arrangement of luxury velvet, foil & pearl gift boxes
 * surrounding the Christmas Tree base and background ridge. Shares a single
 * active accent pointLight so shader uniform count stays lean for instant 3D boot.
 */
export const HeroBaseGifts = memo(function HeroBaseGifts({
  openedIds,
  selectedGiftId,
  reducedMotion,
  onToggleGift,
}: HeroBaseGiftsProps) {
  const sparkSprite = useMemo(() => createGiftSparkTexture(), []);
  const activeLightRef = useRef<THREE.PointLight | null>(null);
  const selectedGift = useMemo(
    () => ALL_HERO_TREE_GIFTS.find((g) => g.id === selectedGiftId) ?? null,
    [selectedGiftId]
  );

  // Keep the pointLight mounted permanently so NUM_POINT_LIGHTS never changes on click
  // (avoids synchronous shader recompilation across all Hero materials when opening a gift).
  useEffect(() => {
    const light = activeLightRef.current;
    if (!light) return;
    if (selectedGift) {
      light.position.set(selectedGift.pos[0], selectedGift.pos[1] + 0.65, selectedGift.pos[2] + 0.25);
      light.color.set(selectedGift.accentHex);
      light.intensity = 1.65;
    } else {
      light.intensity = 0;
    }
  }, [selectedGift]);

  useEffect(() => {
    return () => {
      sparkSprite.dispose();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [sparkSprite]);

  return (
    <group name="hero-tree-base-gifts">
      <pointLight
        ref={activeLightRef}
        position={[0, -1.8, 1]}
        color="#F6E29D"
        intensity={0}
        distance={4.2}
        decay={2}
      />
      {ALL_HERO_TREE_GIFTS.map((gift, idx) => (
        <SingleInteractiveHeroGift
          key={gift.id}
          gift={gift}
          index={idx}
          isOpen={openedIds.includes(gift.id)}
          isSelected={selectedGiftId === gift.id}
          reducedMotion={reducedMotion}
          sparkSprite={sparkSprite}
          onToggleGift={onToggleGift}
        />
      ))}
    </group>
  );
});
