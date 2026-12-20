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
    knitLight: '#A8181D',
    knitMid: '#820A0F',
    knitDark: '#540306',
    knitDeep: '#330103',
    fairIslePrimary: '#F6EAD5',
    fairIsleSecondary: '#D4AF37',
    pillText: 'text-[#F6E29D]',
  },
  emerald: {
    knitLight: '#107156',
    knitMid: '#074F3B',
    knitDark: '#033024',
    knitDeep: '#011D15',
    fairIslePrimary: '#EFE7CA',
    fairIsleSecondary: '#F6D67A',
    pillText: 'text-[#F6E29D]',
  },
  'champagne-gold': {
    knitLight: '#CFA44D',
    knitMid: '#A37927',
    knitDark: '#6D4E10',
    knitDeep: '#442E06',
    fairIslePrimary: '#FDF3DC',
    fairIsleSecondary: '#9E1418',
    pillText: 'text-[#FFFDF7]',
  },
  'snow-pine': {
    knitLight: '#1E3F72',
    knitMid: '#112A50',
    knitDark: '#081833',
    knitDeep: '#030B1A',
    fairIslePrimary: '#EAF1FA',
    fairIsleSecondary: '#93C5FD',
    pillText: 'text-[#F6E29D]',
  },
};

/**
 * Background layer (`z-4`): stitched knit hanging loop rising to the mantel
 * rope level, antique brass mounting eyelet, and deep dark opening shadow behind
 * the deeply tucked `-90deg` rotated `320x220` envelope.
 */
export function ChristmasStockingBackLayer({ theme }: { theme: WishCardTheme }) {
  const palette = STOCKING_PALETTES[theme];

  return (
    <svg
      viewBox="0 0 340 525"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      {/* Knitted hanging loop curving neatly up from left cuff edge */}
      <path
        d="M 105,184 C 98,142 103,84 114,36 C 117,28 125,30 123,41 C 118,86 117,142 121,184"
        fill="none"
        stroke={palette.knitDark}
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M 105,184 C 98,142 103,84 114,36 C 117,28 125,30 123,41 C 118,86 117,142 121,184"
        fill="none"
        stroke={palette.knitLight}
        strokeOpacity="0.48"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Deep inner pocket shadow inside stocking cuff */}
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
 * Foreground layer (`z-35`): Handcrafted long wool Christmas stocking (`340x525`)
 * bathed in warm ambient hearth light, plush cream sherpa fleece cuff overlapping
 * the lower half of the vertical envelope, and distinct handcrafted knit patterns
 * for each of the 4 festive themes.
 */
export function ChristmasStockingFrontLayer({
  theme,
  coverTitle,
  coverSubtitle,
}: ChristmasStockingFrontLayerProps) {
  const uid = useId();
  const palette = STOCKING_PALETTES[theme];

  const sockPath =
    'M 110,222 L 312,222 C 314,284 316,356 310,418 C 304,462 280,492 238,504 C 192,516 130,514 80,502 C 44,492 26,470 30,440 C 34,412 64,394 100,380 C 116,374 120,358 114,322 C 110,286 110,252 110,222 Z';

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

          {/* Soft 3D cylindrical highlight & warm lower hearth rim light */}
          <radialGradient id={`sockVol-${uid}`} cx="58%" cy="56%" r="54%">
            <stop offset="0%" stopColor="#FFE1B0" stopOpacity="0.14" />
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

          {/* Champagne gold tartan plaid pattern overlay */}
          <pattern id={`tartan-${uid}`} width="28" height="28" patternUnits="userSpaceOnUse">
            <rect x="0" y="10" width="28" height="6" fill="#7D090D" fillOpacity="0.22" />
            <rect x="10" y="0" width="6" height="28" fill="#7D090D" fillOpacity="0.22" />
            <line x1="0" y1="13" x2="28" y2="13" stroke="#FFFDF7" strokeOpacity="0.26" strokeWidth="1" />
            <line x1="13" y1="0" x2="13" y2="28" stroke="#FFFDF7" strokeOpacity="0.26" strokeWidth="1" />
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

          {/* Champagne Gold heritage woven tartan overlay */}
          {theme === 'champagne-gold' && (
            <rect x="0" y="216" width="340" height="309" fill={`url(#tartan-${uid})`} />
          )}

          {/* Woven V-stitch texture overlay */}
          <rect x="0" y="216" width="340" height="309" fill={`url(#knitWeave-${uid})`} />

          {/* Upper Nordic Fair-Isle Jacquard Pattern Band below Cuff */}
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

          {/* Theme-specific handcrafted knit accents along the elongated calf */}
          {theme === 'emerald' ? (
            <g fill="#F6D67A" fillOpacity="0.88">
              {[
                { x: 158, y: 318, s: 1 },
                { x: 248, y: 310, s: 0.85 },
                { x: 204, y: 356, s: 0.95 },
              ].map((star, idx) => (
                <path
                  key={`estar-${idx}`}
                  transform={`translate(${star.x}, ${star.y}) scale(${star.s})`}
                  d="M0,-12 L2.5,-3 L11,-4 L3.8,1.5 L8,9 L0,4 L-8,9 L-3.8,1.5 L-11,-4 L-2.5,-3 Z"
                />
              ))}
            </g>
          ) : (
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
          )}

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

          {/* Cylindrical knit volume shading & warm hearth ambient catchlight */}
          <rect x="0" y="216" width="340" height="309" fill={`url(#sockVol-${uid})`} />

          {/* Soft darker vignette under foot label region */}
          <ellipse cx="182" cy="442" rx="112" ry="48" fill="#000000" fillOpacity="0.28" />

          {/* Shadow cast by overhanging plush fleece cuff */}
          <rect x="94" y="222" width="230" height="22" fill={`url(#underCuffShadow-${uid})`} />

          {/* Subtle rim highlight */}
          <path
            d={sockPath}
            fill="none"
            stroke="#FFE9BE"
            strokeOpacity="0.18"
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
 * Mantel attachment & festive cuff trim (`z-38`): sculpted antique Brass S-Hook
 * latching the stocking loop onto the braided hearth rope, paired with a compact
 * winter pine & glossy red holly berry sprig resting on the outer cuff corner.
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
        <linearGradient id={`brass-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="48%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#7C5610" />
        </linearGradient>
        <radialGradient id={`berry-${uid}`} cx="34%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FF7A7A" />
          <stop offset="45%" stopColor="#C8141A" />
          <stop offset="100%" stopColor="#650307" />
        </radialGradient>
      </defs>

      {/* Antique Brass S-Hook latching the hanging knit loop onto the mantel rope */}
      <g transform="translate(119, 26)">
        <path
          d="M 4,-12 C 4,-20 -7,-20 -7,-11 C -7,-3 5,-1 5,7 C 5,15 -6,16 -6,9"
          fill="none"
          stroke="#1B1206"
          strokeOpacity="0.45"
          strokeWidth="4.6"
          strokeLinecap="round"
          transform="translate(1.5, 2)"
        />
        <path
          d="M 4,-12 C 4,-20 -7,-20 -7,-11 C -7,-3 5,-1 5,7 C 5,15 -6,16 -6,9"
          fill="none"
          stroke={`url(#brass-${uid})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </g>

      {/* Compact Pine Bough & 3 Holly Berries tucked neatly on right cuff corner */}
      <g transform="translate(306, 178) rotate(18)">
        <g stroke="#14532D" strokeLinecap="round">
          <path d="M0,18 L12,-28" strokeWidth="2.2" stroke="#4D2C16" />
          {[-22, -12, -2, 8].map((y, i) => (
            <g key={i} transform={`translate(${(i * -1.4).toFixed(1)}, ${y})`}>
              <path d="M0,0 L-12,-10 M0,0 L-14,-2 M0,0 L12,-9 M0,0 L13,-1" strokeWidth="1.9" />
              <path d="M0,0 L-10,-6 M0,0 L10,-5" stroke="#22763F" strokeWidth="1" />
            </g>
          ))}
        </g>
        <circle cx="-3" cy="14" r="4.6" fill={`url(#berry-${uid})`} />
        <circle cx="4.5" cy="9" r="4.2" fill={`url(#berry-${uid})`} />
        <circle cx="-1" cy="4.5" r="4" fill={`url(#berry-${uid})`} />
        <circle cx="-4.2" cy="12.5" r="1.1" fill="#FFFDF7" fillOpacity="0.85" />
        <circle cx="3.3" cy="7.6" r="1" fill="#FFFDF7" fillOpacity="0.85" />
      </g>
    </svg>
  );
}
