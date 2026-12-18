import { useId } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const SIDE_CONSTELLATION_NODES = [
  // Left outer flank constellation
  { x: 52, y: 80, r: 2.6, delay: '0s' },
  { x: 96, y: 185, r: 2.0, delay: '0.7s' },
  { x: 40, y: 310, r: 3.1, delay: '1.3s' },
  { x: 88, y: 440, r: 2.2, delay: '0.4s' },
  { x: 48, y: 580, r: 2.7, delay: '1.8s' },
  { x: 92, y: 715, r: 2.1, delay: '0.9s' },
] as const;

/**
 * Multi-zone luxury atmospheric backdrop spanning all sections below the 3D Hero:
 * blends Aurora Teal/Sapphire -> Crimson Velvet Hearth -> Champagne Gold Clearing,
 * paired with subtle diagonal stage spotlights, golden flank constellations, and
 * layered alpine pine & snowy mountain silhouettes at zero blur-filter cost.
 */
export function LowerWonderlandBackdrop() {
  const reducedMotion = useReducedMotion();
  const backId = useId();
  const frontId = useId();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
    >
      {/* 1. Continuous Temperature-Mapped Color Mood Journey */}
      {/* Zone A (Countdown + Snow Globes): Midnight Sapphire & Northern Aurora */}
      <div
        className="absolute inset-x-0 top-[2%] h-[36%] bg-[radial-gradient(ellipse_78%_55%_at_18%_30%,rgba(16,86,112,0.34),transparent_70%),radial-gradient(ellipse_72%_52%_at_84%_48%,rgba(6,95,70,0.26),transparent_68%),radial-gradient(ellipse_62%_42%_at_50%_18%,rgba(212,175,55,0.16),transparent_70%)]"
      />

      {/* Zone B (Christmas Wishes): Warm Royal Crimson Velvet & Candlelight Amber */}
      <div
        className="absolute inset-x-0 top-[34%] h-[36%] bg-[radial-gradient(ellipse_75%_54%_at_16%_42%,rgba(139,0,0,0.32),transparent_72%),radial-gradient(ellipse_74%_54%_at_86%_56%,rgba(168,28,36,0.26),transparent_70%),radial-gradient(ellipse_66%_45%_at_50%_50%,rgba(212,175,55,0.14),transparent_72%)]"
      />

      {/* Zone C (Mystery Gifts -> Finale): Emerald & Champagne Gold Spotlight Clearing */}
      <div
        className="absolute inset-x-0 top-[66%] h-[34%] bg-[radial-gradient(ellipse_72%_55%_at_20%_45%,rgba(6,78,59,0.28),transparent_72%),radial-gradient(ellipse_76%_56%_at_82%_40%,rgba(212,175,55,0.2),transparent_70%),radial-gradient(ellipse_65%_50%_at_50%_68%,rgba(139,0,0,0.22),transparent_74%)]"
      />

      {/* 2. Subtle Diagonal Gallery Stage Spotlights (pure CSS linear gradients, zero blur) */}
      <div className="absolute -left-24 top-[14%] h-[520px] w-[340px] -rotate-[18deg] bg-[linear-gradient(180deg,rgba(246,226,157,0.09)_0%,rgba(147,197,253,0.04)_48%,transparent_88%)]" />
      <div className="absolute -right-24 top-[42%] h-[540px] w-[360px] rotate-[16deg] bg-[linear-gradient(180deg,rgba(255,212,140,0.09)_0%,rgba(220,38,38,0.05)_48%,transparent_88%)]" />
      <div className="absolute -left-16 top-[72%] h-[460px] w-[320px] -rotate-[14deg] bg-[linear-gradient(180deg,rgba(246,226,157,0.08)_0%,rgba(16,185,129,0.04)_45%,transparent_88%)]" />

      {/* 3. Celestial Golden Constellation Flanks on Wide Screens */}
      <svg
        viewBox="0 0 140 760"
        className="absolute left-2 top-[8%] hidden h-[72%] w-32 opacity-40 xl:block"
      >
        <polyline
          points="52,80 96,185 40,310 88,440 48,580 92,715"
          fill="none"
          stroke="rgba(212,175,55,0.34)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        {SIDE_CONSTELLATION_NODES.map((n, i) => (
          <g key={`left-star-${i}`}>
            <circle cx={n.x} cy={n.y} r={n.r * 3.2} fill="rgba(246,226,157,0.12)" />
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill="#FFE8A3"
              style={{ animationDelay: n.delay }}
              className={reducedMotion ? '' : 'animate-sparkle-pulse'}
            />
          </g>
        ))}
      </svg>

      <svg
        viewBox="0 0 140 760"
        className="absolute right-2 top-[12%] hidden h-[72%] w-32 -scale-x-100 opacity-40 xl:block"
      >
        <polyline
          points="52,80 96,185 40,310 88,440 48,580 92,715"
          fill="none"
          stroke="rgba(212,175,55,0.34)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        {SIDE_CONSTELLATION_NODES.map((n, i) => (
          <g key={`right-star-${i}`}>
            <circle cx={n.x} cy={n.y} r={n.r * 3.2} fill="rgba(246,226,157,0.12)" />
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill="#FFE8A3"
              style={{ animationDelay: n.delay }}
              className={reducedMotion ? '' : 'animate-sparkle-pulse'}
            />
          </g>
        ))}
      </svg>

      {/* 4. Mid-Page Distant Misty Snowy Mountain & Pine Ridge Transition */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-[30%] h-40 w-full opacity-75 sm:h-52"
      >
        <defs>
          <linearGradient id={backId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#122B4B" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#071426" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={frontId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B1B32" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#071426" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,150 L110,92 L220,126 L360,64 L520,122 L680,78 L840,128 L1010,60 L1180,118 L1310,82 L1440,136 L1440,220 L0,220 Z"
          fill={`url(#${backId})`}
        />
        <path
          d="M0,175 L80,132 L175,162 L295,112 L420,168 L575,124 L745,172 L910,116 L1085,164 L1235,110 L1365,156 L1440,134 L1440,220 L0,220 Z"
          fill={`url(#${frontId})`}
        />
        <path
          d="M0,150 L110,92 L220,126 L360,64 L520,122 L680,78 L840,128 L1010,60 L1180,118 L1310,82 L1440,136"
          fill="none"
          stroke="rgba(220, 236, 255, 0.16)"
          strokeWidth="1.5"
        />
      </svg>

      {/* 5. Lower Valley Pine Silhouettes Framing Mystery Gifts & Finale */}
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-[6%] h-36 w-full opacity-70 sm:h-48"
      >
        <path
          d="M0,200 L0,120 L38,70 L76,120 L118,52 L162,126 L210,82 L252,148 L360,172 L1080,172 L1190,138 L1238,68 L1282,128 L1328,54 L1375,122 L1412,84 L1440,124 L1440,200 Z"
          fill="#061527"
        />
        <path
          d="M0,120 L38,70 L76,120 L118,52 L162,126 M1238,68 L1282,128 L1328,54 L1375,122"
          fill="none"
          stroke="rgba(212, 175, 55, 0.22)"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}
