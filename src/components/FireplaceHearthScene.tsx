import { useId } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const GARLAND_FAIRY_BULBS = [
  { cx: 58, cy: 48, delay: '0s' },
  { cx: 124, cy: 36, delay: '0.6s' },
  { cx: 196, cy: 52, delay: '1.2s' },
  { cx: 268, cy: 38, delay: '0.3s' },
  { cx: 342, cy: 48, delay: '1.5s' },
  { cx: 418, cy: 34, delay: '0.9s' },
  { cx: 492, cy: 50, delay: '1.8s' },
  { cx: 566, cy: 36, delay: '0.4s' },
  { cx: 642, cy: 48, delay: '1.1s' },
  { cx: 718, cy: 34, delay: '1.6s' },
  { cx: 792, cy: 52, delay: '0.7s' },
  { cx: 866, cy: 38, delay: '1.4s' },
  { cx: 942, cy: 48, delay: '0.2s' },
  { cx: 1018, cy: 36, delay: '1.0s' },
  { cx: 1094, cy: 50, delay: '0.5s' },
  { cx: 1158, cy: 42, delay: '1.3s' },
] as const;

const GARLAND_BERRIES = [
  { x: 96, y: 40 },
  { x: 232, y: 44 },
  { x: 378, y: 38 },
  { x: 528, y: 44 },
  { x: 678, y: 38 },
  { x: 828, y: 44 },
  { x: 980, y: 38 },
  { x: 1124, y: 44 },
] as const;

const HEARTH_SPARKS = [
  { cx: 540, cy: 175, delay: '0s', r: 2.2 },
  { cx: 585, cy: 155, delay: '0.8s', r: 1.8 },
  { cx: 615, cy: 168, delay: '1.4s', r: 2.4 },
  { cx: 648, cy: 148, delay: '0.4s', r: 1.7 },
  { cx: 565, cy: 142, delay: '1.9s', r: 1.9 },
] as const;

/**
 * Architectural stone chimney breast, recessed warm brick firebox with crackling
 * flames, glowing hearthstone gifts, and ambient firelight wash behind `#wishes`.
 * Feathered softly around outer edges so it melts seamlessly into the midnight room.
 */
export function FireplaceHearthBackdrop() {
  const uid = useId();
  const reducedMotion = useReducedMotion();

  return (
    <div
      data-fireplace-backdrop="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* 1. Feathered Masonry Chimney Breast & Brick Wall Backdrop */}
      <div
        className="absolute inset-0"
        style={{
          maskImage:
            'radial-gradient(ellipse 92% 88% at 50% 52%, black 52%, rgba(0,0,0,0.75) 74%, transparent 98%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 88% at 50% 52%, black 52%, rgba(0,0,0,0.75) 74%, transparent 98%)',
        }}
      >
        <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            {/* Dark stone masonry tile pattern */}
            <pattern id={`stone-${uid}`} width="120" height="56" patternUnits="userSpaceOnUse">
              <rect width="120" height="56" fill="#141118" />
              {/* Row 1 stones */}
              <rect x="2" y="2" width="56" height="24" rx="2.5" fill="#1F1921" stroke="#0C090F" strokeWidth="2" />
              <rect x="62" y="2" width="56" height="24" rx="2.5" fill="#241D25" stroke="#0C090F" strokeWidth="2" />
              {/* Row 2 staggered stones */}
              <rect x="-28" y="30" width="56" height="24" rx="2.5" fill="#1D1720" stroke="#0C090F" strokeWidth="2" />
              <rect x="32" y="30" width="56" height="24" rx="2.5" fill="#261F27" stroke="#0C090F" strokeWidth="2" />
              <rect x="92" y="30" width="56" height="24" rx="2.5" fill="#1C161E" stroke="#0C090F" strokeWidth="2" />
            </pattern>

            {/* Warm amber firelight illuminating stones from center hearth */}
            <radialGradient id={`hearthWash-${uid}`} cx="50%" cy="84%" r="58%">
              <stop offset="0%" stopColor="#FF922E" stopOpacity="0.44" />
              <stop offset="32%" stopColor="#D94E14" stopOpacity="0.24" />
              <stop offset="68%" stopColor="#5C1914" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#080A14" stopOpacity="0" />
            </radialGradient>

            {/* Warm firebrick pattern inside fireplace */}
            <pattern id={`firebrick-${uid}`} width="52" height="24" patternUnits="userSpaceOnUse">
              <rect width="52" height="24" fill="#3A180D" />
              <rect x="1" y="1" width="24" height="10" rx="1" fill="#6E2E15" stroke="#240D06" strokeWidth="1.5" />
              <rect x="27" y="1" width="24" height="10" rx="1" fill="#7C3418" stroke="#240D06" strokeWidth="1.5" />
              <rect x="-12" y="13" width="24" height="10" rx="1" fill="#632812" stroke="#240D06" strokeWidth="1.5" />
              <rect x="14" y="13" width="24" height="10" rx="1" fill="#82381A" stroke="#240D06" strokeWidth="1.5" />
              <rect x="40" y="13" width="24" height="10" rx="1" fill="#692B14" stroke="#240D06" strokeWidth="1.5" />
            </pattern>

            <radialGradient id={`fireCore-${uid}`} cx="50%" cy="85%" r="58%">
              <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#FFA928" stopOpacity="0.72" />
              <stop offset="70%" stopColor="#E04309" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#260A05" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Textured Stone Wall Background */}
          <rect x="0" y="0" width="1200" height="640" fill={`url(#stone-${uid})`} />

          {/* Recessed Firebox Frame & Hearth Opening (lower-center behind hanging stockings) */}
          <g transform="translate(0, 190)">
            {/* Dark stone mantel pillars flanking left & right of firebox */}
            <rect x="260" y="55" width="76" height="395" fill="#18131A" stroke="#09070B" strokeWidth="2" />
            <rect x="864" y="55" width="76" height="395" fill="#18131A" stroke="#09070B" strokeWidth="2" />
            {/* Carved stone arch lintel */}
            <path d="M260,55 H940 V120 H870 Q600,90 330,120 H260 Z" fill="#211A22" stroke="#0B080D" strokeWidth="2" />

            {/* Recessed Glowing Firebrick Interior */}
            <rect x="330" y="102" width="540" height="320" fill={`url(#firebrick-${uid})`} />
            <rect x="330" y="102" width="540" height="320" fill={`url(#fireCore-${uid})`} />
            {/* Recessed inner shadow along top and side firebox walls */}
            <rect x="330" y="102" width="540" height="44" fill="url(#hearthWash-${uid})" opacity="0.55" />
            <rect x="330" y="102" width="42" height="320" fill="#0B0403" fillOpacity="0.48" />
            <rect x="828" y="102" width="42" height="320" fill="#0B0403" fillOpacity="0.48" />

            {/* Charred Oak Logs & Glowing Ember Bed at Hearth Base (y ~ 345..410) */}
            <g transform="translate(0, 155)">
              <ellipse cx="600" cy="242" rx="190" ry="30" fill="#2B0902" />
              <ellipse cx="600" cy="238" rx="158" ry="20" fill="#D93D04" fillOpacity="0.72" />
              <ellipse cx="600" cy="238" rx="115" ry="12" fill="#FFB224" fillOpacity="0.82" />

              {/* Left & Right Stack of Split Firewood Logs */}
              <g>
                <rect
                  x="468"
                  y="206"
                  width="126"
                  height="28"
                  rx="12"
                  transform="rotate(-9 530 220)"
                  fill="#2B180E"
                  stroke="#5E290F"
                  strokeWidth="1.5"
                />
                <rect
                  x="604"
                  y="204"
                  width="128"
                  height="28"
                  rx="12"
                  transform="rotate(8 668 218)"
                  fill="#26140C"
                  stroke="#5E290F"
                  strokeWidth="1.5"
                />
                <rect
                  x="525"
                  y="194"
                  width="148"
                  height="26"
                  rx="12"
                  transform="rotate(-2 600 207)"
                  fill="#361E11"
                  stroke="#7A3614"
                  strokeWidth="1.5"
                />
              </g>

              {/* Flickering Layered Flames */}
              <g className={reducedMotion ? '' : 'hearth-flame-outer'} style={{ transformOrigin: '600px 232px' }}>
                <path
                  d="M495,232 C486,184 522,140 546,102 C554,132 572,142 586,88 C608,128 624,138 640,94 C662,138 708,176 704,232 Z"
                  fill="#EA4B08"
                  fillOpacity="0.86"
                />
              </g>
              <g className={reducedMotion ? '' : 'hearth-flame-inner'} style={{ transformOrigin: '600px 232px' }}>
                <path
                  d="M526,232 C522,194 550,158 568,128 C578,154 590,158 600,118 C616,154 632,158 644,132 C662,166 678,196 674,232 Z"
                  fill="#FFA726"
                  fillOpacity="0.92"
                />
                <path
                  d="M556,232 C554,205 574,180 588,156 C598,174 606,174 614,154 C628,178 644,204 642,232 Z"
                  fill="#FFF2B2"
                  fillOpacity="0.95"
                />
              </g>

              {/* Rising Soft Ember Sparks */}
              {HEARTH_SPARKS.map((spark, i) => (
                <circle
                  key={`spark-${i}`}
                  cx={spark.cx}
                  cy={spark.cy}
                  r={spark.r}
                  fill="#FFD56B"
                  style={reducedMotion ? undefined : { animationDelay: spark.delay }}
                  className={reducedMotion ? 'opacity-65' : 'animate-sparkle-pulse'}
                />
              ))}
            </g>

            {/* Stone Hearth Slab Floor + Cozy Wrapped Gifts Flanking Fireplace Base */}
            <rect x="210" y="408" width="780" height="44" rx="4" fill="#1F181D" stroke="#0B080C" strokeWidth="2" />
            <line x1="214" y1="410" x2="986" y2="410" stroke="#FFB85C" strokeOpacity="0.32" strokeWidth="1.5" />

            {/* Left hearthstone gift + warm pine tree needles */}
            <g transform="translate(88, 302)">
              <path d="M0,120 Q45,55 95,120 Z" fill="#0B3323" fillOpacity="0.88" />
              <circle cx="48" cy="88" r="6" fill="#9E1418" />
              <circle cx="64" cy="102" r="4.5" fill="#D4AF37" />
              <rect x="64" y="76" width="84" height="58" rx="4" fill="#9A6E36" stroke="#472F10" strokeWidth="1.5" />
              <rect x="99" y="76" width="14" height="58" fill="#8B0000" />
              <rect x="64" y="96" width="84" height="12" fill="#8B0000" />
            </g>

            {/* Right hearthstone stacked luxury gifts */}
            <g transform="translate(970, 318)">
              <rect x="14" y="46" width="94" height="68" rx="4" fill="#B59056" stroke="#4E3817" strokeWidth="1.5" />
              <rect x="54" y="46" width="14" height="68" fill="#8B0000" />
              <rect x="14" y="72" width="94" height="12" fill="#8B0000" />
              <rect x="-12" y="22" width="66" height="44" rx="4" fill="#7D0A0E" stroke="#3D0304" strokeWidth="1.5" />
              <rect x="15" y="22" width="11" height="44" fill="#D4AF37" />
              <rect x="-12" y="38" width="66" height="9" fill="#D4AF37" />
            </g>
          </g>

          {/* Warm Orange/Gold Firelight Wash Across Entire Stone Wall */}
          <rect x="0" y="0" width="1200" height="640" fill={`url(#hearthWash-${uid})`} />
        </svg>
      </div>
    </div>
  );
}

/**
 * Top carved wooden oak mantelpiece with evergreen pine garland, twinkling
 * fairy lights, red berries, and thick twisted braided rope spanning across `#wishes`.
 */
export function FireplaceMantelHeader({
  showRope = true,
}: {
  showRope?: boolean;
}) {
  const uid = useId();
  const reducedMotion = useReducedMotion();

  return (
    <div
      data-fireplace-mantel="true"
      aria-hidden="true"
      className="pointer-events-none relative z-20 mx-auto w-full max-w-7xl select-none"
    >
      {/* Evergreen Pine Garland + Fairy Lights + Carved Oak Wood Mantel Beam */}
      <svg
        viewBox="0 0 1200 132"
        preserveAspectRatio="none"
        className="block h-20 w-full overflow-visible sm:h-24 lg:h-28"
      >
        <defs>
          <linearGradient id={`oak-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D4122" />
            <stop offset="32%" stopColor="#4F2D15" />
            <stop offset="72%" stopColor="#3B200E" />
            <stop offset="100%" stopColor="#231207" />
          </linearGradient>
          <linearGradient id={`oakLip-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#85532E" />
            <stop offset="50%" stopColor="#593319" />
            <stop offset="100%" stopColor="#2A1609" />
          </linearGradient>
          <radialGradient id={`garlandBulb-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFDF2" stopOpacity="1" />
            <stop offset="32%" stopColor="#FFD26A" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Evergreen Fir & Pine Boughs Resting Across the Mantel Top */}
        <g>
          {Array.from({ length: 30 }).map((_, idx) => {
            const x = 18 + idx * 40;
            const lean = idx % 2 === 0 ? -12 : 12;
            const color = idx % 3 === 0 ? '#0E4226' : idx % 3 === 1 ? '#14532D' : '#1B6437';
            return (
              <g key={`bough-${idx}`} transform={`translate(${x}, 46) rotate(${lean})`}>
                <ellipse cx="0" cy="-6" rx="28" ry="15" fill={color} />
                <path
                  d="M-22,2 Q0,-22 22,2 M-18,-8 Q0,-28 18,-8 M-10,6 L0,-18 L10,6"
                  fill="none"
                  stroke="#227942"
                  strokeOpacity="0.55"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Glossy Red Winter Berry Clusters Tucked Into Garland */}
          {GARLAND_BERRIES.map((b, idx) => (
            <g key={`berry-cluster-${idx}`} transform={`translate(${b.x}, ${b.y})`}>
              <circle cx="-5" cy="2" r="4.6" fill="#C4141A" />
              <circle cx="4" cy="-3" r="4.8" fill="#D91B22" />
              <circle cx="6" cy="5" r="4.4" fill="#9E0B10" />
              <circle cx="-6" cy="0.5" r="1.2" fill="#FFFDF7" fillOpacity="0.75" />
              <circle cx="3" cy="-4.5" r="1.2" fill="#FFFDF7" fillOpacity="0.75" />
            </g>
          ))}

          {/* Twinkling Warm Fairy Lights Along the Garland */}
          {GARLAND_FAIRY_BULBS.map((bulb, idx) => (
            <g
              key={`gbulb-${idx}`}
              style={reducedMotion ? undefined : { animationDelay: bulb.delay }}
              className={reducedMotion ? '' : 'animate-sparkle-pulse'}
            >
              <circle cx={bulb.cx} cy={bulb.cy} r="15" fill={`url(#garlandBulb-${uid})`} />
              <circle cx={bulb.cx} cy={bulb.cy} r="3.4" fill="#FFF8DC" />
            </g>
          ))}
        </g>

        {/* Carved Oak Mantel Shelf & Lower Moulding */}
        <g>
          {/* Soft shadow cast downward onto bricks */}
          <rect x="0" y="96" width="1200" height="22" fill="#060408" fillOpacity="0.6" />
          {/* Left & Right corbel brackets */}
          <path d="M20,96 H96 V128 Q62,126 36,112 Z" fill="#2B1609" />
          <path d="M1104,96 H1180 L1164,112 Q1138,126 1104,128 Z" fill="#2B1609" />
          {/* Main Oak Wood Plank */}
          <rect x="0" y="64" width="1200" height="34" rx="4" fill={`url(#oak-${uid})`} />
          {/* Subtle wood grain striation lines */}
          <path
            d="M40,74 H390 M460,79 H820 M870,73 H1160 M110,88 H580 M640,86 H1090"
            stroke="#8B5A2B"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          {/* Top bevel lip catching warm fairy light */}
          <rect x="0" y="56" width="1200" height="10" rx="2.5" fill={`url(#oakLip-${uid})`} />
          <line x1="0" y1="57" x2="1200" y2="57" stroke="#F6D58E" strokeOpacity="0.4" strokeWidth="1.5" />
          <line x1="0" y1="98" x2="1200" y2="98" stroke="#180A03" strokeWidth="2" />
        </g>
      </svg>

      {/* Swagged Braided Hemp Rope Hanging Across the Hearth (aligned with 4 stockings on lg+) */}
      {showRope && (
        <svg
          viewBox="0 0 1200 105"
          preserveAspectRatio="none"
          className="pointer-events-none hidden h-20 w-full overflow-visible lg:block"
        >
          <defs>
            <linearGradient id={`ropeGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8C673B" />
              <stop offset="22%" stopColor="#CFA770" />
              <stop offset="50%" stopColor="#E0BC88" />
              <stop offset="78%" stopColor="#CFA770" />
              <stop offset="100%" stopColor="#8C673B" />
            </linearGradient>
          </defs>

          {/* Cast shadow of sagging rope on stone wall */}
          <path
            d="M 10,8 Q 600,118 1190,8"
            fill="none"
            stroke="#000000"
            strokeOpacity="0.48"
            strokeWidth="16"
            strokeLinecap="round"
            transform="translate(0, 6)"
          />
          {/* Base twisted rope silhouette */}
          <path
            d="M 10,4 Q 600,114 1190,4"
            fill="none"
            stroke={`url(#ropeGrad-${uid})`}
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Diagonal braided hemp strand highlights */}
          <path
            d="M 10,4 Q 600,114 1190,4"
            fill="none"
            stroke="#6C4B24"
            strokeOpacity="0.68"
            strokeWidth="13"
            strokeDasharray="6 10"
            strokeLinecap="round"
          />
          <path
            d="M 14,4 Q 600,114 1186,4"
            fill="none"
            stroke="#F6DEC0"
            strokeOpacity="0.52"
            strokeWidth="4.5"
            strokeDasharray="7 9"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}
