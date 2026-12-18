import { useId } from 'react';
import { Sparkles } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type DividerTone = 'aurora' | 'crimson' | 'gold';

const TONE_PALETTE: Record<
  DividerTone,
  {
    seam: string;
    ridgeTop: string;
    ambientGlow: string;
    crestBorder: string;
    crestText: string;
  }
> = {
  aurora: {
    seam: 'via-[#93C5FD]/45',
    ridgeTop: '#E6F2FF',
    ambientGlow:
      'bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.14),rgba(212,175,55,0.08)_48%,transparent_75%)]',
    crestBorder: 'border-[#93C5FD]/45 bg-[#081A30]',
    crestText: 'text-[#BAE6FD]',
  },
  crimson: {
    seam: 'via-[#FCA5A5]/45',
    ridgeTop: '#FFE9E6',
    ambientGlow:
      'bg-[radial-gradient(ellipse_at_center,rgba(185,28,28,0.16),rgba(212,175,55,0.09)_48%,transparent_75%)]',
    crestBorder: 'border-[#F6E29D]/55 bg-[#2A0911]',
    crestText: 'text-[#FDE68A]',
  },
  gold: {
    seam: 'via-[#D4AF37]/60',
    ridgeTop: '#FFFDF7',
    ambientGlow:
      'bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.16),rgba(6,78,59,0.08)_48%,transparent_75%)]',
    crestBorder: 'border-[#D4AF37]/60 bg-[#101C2E]',
    crestText: 'text-[#FFE8A3]',
  },
};

type BulbColorKey = 'gold' | 'crimson' | 'ivory' | 'emerald';

interface BulbSpec {
  x: number;
  y: number;
  colorKey: BulbColorKey;
  color: string;
  coreColor: string;
  delay: string;
}

const BULB_GRADIENTS: Record<BulbColorKey, { inner: string; mid: string; outer: string }> = {
  gold: {
    inner: 'rgba(255, 246, 200, 0.96)',
    mid: 'rgba(246, 210, 102, 0.48)',
    outer: 'rgba(212, 175, 55, 0)',
  },
  crimson: {
    inner: 'rgba(255, 195, 205, 0.92)',
    mid: 'rgba(244, 63, 94, 0.48)',
    outer: 'rgba(225, 29, 72, 0)',
  },
  ivory: {
    inner: 'rgba(255, 253, 248, 0.96)',
    mid: 'rgba(255, 243, 208, 0.45)',
    outer: 'rgba(255, 253, 247, 0)',
  },
  emerald: {
    inner: 'rgba(210, 255, 238, 0.92)',
    mid: 'rgba(52, 211, 153, 0.46)',
    outer: 'rgba(16, 185, 129, 0)',
  },
};

const BULBS: BulbSpec[] = [
  { x: 55, y: 24, colorKey: 'gold', color: '#F6E29D', coreColor: '#FFFDF7', delay: '0s' },
  { x: 145, y: 37, colorKey: 'crimson', color: '#FB7185', coreColor: '#FFE4E6', delay: '0.25s' },
  { x: 240, y: 41, colorKey: 'gold', color: '#FCD34D', coreColor: '#FFFBEB', delay: '0.5s' },
  { x: 338, y: 35, colorKey: 'ivory', color: '#FFFDF7', coreColor: '#FFFFFF', delay: '0.75s' },
  { x: 432, y: 23, colorKey: 'emerald', color: '#34D399', coreColor: '#ECFDF5', delay: '1.0s' },
  { x: 528, y: 35, colorKey: 'gold', color: '#F6E29D', coreColor: '#FFFDF7', delay: '1.25s' },
  { x: 625, y: 42, colorKey: 'gold', color: '#FCD34D', coreColor: '#FFFBEB', delay: '1.5s' },
  { x: 720, y: 35, colorKey: 'crimson', color: '#FB7185', coreColor: '#FFE4E6', delay: '1.75s' },
  { x: 816, y: 23, colorKey: 'ivory', color: '#FFFDF7', coreColor: '#FFFFFF', delay: '2.0s' },
  { x: 912, y: 35, colorKey: 'gold', color: '#F6E29D', coreColor: '#FFFBEB', delay: '2.25s' },
  { x: 1008, y: 42, colorKey: 'emerald', color: '#34D399', coreColor: '#ECFDF5', delay: '2.5s' },
  { x: 1102, y: 34, colorKey: 'gold', color: '#F6E29D', coreColor: '#FFFDF7', delay: '2.75s' },
  { x: 1165, y: 24, colorKey: 'crimson', color: '#FB7185', coreColor: '#FFE4E6', delay: '3.0s' },
];

interface SnowGarlandDividerProps {
  showLights?: boolean;
  tone?: DividerTone;
}

/**
 * Architectural snow-accumulation ledge and section-mood connector
 * with glowing star crest, soft feathered edges, and radiant multi-layer fairy bulbs.
 */
export function SnowGarlandDivider({
  showLights = true,
  tone = 'gold',
}: SnowGarlandDividerProps) {
  const reducedMotion = useReducedMotion();
  const baseId = useId();
  const ridgeGradId = `${baseId}-ridge`;
  const ridgeMaskGradId = `${baseId}-ridge-mask`;
  const ridgeMaskId = `${baseId}-mask`;
  const wireGradId = `${baseId}-wire`;
  const palette = TONE_PALETTE[tone];

  return (
    <div aria-hidden="true" className="relative z-20 w-full select-none overflow-x-clip py-3">
      {/* Soft radial atmosphere bridge between adjacent section color moods */}
      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 h-32 w-[min(92vw,840px)] -translate-x-1/2 -translate-y-1/2 ${palette.ambientGlow}`}
      />

      {/* Tone-matched golden hairline seam with centered star ornament */}
      <div className="relative mx-auto flex max-w-6xl items-center justify-center px-4">
        <div className={`h-px w-full bg-gradient-to-r from-transparent ${palette.seam} to-transparent`} />
        <span
          className={`absolute flex h-6 w-6 items-center justify-center rounded-full border ${palette.crestBorder} ${palette.crestText} shadow-[0_0_14px_rgba(212,175,55,0.34)]`}
        >
          <Sparkles className="h-3 w-3" strokeWidth={1.6} />
        </span>
      </div>

      {/* Seamless full-width snow accumulation ridge feathered smoothly at horizontal edges */}
      <svg
        viewBox="0 0 1200 48"
        preserveAspectRatio="none"
        className="mx-auto mt-1 block h-8 w-full max-w-7xl opacity-85"
      >
        <defs>
          <linearGradient id={ridgeGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.ridgeTop} stopOpacity="0.22" />
            <stop offset="100%" stopColor={palette.ridgeTop} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={ridgeMaskGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#000" />
            <stop offset="12%" stopColor="#fff" />
            <stop offset="88%" stopColor="#fff" />
            <stop offset="100%" stopColor="#000" />
          </linearGradient>
          <mask id={ridgeMaskId}>
            <rect x="0" y="0" width="1200" height="48" fill={`url(#${ridgeMaskGradId})`} />
          </mask>
        </defs>
        <path
          d="M0,12 C120,26 240,2 380,18 C520,34 650,4 800,19 C950,33 1080,6 1200,16 L1200,48 L0,48 Z"
          fill={`url(#${ridgeGradId})`}
          mask={`url(#${ridgeMaskId})`}
        />
      </svg>

      {showLights && (
        <svg
          viewBox="0 -4 1200 84"
          preserveAspectRatio="xMidYMid meet"
          className="mx-auto -mt-8 block h-20 w-full max-w-6xl overflow-visible"
        >
          <defs>
            <linearGradient id={wireGradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(212, 175, 55, 0)" />
              <stop offset="10%" stopColor="rgba(212, 175, 55, 0.52)" />
              <stop offset="50%" stopColor="rgba(246, 226, 157, 0.65)" />
              <stop offset="90%" stopColor="rgba(212, 175, 55, 0.52)" />
              <stop offset="100%" stopColor="rgba(212, 175, 55, 0)" />
            </linearGradient>
            {(Object.keys(BULB_GRADIENTS) as BulbColorKey[]).map((key) => {
              const g = BULB_GRADIENTS[key];
              return (
                <radialGradient key={key} id={`${baseId}-glow-${key}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={g.inner} />
                  <stop offset="32%" stopColor={g.mid} />
                  <stop offset="100%" stopColor={g.outer} />
                </radialGradient>
              );
            })}
          </defs>

          {/* Braided Champagne Gold Garland Wire */}
          <path
            d="M0,14 Q195,52 400,20 T800,20 T1200,16"
            fill="none"
            stroke={`url(#${wireGradId})`}
            strokeWidth="1.8"
          />

          {BULBS.map((bulb, index) => {
            const cy = bulb.y + 7;
            const haloUrl = `url(#${baseId}-glow-${bulb.colorKey})`;

            return (
              <g key={index}>
                {/* Brass Drop Lead & Metallic Socket Cap */}
                <line
                  x1={bulb.x}
                  y1={bulb.y - 6}
                  x2={bulb.x}
                  y2={bulb.y + 1}
                  stroke="rgba(212,175,55,0.68)"
                  strokeWidth="1.2"
                />
                <rect
                  x={bulb.x - 2.3}
                  y={bulb.y - 0.5}
                  width="4.6"
                  height="3.2"
                  rx="0.9"
                  fill="#D4AF37"
                />

                {/* Layer A: Wide Atmospheric Light Bloom */}
                <circle
                  cx={bulb.x}
                  cy={cy}
                  r="27"
                  fill={haloUrl}
                  opacity={reducedMotion ? 0.55 : 0.72}
                >
                  {!reducedMotion && (
                    <>
                      <animate
                        attributeName="opacity"
                        values="0.28;0.95;0.28"
                        dur="3.2s"
                        begin={bulb.delay}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="r"
                        values="21;30;21"
                        dur="3.2s"
                        begin={bulb.delay}
                        repeatCount="indefinite"
                      />
                    </>
                  )}
                </circle>

                {/* Layer B: Intense Inner Corona */}
                <circle
                  cx={bulb.x}
                  cy={cy}
                  r="12"
                  fill={haloUrl}
                  opacity={reducedMotion ? 0.8 : 0.9}
                >
                  {!reducedMotion && (
                    <animate
                      attributeName="opacity"
                      values="0.45;1;0.45"
                      dur="3.2s"
                      begin={bulb.delay}
                      repeatCount="indefinite"
                    />
                  )}
                </circle>

                {/* Layer C: Crisp 4-Point Sparkling Flare Cross */}
                <g opacity={reducedMotion ? 0.45 : 0.7}>
                  {!reducedMotion && (
                    <animate
                      attributeName="opacity"
                      values="0.12;0.95;0.12"
                      dur="3.2s"
                      begin={bulb.delay}
                      repeatCount="indefinite"
                    />
                  )}
                  <path
                    d={`M${bulb.x - 11},${cy} Q${bulb.x},${cy} ${bulb.x},${cy - 11} Q${bulb.x},${cy} ${bulb.x + 11},${cy} Q${bulb.x},${cy} ${bulb.x},${cy + 11} Q${bulb.x},${cy} ${bulb.x - 11},${cy} Z`}
                    fill={bulb.coreColor}
                    opacity="0.65"
                  />
                </g>

                {/* Layer D: Glass Tear Bulb Body */}
                <ellipse cx={bulb.x} cy={cy} rx="3.8" ry="5.6" fill={bulb.color}>
                  {!reducedMotion && (
                    <animate
                      attributeName="opacity"
                      values="0.72;1;0.72"
                      dur="3.2s"
                      begin={bulb.delay}
                      repeatCount="indefinite"
                    />
                  )}
                </ellipse>

                {/* Layer E: Incandescent Bright Filament Center + Glass Specular Glint */}
                <ellipse
                  cx={bulb.x}
                  cy={cy - 0.3}
                  rx="1.8"
                  ry="3.1"
                  fill={bulb.coreColor}
                  opacity={reducedMotion ? 0.85 : 0.95}
                >
                  {!reducedMotion && (
                    <animate
                      attributeName="opacity"
                      values="0.45;1;0.45"
                      dur="3.2s"
                      begin={bulb.delay}
                      repeatCount="indefinite"
                    />
                  )}
                </ellipse>
                <circle
                  cx={bulb.x - 1.2}
                  cy={cy - 2.1}
                  r="0.9"
                  fill="#FFFFFF"
                  opacity="0.85"
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
