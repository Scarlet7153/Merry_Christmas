import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { WishCardData, WishCardTheme } from '../types/christmas';

interface WishCard3DProps {
  card: WishCardData;
  isOpen: boolean;
  onToggle: (id: string) => void;
  offsetClass?: string;
}

const THEME_STYLES: Record<
  WishCardTheme,
  {
    surface: string;
    doorLeft: string;
    doorRight: string;
    border: string;
    sealBg: string;
    accentText: string;
  }
> = {
  'red-velvet': {
    surface:
      'bg-[radial-gradient(circle_at_30%_20%,#a61515_0%,#8B0000_58%,#4c0303_100%)]',
    doorLeft: 'bg-[linear-gradient(135deg,#991111_0%,#770202_100%)]',
    doorRight: 'bg-[linear-gradient(225deg,#991111_0%,#700202_100%)]',
    border: 'border-[#D4AF37]/60',
    sealBg: 'bg-[radial-gradient(circle,#F6E29D_0%,#D4AF37_65%,#8F6B14_100%)]',
    accentText: 'text-[#F6E29D]',
  },
  emerald: {
    surface:
      'bg-[radial-gradient(circle_at_70%_20%,#0b6b52_0%,#064E3B_60%,#032b20_100%)]',
    doorLeft: 'bg-[linear-gradient(135deg,#08624b_0%,#043b2c_100%)]',
    doorRight: 'bg-[linear-gradient(225deg,#08624b_0%,#04382a_100%)]',
    border: 'border-[#D4AF37]/55',
    sealBg: 'bg-[radial-gradient(circle,#F6E29D_0%,#D4AF37_65%,#8F6B14_100%)]',
    accentText: 'text-[#F6E29D]',
  },
  'champagne-gold': {
    surface:
      'bg-[radial-gradient(circle_at_35%_25%,#e7c96b_0%,#C99F2E_58%,#7c5c0e_100%)]',
    doorLeft: 'bg-[linear-gradient(135deg,#dfbe5c_0%,#b28820_100%)]',
    doorRight: 'bg-[linear-gradient(225deg,#dfbe5c_0%,#ab821d_100%)]',
    border: 'border-[#FFFDF7]/60',
    sealBg: 'bg-[radial-gradient(circle,#A81818_0%,#8B0000_75%,#530202_100%)]',
    accentText: 'text-[#FFFDF7]',
  },
  'snow-pine': {
    surface:
      'bg-[radial-gradient(circle_at_60%_20%,#163257_0%,#0A1E38_60%,#051020_100%)]',
    doorLeft: 'bg-[linear-gradient(135deg,#122b4d_0%,#08172c_100%)]',
    doorRight: 'bg-[linear-gradient(225deg,#122b4d_0%,#08162a_100%)]',
    border: 'border-[#F6E29D]/50',
    sealBg: 'bg-[radial-gradient(circle,#F6E29D_0%,#D4AF37_65%,#8F6B14_100%)]',
    accentText: 'text-[#F6E29D]',
  },
};

function CardCrest({ theme }: { theme: WishCardTheme }) {
  if (theme === 'red-velvet') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16 text-[#F6E29D]" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="34" stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.9" />
        <circle cx="40" cy="40" r="29" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 3" strokeWidth="0.9" />
        <path
          d="M40 11V69M11 40H69M19.5 19.5L60.5 60.5M60.5 19.5L19.5 60.5"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M34 18L40 24L46 18M34 62L40 56L46 62M18 34L24 40L18 46M62 34L56 40L62 46"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <polygon points="40,31 49,40 40,49 31,40" stroke="currentColor" strokeWidth="1" fill="currentColor" fillOpacity="0.16" />
        <circle cx="40" cy="40" r="3.2" fill="currentColor" />
      </svg>
    );
  }
  if (theme === 'emerald') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16 text-[#F6E29D]" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="34" stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.9" />
        <circle cx="40" cy="40" r="29" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 2" strokeWidth="0.9" />
        <path
          d="M40 16V62M40 22L31 30M40 22L49 30M40 31L27 42M40 31L53 42M40 41L24 53M40 41L56 53"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path d="M29 58C35 55 45 55 51 58" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="40" cy="13" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  if (theme === 'champagne-gold') {
    return (
      <svg viewBox="0 0 80 80" className="h-16 w-16 text-[#FFFDF7]" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="34" stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.9" />
        <circle cx="40" cy="40" r="28" stroke="currentColor" strokeOpacity="0.3" strokeWidth="0.8" />
        <path
          d="M40 13L43.6 33.4L64 37L43.6 40.6L40 61L36.4 40.6L16 37L36.4 33.4L40 13Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path d="M27 24L35 32M53 24L45 32M27 50L35 42M53 50L45 42" stroke="currentColor" strokeOpacity="0.65" strokeWidth="0.95" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16 text-[#F6E29D]" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="34" stroke="currentColor" strokeOpacity="0.42" strokeWidth="0.9" />
      <path d="M18 55C27 49 35 44 40 21C45 44 53 49 62 55" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      <path d="M24 55L40 31L56 55" stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.9" />
      <path d="M40 13V18M24 22L27.5 25.5M56 22L52.5 25.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="23" cy="39" r="1.7" fill="#FFFDF7" fillOpacity="0.75" />
      <circle cx="57" cy="36" r="1.9" fill="#FFFDF7" fillOpacity="0.82" />
    </svg>
  );
}

/**
 * Interactive 3D Christmas card with pointer-driven 3D tilt, specular light sheen,
 * hover snowflake motes, and double-door folio opening animation on click.
 */
export function WishCard3D({ card, isOpen, onToggle, offsetClass = '' }: WishCard3DProps) {
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const theme = THEME_STYLES[card.theme];

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawSheenX = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 22 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 22 });
  const sheenPercent = useSpring(rawSheenX, { stiffness: 160, damping: 24 });
  const sheenBackground = useMotionTemplate`radial-gradient(circle at ${sheenPercent}% 30%, rgba(255,245,205,0.28), transparent 58%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || isOpen) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(1, rect.width);
    const py = (event.clientY - rect.top) / Math.max(1, rect.height);
    rawRotateX.set((0.5 - py) * 14);
    rawRotateY.set((px - 0.5) * 16);
    rawSheenX.set(px * 100);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawSheenX.set(50);
  };

  const handleToggle = () => {
    if (!isOpen) {
      christmasAudio.playChime('card');
    }
    onToggle(card.id);
  };

  const legacyCopy = (text: string): boolean => {
    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(helper);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopy = async () => {
    const textToCopy = `${card.wishHeading}\n${card.wishVi}\n"${card.wishEn}"`;
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        success = true;
      } else {
        success = legacyCopy(textToCopy);
      }
    } catch {
      success = legacyCopy(textToCopy);
    }

    if (success) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className={`relative ${offsetClass}`} style={{ perspective: '1200px' }}>
      {/* Hover Micro Snowflakes */}
      {hovered && !reducedMotion && !isOpen && (
        <div aria-hidden="true" className="pointer-events-none absolute -inset-3 z-20 overflow-visible">
          {[
            { left: '12%', top: '14%', delay: 0 },
            { left: '84%', top: '18%', delay: 0.15 },
            { left: '22%', top: '78%', delay: 0.28 },
            { left: '78%', top: '72%', delay: 0.1 },
          ].map((flake, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 0, y: 4, scale: 0.6 }}
              animate={{ opacity: [0, 0.9, 0], y: -22, scale: [0.6, 1.1, 0.7] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: flake.delay }}
              style={{ left: flake.left, top: flake.top }}
              className="absolute h-2 w-2 rounded-full bg-[#FFFDF7] shadow-[0_0_8px_rgba(255,253,247,0.9)]"
            />
          ))}
        </div>
      )}

      <motion.div
        style={
          reducedMotion || isOpen
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`relative min-h-[340px] w-full overflow-hidden rounded-3xl border ${theme.border} ${theme.surface} shadow-glass transition-shadow duration-300 ${
          hovered ? 'shadow-gold' : ''
        }`}
      >
        {/* Dynamic Specular Sheen */}
        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ background: sheenBackground }}
            className="pointer-events-none absolute inset-0 z-10"
            animate={{ opacity: hovered && !isOpen ? 1 : 0 }}
            transition={{ duration: 0.25 }}
          />
        )}

        {/* Inner Luxury Parchment Message (revealed when folio doors open) */}
        <div
          className={`relative z-0 flex min-h-[340px] flex-col justify-between bg-[radial-gradient(circle_at_50%_20%,#FFFDF7_0%,#F6EFE0_100%)] p-6 text-[#2B1810] transition-opacity duration-500 sm:p-8 ${
            isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
          aria-hidden={!isOpen}
        >
          {/* Ornamental Corner Flourishes */}
          <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4AF37]/45" />

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8B0000]">
                  {card.label}
                </span>
                <h3 className="mt-1 font-editorial text-xl font-bold text-[#1E140E] sm:text-2xl">
                  {card.wishHeading}
                </h3>
              </div>
              <button
                type="button"
                tabIndex={isOpen ? 0 : -1}
                onClick={handleToggle}
                aria-label={`Đóng ${card.label}`}
                className="rounded-full border border-[#8B0000]/25 bg-[#8B0000]/10 p-1.5 text-[#8B0000] transition-colors hover:bg-[#8B0000] hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="my-3 h-px w-16 bg-gradient-to-r from-[#D4AF37] to-transparent" />

            <p className="text-sm leading-relaxed text-[#3B251B] sm:text-[15px]">
              {card.wishVi}
            </p>
            <p className="mt-3 font-editorial text-sm italic text-[#7A4E15]">
              &ldquo;{card.wishEn}&rdquo;
            </p>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/30 pt-3.5">
            <span className="font-script text-xl text-[#8B0000]">{card.signature}</span>
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#8B0000]/30 bg-[#8B0000] px-3.5 py-1.5 text-xs font-medium text-[#FFFDF7] transition-all hover:bg-[#A81818] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Sao chép lời chúc</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 3D Hinged Folio Cover Doors (swing open smoothly from center seal) */}
        <div
          aria-hidden={isOpen}
          className={`absolute inset-0 z-20 flex ${
            isOpen ? 'pointer-events-none' : 'cursor-pointer'
          }`}
          style={{ perspective: '1100px' }}
          onClick={!isOpen ? handleToggle : undefined}
        >
          {/* Left Folio Wing */}
          <motion.div
            initial={false}
            animate={{
              rotateY: isOpen ? -105 : 0,
              opacity: isOpen ? 0 : 1,
            }}
            transition={
              reducedMotion
                ? { duration: 0.01 }
                : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: 'left center', backfaceVisibility: 'hidden' }}
            className={`h-full w-1/2 border-r border-[#D4AF37]/30 ${theme.doorLeft}`}
          />

          {/* Right Folio Wing */}
          <motion.div
            initial={false}
            animate={{
              rotateY: isOpen ? 105 : 0,
              opacity: isOpen ? 0 : 1,
            }}
            transition={
              reducedMotion
                ? { duration: 0.01 }
                : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: 'right center', backfaceVisibility: 'hidden' }}
            className={`h-full w-1/2 border-l border-[#D4AF37]/30 ${theme.doorRight}`}
          />

          {/* Center Front Cover Face & Wax Seal Trigger */}
          <motion.div
            initial={false}
            animate={{ opacity: isOpen ? 0 : 1, scale: isOpen ? 0.94 : 1 }}
            transition={reducedMotion ? { duration: 0.01 } : { duration: 0.35 }}
            className="absolute inset-0 flex flex-col items-center justify-between p-6 text-center sm:p-8"
          >
            {/* Gold Filigree Inner Frame */}
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4AF37]/40" />

            <div className="relative z-10 flex w-full items-center justify-between text-[10px] font-semibold uppercase tracking-[0.25em] text-[#FFFDF7]/75">
              <span>Noel Edition</span>
              <Sparkles className="h-3.5 w-3.5 text-[#F6E29D]" strokeWidth={1.5} />
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <CardCrest theme={card.theme} />
              <h3 className={`mt-4 font-display text-xl font-semibold tracking-[0.12em] sm:text-2xl ${theme.accentText}`}>
                {card.coverTitle}
              </h3>
              <p className="mt-1.5 font-editorial text-sm italic text-[#FFFDF7]/90">
                {card.coverSubtitle}
              </p>
            </div>

            <button
              type="button"
              tabIndex={isOpen ? -1 : 0}
              onClick={(e) => {
                e.stopPropagation();
                handleToggle();
              }}
              aria-label={`Mở thiệp ${card.label}`}
              className="relative z-10 inline-flex items-center gap-2 rounded-full border border-[#FFFDF7]/35 bg-[#071426]/82 px-5 py-2 text-xs font-semibold tracking-wider text-[#FFFDF7] transition-all duration-300 hover:scale-105 hover:border-[#F6E29D] hover:bg-[#071426]/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${theme.sealBg}`} />
              <span>Mở thiệp Giáng Sinh</span>
            </button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
