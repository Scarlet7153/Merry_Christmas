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
 * Background layer (`z-4`): hanging gold string, left knit hanging loop, dangling
 * amber fairy LED, and inner mouth shadow sitting behind the tucked envelope.
 */
export function ChristmasStockingBackLayer({ theme }: { theme: WishCardTheme }) {
  const uid = useId();
  const palette = STOCKING_PALETTES[theme];

  return (
    <svg
      viewBox="0 0 360 390"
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

      {/* Delicate golden string across the top holding the stocking */}
      <path
        d="M 4,14 Q 180,44 356,12"
        fill="none"
        stroke="#D4AF37"
        strokeOpacity="0.58"
        strokeWidth="1.25"
        strokeDasharray="2 1"
      />

      {/* Dangling warm fairy light bulb on the left wire */}
      <path d="M 66,26 L 63,46" stroke="#D4AF37" strokeOpacity="0.7" strokeWidth="1" />
      <circle cx="63" cy="50" r="14" fill={`url(#fairy-${uid})`} />
      <circle cx="63" cy="49" r="3" fill="#FFFBEB" />

      {/* Dark knitted hanging loop behind top-left cuff */}
      <path
        d="M 78,128 C 70,104 72,72 82,42 C 88,36 96,42 96,52 C 94,78 96,104 98,128"
        fill="none"
        stroke={palette.knitDark}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M 78,128 C 70,104 72,72 82,42 C 88,36 96,42 96,52 C 94,78 96,104 98,128"
        fill="none"
        stroke={palette.knitLight}
        strokeOpacity="0.45"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Back rim & deep inner pocket shadow of the stocking cuff */}
      <ellipse cx="204" cy="133" rx="118" ry="12" fill="#0B090C" fillOpacity="0.88" />
    </svg>
  );
}

interface ChristmasStockingFrontLayerProps {
  theme: WishCardTheme;
  coverTitle?: string;
  coverSubtitle?: string;
}

/**
 * Foreground layer (`z-35`): Textured knitted wool Christmas stocking body,
 * plush fluffy cream sherpa cuff overlapping the bottom of the envelope, Fair-Isle
 * Nordic jacquard trim, typography & `Chạm để mở` interactive pill.
 */
export function ChristmasStockingFrontLayer({
  theme,
  coverTitle,
  coverSubtitle,
}: ChristmasStockingFrontLayerProps) {
  const uid = useId();
  const palette = STOCKING_PALETTES[theme];

  const sockPath =
    'M 88,166 L 320,166 C 322,222 320,270 312,309 C 304,344 278,364 236,370 C 190,376 128,376 74,367 C 38,361 19,340 22,311 C 25,284 52,268 85,257 C 102,251 108,240 101,214 C 95,193 90,178 88,166 Z';

  const cuffPath =
    'M 82,135 C 82,124 96,122 110,126 C 128,121 150,127 172,124 C 195,121 218,127 240,124 C 264,121 286,127 306,124 C 318,123 328,127 328,139 C 332,152 330,166 325,175 C 312,180 292,175 270,177 C 246,180 220,175 196,178 C 172,180 148,175 124,178 C 102,180 84,177 77,168 C 74,158 78,144 82,135 Z';

  return (
    <div
      data-stocking-front="true"
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 35 }}
    >
      <svg viewBox="0 0 360 390" className="h-full w-full overflow-visible">
        <defs>
          {/* Main knitted sock body 3D volume gradient */}
          <linearGradient id={`sockGrad-${uid}`} x1="0.15" y1="0.05" x2="0.88" y2="0.95">
            <stop offset="0%" stopColor={palette.knitLight} />
            <stop offset="52%" stopColor={palette.knitMid} />
            <stop offset="86%" stopColor={palette.knitDark} />
            <stop offset="100%" stopColor={palette.knitDeep} />
          </linearGradient>

          {/* Soft 3D cylindrical highlight along shin & foot */}
          <radialGradient id={`sockVol-${uid}`} cx="56%" cy="55%" r="52%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.42" />
          </radialGradient>

          {/* Contrasting darker knit shade for toe & heel caps */}
          <radialGradient id={`sockShadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.knitDeep} stopOpacity="0.55" />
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

          {/* Stippled fleece wool bump pattern for plush cuff */}
          <pattern id={`fleece-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.4" fill="#FFFFFF" fillOpacity="0.34" />
            <circle cx="7.5" cy="6.5" r="1.6" fill="#B59E7A" fillOpacity="0.18" />
            <circle cx="3" cy="8" r="1.1" fill="#8C7451" fillOpacity="0.14" />
          </pattern>

          {/* Under-cuff shadow filter */}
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

        {/* Knitted Sock Silhouette */}
        <g clipPath={`url(#sockClip-${uid})`}>
          <rect x="0" y="160" width="360" height="230" fill={`url(#sockGrad-${uid})`} />

          {/* Woven V-stitch texture overlay */}
          <rect x="0" y="160" width="360" height="230" fill={`url(#knitWeave-${uid})`} />

          {/* Nordic Fair-Isle Jacquard Pattern Band below Cuff (y=184..224) */}
          <g opacity="0.82">
            {/* Dashed Fair-Isle border stitches */}
            <line
              x1="70"
              y1="186"
              x2="335"
              y2="186"
              stroke={palette.fairIslePrimary}
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />
            <line
              x1="70"
              y1="224"
              x2="335"
              y2="224"
              stroke={palette.fairIslePrimary}
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />
            {/* Repeating Nordic stars / diamonds across the knit band */}
            {[102, 134, 166, 198, 230, 262, 294].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 205)`}>
                <path
                  d="M0,-12 L4,-4 L12,0 L4,4 L0,12 L-4,4 L-12,0 L-4,-4 Z"
                  fill={palette.fairIslePrimary}
                  fillOpacity="0.88"
                />
                <circle cx="0" cy="0" r="2.2" fill={palette.fairIsleSecondary} />
                <circle cx="-11" cy="-9" r="1.4" fill={palette.fairIslePrimary} fillOpacity="0.7" />
                <circle cx="11" cy="9" r="1.4" fill={palette.fairIslePrimary} fillOpacity="0.7" />
              </g>
            ))}
          </g>

          {/* Subtle knitted toe & heel cap shading */}
          <ellipse cx="42" cy="322" rx="48" ry="52" fill={`url(#sockShadow-${uid})`} />
          <ellipse cx="295" cy="326" rx="45" ry="48" fill={`url(#sockShadow-${uid})`} />

          {/* Embroidered crystal snowflake detail on Winter Frost stocking */}
          {theme === 'snow-pine' && (
            <g
              transform="translate(262, 266)"
              stroke="#E6F0FF"
              strokeOpacity="0.72"
              strokeLinecap="round"
            >
              <path d="M0,-24 V24 M-20.8,-12 L20.8,12 M20.8,-12 L-20.8,12" strokeWidth="1.8" />
              <path
                d="M-5,-18 L0,-13 L5,-18 M-5,18 L0,13 L5,18 M12,-14 L11,-7 L18,-5 M-12,14 L-11,7 L-18,5 M-18,-5 L-11,-7 L-12,-14 M18,5 L11,7 L12,14"
                fill="none"
                strokeWidth="1.35"
              />
            </g>
          )}

          {/* Cylindrical knit volume shading & rim occlusion */}
          <rect x="0" y="160" width="360" height="230" fill={`url(#sockVol-${uid})`} />

          {/* Soft darker vignette under text region so gold/cream copy always pops */}
          <ellipse cx="195" cy="300" rx="115" ry="48" fill="#000000" fillOpacity="0.24" />

          {/* Shadow cast by overhanging plush fleece cuff onto the sock body */}
          <rect x="65" y="166" width="275" height="22" fill={`url(#underCuffShadow-${uid})`} />

          {/* Subtle rim highlight along upper-left arch */}
          <path
            d={sockPath}
            fill="none"
            stroke="#FFFDF7"
            strokeOpacity="0.16"
            strokeWidth="2"
          />
        </g>

        {/* Plush Cream Sherpa Fleece Cuff (overlaps envelope bottom seamlessly) */}
        <g clipPath={`url(#cuffClip-${uid})`}>
          <rect x="70" y="118" width="270" height="68" fill={`url(#cuffGrad-${uid})`} />
          <rect x="70" y="118" width="270" height="68" fill={`url(#fleece-${uid})`} />
          {/* Soft top light edge & bottom contour */}
          <path
            d={cuffPath}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="2"
          />
          <path
            d="M 80,168 Q 204,180 326,172"
            fill="none"
            stroke="#7C6342"
            strokeOpacity="0.32"
            strokeWidth="3"
          />
        </g>
      </svg>

      {/* Typography & Touch Pill Seated on the Stocking Body */}
      <div className="absolute inset-x-0 bottom-[8%] left-[12%] right-[12%] flex flex-col items-center px-2 text-center">
        {coverTitle && (
          <p className="font-display text-sm font-semibold uppercase tracking-[0.13em] text-[#FFFDF7] drop-shadow-[0_2px_6px_rgba(0,0,0,0.68)] sm:text-[15px]">
            {coverTitle}
          </p>
        )}
        {coverSubtitle && (
          <p className="mt-0.5 font-editorial text-[11px] italic text-[#F9E7B2]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
            {coverSubtitle}
          </p>
        )}
        <span
          className={`mt-2 inline-flex items-center gap-1 rounded-full border border-[#F6E29D]/45 bg-[#071426]/82 px-3 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] ${palette.pillText} shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-colors group-hover:border-[#F6E29D] group-hover:bg-[#071426]/95`}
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
 * stocking + envelope corners onto the top string, paired with pine & holly berries.
 */
export function ChristmasStockingClipsLayer() {
  const uid = useId();

  return (
    <svg
      viewBox="0 0 360 390"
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
      <g transform="translate(318, 56) rotate(12)">
        <g stroke="#14532D" strokeLinecap="round">
          <path d="M0,40 L18,-42" strokeWidth="2.5" stroke="#4D2C16" />
          {[-34, -22, -10, 2, 14, 24].map((y, i) => (
            <g key={i} transform={`translate(${(i * -2.2).toFixed(1)}, ${y})`}>
              <path d="M0,0 L-16,-14 M0,0 L-18,-3 M0,0 L15,-12 M0,0 L17,-1" strokeWidth="2.2" />
              <path d="M0,0 L-13,-9 M0,0 L13,-8" stroke="#22763F" strokeWidth="1.2" />
            </g>
          ))}
        </g>
        {/* 3 Glossy Red Winter Berries */}
        <circle cx="-4" cy="24" r="5.2" fill={`url(#berry-${uid})`} />
        <circle cx="5" cy="18" r="4.8" fill={`url(#berry-${uid})`} />
        <circle cx="-2" cy="12" r="4.6" fill={`url(#berry-${uid})`} />
        {/* Tiny specular glints */}
        <circle cx="-5.5" cy="22.3" r="1.2" fill="#FFFDF7" fillOpacity="0.85" />
        <circle cx="3.6" cy="16.4" r="1.1" fill="#FFFDF7" fillOpacity="0.85" />
      </g>

      {/* Left Birch-Wood Clothespin clipping envelope/stocking top-left */}
      <g transform="translate(86, 36) rotate(-7)">
        <rect x="-5" y="-22" width="10" height="42" rx="1.8" fill="#000000" fillOpacity="0.28" transform="translate(2, 3)" />
        <rect x="-5" y="-22" width="10" height="42" rx="1.8" fill={`url(#wood-${uid})`} stroke="#5E3A19" strokeWidth="0.6" />
        <line x1="-5" y1="2" x2="5" y2="2" stroke="#472B12" strokeWidth="2.2" />
        <circle cx="0" cy="2" r="2.2" fill="#B89B72" stroke="#472B12" strokeWidth="0.7" />
      </g>

      {/* Right Birch-Wood Clothespin clipping right corner & pine sprig */}
      <g transform="translate(316, 32) rotate(11)">
        <rect x="-5" y="-22" width="10" height="42" rx="1.8" fill="#000000" fillOpacity="0.28" transform="translate(2, 3)" />
        <rect x="-5" y="-22" width="10" height="42" rx="1.8" fill={`url(#wood-${uid})`} stroke="#5E3A19" strokeWidth="0.6" />
        <line x1="-5" y1="2" x2="5" y2="2" stroke="#472B12" strokeWidth="2.2" />
        <circle cx="0" cy="2" r="2.2" fill="#B89B72" stroke="#472B12" strokeWidth="0.7" />
      </g>
    </svg>
  );
}
