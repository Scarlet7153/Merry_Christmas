import { useId } from 'react';
import { Sparkles } from 'lucide-react';
import type { WishCardTheme } from '../types/christmas';

interface StockingPalette {
  knitLight: string;
  knitMid: string;
  knitDark: string;
  knitDeep: string;
  fairIslePrimary: string;
  fairIsleSecondary: string;
  pillText: string;
}

const STOCKING_PALETTES: Record<WishCardTheme, StockingPalette> = {
  'red-velvet': {
    knitLight: '#9E1418',
    knitMid: '#7D090D',
    knitDark: '#520306',
    knitDeep: '#330103',
    fairIslePrimary: '#F3E7D0',
    fairIsleSecondary: '#D4AF37',
    pillText: 'text-[#F6E29D]',
  },
  emerald: {
    knitLight: '#0F6B51',
    knitMid: '#074D3A',
    knitDark: '#033024',
    knitDeep: '#011D15',
    fairIslePrimary: '#EAE4C8',
    fairIsleSecondary: '#A8D5B8',
    pillText: 'text-[#F6E29D]',
  },
  'champagne-gold': {
    knitLight: '#C59A40',
    knitMid: '#9B7321',
    knitDark: '#694B0F',
    knitDeep: '#442E06',
    fairIslePrimary: '#FBF1DA',
    fairIsleSecondary: '#E7C96B',
    pillText: 'text-[#FFFDF7]',
  },
  'snow-pine': {
    knitLight: '#1B3A6A',
    knitMid: '#10274B',
    knitDark: '#081730',
    knitDeep: '#030B1A',
    fairIslePrimary: '#E5ECF6',
    fairIsleSecondary: '#93C5FD',
    pillText: 'text-[#F6E29D]',
  },
};

/**
 * Background layer (`z-4`): hanging gold wire, elongated knit loop rising to the
 * left clothespin, warm amber fairy bulb, and deep cuff pocket shadow behind the
 * deeply tucked `-90deg` rotated `320x220` envelope.
 */
export function ChristmasStockingBackLayer({ theme }: { theme: WishCardTheme }) {
  const uid = useId();
  const palette = STOCKING_PALETTES[theme];

  return (
    <svg
      viewBox="0 0 340 525"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      <defs>
        <radialGradient id={`fairy-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
          <stop offset="35%" stopColor="#FFD166" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Delicate golden wire sweeping across top */}
      <path
        d="M 8,42 Q 170,74 332,38"
        fill="none"
        stroke="#D4AF37"
        strokeOpacity="0.58"
        strokeWidth="1.2"
        strokeDasharray="2 1"
      />

      {/* Dangling warm amber fairy bulb on left twine */}
      <path d="M 76,56 L 72,77" stroke="#D4AF37" strokeOpacity="0.72" strokeWidth="1" />
      <circle cx="72" cy="81" r="14" fill={`url(#fairy-${uid})`} />
      <circle cx="72" cy="80" r="3" fill="#FFFBEB" />

      {/* Knitted hanging loop curving up from left cuff edge to clothespin */}
      <path
        d="M 105,184 C 98,144 102,102 111,68 C 114,62 121,64 120,73 C 116,106 117,144 121,184"
        fill="none"
        stroke={palette.knitDark}
        strokeWidth="8.2"
        strokeLinecap="round"
      />
      <path
        d="M 105,184 C 98,144 102,102 111,68 C 114,62 121,64 120,73 C 116,106 117,144 121,184"
        fill="none"
        stroke={palette.knitLight}
        strokeOpacity="0.45"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Back rim & deep pocket shadow inside stocking opening */}
      <ellipse cx="211" cy="186" rx="102" ry="12" fill="#0B090C" fillOpacity="0.92" />
    </svg>
  );
}

interface ChristmasStockingFrontLayerProps {
  theme: WishCardTheme;
  coverTitle?: string;
  coverSubtitle?: string;
}

/**
 * Foreground layer (`z-35`): Long, realistically proportioned knitted wool
 * Christmas stocking (`340x525` frame) with extended leg, plush cream sherpa
 * cuff covering over half of the tucked vertical envelope, Nordic Fair-Isle trim,
 * and interactive CTA pill.
 */
export function ChristmasStockingFrontLayer({
  theme,
  coverTitle,
  coverSubtitle,
}: ChristmasStockingFrontLayerProps) {
  const uid = useId();
  const palette = STOCKING_PALETTES[theme];

  // Extended slim calf (y=222..372) sweeping down into curved rounded toe & heel (y=372..514)
  const sockPath =
    'M 110,222 L 312,222 C 314,284 316,356 310,418 C 304,462 280,492 238,504 C 192,516 130,514 80,502 C 44,492 26,470 30,440 C 34,412 64,394 100,380 C 116,374 120,358 114,322 C 110,286 110,252 110,222 Z';

  // Gentle curved top dip (center ~184) lets wax seal nestle cleanly along the fluffy collar
  const cuffPath =
    'M 103,188 C 103,178 116,177 130,180 C 148,179 168,185 190,184 C 212,184 234,186 256,182 C 276,178 296,181 310,179 C 318,180 322,186 321,196 C 323,209 321,223 315,231 C 300,235 278,231 254,233 C 228,235 202,231 176,233 C 152,235 126,232 106,232 C 99,229 98,215 100,202 C 100,196 102,190 103,188 Z';

  return (
    <div
      data-stocking-front="true"
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 35 }}
    >
      <svg viewBox="0 0 340 525" className="h-full w-full overflow-visible">
        <defs>
          {/* Main knitted sock body 3D volume gradient */}
          <linearGradient id={`sockGrad-${uid}`} x1="0.15" y1="0.05" x2="0.88" y2="0.95">
            <stop offset="0%" stopColor={palette.knitLight} />
            <stop offset="52%" stopColor={palette.knitMid} />
            <stop offset="86%" stopColor={palette.knitDark} />
            <stop offset="100%" stopColor={palette.knitDeep} />
          </linearGradient>

          {/* Soft 3D cylindrical highlight along extended shin & foot */}
          <radialGradient id={`sockVol-${uid}`} cx="58%" cy="56%" r="52%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.44" />
          </radialGradient>

          {/* Contrasting darker knit shade for toe & heel caps */}
          <radialGradient id={`sockShadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.knitDeep} stopOpacity="0.58" />
            <stop offset="100%" stopColor={palette.knitDeep} stopOpacity="0" />
          </radialGradient>

          {/* Real knitted V-stitch texture pattern */}
          <pattern id={`knitWeave-${uid}`} width="8" height="7" patternUnits="userSpaceOnUse">
            <path
              d="M 0,1 L 4,6 L 8,1"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.08"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 0,4 L 4,1 L 8,4"
              fill="none"
              stroke="#000000"
              strokeOpacity="0.16"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </pattern>

          {/* Fluffy sherpa fleece cuff gradient */}
          <linearGradient id={`cuffGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="55%" stopColor="#EFE4CE" />
            <stop offset="100%" stopColor="#D1C0A1" />
          </linearGradient>

          {/* Stippled fleece wool bump pattern */}
          <pattern id={`fleece-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.4" fill="#FFFFFF" fillOpacity="0.34" />
            <circle cx="7.5" cy="6.5" r="1.6" fill="#B59E7A" fillOpacity="0.18" />
            <circle cx="3" cy="8" r="1.1" fill="#8C7451" fillOpacity="0.14" />
          </pattern>

          {/* Under-cuff drop shadow */}
          <linearGradient id={`underCuffShadow-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>

          <clipPath id={`sockClip-${uid}`}>
            <path d={sockPath} />
          </clipPath>
          <clipPath id={`cuffClip-${uid}`}>
            <path d={cuffPath} />
          </clipPath>
        </defs>

        {/* Long Knitted Sock Silhouette */}
        <g clipPath={`url(#sockClip-${uid})`}>
          <rect x="0" y="216" width="340" height="309" fill={`url(#sockGrad-${uid})`} />

          {/* Woven V-stitch texture overlay */}
          <rect x="0" y="216" width="340" height="309" fill={`url(#knitWeave-${uid})`} />

          {/* Upper Nordic Fair-Isle Jacquard Pattern Band below Cuff (y=242..282) */}
          <g opacity="0.84">
            <line
              x1="96"
              y1="244"
              x2="324"
              y2="244"
              stroke={palette.fairIslePrimary}
              strokeWidth="2.2"
              strokeDasharray="3 3"
            />
            <line
              x1="96"
              y1="280"
              x2="324"
              y2="280"
              stroke={palette.fairIslePrimary}
              strokeWidth="2.2"
              strokeDasharray="3 3"
            />
            {[126, 158, 190, 222, 254, 286].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 262)`}>
                <path
                  d="M0,-11 L3.6,-3.6 L11,0 L3.6,3.6 L0,11 L-3.6,3.6 L-11,0 L-3.6,-3.6 Z"
                  fill={palette.fairIslePrimary}
                  fillOpacity="0.88"
                />
                <circle cx="0" cy="0" r="2" fill={palette.fairIsleSecondary} />
                <circle cx="-10" cy="-8" r="1.3" fill={palette.fairIslePrimary} fillOpacity="0.7" />
                <circle cx="10" cy="8" r="1.3" fill={palette.fairIslePrimary} fillOpacity="0.7" />
              </g>
            ))}
          </g>

          {/* Mid-leg delicate decorative knit diamond row on the elongated shaft (y=302..342) */}
          <g opacity="0.52">
            {[140, 178, 216, 254, 290].map((cx) => (
              <path
                key={cx}
                d={`M ${cx},308 L ${cx + 7},318 L ${cx},328 L ${cx - 7},318 Z`}
                fill="none"
                stroke={palette.fairIslePrimary}
                strokeWidth="1.3"
              />
            ))}
            <line
              x1="98"
              y1="342"
              x2="322"
              y2="342"
              stroke={palette.fairIsleSecondary}
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          </g>

          {/* Subtle knitted toe & heel cap shading */}
          <ellipse cx="52" cy="456" rx="48" ry="52" fill={`url(#sockShadow-${uid})`} />
          <ellipse cx="290" cy="450" rx="44" ry="50" fill={`url(#sockShadow-${uid})`} />

          {/* Embroidered crystal snowflake motif on Winter Frost stocking */}
          {theme === 'snow-pine' && (
            <g
              transform="translate(262, 378)"
              stroke="#E6F0FF"
              strokeOpacity="0.74"
              strokeLinecap="round"
            >
              <path d="M0,-22 V22 M-19,-11 L19,11 M19,-11 L-19,11" strokeWidth="1.7" />
              <path
                d="M-5,-16 L0,-12 L5,-16 M-5,16 L0,12 L5,16 M11,-13 L10,-6.5 L16,-4.5 M-11,13 L-10,6.5 L-16,4.5 M-16,-4.5 L-10,-6.5 L-11,-13 M16,4.5 L10,6.5 L11,13"
                fill="none"
                strokeWidth="1.25"
              />
            </g>
          )}

          {/* Cylindrical knit volume shading & rim occlusion */}
          <rect x="0" y="216" width="340" height="309" fill={`url(#sockVol-${uid})`} />

          {/* Soft darker vignette under foot label region */}
          <ellipse cx="182" cy="442" rx="112" ry="48" fill="#000000" fillOpacity="0.24" />

          {/* Shadow cast by overhanging plush fleece cuff */}
          <rect x="94" y="222" width="230" height="22" fill={`url(#underCuffShadow-${uid})`} />

          {/* Subtle rim highlight */}
          <path
            d={sockPath}
            fill="none"
            stroke="#FFFDF7"
            strokeOpacity="0.16"
            strokeWidth="1.8"
          />
        </g>

        {/* Plush Cream Sherpa Fleece Cuff overlapping the deeply tucked 320x220 envelope */}
        <g clipPath={`url(#cuffClip-${uid})`}>
          <rect x="92" y="172" width="236" height="68" fill={`url(#cuffGrad-${uid})`} />
          <rect x="92" y="172" width="236" height="68" fill={`url(#fleece-${uid})`} />
          <path
            d={cuffPath}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1.8"
          />
          <path
            d="M 103,223 Q 212,235 316,227"
            fill="none"
            stroke="#7C6342"
            strokeOpacity="0.32"
            strokeWidth="2.8"
          />
        </g>
      </svg>

      {/* Typography & Touch Pill Centered Cleanly on the Lower Stocking Body */}
      <div className="absolute inset-x-0 bottom-[6%] left-[12%] right-[14%] flex flex-col items-center px-2 text-center">
        {coverTitle && (
          <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[#FFFDF7] drop-shadow-[0_2px_6px_rgba(0,0,0,0.72)] sm:text-sm">
            {coverTitle}
          </p>
        )}
        {coverSubtitle && (
          <p className="mt-0.5 font-editorial text-[10.5px] italic text-[#F9E7B2]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)] sm:text-[11px]">
            {coverSubtitle}
          </p>
        )}
        <span
          className={`mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#F6E29D]/45 bg-[#071426]/82 px-2.5 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.18em] ${palette.pillText} shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-colors group-hover:border-[#F6E29D] group-hover:bg-[#071426]/95 sm:text-[9px]`}
        >
          <Sparkles className="h-2.5 w-2.5 text-[#F6E29D]" />
          <span>Chạm để mở</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Accent clips layer (`z-38`): Pair of sculpted wooden clothespins fastening the
 * top corners of the deeply tucked 90deg-rotated `320x220` envelope & knit loop onto
 * the twine, paired with a winter pine bough & crimson holly berries on the right.
 */
export function ChristmasStockingClipsLayer() {
  const uid = useId();

  return (
    <svg
      viewBox="0 0 340 525"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      style={{ zIndex: 38 }}
    >
      <defs>
        <linearGradient id={`wood-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9C6B3B" />
          <stop offset="48%" stopColor="#C99660" />
          <stop offset="100%" stopColor="#7C5027" />
        </linearGradient>
        <radialGradient id={`berry-${uid}`} cx="34%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FF7A7A" />
          <stop offset="45%" stopColor="#C8141A" />
          <stop offset="100%" stopColor="#650307" />
        </radialGradient>
      </defs>

      {/* Top-right pine bough & glossy holly berries peeking behind right clothespin */}
      <g transform="translate(309, 80) rotate(13)">
        <g stroke="#14532D" strokeLinecap="round">
          <path d="M0,38 L16,-40" strokeWidth="2.4" stroke="#4D2C16" />
          {[-32, -20, -9, 2, 14, 24].map((y, i) => (
            <g key={i} transform={`translate(${(i * -2).toFixed(1)}, ${y})`}>
              <path d="M0,0 L-14,-13 M0,0 L-16,-3 M0,0 L14,-11 M0,0 L15,-1" strokeWidth="2" />
              <path d="M0,0 L-12,-8 M0,0 L12,-7" stroke="#22763F" strokeWidth="1.1" />
            </g>
          ))}
        </g>
        <circle cx="-3.5" cy="23" r="4.8" fill={`url(#berry-${uid})`} />
        <circle cx="4.8" cy="17.5" r="4.4" fill={`url(#berry-${uid})`} />
        <circle cx="-1.5" cy="12" r="4.2" fill={`url(#berry-${uid})`} />
        <circle cx="-4.8" cy="21.4" r="1.1" fill="#FFFDF7" fillOpacity="0.85" />
        <circle cx="3.5" cy="16" r="1" fill="#FFFDF7" fillOpacity="0.85" />
      </g>

      {/* Left Birch-Wood Clothespin clipping loop & top-left corner of deeply tucked envelope */}
      <g transform="translate(116, 66) rotate(-7)">
        <rect x="-4.5" y="-20" width="9" height="40" rx="1.6" fill="#000000" fillOpacity="0.28" transform="translate(2, 3)" />
        <rect x="-4.5" y="-20" width="9" height="40" rx="1.6" fill={`url(#wood-${uid})`} stroke="#5E3A19" strokeWidth="0.6" />
        <line x1="-4.5" y1="2" x2="4.5" y2="2" stroke="#472B12" strokeWidth="2" />
        <circle cx="0" cy="2" r="2" fill="#B89B72" stroke="#472B12" strokeWidth="0.7" />
      </g>

      {/* Right Birch-Wood Clothespin clipping top-right corner & pine sprig */}
      <g transform="translate(304, 62) rotate(10)">
        <rect x="-4.5" y="-20" width="9" height="40" rx="1.6" fill="#000000" fillOpacity="0.28" transform="translate(2, 3)" />
        <rect x="-4.5" y="-20" width="9" height="40" rx="1.6" fill={`url(#wood-${uid})`} stroke="#5E3A19" strokeWidth="0.6" />
        <line x1="-4.5" y1="2" x2="4.5" y2="2" stroke="#472B12" strokeWidth="2" />
        <circle cx="0" cy="2" r="2" fill="#B89B72" stroke="#472B12" strokeWidth="0.7" />
      </g>
    </svg>
  );
}
