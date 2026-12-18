import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, MailOpen, RotateCcw, Snowflake, Sparkles, X } from 'lucide-react';
import { useMotionControl } from '../hooks/useReducedMotion';

export interface ChristmasLetterPopupProps {
  isOpen: boolean;
  badgeText: string;
  title: string;
  wishVi: string;
  wishEn: string;
  footerMeta?: string;
  nextActionLabel?: string;
  resetActionLabel?: string;
  onNextAction?: () => void;
  onResetAction?: () => void;
  onClose: () => void;
  closeAriaLabel?: string;
  ariaLabel?: string;
}

/**
 * Festive crimson Christmas envelope & tucked greeting letter popup modal
 * displaying bilingual holiday wishes when any 3D gift box is opened.
 */
export function ChristmasLetterPopup({
  isOpen,
  badgeText,
  title,
  wishVi,
  wishEn,
  footerMeta = 'Winter Solstice Atelier · Noel Edition',
  nextActionLabel,
  resetActionLabel,
  onNextAction,
  onResetAction,
  onClose,
  closeAriaLabel = 'Đóng bức thư Giáng Sinh',
  ariaLabel = 'Bức thư lời chúc Giáng Sinh',
}: ChristmasLetterPopupProps) {
  const { reducedMotion } = useMotionControl();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="christmas-letter-backdrop"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/80 p-4 sm:p-6"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            onClick={(e) => e.stopPropagation()}
            initial={reducedMotion ? false : { opacity: 0, y: 26, scale: 0.92, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[28px] border-2 border-[#D4AF37]/80 bg-[linear-gradient(170deg,#A30E14_0%,#7A070B_48%,#4C0306_100%)] p-2.5 text-left shadow-[0_28px_75px_rgba(3,6,14,0.92),0_0_45px_rgba(163,14,20,0.45)] sm:p-3.5"
          >
            {/* Outer Crimson Envelope Inner Gold Foil Border */}
            <div className="relative overflow-hidden rounded-[22px] border border-[#F6E29D]/55 bg-[radial-gradient(circle_at_50%_0%,rgba(246,226,157,0.22),transparent_58%)] px-3 pb-4 pt-6 sm:px-5 sm:pb-5 sm:pt-7">
              {/* Top Crimson Envelope Flap Silhouette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden"
              >
                <svg
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                  className="h-full w-full opacity-95"
                >
                  <polygon
                    points="0,0 400,0 200,72"
                    fill="#5B0408"
                    stroke="#D4AF37"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>

              {/* Subtle Decorative Snowflakes & Holly Corners */}
              <Snowflake
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-[#F6E29D]/30"
                strokeWidth={1.4}
              />
              <Snowflake
                aria-hidden="true"
                className="pointer-events-none absolute bottom-20 right-4 h-6 w-6 text-[#F6E29D]/20"
                strokeWidth={1.4}
              />

              {/* Close Letter Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label={closeAriaLabel}
                className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#F6E29D]/45 bg-[#3D0305]/85 text-[#FFFDF7] transition-colors hover:border-[#F6E29D] hover:bg-[#8B0000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>

              {/* Top Crimson & Gold Wax Seal Emblem */}
              <div className="relative z-10 mx-auto mb-3 flex w-fit flex-col items-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#F6E29D] bg-[radial-gradient(circle_at_35%_30%,#D9262E,#7B070B_72%)] text-[#FFF2C2] shadow-[0_6px_20px_rgba(0,0,0,0.5),inset_0_2px_6px_rgba(255,242,194,0.35)]">
                  <MailOpen className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#F6E29D]/55 bg-[#460407]/90 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FFE8A3]">
                  <Gift className="h-3 w-3 text-[#F6E29D]" strokeWidth={1.6} />
                  <span>{badgeText}</span>
                </span>
              </div>

              {/* Tucked Festive Red-Framed Greeting Letter Card */}
              <div className="relative z-10 rounded-2xl border-2 border-[#9B111E]/55 bg-[linear-gradient(180deg,#FFF8EF_0%,#FDECE4_100%)] p-5 text-[#66070B] shadow-[0_14px_34px_rgba(24,2,5,0.45),inset_0_0_0_1px_rgba(212,175,55,0.45)] sm:p-6">
                {/* Inner Red Christmas Ribbon Header */}
                <div className="flex items-center justify-center gap-2 border-b border-[#B91C1C]/20 pb-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#9B111E]">
                  <Sparkles className="h-3.5 w-3.5 text-[#B91C1C]" strokeWidth={1.7} />
                  <span>Thư Chúc Giáng Sinh</span>
                  <Sparkles className="h-3.5 w-3.5 text-[#B91C1C]" strokeWidth={1.7} />
                </div>

                {/* Crimson Holiday Title */}
                <h2 className="mt-3.5 text-center font-editorial text-2xl font-bold leading-tight text-[#8B0000] sm:text-[1.7rem]">
                  {title}
                </h2>

                {/* Vietnamese Wish in Rich Crimson Ink */}
                <p className="mt-3.5 text-center text-sm font-medium leading-relaxed text-[#7F0D12] sm:text-[15px]">
                  {wishVi}
                </p>

                {/* English Calligraphic Wish in Festive Ruby Red */}
                <p className="mt-3 text-center font-script text-2xl leading-snug text-[#A6121A] sm:text-[1.7rem]">
                  &ldquo;{wishEn}&rdquo;
                </p>

                {/* Decorative Crimson Signature Footer */}
                <div className="mt-4 flex items-center justify-center gap-2 border-t border-[#B91C1C]/15 pt-3 text-[11px] font-semibold tracking-wider text-[#9B111E]/85">
                  <span className="h-px w-6 bg-[#B91C1C]/35" />
                  <span>{footerMeta}</span>
                  <span className="h-px w-6 bg-[#B91C1C]/35" />
                </div>
              </div>

              {/* Bottom Crimson Pocket Actions */}
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5 px-1">
                {onNextAction && nextActionLabel ? (
                  <button
                    type="button"
                    onClick={onNextAction}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F6E29D]/70 bg-[#560508] px-4 py-2 text-xs font-semibold tracking-wide text-[#FFF5D6] shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all hover:border-[#FFFDF7] hover:bg-[#7A090E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#F6E29D]" strokeWidth={1.7} />
                    <span>{nextActionLabel}</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-3">
                  {onResetAction && resetActionLabel && (
                    <button
                      type="button"
                      onClick={onResetAction}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#FFE6B3]/85 transition-colors hover:text-[#FFFDF7]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>{resetActionLabel}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full border border-[#FFFDF7]/30 bg-[#FFFDF7]/10 px-4 py-1.5 text-xs font-semibold text-[#FFFDF7] transition-colors hover:border-[#F6E29D] hover:bg-[#FFFDF7]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
                  >
                    Đóng thư
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
