import { useEffect, useId, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  HEARTH_PALETTE,
  type HearthSettings,
  computeBulbVisualState,
  computeLedStripAccentColor,
} from './fireplaceConfig';

interface FireplaceArchitectureProps {
  settings: HearthSettings;
  allOpened: boolean;
}

const MANTEL_SWAG_POINTS = [
  { x0: 256, y0: 242, cx: 374, cy: 292, x1: 492, y1: 242 },
  { x0: 492, y0: 242, cx: 610, cy: 292, x1: 728, y1: 242 },
  { x0: 728, y0: 242, cx: 846, cy: 292, x1: 964, y1: 242 },
] as const;

function getSwagPoint(
  s: (typeof MANTEL_SWAG_POINTS)[number],
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * s.x0 + 2 * mt * t * s.cx + t * t * s.x1,
    y: mt * mt * s.y0 + 2 * mt * t * s.cy + t * t * s.y1,
  };
}

/**
 * Full cozy Christmas fireplace room architecture rendered cleanly behind & around
 * the 4 hanging stockings:
 * - Espresso-plum wall (`#140b10 -> #241318`) with wooden floorboards & red woven Persian rug
 * - Left arched winter window with moon & snowy pine landscape
 * - Right real-time pendulum clock ticking actual local HH:MM:SS
 * - Glowing `"Giáng Sinh An Lành"` / `"Bốn Lá Thư Đã Mở ✦"` neon script sign
 * - Terracotta brick arched hearth with 3-layer `<feTurbulence>` noise flame & embers
 * - Carved oak mantel shelf with garland, berries, 2 candles, snow globe, gift, LED strip & 30-bulb string
 * - Living hearth details: curled sleeping ginger cat (`z z Z`) + steaming cocoa mug
 */
export function FireplaceRoomBackdrop({
  settings,
  allOpened,
}: FireplaceArchitectureProps) {
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const [now, setNow] = useState(() => new Date());
  const [ledTime, setLedTime] = useState(0);

  // Real-time clock ticks once per second
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Live animation clock for 30-bulb 5-mode LED string & rainbow wall neon hue
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    const start = performance.now();
    const step = (ts: number) => {
      setLedTime((ts - start) / 1000);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const hours = now.getHours() % 12;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const hourDeg = hours * 30 + minutes * 0.5;
  const minuteDeg = minutes * 6 + seconds * 0.1;
  const secondDeg = seconds * 6;
  const pendulumDeg = reducedMotion ? 0 : Math.sin(ledTime * 3.14159) * 11;

  const flameScaleY = Math.min(1.42, Math.max(0.45, 0.55 + settings.fireIntensity * 0.48));
  const warmOpacity = Math.min(0.95, 0.32 + settings.warmLight * settings.fireIntensity * 0.34);
  const stripColor = computeLedStripAccentColor(settings.ledMode, ledTime, settings.ledSpeed);
  const ledHueStyle =
    settings.ledMode === 'rainbow'
      ? { color: stripColor, textShadow: `0 0 18px ${stripColor}, 0 0 38px ${stripColor}` }
      : {
          color: HEARTH_PALETTE.flameCore,
          textShadow: '0 0 18px rgba(255, 196, 108, 0.9), 0 0 42px rgba(255, 122, 61, 0.55)',
        };

  return (
    <div
      data-fireplace-backdrop="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Room Espresso-Plum Wall Gradient feathered into site midnight backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #140b10 0%, #241318 48%, #1d0e14 82%, #140b10 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, black 7%, black 94%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, black 7%, black 94%, transparent 100%)',
        }}
      />

      {/* Ambient Firelight Glow Wall & Floor Wash */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: warmOpacity,
          background:
            'radial-gradient(ellipse 52% 48% at 50% 66%, rgba(255, 126, 48, 0.42) 0%, rgba(196, 62, 22, 0.18) 46%, transparent 78%)',
        }}
      />

      {/* Full Room SVG Architecture */}
      <svg
        viewBox="0 0 1200 760"
        preserveAspectRatio="xMidYMid slice"
        className="relative z-10 h-full w-full"
      >
        <defs>
          {/* Terracotta Brick Pattern (#7c3a28 base with subtle warmth variation) */}
          <pattern id={`brick-${uid}`} width="64" height="28" patternUnits="userSpaceOnUse">
            <rect width="64" height="28" fill="#2f140d" />
            <rect x="2" y="2" width="28" height="11" rx="1.2" fill="#7c3a28" />
            <rect x="34" y="2" width="28" height="11" rx="1.2" fill="#6f3323" />
            <rect x="-14" y="16" width="28" height="10" rx="1.2" fill="#672e1f" />
            <rect x="18" y="16" width="28" height="10" rx="1.2" fill="#85402d" />
            <rect x="50" y="16" width="28" height="10" rx="1.2" fill="#743625" />
          </pattern>

          {/* Oak Mantel Shelf & Floor Wood Gradients */}
          <linearGradient id={`oakBeam-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#774725" />
            <stop offset="35%" stopColor="#4f2b14" />
            <stop offset="80%" stopColor="#351b0b" />
            <stop offset="100%" stopColor="#200f05" />
          </linearGradient>

          {/* Newly-Lit Oak Firewood Gradients (Fresh Outer Bark -> Charred Burning Center) */}
          <linearGradient id={`fireLogLeft-${uid}`} x1="0" y1="0.2" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#6f3d20" />
            <stop offset="48%" stopColor="#4d2612" />
            <stop offset="82%" stopColor="#240e06" />
            <stop offset="100%" stopColor="#ff6c22" />
          </linearGradient>
          <linearGradient id={`fireLogRight-${uid}`} x1="0" y1="0.8" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#ff6c22" />
            <stop offset="18%" stopColor="#240e06" />
            <stop offset="52%" stopColor="#4a2411" />
            <stop offset="100%" stopColor="#6b391c" />
          </linearGradient>

          {/* Inner Recessed Firebox Warm Glow */}
          <radialGradient id={`fireboxGlow-${uid}`} cx="50%" cy="82%" r="60%">
            <stop offset="0%" stopColor="#ffeeb5" stopOpacity="0.92" />
            <stop offset="34%" stopColor="#ff9a38" stopOpacity="0.65" />
            <stop offset="72%" stopColor="#992808" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#140502" stopOpacity="0.96" />
          </radialGradient>

          {/* Chimney Masonry Edge & Neon Contrast Shading */}
          <linearGradient id={`chimneyShade-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0d0405" stopOpacity="0.65" />
            <stop offset="16%" stopColor="#160809" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#120608" stopOpacity="0.46" />
            <stop offset="84%" stopColor="#160809" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0d0405" stopOpacity="0.65" />
          </linearGradient>

          {/* Soft Warm Radial Bloom Halo Behind Animated Flames */}
          <filter id={`flameHalo-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" />
          </filter>

          {/* Night Window Sky & Moon Glow */}
          <linearGradient id={`winSky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#07152e" />
            <stop offset="65%" stopColor="#0f2546" />
            <stop offset="100%" stopColor="#1a345a" />
          </linearGradient>
          <radialGradient id={`moonHalo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff9db" stopOpacity="1" />
            <stop offset="45%" stopColor="#ffe599" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
          </radialGradient>

          {/* Red Woven Rug Texture */}
          <linearGradient id={`rug-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5e0e14" />
            <stop offset="50%" stopColor="#8d1b23" />
            <stop offset="100%" stopColor="#5e0e14" />
          </linearGradient>
        </defs>

        {/* ROOM CEILING CROWN MOLDING & STEPPED BRICK CHIMNEY STACK (ỐNG KHÓI) */}
        <g>
          <rect x="0" y="0" width="1200" height="14" fill="#23120c" />
          <line x1="0" y1="14" x2="1200" y2="14" stroke="#0d0504" strokeWidth="3" />

          {/* Wall depth shadows framing the brick chimney stack */}
          <polygon points="396,0 412,0 412,166 372,210 352,210" fill="#090305" fillOpacity="0.65" />
          <polygon points="804,0 788,0 788,166 828,210 848,210" fill="#090305" fillOpacity="0.65" />

          {/* Upper Vertical Terracotta Brick Chimney Shaft (y = 0..168) */}
          <rect x="412" y="12" width="376" height="156" fill={`url(#brick-${uid})`} />
          {/* Tapered Stepped Lower Chimney Collar Resting on Oak Mantel (y = 166..212) */}
          <polygon points="412,166 788,166 828,212 372,212" fill={`url(#brick-${uid})`} />

          {/* Masonry Shadow Wash & Contrast Vignette for Crisp Neon Sign Readability */}
          <rect x="412" y="12" width="376" height="156" fill={`url(#chimneyShade-${uid})`} />
          <polygon points="412,166 788,166 828,212 372,212" fill={`url(#chimneyShade-${uid})`} fillOpacity="0.72" />

          {/* Recessed Chimney Crown Molding & Brick Corbel Ledges */}
          <rect x="402" y="14" width="396" height="12" rx="2" fill="#462413" stroke="#180a05" strokeWidth="1.5" />
          <line x1="406" y1="26" x2="794" y2="26" stroke="#b56442" strokeOpacity="0.32" strokeWidth="1.2" />
          <rect x="386" y="158" width="428" height="11" rx="2" fill="#4f2915" stroke="#1a0b06" strokeWidth="1.5" />
          <line x1="388" y1="159" x2="812" y2="159" stroke="#d4895c" strokeOpacity="0.42" strokeWidth="1.2" />
        </g>

        {/* Wooden Floorboards & Baseboard Trim */}
        <rect x="0" y="625" width="1200" height="135" fill="#1e0f09" />
        <line x1="0" y1="625" x2="1200" y2="625" stroke="#3c1f13" strokeWidth="4" />
        <g stroke="#120804" strokeOpacity="0.55" strokeWidth="1.5">
          <line x1="0" y1="654" x2="1200" y2="654" />
          <line x1="0" y1="686" x2="1200" y2="686" />
          <line x1="0" y1="722" x2="1200" y2="722" />
        </g>

        {/* Draped Red Woven Carpet in Front of Fireplace */}
        <g>
          <polygon points="215,656 985,656 1055,752 145,752" fill={`url(#rug-${uid})`} />
          <polygon
            points="232,664 968,664 1028,742 172,742"
            fill="none"
            stroke="#d4af37"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <polygon
            points="246,672 954,672 1004,734 196,734"
            fill="none"
            stroke="#f6e8cf"
            strokeOpacity="0.28"
            strokeDasharray="6 6"
            strokeWidth="1.2"
          />
        </g>

        {/* LEFT ARCHED WINDOW: Night Moon & Snowy Pines */}
        <g className="hidden md:block">
          <defs>
            <clipPath id={`archWin-${uid}`}>
              <path d="M 38,546 L 38,200 A 79,79 0 0,1 196,200 L 196,546 Z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#archWin-${uid})`}>
            <rect x="38" y="118" width="158" height="430" fill={`url(#winSky-${uid})`} />
            <circle cx="96" cy="182" r="34" fill={`url(#moonHalo-${uid})`} />
            <circle cx="96" cy="182" r="15" fill="#fff7d6" />
            {/* Snowy night pines */}
            <path d="M32,548 L66,435 L96,498 L138,408 L174,480 L204,424 L204,548 Z" fill="#081a2d" />
            <path d="M38,546 Q118,522 196,538 L196,548 L38,548 Z" fill="#dce8f8" fillOpacity="0.82" />
          </g>
          {/* Window Timber Arch & Mullions */}
          <path
            d="M 38,546 L 38,200 A 79,79 0 0,1 196,200 L 196,546 Z"
            fill="none"
            stroke="#361c0f"
            strokeWidth="9"
          />
          <line x1="117" y1="122" x2="117" y2="546" stroke="#2c160b" strokeWidth="4" />
          <line x1="38" y1="242" x2="196" y2="242" stroke="#2c160b" strokeWidth="3.5" />
          <line x1="38" y1="342" x2="196" y2="342" stroke="#2c160b" strokeWidth="3.5" />
          <line x1="38" y1="442" x2="196" y2="442" stroke="#2c160b" strokeWidth="3.5" />
          <rect x="26" y="544" width="182" height="14" rx="3" fill="#462514" />
        </g>

        {/* RIGHT REAL-TIME PENDULUM CLOCK */}
        <g transform="translate(1090, 198)">
          {/* Lower pendulum case & swinging brass bob */}
          <rect x="-15" y="34" width="30" height="74" rx="4" fill="#2a150b" stroke="#5c3318" strokeWidth="2" />
          <rect x="-10" y="42" width="20" height="58" rx="2" fill="#120905" />
          <g transform={reducedMotion ? undefined : `rotate(${pendulumDeg.toFixed(2)} 0 38)`}>
            <line x1="0" y1="38" x2="0" y2="88" stroke="#d4af37" strokeWidth="2" />
            <circle cx="0" cy="91" r="7.5" fill="#ffd47e" stroke="#8b5a19" strokeWidth="1.5" />
          </g>

          {/* Outer oak clock bezel & cream dial */}
          <circle cx="0" cy="0" r="44" fill="#4a2713" stroke="#d4af37" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="36" fill="#f6e8cf" />
          {/* Hour markers */}
          {Array.from({ length: 12 }).map((_, i) => {
            const rad = (i * 30 * Math.PI) / 180;
            return (
              <line
                key={`tick-${i}`}
                x1={Math.sin(rad) * 28}
                y1={-Math.cos(rad) * 28}
                x2={Math.sin(rad) * 33}
                y2={-Math.cos(rad) * 33}
                stroke="#3a1f10"
                strokeWidth={i % 3 === 0 ? '2' : '1.1'}
              />
            );
          })}
          {/* Live Hour / Minute / Second Hands */}
          <line
            x1="0"
            y1="3"
            x2="0"
            y2="-19"
            stroke="#241208"
            strokeWidth="2.8"
            strokeLinecap="round"
            transform={`rotate(${hourDeg.toFixed(2)})`}
          />
          <line
            x1="0"
            y1="4"
            x2="0"
            y2="-27"
            stroke="#3d2010"
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${minuteDeg.toFixed(2)})`}
          />
          <line
            x1="0"
            y1="6"
            x2="0"
            y2="-30"
            stroke="#c81d25"
            strokeWidth="1.1"
            strokeLinecap="round"
            transform={`rotate(${secondDeg.toFixed(2)})`}
          />
          <circle cx="0" cy="0" r="3" fill="#8b5a19" />
        </g>

        {/* TERRACOTTA BRICK FIREPLACE & ARCHED FIREBOX */}
        <g>
          {/* Main chimney column bricks */}
          <rect x="242" y="256" width="716" height="398" fill={`url(#brick-${uid})`} />
          <rect x="242" y="256" width="22" height="398" fill="#0d0504" fillOpacity="0.4" />
          <rect x="936" y="256" width="22" height="398" fill="#0d0504" fillOpacity="0.4" />

          {/* Arched Firebox Opening */}
          <path
            d="M 412,650 L 412,456 A 188,164 0 0,1 788,456 L 788,650 Z"
            fill="#140502"
          />
          <path
            d="M 412,650 L 412,456 A 188,164 0 0,1 788,456 L 788,650 Z"
            fill={`url(#fireboxGlow-${uid})`}
          />
          {/* Voussoir brick arch trim framing the opening */}
          <path
            d="M 404,650 L 404,456 A 196,172 0 0,1 796,456 L 796,650"
            fill="none"
            stroke="#9a4832"
            strokeWidth="14"
            strokeDasharray="24 5"
          />
          <path
            d="M 412,650 L 412,456 A 188,164 0 0,1 788,456 L 788,650"
            fill="none"
            stroke="#1f0b06"
            strokeWidth="4"
          />
          {/* Warm Amber Firelight Bounce Highlight Along Inner Arch */}
          <path
            d="M 415,646 L 415,456 A 185,161 0 0,1 785,456 L 785,646"
            fill="none"
            stroke="#ffb454"
            strokeOpacity={Math.min(0.46, 0.1 + warmOpacity * 0.38)}
            strokeWidth="2.2"
          />

          {/* Rear Burning Oak Logs + Pulsing Glowing Ember Coal Bed */}
          <g transform="translate(0, 6)">
            <ellipse cx="600" cy="634" rx="138" ry="16" fill="#3a0b02" />
            <ellipse cx="600" cy="632" rx="110" ry="11" fill="#e64506" fillOpacity="0.82" />
            <ellipse
              cx="600"
              cy="632"
              rx="78"
              ry="7"
              fill="#ffb454"
              className={reducedMotion ? '' : 'hearth-flame-inner'}
            />

            {/* Stacked Teepee Firewood Frame ("Nhúm lửa" — Steep Diagonal Rear Logs Leaning Inward to Apex) */}
            {/* Back center vertical support spine log inside the teepee */}
            <g transform="translate(601, 582) rotate(82)">
              <rect
                x="-56"
                y="-9"
                width="112"
                height="18"
                rx="7"
                fill={`url(#fireLogLeft-${uid})`}
                stroke="#220d06"
                strokeWidth="1.2"
              />
            </g>

            {/* Steep rear-left oak log leaning up-right into apex (/ side of teepee) */}
            <g transform="translate(550, 584) rotate(-38)">
              <rect
                x="-68"
                y="-11"
                width="136"
                height="22"
                rx="8"
                fill={`url(#fireLogLeft-${uid})`}
                stroke="#240e06"
                strokeWidth="1.4"
              />
              <line x1="-42" y1="-3" x2="18" y2="-3" stroke="#8a502d" strokeOpacity="0.6" strokeWidth="1.4" />
              <line x1="-32" y1="5" x2="36" y2="5" stroke="#220c05" strokeWidth="1.5" />
              <path d="M 32,-1 L 56,-5 L 50,6" fill="none" stroke="#ff9a38" strokeWidth="1.8" strokeLinecap="round" />
              {/* Fresh cut wood-grain end sitting cleanly on left hearth grate */}
              <ellipse cx="-63" cy="0" rx="5.5" ry="9.5" fill="#c79b68" stroke="#572c14" strokeWidth="1.3" />
              <ellipse cx="-63" cy="0" rx="2.3" ry="4.5" fill="#9a6838" />
            </g>

            {/* Steep rear-right oak log leaning up-left into apex (\ side of teepee) */}
            <g transform="translate(650, 584) rotate(38)">
              <rect
                x="-68"
                y="-11"
                width="136"
                height="22"
                rx="8"
                fill={`url(#fireLogRight-${uid})`}
                stroke="#240e06"
                strokeWidth="1.4"
              />
              <line x1="-18" y1="-3" x2="44" y2="-3" stroke="#884f2b" strokeOpacity="0.6" strokeWidth="1.4" />
              <line x1="-36" y1="5" x2="34" y2="5" stroke="#220c05" strokeWidth="1.5" />
              <path d="M -56,-3 L -34,4 L -44,8" fill="none" stroke="#ff9a38" strokeWidth="1.8" strokeLinecap="round" />
              {/* Fresh cut wood-grain end sitting cleanly on right hearth grate */}
              <ellipse cx="63" cy="0" rx="5.5" ry="9.5" fill="#c49763" stroke="#522912" strokeWidth="1.3" />
              <ellipse cx="63" cy="0" rx="2.3" ry="4.5" fill="#966434" />
            </g>

            {/* Crisp crisscrossed kindling sticks inside hollow core catching first fire */}
            <rect x="546" y="612" width="76" height="7" rx="3.5" transform="rotate(-18 584 615)" fill="#4c2511" stroke="#ff7a2e" strokeOpacity="0.55" strokeWidth="1" />
            <rect x="580" y="612" width="76" height="7" rx="3.5" transform="rotate(19 618 615)" fill="#43200e" stroke="#ff7a2e" strokeOpacity="0.55" strokeWidth="1" />

            {/* Pulsing embers speckled across logs */}
            {[545, 578, 608, 640, 562, 622].map((ex, i) => (
              <circle
                key={`coal-${i}`}
                cx={ex}
                cy={608 + (i % 3) * 5}
                r={2.5 + (i % 2)}
                fill="#ffd47e"
                className={reducedMotion ? '' : 'animate-sparkle-pulse'}
                style={reducedMotion ? undefined : { animationDelay: `${i * 0.35}s` }}
              />
            ))}
          </g>

          {/* Multi-Layer Organic Animated Fire (Soft Bloom + Staggered Tongues Anchored Behind Grate) */}
          <g
            style={{
              transform: `scale(1, ${flameScaleY.toFixed(2)})`,
              transformOrigin: '600px 632px',
            }}
          >
            {/* Ambient radial blaze glow behind the flame tongues */}
            <ellipse
              cx="600"
              cy="562"
              rx="108"
              ry="78"
              fill="#ff6a22"
              fillOpacity="0.34"
              filter={`url(#flameHalo-${uid})`}
            />

            {/* Outer fiery orange flame tongues (3 staggered silhouettes anchored into logs at y=636) */}
            <path
              d="M 492,636 C 482,586 502,538 528,494 C 542,528 552,534 558,636 Z"
              fill="#ff5c1a"
              fillOpacity="0.88"
              className={reducedMotion ? '' : 'hearth-flame-outer'}
              style={reducedMotion ? undefined : { animationDuration: '1.95s', animationDelay: '-0.6s' }}
            />
            <path
              d="M 642,636 C 648,542 658,522 670,486 C 696,534 714,582 706,636 Z"
              fill="#ff631e"
              fillOpacity="0.88"
              className={reducedMotion ? '' : 'hearth-flame-outer'}
              style={reducedMotion ? undefined : { animationDuration: '2.25s', animationDelay: '-1.3s' }}
            />
            <path
              d="M 526,636 C 520,574 548,526 570,488 C 580,516 588,510 598,448 C 618,498 634,514 648,476 C 674,522 686,580 676,636 Z"
              fill={HEARTH_PALETTE.flameOuter}
              fillOpacity="0.94"
              className={reducedMotion ? '' : 'hearth-flame-outer'}
            />

            {/* Middle luminous amber tongues */}
            <path
              d="M 518,636 C 516,588 538,554 556,522 C 568,550 578,556 584,636 Z"
              fill={HEARTH_PALETTE.flameMid}
              fillOpacity="0.92"
              className={reducedMotion ? '' : 'hearth-flame-mid'}
              style={reducedMotion ? undefined : { animationDelay: '-0.75s' }}
            />
            <path
              d="M 548,636 C 546,582 572,538 596,492 C 618,534 636,544 652,516 C 668,554 674,592 664,636 Z"
              fill={HEARTH_PALETTE.flameMid}
              fillOpacity="0.96"
              className={reducedMotion ? '' : 'hearth-flame-mid'}
            />

            {/* Inner white-gold superheated core */}
            <path
              d="M 558,636 C 556,598 574,562 594,526 C 606,554 614,556 624,532 C 638,566 646,598 640,636 Z"
              fill={HEARTH_PALETTE.flameCore}
              className={reducedMotion ? '' : 'hearth-flame-inner'}
            />
            <path
              d="M 568,634 C 569,614 582,592 600,578 C 618,592 631,614 632,634 Z"
              fill="#fff7d6"
              fillOpacity="0.88"
              className={reducedMotion ? '' : 'hearth-flame-inner'}
              style={reducedMotion ? undefined : { animationDuration: '1.05s' }}
            />

            {/* Rising detached flickering flame wisps */}
            {!reducedMotion && (
              <>
                <path
                  d="M 564,518 C 560,504 567,492 571,482 C 575,494 574,506 564,518 Z"
                  fill="#ff9e42"
                  className="hearth-flame-lick"
                />
                <path
                  d="M 602,494 C 597,476 605,460 610,446 C 616,464 612,482 602,494 Z"
                  fill={HEARTH_PALETTE.flameCore}
                  className="hearth-flame-lick"
                  style={{ animationDelay: '0.65s' }}
                />
                <path
                  d="M 634,514 C 630,498 637,486 642,476 C 646,490 644,504 634,514 Z"
                  fill="#ff8a36"
                  className="hearth-flame-lick"
                  style={{ animationDelay: '1.25s' }}
                />
              </>
            )}
          </g>

          {/* Front Teepee Split Logs Chụm Đầu Lại + Foreground Flame Licks Wrapping Wood + Iron Grate */}
          <g>
            {/* Front-left split log leaning inward up-right toward the blazing center heart */}
            <g transform="translate(534, 608) rotate(-25)">
              <rect
                x="-58"
                y="-10"
                width="116"
                height="20"
                rx="8"
                fill={`url(#fireLogLeft-${uid})`}
                stroke="#220e07"
                strokeWidth="1.4"
              />
              <path
                d="M 10,9 Q 36,6 54,-1"
                fill="none"
                stroke="#ff9e3d"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.9"
              />
              <line x1="-34" y1="-2" x2="12" y2="-2" stroke="#854b27" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M 28,-4 L 48,1 L 38,6" fill="none" stroke="#ffb454" strokeWidth="1.5" strokeLinecap="round" />
              <ellipse cx="-53" cy="0" rx="5" ry="8.8" fill="#cda16e" stroke="#4f2713" strokeWidth="1.3" />
              <ellipse cx="-53" cy="0" rx="2.1" ry="4.2" fill="#9c6a3a" />
            </g>

            {/* Front-right split log leaning inward up-left toward the blazing center heart */}
            <g transform="translate(666, 608) rotate(25)">
              <rect
                x="-58"
                y="-10"
                width="116"
                height="20"
                rx="8"
                fill={`url(#fireLogRight-${uid})`}
                stroke="#220e07"
                strokeWidth="1.4"
              />
              <path
                d="M -54,-1 Q -36,6 -10,9"
                fill="none"
                stroke="#ff9e3d"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.9"
              />
              <line x1="-12" y1="-2" x2="34" y2="-2" stroke="#854b27" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M -46,1 L -26,-4 L -36,6" fill="none" stroke="#ffb454" strokeWidth="1.5" strokeLinecap="round" />
              <ellipse cx="53" cy="0" rx="5" ry="8.8" fill="#c69966" stroke="#4f2713" strokeWidth="1.3" />
              <ellipse cx="53" cy="0" rx="2.1" ry="4.2" fill="#966434" />
            </g>

            {/* Foreground flame tongues erupting right out of the central teepee junction */}
            <g
              style={{
                transform: `scale(1, ${Math.max(0.5, flameScaleY * 0.94).toFixed(2)})`,
                transformOrigin: '600px 616px',
              }}
            >
              <path
                d="M 564,618 C 562,594 574,568 588,546 C 597,572 601,588 602,618 Z"
                fill={HEARTH_PALETTE.flameOuter}
                fillOpacity="0.88"
                className={reducedMotion ? '' : 'hearth-flame-mid'}
              />
              <path
                d="M 594,618 C 596,590 607,564 619,544 C 627,570 634,592 628,618 Z"
                fill={HEARTH_PALETTE.flameMid}
                fillOpacity="0.9"
                className={reducedMotion ? '' : 'hearth-flame-inner'}
              />
              <path
                d="M 583,618 C 584,600 592,584 600,572 C 608,584 616,600 617,618 Z"
                fill={HEARTH_PALETTE.flameCore}
                fillOpacity="0.92"
                className={reducedMotion ? '' : 'hearth-flame-inner'}
                style={reducedMotion ? undefined : { animationDuration: '1.15s' }}
              />
            </g>

            <g fill="#190e0c" stroke="#4a261a" strokeWidth="1.2">
              <rect x="470" y="622" width="260" height="7" rx="3" />
              {[494, 536, 578, 622, 664, 706].map((gx) => (
                <path
                  key={`grate-${gx}`}
                  d={`M ${gx - 3},640 L ${gx - 2},614 L ${gx + 2},614 L ${gx + 3},640 Z`}
                />
              ))}
              <path d="M 462,648 L 468,608 L 474,648 Z" />
              <circle cx="468" cy="605" r="6" fill="#23120e" stroke="#d4af37" strokeOpacity="0.45" />
              <path d="M 726,648 L 732,608 L 738,648 Z" />
              <circle cx="732" cy="605" r="6" fill="#23120e" stroke="#d4af37" strokeOpacity="0.45" />
            </g>
          </g>

          {/* Left Hearthside Firewood Holder + Split Birch Logs */}
          <g>
            <path
              d="M 264,650 L 264,616 Q 294,642 324,616 L 324,650"
              fill="none"
              stroke="#2a1610"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {[
              { cx: 280, cy: 638, r: 9 },
              { cx: 300, cy: 638, r: 9 },
              { cx: 290, cy: 624, r: 8.5 },
              { cx: 309, cy: 626, r: 8 },
            ].map((log, idx) => (
              <g key={`side-log-${idx}`}>
                <circle cx={log.cx} cy={log.cy} r={log.r} fill="#4d2614" />
                <circle cx={log.cx} cy={log.cy} r={log.r - 2.2} fill="#c89e6b" />
                <circle cx={log.cx} cy={log.cy} r={log.r * 0.4} fill="#8a5a30" />
              </g>
            ))}
          </g>

          {/* Right Hearthside Wrapped Gift Boxes */}
          <g>
            {/* Tall emerald box */}
            <rect x="876" y="614" width="34" height="36" rx="2" fill="#0c4c34" stroke="#06291b" />
            <rect x="890" y="614" width="6" height="36" fill="#f6e8cf" />
            <rect x="876" y="629" width="34" height="5" fill="#f6e8cf" />
            <ellipse cx="890" cy="611" rx="5" ry="3" fill="#f6e8cf" />
            <ellipse cx="896" cy="611" rx="5" ry="3" fill="#f6e8cf" />
            {/* Smaller crimson box tucked beside it */}
            <rect x="904" y="624" width="32" height="26" rx="2" fill="#821118" stroke="#47070b" />
            <rect x="917" y="624" width="5" height="26" fill="#d4af37" />
            <ellipse cx="917" cy="621" rx="4.5" ry="2.6" fill="#ffd47e" />
            <ellipse cx="922" cy="621" rx="4.5" ry="2.6" fill="#ffd47e" />
          </g>

          {/* Hearth Stone Bench Slab */}
          <rect x="218" y="650" width="764" height="28" rx="4" fill="#2d1914" stroke="#150a08" strokeWidth="2" />
          <line x1="224" y1="652" x2="976" y2="652" stroke="#ffb454" strokeOpacity="0.34" strokeWidth="1.5" />
        </g>

        {/* MANTEL SHELF (GÁC LÒ): Evergreen Garland + 2 Candles + Snow Globe + Mini Gift */}
        <g>
          {/* Decorative top pine garland & red berries */}
          {Array.from({ length: 24 }).map((_, idx) => {
            const x = 250 + idx * 30;
            const rot = idx % 2 === 0 ? -10 : 10;
            return (
              <g key={`mantel-pine-${idx}`} transform={`translate(${x}, 206) rotate(${rot})`}>
                <ellipse cx="0" cy="0" rx="22" ry="12" fill={idx % 2 === 0 ? '#124a2c' : HEARTH_PALETTE.pine} />
                <path d="M-14,0 L0,-10 L14,0" fill="none" stroke="#3db87e" strokeOpacity="0.4" strokeWidth="1.5" />
              </g>
            );
          })}
          {[285, 395, 510, 625, 740, 860].map((bx, i) => (
            <g key={`mberry-${i}`} transform={`translate(${bx}, 205)`}>
              <circle cx="-4" cy="2" r="4" fill={HEARTH_PALETTE.berry} />
              <circle cx="4" cy="-2" r="4.2" fill={HEARTH_PALETTE.berry} />
              <circle cx="5" cy="4" r="3.8" fill="#a81020" />
            </g>
          ))}

          {/* 2 Burning Pillar Candles on Left Side of Mantel */}
          <g transform="translate(292, 134)">
            {/* Back shorter candle */}
            <rect x="0" y="24" width="22" height="54" rx="3" fill={HEARTH_PALETTE.cream} />
            <ellipse cx="11" cy="24" rx="11" ry="3" fill="#fffdf7" />
            <circle cx="11" cy="14" r="14" fill="#ffb454" fillOpacity="0.32" />
            <path
              d="M11,4 Q16,14 11,21 Q6,14 11,4 Z"
              fill={HEARTH_PALETTE.flameCore}
              className={reducedMotion ? '' : 'animate-candle-flame'}
            />
            {/* Front taller candle */}
            <rect x="30" y="6" width="26" height="72" rx="3.5" fill="#fff8eb" />
            <ellipse cx="43" cy="6" rx="13" ry="3.5" fill="#fffdf7" />
            <circle cx="43" cy="-4" r="18" fill="#ffb454" fillOpacity="0.36" />
            <path
              d="M43,-16 Q49,-5 43,3 Q37,-5 43,-16 Z"
              fill={HEARTH_PALETTE.flameCore}
              className={reducedMotion ? '' : 'animate-candle-flame'}
              style={reducedMotion ? undefined : { animationDelay: '0.45s' }}
            />
          </g>

          {/* Small Wrapped Gift & Glowing Snow Globe on Right Side of Mantel (Clear of Brick Chimney) */}
          <g transform="translate(836, 150)">
            {/* Mini crimson gift box */}
            <rect x="0" y="26" width="44" height="36" rx="3" fill="#a8141c" stroke="#540408" strokeWidth="1.2" />
            <rect x="18" y="26" width="8" height="36" fill="#d4af37" />
            <rect x="0" y="40" width="44" height="7" fill="#d4af37" />
            <path d="M22,26 C15,18 11,20 15,26 C19,20 25,18 29,26" fill="none" stroke="#ffd47e" strokeWidth="2.5" />

            {/* Crystal Snow Globe */}
            <g transform="translate(84, 24)">
              <rect x="-24" y="22" width="48" height="16" rx="4" fill="#4f2b14" stroke="#d4af37" strokeWidth="1.2" />
              <circle cx="0" cy="-2" r="29" fill="rgba(180, 224, 255, 0.22)" stroke="#fffdf7" strokeOpacity="0.45" strokeWidth="1.5" />
              <path d="M-10,14 L0,-14 L10,14 Z" fill={HEARTH_PALETTE.pine} />
              <circle cx="0" cy="-15" r="2.2" fill="#ffd47e" />
              <circle cx="-11" cy="-12" r="6" fill="#ffffff" fillOpacity="0.32" />
            </g>
          </g>

          {/* Carved Oak Mantel Beam + Supporting Under-Shelf Corbels */}
          <path d="M 242,256 L 274,256 Q 252,276 242,294 Z" fill="#3a1e0e" stroke="#1b0c05" />
          <path d="M 958,256 L 926,256 Q 948,276 958,294 Z" fill="#3a1e0e" stroke="#1b0c05" />
          <rect x="214" y="210" width="772" height="12" rx="3" fill="#774725" />
          <rect x="220" y="222" width="760" height="34" rx="4" fill={`url(#oakBeam-${uid})`} />
          <line x1="214" y1="211" x2="986" y2="211" stroke="#ffd47e" strokeOpacity="0.38" strokeWidth="1.5" />

          {/* Glowing LED Strip Tucked Under Mantel Lip */}
          <line
            x1="230"
            y1="258"
            x2="970"
            y2="258"
            stroke={stripColor}
            strokeOpacity={Math.min(1, 0.55 * settings.ledBrightness)}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1="230"
            y1="258"
            x2="970"
            y2="258"
            stroke="#fffdf7"
            strokeOpacity={Math.min(0.9, 0.45 * settings.ledBrightness)}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* 3-Swag 30-Bulb Festive Fairy Light String */}
          {MANTEL_SWAG_POINTS.map((swag, sIdx) => (
            <g key={`swag-${sIdx}`}>
              <path
                d={`M ${swag.x0},${swag.y0} Q ${swag.cx},${swag.cy} ${swag.x1},${swag.y1}`}
                fill="none"
                stroke="#2c170b"
                strokeWidth="2.2"
              />
              {Array.from({ length: 10 }).map((_, bIdx) => {
                const pos = getSwagPoint(swag, (bIdx + 0.5) / 10);
                const visual = computeBulbVisualState(
                  sIdx * 10 + bIdx,
                  30,
                  ledTime,
                  settings.ledMode,
                  settings.ledSpeed,
                  settings.ledBrightness
                );
                return (
                  <g key={`led-bulb-${sIdx}-${bIdx}`} data-led-bulb="true">
                    <circle
                      cx={pos.x}
                      cy={pos.y + 4}
                      r={visual.glowRadius}
                      fill={visual.color}
                      fillOpacity={visual.opacity * 0.45}
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y + 4}
                      r="3.8"
                      fill={visual.color}
                      fillOpacity={Math.max(0.25, visual.opacity)}
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </g>

        {/* LIVING DETAILS ON RED CARPET: Sleeping Tabby Cat (w/ z's) + Steaming Red Cocoa Cup */}
        <g transform="translate(275, 672)">
          {/* Shadow under cat */}
          <ellipse cx="62" cy="48" rx="64" ry="14" fill="#180405" fillOpacity="0.6" />
          {/* Breathing curled ginger tabby cat */}
          <g className={reducedMotion ? '' : 'animate-cat-breathe'}>
            {/* Tail wrapped gracefully around */}
            <path
              d="M 10,42 C -14,34 -10,12 16,18"
              fill="none"
              stroke="#b85d22"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <ellipse cx="56" cy="34" rx="50" ry="24" fill="#c86b2a" />
            {/* Tabby stripes */}
            <path
              d="M34,14 Q40,26 32,38 M52,11 Q58,24 50,38 M70,14 Q74,26 68,38"
              fill="none"
              stroke="#853c11"
              strokeOpacity="0.65"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Sleeping head & folded ears */}
            <circle cx="96" cy="33" r="18" fill="#d47632" />
            <polygon points="84,18 90,6 98,16" fill="#c86b2a" />
            <polygon points="98,16 108,8 110,21" fill="#c86b2a" />
            <path d="M90,34 Q94,37 98,34 M101,34 Q105,37 109,34" fill="none" stroke="#421d08" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="100" cy="39" r="2" fill="#ff9e9e" />
          </g>

          {/* Floating Sleep "z z Z" Letters */}
          {!reducedMotion && (
            <g fill="#f6e8cf" fontFamily="serif" fontStyle="italic" fontWeight="700">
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

          {/* Steaming Red Cocoa Cup Right Beside the Cat */}
          <g transform="translate(168, 12)">
            <ellipse cx="18" cy="40" rx="22" ry="6" fill="#180405" fillOpacity="0.6" />
            {/* Mug handle */}
            <path
              d="M 33,14 C 45,14 45,32 33,32"
              fill="none"
              stroke="#9e1418"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Mug body */}
            <rect x="2" y="8" width="32" height="32" rx="6" fill="#b91c22" stroke="#63080c" strokeWidth="1.2" />
            {/* Cocoa rim & mini marshmallows */}
            <ellipse cx="18" cy="8" rx="16" ry="5" fill="#4f2210" stroke="#f6e8cf" strokeWidth="1.2" />
            <circle cx="13" cy="8" r="2.6" fill="#fffdf7" />
            <circle cx="20" cy="9" r="2.3" fill="#fffdf7" />
            <circle cx="24" cy="7" r="2.2" fill="#f6e8cf" />
            {/* Curling Steam Wisps */}
            {!reducedMotion && (
              <g fill="none" stroke="#fffdf7" strokeWidth="1.8" strokeLinecap="round">
                <path d="M 13,2 Q 9,-8 14,-16" className="animate-steam-curl" />
                <path
                  d="M 22,2 Q 26,-10 21,-18"
                  className="animate-steam-curl"
                  style={{ animationDelay: '1.2s' }}
                />
              </g>
            )}
          </g>
        </g>
      </svg>

      {/* Handwritten Neon LED Sign Above the Fireplace Mantel */}
      <div className="pointer-events-none absolute inset-x-0 top-[4%] z-20 flex flex-col items-center px-4 text-center sm:top-[6%]">
        <p
          data-neon-sign="true"
          className={`font-script text-4xl font-bold tracking-wide transition-colors duration-300 sm:text-5xl lg:text-6xl ${
            reducedMotion ? '' : 'neon-sign-ignite'
          }`}
          style={ledHueStyle}
        >
          {allOpened ? 'Bốn Lá Thư Đã Mở ✦' : 'Giáng Sinh An Lành'}
        </p>
        <p className="mt-1 font-display text-[10px] font-semibold uppercase tracking-[0.38em] text-[#f6e8cf]/80 sm:text-xs">
          MERRY CHRISTMAS · 2026
        </p>
      </div>
    </div>
  );
}
