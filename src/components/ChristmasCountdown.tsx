import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { getChristmasCountdown } from '../utils/countdown';
import type { CountdownState } from '../types/christmas';

interface TimeUnitProps {
  label: string;
  value: number;
  reducedMotion: boolean;
}

function padTwo(num: number): string {
  return String(num).padStart(2, '0');
}

function TimeUnitCard({ label, value, reducedMotion }: TimeUnitProps) {
  const formatted = padTwo(value);

  return (
    <div className="group relative flex flex-col items-center">
      {/* Warm golden halo behind glass card (pure radial gradient without CSS blur filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-[radial-gradient(circle,rgba(212,175,55,0.22),transparent_68%)] opacity-85 transition-opacity duration-500 group-hover:opacity-100"
      />

      <div className="relative flex w-full flex-col items-center overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-[linear-gradient(155deg,rgba(14,34,64,0.88),rgba(6,16,32,0.94))] px-3 pb-5 pt-7 shadow-glass transition-transform duration-300 group-hover:-translate-y-1 sm:px-5 sm:pb-6 sm:pt-8">
        {/* Delicate snow cap accent along upper edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 18"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-3.5 w-full"
        >
          <path
            d="M0,0 L180,0 L180,7 Q150,15 118,8 T58,10 Q28,16 0,8 Z"
            fill="#FFFDF7"
            fillOpacity="0.2"
          />
        </svg>

        {/* Inner hairline rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#F6E29D]/15"
        />

        <div className="relative flex h-14 w-full items-center justify-center overflow-hidden sm:h-20">
          {reducedMotion ? (
            <span className="font-editorial text-4xl font-semibold tabular-nums tracking-wider text-[#FFFDF7] sm:text-5xl">
              {formatted}
            </span>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={formatted}
                initial={{ y: 22, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -22, opacity: 0 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className="font-editorial text-4xl font-semibold tabular-nums tracking-wider text-[#FFFDF7] drop-shadow-[0_4px_16px_rgba(212,175,55,0.28)] sm:text-5xl"
              >
                {formatted}
              </motion.span>
            </AnimatePresence>
          )}
        </div>

        <div className="mt-2 h-px w-10 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />
        <span className="mt-2 font-display text-[11px] font-semibold uppercase tracking-[0.26em] text-[#F6E29D]/90 sm:text-xs">
          {label}
        </span>
      </div>
    </div>
  );
}

/**
 * Real-time Luxury Glass Countdown section counting down to Christmas midnight.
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

  return (
    <section
      id="countdown"
      aria-label="Christmas Countdown"
      className="relative z-30 mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Midnight Noel · {countdown.targetYear}</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[0.12em] text-[#FFFDF7] sm:text-4xl">
          CHRISTMAS COUNTDOWN
        </h2>
        <p className="mt-3 font-editorial text-base italic text-[#F6E29D]/85 sm:text-lg">
          Đếm ngược từng nhịp chạm đến khoảnh khắc đêm Giáng Sinh diệu kỳ
        </p>
      </div>

      {countdown.isChristmasDay ? (
        <div className="mx-auto mt-10 max-w-2xl rounded-3xl border border-[#D4AF37]/50 bg-[linear-gradient(155deg,rgba(14,34,64,0.9),rgba(6,16,32,0.95))] px-6 py-10 text-center shadow-glass">
          <p className="font-display text-2xl font-bold tracking-[0.14em] text-gold-foil sm:text-3xl">
            IT&apos;S CHRISTMAS DAY — THE MAGIC IS HERE!
          </p>
          <p className="mt-3 text-sm text-[#FFFDF7]/85 sm:text-base">
            Chúc mừng Giáng Sinh! Hãy tận hưởng từng giây phút ấm áp bên những người thân yêu.
          </p>
        </div>
      ) : (
        <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
          <TimeUnitCard label="Days" value={countdown.days} reducedMotion={reducedMotion} />
          <TimeUnitCard label="Hours" value={countdown.hours} reducedMotion={reducedMotion} />
          <TimeUnitCard label="Minutes" value={countdown.minutes} reducedMotion={reducedMotion} />
          <TimeUnitCard label="Seconds" value={countdown.seconds} reducedMotion={reducedMotion} />
        </div>
      )}
    </section>
  );
}
