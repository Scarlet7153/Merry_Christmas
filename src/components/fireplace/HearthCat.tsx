import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { christmasAudio } from '../../audio/christmasAudio';

interface HeartParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  color: string;
  symbol: '♥' | '✦';
  scale: number;
}

interface HearthCatProps {
  reducedMotion: boolean;
}

const PET_PHRASES = [
  'Meoww~ ♥',
  'Purr... ấm quá!',
  'Thích được nựng ✦',
  'Meow! Ấm áp quá ♥',
] as const;

const HEART_COLORS = ['#ff6b7d', '#ffd47e', '#ff9db2', '#ffb454'] as const;

/**
 * Interactive sleeping ginger tabby cat curled on the hearthside Persian rug.
 * Supports stroking/rubbing (`pointermove`), tapping/clicking (`click`), and keyboard (`Enter`/`Space`)
 * to trigger purring audio, happy crescent eyes, rosy cheeks, tail wagging, and floating hearts.
 */
export function HearthCat({ reducedMotion }: HearthCatProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPurring, setIsPurring] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [hearts, setHearts] = useState<HeartParticle[]>([]);

  const purrTimeoutRef = useRef<number | null>(null);
  const lastStrokeMsRef = useRef<number>(0);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const nextHeartIdRef = useRef<number>(1);
  const cleanupTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (purrTimeoutRef.current !== null) {
        window.clearTimeout(purrTimeoutRef.current);
      }
      cleanupTimersRef.current.forEach((t) => window.clearTimeout(t));
      cleanupTimersRef.current = [];
    };
  }, []);

  const spawnHearts = useCallback(
    (burstCount: number) => {
      const created: HeartParticle[] = [];
      for (let i = 0; i < burstCount; i += 1) {
        const id = nextHeartIdRef.current++;
        const x = 52 + ((id * 19 + i * 17) % 52);
        const y = 6 - ((id * 7) % 10);
        const dx = ((id % 5) - 2) * 5;
        created.push({
          id,
          x,
          y,
          dx,
          color: HEART_COLORS[id % HEART_COLORS.length],
          symbol: id % 3 === 0 ? '✦' : '♥',
          scale: 0.92 + (id % 3) * 0.14,
        });
      }

      setHearts((prev) => [...prev.slice(-7), ...created]);

      if (!reducedMotion && typeof window !== 'undefined') {
        const cleanupTimer = window.setTimeout(() => {
          const ids = new Set(created.map((c) => c.id));
          setHearts((prev) => prev.filter((item) => !ids.has(item.id)));
        }, 1280);
        cleanupTimersRef.current.push(cleanupTimer);
      }
    },
    [reducedMotion]
  );

  const triggerPet = useCallback(
    (kind: 'stroke' | 'tap') => {
      const now = Date.now();
      if (kind === 'stroke' && now - lastStrokeMsRef.current < 160) {
        return;
      }
      lastStrokeMsRef.current = now;

      setIsPurring(true);
      setPetCount((prev) => prev + 1);
      christmasAudio.playCatPurr(kind);
      spawnHearts(kind === 'tap' ? 3 : 2);

      if (purrTimeoutRef.current !== null) {
        window.clearTimeout(purrTimeoutRef.current);
      }
      purrTimeoutRef.current = window.setTimeout(() => {
        setIsPurring(false);
        purrTimeoutRef.current = null;
      }, 2200);
    },
    [spawnHearts]
  );

  const handlePointerEnter = (e: ReactPointerEvent<SVGGElement>) => {
    setIsHovered(true);
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    lastPosRef.current = null;
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGGElement>) => {
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!lastPosRef.current) {
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= 14) {
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      triggerPet('stroke');
    }
  };

  const handleClick = () => {
    // Allow direct tap/click immediately without double-triggering right after a pointer move
    const now = Date.now();
    if (now - lastStrokeMsRef.current < 120) return;
    triggerPet('tap');
  };

  const handleKeyDown = (e: ReactKeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerPet('tap');
    }
  };

  const activePhrase = PET_PHRASES[Math.max(0, petCount - 1) % PET_PHRASES.length];
  const labelText = isPurring
    ? petCount > 1
      ? `${activePhrase} (${petCount})`
      : activePhrase
    : isHovered
    ? 'Vuốt ve bé mèo ✦'
    : '';

  return (
    <g
      transform="translate(275, 672)"
      role="button"
      tabIndex={0}
      data-hearth-cat="true"
      data-cat-purring={isPurring ? 'true' : 'false'}
      data-pet-count={petCount}
      aria-label="Vuốt ve chú mèo đang ngủ bên lò sưởi"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="pointer-events-auto cursor-grab outline-none focus-visible:[&_.cat-focus-ring]:opacity-100 active:cursor-grabbing"
    >
      {/* Generous Invisible Hitbox for Effortless Stroking & Mobile Tap */}
      <ellipse cx="64" cy="30" rx="78" ry="42" fill="transparent" />

      {/* Accessible Focus Ring & Warm Purr Halo */}
      <ellipse
        cx="60"
        cy="42"
        rx="74"
        ry="24"
        fill="#ffd47e"
        fillOpacity={isPurring ? 0.28 : isHovered ? 0.14 : 0}
        className="transition-opacity duration-300"
      />
      <ellipse
        cx="60"
        cy="34"
        rx="72"
        ry="34"
        fill="none"
        stroke="#ffd47e"
        strokeWidth="1.8"
        strokeDasharray="4 4"
        className="cat-focus-ring opacity-0 transition-opacity duration-200"
      />

      {/* Soft Contact Shadow Under Cat */}
      <ellipse cx="62" cy="48" rx="64" ry="14" fill="#180405" fillOpacity="0.6" />

      {/* Breathing / Cozy Purring Curled Ginger Tabby Cat */}
      <g className={reducedMotion ? '' : isPurring ? 'animate-cat-purr' : 'animate-cat-breathe'}>
        {/* Wrapped Tail (Swishes Playfully When Purring) */}
        <path
          d="M 10,42 C -14,34 -10,12 16,18"
          fill="none"
          stroke="#b85d22"
          strokeWidth="12"
          strokeLinecap="round"
          className={!reducedMotion && isPurring ? 'animate-cat-tail-wag' : ''}
        />

        {/* Body & Tabby Stripes */}
        <ellipse cx="56" cy="34" rx="50" ry="24" fill="#c86b2a" />
        <path
          d="M34,14 Q40,26 32,38 M52,11 Q58,24 50,38 M70,14 Q74,26 68,38"
          fill="none"
          stroke="#853c11"
          strokeOpacity="0.65"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Head, Ears & Expressive Eyes */}
        <circle cx="96" cy="33" r="18" fill="#d47632" />
        <g className={!reducedMotion && isPurring ? 'animate-cat-ear-twitch' : ''}>
          <polygon points="84,18 90,6 98,16" fill="#c86b2a" />
          <polygon points="87,16 90,9 95,16" fill="#f3a683" fillOpacity="0.65" />
          <polygon points="98,16 108,8 110,21" fill="#c86b2a" />
          <polygon points="101,16 107,11 108,19" fill="#f3a683" fillOpacity="0.65" />
        </g>

        {/* Happy Crescent Eyes (^ ^) When Petted vs Closed Sleeping Eyes (U U) */}
        {isPurring ? (
          <g fill="none" stroke="#421d08" strokeWidth="1.9" strokeLinecap="round">
            <path d="M89,35 Q93.5,29 98,35" />
            <path d="M101,35 Q105.5,29 110,35" />
          </g>
        ) : (
          <g fill="none" stroke="#421d08" strokeWidth="1.6" strokeLinecap="round">
            <path d="M90,34 Q94,37 98,34" />
            <path d="M101,34 Q105,37 109,34" />
          </g>
        )}

        {/* Warm Blush Cheeks on Petting */}
        <circle
          cx="88"
          cy="38"
          r="3.4"
          fill="#ff7b8a"
          fillOpacity={isPurring ? 0.68 : 0.14}
          className="transition-opacity duration-300"
        />
        <circle
          cx="111"
          cy="38"
          r="3.4"
          fill="#ff7b8a"
          fillOpacity={isPurring ? 0.68 : 0.14}
          className="transition-opacity duration-300"
        />

        {/* Nose & Tiny Happy Whisker Smile */}
        <circle cx="100" cy="39" r="2" fill="#ff9e9e" />
        {isPurring && (
          <path
            d="M96.5,41.5 Q100,44 103.5,41.5"
            fill="none"
            stroke="#5a240c"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Sleeping "z z Z" Letters (Fade Out While Happily Purring) */}
      {!reducedMotion && !isPurring && (
        <g fill="#f6e8cf" fontFamily="serif" fontStyle="italic" fontWeight="700" aria-hidden="true">
          <text x="116" y="14" fontSize="13" className="animate-sleep-z">
            z
          </text>
          <text
            x="128"
            y="2"
            fontSize="16"
            className="animate-sleep-z"
            style={{ animationDelay: '1.1s' }}
          >
            z
          </text>
          <text
            x="140"
            y="-12"
            fontSize="19"
            className="animate-sleep-z"
            style={{ animationDelay: '2.2s' }}
          >
            Z
          </text>
        </g>
      )}

      {/* Floating Heart & Sparkle Particles Spawned When Stroked or Tapped */}
      {hearts.map((h) => (
        <text
          key={h.id}
          x={h.x}
          y={h.y}
          fontSize={Math.round(14 * h.scale)}
          fill={h.color}
          textAnchor="middle"
          aria-hidden="true"
          className={reducedMotion ? 'opacity-90' : 'animate-cat-heart'}
          style={{ ['--heart-dx' as string]: `${h.dx}px` }}
        >
          {h.symbol}
        </text>
      ))}

      {/* Subtle Speech Chip Above Cat on Hover or Purr */}
      {labelText && (
        <g transform="translate(86, -18)" aria-hidden="true">
          <rect
            x="-76"
            y="-16"
            width="152"
            height="24"
            rx="12"
            fill="#1f0d10"
            fillOpacity="0.92"
            stroke="#ffd47e"
            strokeOpacity={isPurring ? 0.85 : 0.45}
            strokeWidth="1.1"
          />
          <text
            x="0"
            y="-0.5"
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill={isPurring ? '#ffd47e' : '#f6e8cf'}
          >
            {labelText}
          </text>
        </g>
      )}
    </g>
  );
}
