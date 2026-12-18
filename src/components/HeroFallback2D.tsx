interface HeroFallback2DProps {
  reducedMotion?: boolean;
}

/**
 * High-craft SVG + CSS atmospheric Christmas Plaza fallback rendered when WebGL
 * is unavailable or during Suspense initialization.
 */
export function HeroFallback2D({ reducedMotion = false }: HeroFallback2DProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_20%,rgba(16,66,58,0.45),rgba(7,20,38,0.96)_62%,#040C17_100%)]"
    >
      {/* Subtle Aurora */}
      <div
        className={`absolute -top-24 left-1/4 h-72 w-[70vw] rounded-full bg-[radial-gradient(ellipse_at_50%_50%,rgba(6,78,59,0.32),rgba(212,175,55,0.12)_48%,transparent_72%)] ${
          reducedMotion ? '' : 'aurora-ribbon'
        }`}
      />

      {/* Distant Snowy Alpine Forest & Wooden Cabin SVG */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="treeHalo" cx="50%" cy="48%" r="42%">
            <stop offset="0%" stopColor="#F6E29D" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#071426" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0C6E54" />
            <stop offset="100%" stopColor="#043528" />
          </linearGradient>
          <linearGradient id="goldStarGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="50%" stopColor="#F6E29D" />
            <stop offset="100%" stopColor="#D4AF37" />
          </linearGradient>
        </defs>

        <circle cx="720" cy="400" r="360" fill="url(#treeHalo)" />

        {/* Distant Moonlit Alpine Mountain Peaks & Castle Silhouette */}
        <path
          d="M0,760 L0,520 L210,360 L410,490 L630,340 L840,465 L1090,320 L1290,460 L1440,390 L1440,760 Z"
          fill="#0B1F38"
          fillOpacity="0.72"
        />
        <g transform="translate(1030, 260)" opacity="0.88">
          <rect x="26" y="42" width="56" height="68" fill="#1C2C43" />
          <polygon points="54,0 74,44 34,44" fill="#CBDDF2" fillOpacity="0.75" />
          <rect x="10" y="56" width="16" height="54" fill="#16253A" />
          <polygon points="18,30 30,56 6,56" fill="#CBDDF2" fillOpacity="0.75" />
          <rect x="82" y="54" width="16" height="56" fill="#16253A" />
          <polygon points="90,26 102,54 78,54" fill="#CBDDF2" fillOpacity="0.75" />
          <rect x="44" y="64" width="8" height="14" fill="#FCD34D" />
          <rect x="58" y="64" width="8" height="14" fill="#FBBF24" />
        </g>

        {/* Flanking snowy pines */}
        <g opacity="0.65">
          <path d="M90,740 L175,470 L260,740 Z" fill="#06382C" />
          <path d="M135,595 L175,470 L215,595 Q175,610 135,595 Z" fill="#FFFDF7" fillOpacity="0.22" />
          <path d="M210,760 L295,510 L380,760 Z" fill="#052E24" />
          <path d="M1110,750 L1200,480 L1290,750 Z" fill="#06382C" />
          <path d="M1160,600 L1200,480 L1240,600 Q1200,615 1160,600 Z" fill="#FFFDF7" fillOpacity="0.22" />
          <path d="M1230,770 L1320,520 L1410,770 Z" fill="#052E24" />
        </g>

        {/* Distant cozy snowy wooden cabin */}
        <g transform="translate(260, 610)">
          <rect x="28" y="42" width="110" height="58" rx="3" fill="#2A1710" />
          <path d="M14,46 L83,4 L152,46 Z" fill="#4A2719" />
          <path d="M10,46 Q83,-2 156,46 L146,52 Q83,10 20,52 Z" fill="#FFFDF7" fillOpacity="0.88" />
          <rect x="115" y="6" width="14" height="24" fill="#3B231A" />
          <rect x="44" y="58" width="22" height="22" rx="2" fill="#FBBF24" />
          <rect x="102" y="58" width="20" height="22" rx="2" fill="#F59E0B" />
          <rect x="74" y="64" width="20" height="36" rx="2" fill="#451A03" />
        </g>

        {/* Central Monumental Tree */}
        <rect x="702" y="645" width="36" height="85" rx="4" fill="#3D2216" />
        <path d="M720,165 L820,310 L768,310 L862,435 L796,435 L905,565 L822,565 L940,675 L500,675 L618,565 L535,565 L644,435 L578,435 L672,310 L620,310 Z" fill="url(#pineGrad)" stroke="#D4AF37" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* Gold Star on Top */}
        <path
          d="M720,104 L731,134 L763,136 L738,156 L746,187 L720,169 L694,187 L702,156 L677,136 L709,134 Z"
          fill="url(#goldStarGrad)"
        />

        {/* Ornaments */}
        {[
          [690, 290, '#D4AF37'],
          [754, 330, '#8B0000'],
          [668, 405, '#F6E29D'],
          [768, 420, '#8B0000'],
          [622, 515, '#D4AF37'],
          [715, 505, '#FFFDF7'],
          [808, 530, '#8B0000'],
          [580, 625, '#8B0000'],
          [695, 615, '#D4AF37'],
          [785, 632, '#F6E29D'],
          [860, 642, '#8B0000'],
        ].map(([cx, cy, fill], i) => (
          <circle key={i} cx={cx as number} cy={cy as number} r="8" fill={fill as string} />
        ))}

        {/* Snowy ground curve */}
        <path
          d="M0,715 Q360,670 720,705 T1440,705 L1440,820 L0,820 Z"
          fill="#0B1D36"
        />
        <path
          d="M0,715 Q360,670 720,705 T1440,705 L1440,735 Q1080,720 720,730 Q360,705 0,735 Z"
          fill="#FFFDF7"
          fillOpacity="0.18"
        />
      </svg>
    </div>
  );
}
