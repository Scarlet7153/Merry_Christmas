import type { WishCardTheme } from '../types/christmas';

const CORNER_TRANSFORMS = [
  'left-2.5 top-2.5',
  'right-2.5 top-2.5 -scale-x-100',
  'left-2.5 bottom-2.5 -scale-y-100',
  'right-2.5 bottom-2.5 -scale-x-100 -scale-y-100',
] as const;

/**
 * Four symmetric Art-Nouveau corner filigree flourishes framing the card edges.
 */
export function CardCornerFiligree({ toneClass = 'text-[#D4AF37]/65' }: { toneClass?: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {CORNER_TRANSFORMS.map((posClass, idx) => (
        <svg
          key={idx}
          viewBox="0 0 44 44"
          fill="none"
          className={`absolute h-7 w-7 sm:h-8 sm:w-8 ${posClass} ${toneClass}`}
        >
          <path
            d="M3 22C3 11.5 11.5 3 22 3M3 14C7.5 14 14 7.5 14 3"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M7 7C10.5 7 13.5 10 13.5 13.5C10 13.5 7 10.5 7 7Z"
            fill="currentColor"
            fillOpacity="0.35"
          />
          <circle cx="22" cy="3" r="1.4" fill="currentColor" />
          <circle cx="3" cy="22" r="1.4" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

/**
 * Sculpted 3D-inspired crimson or champagne wax seal stamped with a winter star crest.
 */
export function WaxSealEmblem({ theme }: { theme: WishCardTheme }) {
  const isGoldCard = theme === 'champagne-gold';

  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.48),inset_0_2px_4px_rgba(255,255,255,0.34)] transition-transform duration-300 group-hover:scale-110"
      style={{
        background: isGoldCard
          ? 'radial-gradient(circle at 32% 28%, #C82828 0%, #8B0000 62%, #470202 100%)'
          : 'radial-gradient(circle at 32% 28%, #FFF0B3 0%, #D4AF37 58%, #7F5C0D 100%)',
      }}
    >
      {/* Inner stamped ring */}
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
          isGoldCard ? 'border-[#F6E29D]/55' : 'border-[#4A3106]/45'
        } shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)]`}
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 ${isGoldCard ? 'text-[#FFE7A3]' : 'text-[#3A2203]'}`}
          fill="currentColor"
        >
          <path d="M12 2L14.2 9.2L21.5 11.5L14.2 13.8L12 21L9.8 13.8L2.5 11.5L9.8 9.2L12 2Z" />
        </svg>
      </span>
    </span>
  );
}

/**
 * Vintage Christmas airmail postage stamp & North Pole postmark for the parchment interior.
 */
export function NoelPostageStamp({ theme }: { theme: WishCardTheme }) {
  const accent = theme === 'emerald' ? '#064E3B' : '#8B0000';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden select-none items-center gap-1.5 opacity-80 sm:flex"
    >
      {/* Circular Faint Postmark Waves */}
      <svg viewBox="0 0 64 36" className="h-8 w-14 text-[#8B6A2B]/55" fill="none">
        <circle cx="20" cy="18" r="14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
        <text
          x="20"
          y="17"
          textAnchor="middle"
          fontSize="5"
          fontWeight="700"
          fill="currentColor"
          letterSpacing="0.8"
        >
          NOEL
        </text>
        <text x="20" y="23" textAnchor="middle" fontSize="4.2" fill="currentColor">
          25·12
        </text>
        <path
          d="M36 12Q44 9 52 12T62 12M36 18Q44 15 52 18T62 18M36 24Q44 21 52 24T62 24"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </svg>

      {/* Perforated Stamp Frame */}
      <div
        className="flex flex-col items-center justify-center rounded-sm border border-dashed px-2 py-1 text-center shadow-sm"
        style={{
          borderColor: `${accent}88`,
          backgroundColor: 'rgba(255, 252, 240, 0.72)',
          color: accent,
        }}
      >
        <span className="text-[7px] font-bold uppercase tracking-[0.18em]">Ateliers Noel</span>
        <span className="my-0.5 text-[10px] leading-none">✦</span>
        <span className="text-[7px] font-semibold tracking-widest">2026</span>
      </div>
    </div>
  );
}

/**
 * Miniature hand-illustrated emblem tailored to each card edition, adding
 * layered editorial charm inside the opened parchment page.
 */
export function OpenedCardPopUpMotif({ theme }: { theme: WishCardTheme }) {
  if (theme === 'red-velvet') {
    return (
      <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#8B0000]" fill="none" aria-hidden="true">
        <path
          d="M24 30C18 28 11 22 10 15C16 14 21 17 24 22C27 17 32 14 38 15C37 22 30 28 24 30Z"
          fill="#065F46"
          fillOpacity="0.88"
          stroke="#D4AF37"
          strokeWidth="1"
        />
        <circle cx="24" cy="27" r="3.4" fill="#B91C1C" stroke="#FFFDF7" strokeWidth="0.7" />
        <circle cx="19.5" cy="23.5" r="2.8" fill="#DC2626" stroke="#FFFDF7" strokeWidth="0.7" />
        <circle cx="28.5" cy="23.5" r="2.8" fill="#DC2626" stroke="#FFFDF7" strokeWidth="0.7" />
      </svg>
    );
  }
  if (theme === 'emerald') {
    return (
      <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#064E3B]" fill="none" aria-hidden="true">
        <path
          d="M24 8L29 19H26L32 29H27L34 38H14L21 29H16L22 19H19L24 8Z"
          fill="#065F46"
          fillOpacity="0.86"
          stroke="#D4AF37"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="8" r="2.4" fill="#D4AF37" />
        <circle cx="21" cy="24" r="1.6" fill="#F6E29D" />
        <circle cx="27" cy="32" r="1.6" fill="#DC2626" />
      </svg>
    );
  }
  if (theme === 'champagne-gold') {
    return (
      <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#9A6B12]" fill="none" aria-hidden="true">
        <path
          d="M24 6L27.5 20.5L42 24L27.5 27.5L24 42L20.5 27.5L6 24L20.5 20.5L24 6Z"
          fill="#D4AF37"
          fillOpacity="0.32"
          stroke="#9A6B12"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="3" fill="#B88920" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#1E3A5F]" fill="none" aria-hidden="true">
      <path
        d="M24 8V40M10.1 16L37.9 32M37.9 16L10.1 32"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M20 12L24 16L28 12M20 36L24 32L28 36M14 14L15.5 19.5L10.5 21M34 34L32.5 28.5L37.5 27"
        stroke="#B88920"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="2.8" fill="#D4AF37" />
    </svg>
  );
}

/**
 * Folded satin bookmark ribbon tail peeking cleanly at the bottom crease of opened cards.
 */
export function OpenedCardBookmark({ theme }: { theme: WishCardTheme }) {
  const color = theme === 'emerald' ? '#064E3B' : theme === 'snow-pine' ? '#102849' : '#8B0000';
  return (
    <svg
      viewBox="0 0 24 34"
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-1 left-1/2 z-20 h-7 w-5 -translate-x-1/2 drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
    >
      <path d="M2 0H22V31L12 24L2 31V0Z" fill={color} />
      <path d="M5 0V28M19 0V28" stroke="#F6E29D" strokeOpacity="0.65" strokeWidth="1" />
    </svg>
  );
}
