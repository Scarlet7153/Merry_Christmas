import { useEffect, useId, useRef } from 'react';
import { Check } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { WishCardData, WishCardTheme } from '../../types/christmas';
import { HEARTH_PALETTE } from './fireplaceConfig';

const STOCKING_RESTING_TILTS = [-11.5, -7.5, -13, -8.5] as const;
const STOCKING_STAGGER_OFFSETS = ['mt-0', 'mt-2', 'mt-0.5', 'mt-1.5'] as const;

interface StockingVisualTheme {
  bodyLight: string;
  bodyMid: string;
  bodyDark: string;
  patchFill: string;
  ribbon: string;
  envelopeBack: string;
  envelopeFront: string;
  sealBg: string;
  sealText: string;
  glowRgba: string;
}

const THEME_STYLES: Record<WishCardTheme, StockingVisualTheme> = {
  'red-velvet': {
    bodyLight: '#a9161b',
    bodyMid: '#820b10',
    bodyDark: '#4f0306',
    patchFill: '#3b0204',
    ribbon: '#b91c1c',
    envelopeBack: '#5e0508',
    envelopeFront: '#8c0d12',
    sealBg: '#d4af37',
    sealText: '#3b1e04',
    glowRgba: 'rgba(255, 130, 88, 0.45)',
  },
  emerald: {
    bodyLight: '#177553',
    bodyMid: '#0b5138',
    bodyDark: '#042d1e',
    patchFill: '#022015',
    ribbon: '#2e8f63',
    envelopeBack: '#043020',
    envelopeFront: '#0a5238',
    sealBg: '#d4af37',
    sealText: '#231603',
    glowRgba: 'rgba(69, 224, 138, 0.4)',
  },
  'champagne-gold': {
    bodyLight: '#cfa042',
    bodyMid: '#a17621',
    bodyDark: '#69490c',
    patchFill: '#4f3506',
    ribbon: '#c88c28',
    envelopeBack: '#6b4b0e',
    envelopeFront: '#b38629',
    sealBg: '#9e141a',
    sealText: '#fff5dc',
    glowRgba: 'rgba(255, 212, 126, 0.48)',
  },
  'snow-pine': {
    bodyLight: '#285e9e',
    bodyMid: '#184073',
    bodyDark: '#0b2242',
    patchFill: '#07172e',
    ribbon: '#5aa8ff',
    envelopeBack: '#0b2446',
    envelopeFront: '#17427a',
    sealBg: '#d4af37',
    sealText: '#201504',
    glowRgba: 'rgba(90, 168, 255, 0.45)',
  },
};

interface HearthStockingProps {
  card: WishCardData;
  index: number;
  isOpened: boolean;
  onSelect: (card: WishCardData, rect?: DOMRect) => void;
  containerRef?: (el: HTMLDivElement | null) => void;
}

/**
 * Spring-physics animated knitted stocking hung from a brass nail via satin
 * ribbon, tucked with a 90deg-rotated sealed envelope protruding from its cream cuff.
 */
export function HearthStocking({
  card,
  index,
  isOpened,
  onSelect,
  containerRef,
}: HearthStockingProps) {
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const restingTilt = STOCKING_RESTING_TILTS[index % STOCKING_RESTING_TILTS.length];
  const staggerClass = STOCKING_STAGGER_OFFSETS[index % STOCKING_STAGGER_OFFSETS.length];
  const swingRef = useRef<HTMLButtonElement | null>(null);
  const physicsRef = useRef({
    angle: restingTilt,
    velocity: 0,
    hovered: false,
    phase: index * 1.35,
  });

  const visual = THEME_STYLES[card.theme];

  // Real damped harmonic spring solver around the top-right heel brass nail pivot
  useEffect(() => {
    const el = swingRef.current;
    if (!el || reducedMotion) {
      if (el) el.style.transform = `rotate(${restingTilt}deg)`;
      return;
    }

    el.style.transform = `rotate(${restingTilt}deg)`;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const p = physicsRef.current;
      const tSec = now / 1000;
      const ambientTarget =
        restingTilt + Math.sin(tSec * 1.35 + p.phase) * (p.hovered ? 3.2 : 1.35);
      const springForce = -42 * (p.angle - ambientTarget);
      const damping = -4.8 * p.velocity;
      p.velocity += (springForce + damping) * dt;
      p.angle += p.velocity * dt;

      el.style.transform = `rotate(${p.angle.toFixed(2)}deg)`;
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, restingTilt]);

  const handleMouseEnter = () => {
    physicsRef.current.hovered = true;
    physicsRef.current.velocity += index % 2 === 0 ? 18 : -18;
  };

  const handleMouseLeave = () => {
    physicsRef.current.hovered = false;
  };

  const handleClick = () => {
    physicsRef.current.velocity += index % 2 === 0 ? -36 : 36;
    onSelect(card, swingRef.current?.getBoundingClientRect());
  };

  const sockPath =
    'M 68,144 L 204,144 C 206,192 206,232 201,264 C 196,292 176,312 146,320 C 114,328 70,326 38,316 C 14,308 4,292 8,270 C 12,248 34,236 60,226 C 72,220 75,208 70,182 C 67,165 68,154 68,144 Z';

  return (
    <div
      ref={containerRef}
      data-hearth-stocking={card.id}
      className={`relative flex flex-col items-center ${staggerClass}`}
    >
      {/* Top Brass Nail Pivot Positioned Directly Over the Heel-Corner Hanging Loop */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative left-[72%] z-20 h-2.5 w-2.5 -translate-x-1/2 self-start rounded-full border border-[#5e3c0b] bg-[radial-gradient(circle_at_35%_30%,#fff3c4,#d4af37_55%,#7c5510)] shadow-[0_3px_8px_rgba(0,0,0,0.65)]"
      />

      <button
        ref={swingRef}
        type="button"
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        aria-label={`Mở thiệp ${card.label}`}
        style={{
          transformOrigin: '72% -1px',
          willChange: 'transform',
        }}
        className="group relative -mt-1 w-[min(17.2vw,74px)] cursor-pointer text-left transition-[filter] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd47e] focus-visible:ring-offset-4 focus-visible:ring-offset-[#140b10] sm:w-[88px] lg:w-[122px] xl:w-[134px]"
      >
        <div
          className="relative aspect-[240/340] w-full transition-transform duration-300 group-hover:scale-[1.04]"
          style={{
            filter: `drop-shadow(0 10px 14px rgba(0,0,0,0.62))`,
          }}
        >
          {/* Hover Luminous Back Aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-2 top-10 rounded-full opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
            style={{ backgroundColor: visual.glowRgba }}
          />

          <svg viewBox="0 0 240 340" className="relative z-10 h-full w-full overflow-visible">
            <defs>
              <linearGradient id={`sBody-${uid}`} x1="0.2" y1="0" x2="0.85" y2="1">
                <stop offset="0%" stopColor={visual.bodyLight} />
                <stop offset="55%" stopColor={visual.bodyMid} />
                <stop offset="100%" stopColor={visual.bodyDark} />
              </linearGradient>

              <pattern id={`sKnit-${uid}`} width="7" height="6" patternUnits="userSpaceOnUse">
                <path
                  d="M0,1 L3.5,5 L7,1"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.09"
                  strokeWidth="0.9"
                />
                <path
                  d="M0,3.5 L3.5,0.8 L7,3.5"
                  fill="none"
                  stroke="#000000"
                  strokeOpacity="0.16"
                  strokeWidth="0.8"
                />
              </pattern>

              <linearGradient id={`sCuff-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fffdf7" />
                <stop offset="55%" stopColor={HEARTH_PALETTE.cream} />
                <stop offset="100%" stopColor="#cbb692" />
              </linearGradient>

              <clipPath id={`sockMask-${uid}`}>
                <path d={sockPath} />
              </clipPath>
            </defs>

            {/* Satin Ribbon Loop Sewn at Top-Right Heel Corner Hooking Up to the Brass Nail */}
            <path
              d="M 169,118 L 169,7 C 169,1 177,1 177,7 L 176,118"
              fill="none"
              stroke={visual.ribbon}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M 169,118 L 169,7 C 169,1 177,1 177,7 L 176,118"
              fill="none"
              stroke="#ffd47e"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />

            {/* Deep Inner Stocking Pocket Shadow */}
            <ellipse cx="136" cy="116" rx="68" ry="10" fill="#0d0607" />

            {/* Tucked Vertical Sealed Envelope Peeking Cleanly From Cuff (No Text Clutter) */}
            <g>
              <rect
                x="76"
                y="32"
                width="120"
                height="128"
                rx="8"
                fill={visual.envelopeBack}
                stroke="#d4af37"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />
              {/* Triangular side-opening envelope crease + fold */}
              <polygon points="77,33 136,88 77,158" fill={visual.envelopeFront} />
              <polygon points="195,33 136,88 195,158" fill={visual.envelopeFront} />
              <polyline
                points="77,33 136,88 195,33"
                fill="none"
                stroke="#ffd47e"
                strokeOpacity="0.58"
                strokeWidth="1.15"
              />
              {/* Wax Seal Emblem Sitting Above Cuff Rim */}
              <circle
                cx="136"
                cy="94"
                r="13.5"
                fill={visual.sealBg}
                stroke="#fff7d6"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <path
                d="M136,85.5 L138.3,91.7 L144.5,94 L138.3,96.3 L136,102.5 L133.7,96.3 L127.5,94 L133.7,91.7 Z"
                fill={visual.sealText}
                fillOpacity="0.9"
              />
            </g>

            {/* Knitted Stocking Body with Fair-Isle 4-Point Stars & Diamonds + Darker Heel/Toe Caps */}
            <g clipPath={`url(#sockMask-${uid})`}>
              <rect x="0" y="138" width="220" height="200" fill={`url(#sBody-${uid})`} />
              <rect x="0" y="138" width="220" height="200" fill={`url(#sKnit-${uid})`} />

              {/* Darker Heel & Toe Contrast Knit Patches */}
              <ellipse cx="22" cy="284" rx="34" ry="38" fill={visual.patchFill} fillOpacity="0.82" />
              <ellipse cx="188" cy="274" rx="30" ry="34" fill={visual.patchFill} fillOpacity="0.78" />

              {/* Fair-Isle Band: Cream Dashed Lines + Alternating 4-Point Stars & Diamonds */}
              <g opacity="0.88">
                <line
                  x1="60"
                  y1="158"
                  x2="212"
                  y2="158"
                  stroke={HEARTH_PALETTE.cream}
                  strokeWidth="2"
                  strokeDasharray="3 2.5"
                />
                <line
                  x1="60"
                  y1="190"
                  x2="212"
                  y2="190"
                  stroke={HEARTH_PALETTE.cream}
                  strokeWidth="2"
                  strokeDasharray="3 2.5"
                />
                {[82, 108, 134, 160, 186].map((cx, i) =>
                  i % 2 === 0 ? (
                    <path
                      key={`fair-${cx}`}
                      transform={`translate(${cx}, 174)`}
                      d="M0,-9 L2.6,-2.6 L9,0 L2.6,2.6 L0,9 L-2.6,2.6 L-9,0 L-2.6,-2.6 Z"
                      fill={HEARTH_PALETTE.cream}
                    />
                  ) : (
                    <path
                      key={`fair-${cx}`}
                      transform={`translate(${cx}, 174)`}
                      d="M0,-7 L6,0 L0,7 L-6,0 Z"
                      fill="#ffd47e"
                      fillOpacity="0.88"
                    />
                  )
                )}
              </g>

              {/* Subtle Mid-Ankle Hand-Stitched Nordic Motif + Gold Trim Dots */}
              <g opacity="0.65">
                <path
                  d="M 88,224 L 106,214 L 124,224 L 142,214 L 160,224 L 178,214 L 194,224"
                  fill="none"
                  stroke={HEARTH_PALETTE.cream}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {[97, 133, 169].map((dx) => (
                  <circle key={`dot-${dx}`} cx={dx} cy="232" r="2.2" fill="#ffd47e" />
                ))}
              </g>

              {/* Soft shadow cast down by plush cuff */}
              <rect x="62" y="142" width="150" height="14" fill="#000000" fillOpacity="0.38" />
            </g>

            {/* Plush Cream Knitted Cuff Overlapping Lower Envelope */}
            <rect
              x="62"
              y="114"
              width="148"
              height="34"
              rx="11"
              fill={`url(#sCuff-${uid})`}
              stroke="#fffdf7"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
            {/* Vertical ribbing stitches on cream cuff */}
            {Array.from({ length: 17 }).map((_, idx) => (
              <line
                key={`rib-${idx}`}
                x1={70 + idx * 8.2}
                y1="118"
                x2={70 + idx * 8.2}
                y2="144"
                stroke="#bfa57d"
                strokeOpacity="0.28"
                strokeWidth="1.1"
              />
            ))}
          </svg>

          {/* Green Opened Check Badge (`✓`) Once Letter Has Been Read */}
          {isOpened && (
            <span
              data-stocking-opened-badge="true"
              aria-label="Đã đọc lá thư"
              className="pointer-events-none absolute right-[8%] top-[30%] z-30 flex h-5 w-5 items-center justify-center rounded-full border border-[#fffdf7]/80 bg-[#3ecf8e] text-[#071426] shadow-[0_3px_10px_rgba(62,207,142,0.6)]"
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          )}
        </div>
      </button>
    </div>
  );
}
