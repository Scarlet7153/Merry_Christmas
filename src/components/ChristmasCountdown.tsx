import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Snowflake, Sparkles, Star } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { getChristmasCountdown } from '../utils/countdown';
import type { CountdownState } from '../types/christmas';

type JewelAccent = 'crimson' | 'gold' | 'emerald' | 'starlight';

interface TimeUnitProps {
  label: string;
  value: number;
  accent: JewelAccent;
  progressRatio?: number;
  delayIndex: number;
  reducedMotion: boolean;
}

const ACCENT_STYLES: Record<
  JewelAccent,
  {
    halo: string;
    cardBg: string;
    border: string;
    claspBg: string;
    dot: string;
  }
> = {
  crimson: {
    halo: 'bg-[radial-gradient(circle,rgba(195,28,36,0.34),rgba(212,175,55,0.16)_46%,transparent_72%)]',
    cardBg:
      'bg-[radial-gradient(circle_at_50%_18%,rgba(165,18,26,0.38),transparent_62%),linear-gradient(160deg,#162846_0%,#081427_65%,#1D0812_100%)]',
    border: 'border-[#E6B84D]/55',
    claspBg: 'from-[#B91C1C] to-[#7F0D12]',
    dot: 'bg-[#F87171]',
  },
  gold: {
    halo: 'bg-[radial-gradient(circle,rgba(246,226,157,0.34),rgba(212,175,55,0.18)_46%,transparent_72%)]',
    cardBg:
      'bg-[radial-gradient(circle_at_50%_18%,rgba(212,175,55,0.28),transparent_62%),linear-gradient(160deg,#192E4F_0%,#081427_68%,#1B1609_100%)]',
    border: 'border-[#F6E29D]/60',
    claspBg: 'from-[#E6B84D] to-[#9A7214]',
    dot: 'bg-[#F6E29D]',
  },
  emerald: {
    halo: 'bg-[radial-gradient(circle,rgba(16,120,86,0.32),rgba(212,175,55,0.16)_46%,transparent_72%)]',
    cardBg:
      'bg-[radial-gradient(circle_at_50%_18%,rgba(6,95,70,0.36),transparent_62%),linear-gradient(160deg,#132A46_0%,#071426_66%,#05231B_100%)]',
    border: 'border-[#D4AF37]/55',
    claspBg: 'from-[#0D7A5A] to-[#064E3B]',
    dot: 'bg-[#6EE7B7]',
  },
  starlight: {
    halo: 'bg-[radial-gradient(circle,rgba(255,228,140,0.42),rgba(212,175,55,0.22)_46%,transparent_72%)]',
    cardBg:
      'bg-[radial-gradient(circle_at_50%_22%,rgba(246,226,157,0.34),transparent_65%),linear-gradient(160deg,#1B3256_0%,#09182E_64%,#1E140B_100%)]',
    border: 'border-[#FFE89C]/75',
    claspBg: 'from-[#F6E29D] to-[#B5891C]',
    dot: 'bg-[#FFEFA8]',
  },
};

const SPARKLE_POSITIONS = [
  { top: '12%', left: '7%', size: 'h-3 w-3', delay: '0s' },
  { top: '20%', right: '9%', size: 'h-3.5 w-3.5', delay: '0.8s' },
  { top: '68%', left: '4%', size: 'h-2.5 w-2.5', delay: '1.4s' },
  { top: '76%', right: '6%', size: 'h-3 w-3', delay: '2.1s' },
  { top: '8%', left: '26%', size: 'h-2 w-2', delay: '1.1s' },
  { top: '14%', right: '25%', size: 'h-2.5 w-2.5', delay: '2.5s' },
] as const;

const FAIRY_BULB_SPECS = [
  {
    core: 'bg-[#FFF5F5]',
    halo: 'bg-[radial-gradient(circle,rgba(255,107,107,0.85),rgba(225,29,72,0.35)_45%,transparent_72%)]',
  },
  {
    core: 'bg-[#FFFBEB]',
    halo: 'bg-[radial-gradient(circle,rgba(255,224,130,0.9),rgba(212,175,55,0.35)_45%,transparent_72%)]',
  },
  {
    core: 'bg-[#ECFDF5]',
    halo: 'bg-[radial-gradient(circle,rgba(110,231,183,0.85),rgba(16,185,129,0.32)_45%,transparent_72%)]',
  },
  {
    core: 'bg-[#FFFFFF]',
    halo: 'bg-[radial-gradient(circle,rgba(255,253,247,0.92),rgba(246,226,157,0.35)_45%,transparent_72%)]',
  },
] as const;

function padTwo(num: number): string {
  return String(num).padStart(2, '0');
}

function TimeUnitCard({
  label,
  value,
  accent,
  progressRatio,
  delayIndex,
  reducedMotion,
}: TimeUnitProps) {
  const formatted = padTwo(value);
  const style = ACCENT_STYLES[accent];
  const circleRadius = 42;
  const circumference = 2 * Math.PI * circleRadius;
  const dashOffset =
    typeof progressRatio === 'number' ? circumference * (1 - progressRatio) : circumference;

  return (
    <div className="group relative flex flex-col items-center pt-3">
      {/* Golden Ornament Cap & Top Jewel Ring */}
      <div
        aria-hidden="true"
        className="relative z-20 -mb-2.5 flex flex-col items-center"
      >
        <span className="h-2.5 w-2.5 rounded-full border border-[#F6E29D] bg-[#071426] shadow-[0_0_10px_rgba(246,226,157,0.8)]" />
        <span
          className={`-mt-0.5 h-2.5 w-6 rounded-t-md border border-b-0 border-[#F6E29D]/80 bg-gradient-to-b ${style.claspBg}`}
        />
      </div>

      {/* Multi-toned Golden & Festive Glow Halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-3 rounded-3xl ${style.halo} opacity-85 transition-opacity duration-500 group-hover:opacity-100`}
      />

      <div
        className={`relative flex w-full flex-col items-center overflow-hidden rounded-2xl border ${style.border} ${style.cardBg} px-3 pb-5 pt-7 shadow-[0_18px_42px_rgba(2,8,18,0.82),inset_0_1px_0_rgba(255,253,247,0.22)] transition-transform duration-300 group-hover:-translate-y-1.5 sm:px-5 sm:pb-6 sm:pt-8`}
      >
        {/* Delicate Snow Drift Lip Across Card Crown */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 18"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-4 w-full"
        >
          <path
            d="M0,0 L180,0 L180,7 Q150,15 118,8 T58,10 Q28,16 0,8 Z"
            fill="#FFFDF7"
            fillOpacity="0.24"
          />
        </svg>

        {/* Animated Diagonal Champagne Specular Sheen */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            style={{ animationDelay: `${delayIndex * 1.1}s` }}
            className="animate-sheen-sweep card-sheen pointer-events-none absolute inset-y-0 left-0 w-16 opacity-0"
          />
        )}

        {/* Inner Metallic Gold Double Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#F6E29D]/20"
        />

        {/* Delicate Corner Micro-Star Glints */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-3 top-4 h-1.5 w-1.5 rounded-full ${style.dot} opacity-80`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 top-4 h-1.5 w-1.5 rounded-full ${style.dot} opacity-80`}
        />

        {/* Numerals + Live Seconds Progress Halo */}
        <div className="relative flex h-16 w-full items-center justify-center overflow-hidden sm:h-24">
          {typeof progressRatio === 'number' && (
            <svg
              aria-hidden="true"
              viewBox="0 0 96 96"
              className="pointer-events-none absolute h-20 w-20 -rotate-90 sm:h-24 sm:w-24"
            >
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                fill="none"
                stroke="#F6E29D"
                strokeOpacity="0.14"
                strokeWidth="2"
              />
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                fill="none"
                stroke="#FFE38E"
                strokeOpacity="0.72"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
          )}

          {reducedMotion ? (
            <span className="relative z-10 bg-gradient-to-b from-[#FFFDF7] via-[#FFF1C4] to-[#E3B43E] bg-clip-text font-editorial text-4xl font-bold tabular-nums tracking-wider text-transparent sm:text-5xl">
              {formatted}
            </span>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={formatted}
                initial={{ y: 20, opacity: 0, scale: 0.94 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -20, opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 bg-gradient-to-b from-[#FFFDF7] via-[#FFF2C8] to-[#E5B842] bg-clip-text font-editorial text-4xl font-bold tabular-nums tracking-wider text-transparent drop-shadow-[0_4px_18px_rgba(246,226,157,0.45)] sm:text-5xl"
              >
                {formatted}
              </motion.span>
            </AnimatePresence>
          )}
        </div>

        {/* Ornament Divider & Unit Label */}
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="h-px w-5 bg-gradient-to-r from-transparent to-[#D4AF37]/80" />
          <span className="h-1 w-1 rotate-45 bg-[#F6E29D]" />
          <span className="h-px w-5 bg-gradient-to-l from-transparent to-[#D4AF37]/80" />
        </div>
        <span className="mt-2 font-display text-[11px] font-semibold uppercase tracking-[0.26em] text-[#FFE8A3] sm:text-xs">
          {label}
        </span>
      </div>
    </div>
  );
}

/**
 * Real-time Luxury Illuminated Christmas Horology Countdown section
 * counting down to Christmas midnight with glowing jewel-toned ornament cards.
 */
export function ChristmasCountdown() {
  const [countdown, setCountdown] = useState<CountdownState>(() => getChristmasCountdown());
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const update = () => setCountdown(getChristmasCountdown(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const secondsRatio = countdown.seconds === 0 ? 1 : countdown.seconds / 60;

  return (
    <section
      id="countdown"
      data-fullpage-section="countdown"
      aria-label="Christmas Countdown"
      className="relative z-30 mx-auto flex min-h-[100dvh] max-w-6xl snap-start snap-always flex-col justify-center px-5 pb-20 pt-6 sm:px-8 sm:py-10"
    >
      {/* Dazzling Ambient Starlight, Crimson & Gold Radial Backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[min(96vw,960px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.16)_0%,rgba(139,0,0,0.10)_35%,rgba(6,78,59,0.08)_54%,transparent_70%)]"
      />

      {/* Celestial Horology Orbit Ring Motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 opacity-25"
      >
        <svg
          viewBox="0 0 420 420"
          className={`h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] ${
            reducedMotion ? '' : 'animate-slow-spin'
          }`}
        >
          <circle
            cx="210"
            cy="210"
            r="196"
            fill="none"
            stroke="#F6E29D"
            strokeWidth="0.9"
            strokeDasharray="4 10"
          />
          <circle
            cx="210"
            cy="210"
            r="158"
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.65"
            strokeWidth="0.7"
            strokeDasharray="2 14"
          />
        </svg>
      </div>

      {/* Floating Twinkling Four-Point Golden Star Glints */}
      {SPARKLE_POSITIONS.map((sp, idx) => (
        <Sparkles
          key={idx}
          aria-hidden="true"
          style={{
            top: sp.top,
            left: 'left' in sp ? sp.left : undefined,
            right: 'right' in sp ? sp.right : undefined,
            animationDelay: sp.delay,
          }}
          className={`pointer-events-none absolute ${sp.size} text-[#FFE599]/80 ${
            reducedMotion ? '' : 'animate-sparkle-pulse'
          }`}
          strokeWidth={1.6}
        />
      ))}

      {/* Section Header with Illuminated Gold-Foil Display Title */}
      <div className="relative mx-auto max-w-2xl text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D4AF37]/50 bg-[linear-gradient(90deg,rgba(139,0,0,0.55),rgba(13,34,64,0.85),rgba(6,78,59,0.55))] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#FFE8A3] shadow-[0_6px_20px_rgba(212,175,55,0.2)]">
          <Star className="h-3.5 w-3.5 fill-[#F6E29D] text-[#F6E29D]" strokeWidth={1.5} />
          <span>Midnight Noel · {countdown.targetYear}</span>
          <Star className="h-3.5 w-3.5 fill-[#F6E29D] text-[#F6E29D]" strokeWidth={1.5} />
        </div>

        <h2 className="text-gold-foil mt-4 font-display text-3xl font-bold tracking-[0.14em] drop-shadow-[0_6px_24px_rgba(212,175,55,0.3)] sm:text-5xl">
          CHRISTMAS COUNTDOWN
        </h2>
        <p className="mt-3 font-editorial text-base italic text-[#F6E29D]/90 sm:text-lg">
          Đếm ngược từng nhịp chạm đến khoảnh khắc đêm Giáng Sinh diệu kỳ
        </p>
      </div>

      {countdown.isChristmasDay ? (
        <div className="relative mx-auto mt-10 max-w-2xl overflow-hidden rounded-3xl border-2 border-[#D4AF37]/75 bg-[radial-gradient(circle_at_50%_0%,rgba(246,226,157,0.28),transparent_60%),linear-gradient(155deg,#8B0000_0%,#122849_55%,#064E3B_100%)] px-6 py-11 text-center shadow-[0_24px_60px_rgba(2,8,18,0.88),0_0_45px_rgba(212,175,55,0.24)]">
          <Snowflake
            aria-hidden="true"
            className="pointer-events-none mx-auto mb-3 h-8 w-8 text-[#FFE8A3]"
            strokeWidth={1.5}
          />
          <p className="font-display text-2xl font-bold tracking-[0.14em] text-gold-foil sm:text-3xl">
            IT&apos;S CHRISTMAS DAY — THE MAGIC IS HERE!
          </p>
          <p className="mt-3 text-sm text-[#FFFDF7]/90 sm:text-base">
            Chúc mừng Giáng Sinh! Hãy tận hưởng từng giây phút ấm áp bên những người thân yêu.
          </p>
        </div>
      ) : (
        /* Grand Illuminated Holiday Timepiece Pavilion */
        <div className="relative mx-auto mt-7 w-full max-w-4xl rounded-[30px] border border-[#D4AF37]/55 bg-[linear-gradient(170deg,rgba(15,35,66,0.92)_0%,rgba(6,16,32,0.96)_100%)] p-5 shadow-[0_26px_70px_rgba(2,8,18,0.86),0_0_48px_rgba(212,175,55,0.16)] sm:mt-8 sm:p-7">
          {/* Outer Pavilion Hairline Gold Trim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[22px] border border-[#F6E29D]/20"
          />

          {/* Top Garland Fairy Wire Connecting Ornament Clocks */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative mb-3 hidden items-center justify-around px-10 sm:flex"
          >
            <span className="pointer-events-none absolute inset-x-10 top-1/2 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-transparent" />
            {FAIRY_BULB_SPECS.concat(FAIRY_BULB_SPECS).map((bulb, i) => (
              <span
                key={i}
                style={{ animationDelay: `${i * 0.28}s` }}
                className={`relative flex h-6 w-6 items-center justify-center ${
                  reducedMotion ? '' : 'animate-sparkle-pulse'
                }`}
              >
                <span className={`absolute inset-0 rounded-full ${bulb.halo}`} />
                <span className={`relative h-2 w-2 rounded-full ${bulb.core}`} />
              </span>
            ))}
          </div>

          <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
            <TimeUnitCard
              label="Days"
              value={countdown.days}
              accent="crimson"
              delayIndex={0}
              reducedMotion={reducedMotion}
            />
            <TimeUnitCard
              label="Hours"
              value={countdown.hours}
              accent="gold"
              delayIndex={1}
              reducedMotion={reducedMotion}
            />
            <TimeUnitCard
              label="Minutes"
              value={countdown.minutes}
              accent="emerald"
              delayIndex={2}
              reducedMotion={reducedMotion}
            />
            <TimeUnitCard
              label="Seconds"
              value={countdown.seconds}
              accent="starlight"
              progressRatio={secondsRatio}
              delayIndex={3}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Festive Glowing Footer Garland Strip */}
          <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-[#D4AF37]/25 pt-4 text-[11px] font-medium tracking-[0.18em] text-[#FFE8A3]/90 uppercase">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.9)]" />
              <span className="h-2 w-2 rounded-full bg-[#F6E29D] shadow-[0_0_8px_rgba(246,226,157,0.95)]" />
              <span className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            </span>
            <span>Giờ Khắc Kỳ Diệu Đang Tới Gần</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span className="h-2 w-2 rounded-full bg-[#F6E29D] shadow-[0_0_8px_rgba(246,226,157,0.95)]" />
              <span className="h-2 w-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.9)]" />
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
