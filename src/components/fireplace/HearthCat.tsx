import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { christmasAudio } from '../../audio/christmasAudio';

export type CatReaction = 'idle' | 'love' | 'angry';

interface HeartParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  color: string;
  scale: number;
  delayMs: number;
}

interface HearthCatProps {
  reducedMotion: boolean;
}

const HEART_COLORS = ['#ff4d6d', '#ffd47e', '#ff758f', '#ff8fa3', '#ffb454'] as const;

const CLAW_PATHS = [
  { d: 'M 94,4 Q 62,38 24,78', delay: '0ms' },
  { d: 'M 107,14 Q 73,49 34,90', delay: '45ms' },
  { d: 'M 119,26 Q 84,60 46,100', delay: '90ms' },
  { d: 'M 129,40 Q 96,72 60,108', delay: '135ms' },
] as const;

/**
 * Interactive sleeping ginger tabby cat curled on the hearthside Persian rug.
 * Responds exclusively to click/tap (or keyboard Enter/Space) with zero text overlays,
 * randomly rolling between two reactions:
 * - Love: cozy purr, smiling crescent eyes, blushing cheeks, and rising SVG hearts.
 * - Angry: flattened ears, glaring slit eyes, hissing fangs, paw swipe, and crimson claw slashes.
 */
export function HearthCat({ reducedMotion }: HearthCatProps) {
  const [reaction, setReaction] = useState<CatReaction>('idle');
  const [interactionCount, setInteractionCount] = useState(0);
  const [effectSeq, setEffectSeq] = useState(0);
  const [hearts, setHearts] = useState<HeartParticle[]>([]);

  const reactionTimeoutRef = useRef<number | null>(null);
  const nextHeartIdRef = useRef<number>(1);
  const cleanupTimersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    if (reactionTimeoutRef.current !== null) {
      window.clearTimeout(reactionTimeoutRef.current);
      reactionTimeoutRef.current = null;
    }
    cleanupTimersRef.current.forEach((t) => window.clearTimeout(t));
    cleanupTimersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const spawnHearts = useCallback(() => {
    const offsets = [-12, -4, 4, 11, -7];
    const created: HeartParticle[] = [];
    for (let i = 0; i < 5; i += 1) {
      const id = nextHeartIdRef.current++;
      created.push({
        id,
        x: 56 + i * 14 + (id % 5),
        y: 12 - (i % 3) * 8,
        dx: offsets[i],
        color: HEART_COLORS[(id + i) % HEART_COLORS.length],
        scale: 0.78 + (i % 3) * 0.22,
        delayMs: i * 85,
      });
    }

    setHearts(created);

    if (!reducedMotion && typeof window !== 'undefined') {
      const cleanupTimer = window.setTimeout(() => {
        const ids = new Set(created.map((c) => c.id));
        setHearts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1650);
      cleanupTimersRef.current.push(cleanupTimer);
    }
  }, [reducedMotion]);

  const triggerInteraction = useCallback(() => {
    clearTimers();

    const nextReaction: Exclude<CatReaction, 'idle'> =
      Math.random() < 0.5 ? 'love' : 'angry';

    setReaction(nextReaction);
    setInteractionCount((prev) => prev + 1);
    setEffectSeq((prev) => prev + 1);

    if (nextReaction === 'love') {
      christmasAudio.playCatPurr('tap');
      spawnHearts();
      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction('idle');
        reactionTimeoutRef.current = null;
      }, 2200);
    } else {
      setHearts([]);
      christmasAudio.playCatAngry();
      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction('idle');
        reactionTimeoutRef.current = null;
      }, 1650);
    }
  }, [clearTimers, spawnHearts]);

  const handleKeyDown = (e: ReactKeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerInteraction();
    }
  };

  const isLove = reaction === 'love';
  const isAngry = reaction === 'angry';

  const bodyAnimationClass = reducedMotion
    ? ''
    : isAngry
    ? 'animate-cat-angry'
    : isLove
    ? 'animate-cat-purr'
    : 'animate-cat-breathe';

  return (
    <g
      transform="translate(275, 672)"
      role="button"
      tabIndex={0}
      data-hearth-cat="true"
      data-cat-reaction={reaction}
      data-cat-purring={isLove ? 'true' : 'false'}
      data-cat-angry={isAngry ? 'true' : 'false'}
      data-pet-count={interactionCount}
      aria-label="Chạm vào chú mèo bên lò sưởi"
      onClick={triggerInteraction}
      onKeyDown={handleKeyDown}
      className="pointer-events-auto cursor-pointer outline-none focus-visible:[&_.cat-focus-ring]:opacity-100"
    >
      {/* Generous Invisible Hitbox for Crisp Click & Mobile Tap */}
      <ellipse cx="64" cy="30" rx="78" ry="42" fill="transparent" />

      {/* Warm Gold (Love) or Crimson (Angry) Reaction Halo Beneath Cat */}
      <ellipse
        cx="60"
        cy="42"
        rx="74"
        ry="24"
        fill={isAngry ? '#ff334b' : '#ffd47e'}
        fillOpacity={isAngry ? 0.36 : isLove ? 0.3 : 0}
        className="transition-all duration-200"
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

      {/* Breathing / Purring / Bristled Angry Ginger Tabby Cat */}
      <g key={`cat-body-${isAngry ? effectSeq : 'base'}`} className={bodyAnimationClass}>
        {/* Tail: Spiked Bristled Upward in Anger vs Curled Cozy Tail */}
        {isAngry ? (
          <path
            d="M 12,38 C -10,20 -8,-10 10,-15 C 16,-17 13,-4 8,0"
            fill="none"
            stroke="#b85d22"
            strokeWidth="11"
            strokeLinecap="round"
            className={reducedMotion ? '' : 'animate-cat-tail-angry'}
          />
        ) : (
          <path
            d="M 10,42 C -14,34 -10,12 16,18"
            fill="none"
            stroke="#b85d22"
            strokeWidth="12"
            strokeLinecap="round"
            className={!reducedMotion && isLove ? 'animate-cat-tail-wag' : ''}
          />
        )}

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

        {/* Head */}
        <circle cx="96" cy="33" r="18" fill="#d47632" />

        {/* Ears: Pinned-Back Airplane Ears When Angry vs Perked Ears */}
        {isAngry ? (
          <g>
            <polygon points="84,22 72,11 91,17" fill="#b85d22" />
            <polygon points="83,20 75,13 88,18" fill="#e07b6d" fillOpacity="0.68" />
            <polygon points="105,18 122,12 111,24" fill="#b85d22" />
            <polygon points="107,18 118,14 111,22" fill="#e07b6d" fillOpacity="0.68" />
          </g>
        ) : (
          <g className={!reducedMotion && isLove ? 'animate-cat-ear-twitch' : ''}>
            <polygon points="84,18 90,6 98,16" fill="#c86b2a" />
            <polygon points="87,16 90,9 95,16" fill="#f3a683" fillOpacity="0.65" />
            <polygon points="98,16 108,8 110,21" fill="#c86b2a" />
            <polygon points="101,16 107,11 108,19" fill="#f3a683" fillOpacity="0.65" />
          </g>
        )}

        {/* Eyes: Furious Glare vs Happy Crescent vs Sleeping Closed */}
        {isAngry ? (
          <g>
            <ellipse
              cx="92.5"
              cy="33.5"
              rx="3.9"
              ry="2.6"
              transform="rotate(14 92.5 33.5)"
              fill="#ffd646"
            />
            <ellipse
              cx="106.5"
              cy="33.5"
              rx="3.9"
              ry="2.6"
              transform="rotate(-14 106.5 33.5)"
              fill="#ffd646"
            />
            <ellipse cx="92.8" cy="33.5" rx="1.15" ry="2.2" fill="#2b0904" />
            <ellipse cx="106.2" cy="33.5" rx="1.15" ry="2.2" fill="#2b0904" />
            {/* Furrowed V-Shaped Brows */}
            <path
              d="M86.5,28 L98,32.5 M112.5,28 L101,32.5"
              fill="none"
              stroke="#3b1506"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        ) : isLove ? (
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

        {/* Blush Cheeks When Happy */}
        <circle
          cx="88"
          cy="38"
          r="3.4"
          fill="#ff6b81"
          fillOpacity={isLove ? 0.78 : isAngry ? 0 : 0.14}
          className="transition-opacity duration-200"
        />
        <circle
          cx="111"
          cy="38"
          r="3.4"
          fill="#ff6b81"
          fillOpacity={isLove ? 0.78 : isAngry ? 0 : 0.14}
          className="transition-opacity duration-200"
        />

        {/* Nose & Mouth (Hissing with Tiny White Fangs vs Happy Smile) */}
        <circle cx="100" cy="39" r="2" fill={isAngry ? '#ff6b72' : '#ff9e9e'} />
        {isAngry ? (
          <g>
            <path
              d="M95,43 Q100,39.5 105,43 Q100,48 95,43 Z"
              fill="#680b18"
              stroke="#3b1506"
              strokeWidth="0.9"
            />
            <polygon points="96.3,42.3 98.1,42.3 97.2,44.7" fill="#fff8f2" />
            <polygon points="101.9,42.3 103.7,42.3 102.8,44.7" fill="#fff8f2" />
            {/* Bristled Angry Whiskers */}
            <path
              d="M84,37 L74,34 M84,40 L74,41 M115,37 L125,34 M115,40 L125,41"
              stroke="#3b1506"
              strokeOpacity="0.55"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        ) : (
          isLove && (
            <path
              d="M96.5,41.5 Q100,44.5 103.5,41.5"
              fill="none"
              stroke="#5a240c"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          )
        )}
      </g>

      {/* Ambient Sleeping "z z Z" Only While Peaceful Idle */}
      {!reducedMotion && reaction === 'idle' && (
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

      {/* Reaction 1 (Love): Pure Vector SVG Hearts Bursting & Floating Upward */}
      {isLove &&
        hearts.map((h) => (
          <g key={h.id} transform={`translate(${h.x}, ${h.y})`} aria-hidden="true">
            <g
              data-cat-heart="true"
              className={reducedMotion ? 'opacity-95' : 'animate-cat-heart'}
              style={{
                ['--heart-dx' as string]: `${h.dx}px`,
                animationDelay: `${h.delayMs}ms`,
              }}
            >
              <g transform={`scale(${h.scale})`}>
                <path
                  d="M0,-3.2 C-3.2,-7.6 -9.4,-5 -9.4,0.4 C-9.4,5.4 -3.6,8.8 0,12 C3.6,8.8 9.4,5.4 9.4,0.4 C9.4,-5 3.2,-7.6 0,-3.2 Z"
                  fill={h.color}
                  stroke="#fff4f7"
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
                <path
                  d="M-5.2,-1.5 C-4.2,-3.2 -2,-3.4 -1.2,-2"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </g>
        ))}

      {/* Reaction 2 (Angry): Lunging Swiping Paw, Comic Anger Mark & Razor Claw Slashes */}
      {isAngry && (
        <g key={`angry-fx-${effectSeq}`} aria-hidden="true">
          {/* Comic Geometric Anger Vein Symbol (Zero Text) */}
          <g transform="translate(118, 9)">
            <g className={reducedMotion ? 'opacity-95' : 'animate-cat-anger-pop'}>
              <path
                d="M-6,-2 Q-2,-2 -2,-6 M2,-6 Q2,-2 6,-2 M6,2 Q2,2 2,6 M-2,6 Q-2,2 -6,2"
                fill="none"
                stroke="#ff3d56"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Swiping Ginger Cat Paw Extending Sharp White Claws */}
          <g transform="translate(86, 36)">
            <g className={reducedMotion ? 'opacity-95' : 'animate-cat-paw-swipe'}>
              <ellipse cx="0" cy="0" rx="10" ry="7.5" fill="#d47632" stroke="#853c11" strokeWidth="1" />
              <ellipse cx="0" cy="1.2" rx="4.8" ry="3.4" fill="#ffbfa8" />
              <polygon points="-7,-5 -11,-14 -4,-7" fill="#fff7f0" />
              <polygon points="-2,-7 -4,-17 1,-7" fill="#fff7f0" />
              <polygon points="3,-7 3,-16 6,-6" fill="#fff7f0" />
              <polygon points="7,-4 10,-12 9,-2" fill="#fff7f0" />
            </g>
          </g>

          {/* 4 Diagonal Crimson & Razor-White Claw Scratch Marks Over Scene */}
          <g transform="translate(8, -56)" data-cat-scratch="true">
            {CLAW_PATHS.map((claw, idx) => (
              <g key={idx}>
                <path
                  d={claw.d}
                  pathLength={100}
                  fill="none"
                  stroke="#ff1e42"
                  strokeOpacity="0.72"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  className={reducedMotion ? '' : 'animate-cat-claw-slash'}
                  style={{ animationDelay: claw.delay }}
                />
                <path
                  d={claw.d}
                  pathLength={100}
                  fill="none"
                  stroke="#fff5f7"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  className={reducedMotion ? '' : 'animate-cat-claw-slash'}
                  style={{ animationDelay: claw.delay }}
                />
              </g>
            ))}
          </g>
        </g>
      )}
    </g>
  );
}
