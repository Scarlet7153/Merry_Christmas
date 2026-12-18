import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Gift, RotateCcw, Sparkles, X } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { HERO_COPY } from '../data/christmasContent';
import { useInViewport } from '../hooks/useInViewport';
import { useMotionControl } from '../hooks/useReducedMotion';
import { HeroFallback2D } from './HeroFallback2D';
import { WebGLErrorBoundary, supportsWebGL } from './WebGLErrorBoundary';
import {
  ALL_HERO_TREE_GIFTS,
  type HeroTreeGiftSpec,
} from './three/HeroBaseGifts';
import { HeroScene3D } from './three/HeroScene3D';

interface HeroWonderlandProps {
  onExploreClick: () => void;
}

/**
 * Full-viewport 3D Christmas Wonderland Hero with cinematic typography reveal,
 * mouse-driven 3D camera parallax, and luminous traveling-gold CTA button.
 */
export function HeroWonderland({ onExploreClick }: HeroWonderlandProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewport(sectionRef, '120px', true);
  const { reducedMotion, isStatic } = useMotionControl();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState<boolean>(() => !canUseWebGL || reducedMotion);
  const [openedGiftIds, setOpenedGiftIds] = useState<string[]>([]);
  const [selectedGiftId, setSelectedGiftId] = useState<string | null>(null);

  const textReady = sceneReady || contextLost || !canUseWebGL || reducedMotion;

  useEffect(() => {
    if (textReady) return;
    const fallbackTimer = window.setTimeout(() => setSceneReady(true), 2000);
    return () => window.clearTimeout(fallbackTimer);
  }, [textReady]);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const selectedGift = useMemo(
    () => ALL_HERO_TREE_GIFTS.find((g) => g.id === selectedGiftId) ?? null,
    [selectedGiftId]
  );

  const handleToggleGift = (gift: HeroTreeGiftSpec) => {
    const isClosing = openedGiftIds.includes(gift.id);
    setOpenedGiftIds((prev) =>
      prev.includes(gift.id) ? prev.filter((id) => id !== gift.id) : [...prev, gift.id]
    );
    setSelectedGiftId((prevSelected) =>
      isClosing && prevSelected === gift.id ? null : gift.id
    );
  };

  const handleOpenNextTreeGift = () => {
    const nextClosed = ALL_HERO_TREE_GIFTS.find((g) => !openedGiftIds.includes(g.id));
    if (nextClosed) {
      christmasAudio.playChime('gift');
      setOpenedGiftIds((prev) => [...prev, nextClosed.id]);
      setSelectedGiftId(nextClosed.id);
      return;
    }
    // Reset all wrapped boxes cleanly when every gift has been opened
    christmasAudio.playChime('card');
    setOpenedGiftIds([]);
    setSelectedGiftId(null);
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="Magical Christmas Entrance"
      className="relative flex min-h-screen min-h-[100dvh] w-full flex-col justify-end overflow-hidden bg-[#040A18] bg-[radial-gradient(ellipse_at_68%_45%,rgba(16,42,78,0.52),rgba(4,10,24,1)_72%)]"
    >
      {/* 3D Winter Wonderland Canvas Layer */}
      <div className="absolute inset-0 z-0 h-full w-full">
        {canUseWebGL && !contextLost ? (
          <WebGLErrorBoundary fallback={<HeroFallback2D reducedMotion={reducedMotion} />}>
            <HeroScene3D
              inView={inView}
              reducedMotion={reducedMotion}
              ambientGlow={!isStatic}
              openedGiftIds={openedGiftIds}
              selectedGiftId={selectedGiftId}
              onToggleGift={handleToggleGift}
              onContextLost={() => setContextLost(true)}
              onSceneReady={handleSceneReady}
            />
          </WebGLErrorBoundary>
        ) : (
          <HeroFallback2D reducedMotion={reducedMotion} />
        )}
      </div>

      {/* Directional Editorial Scrim preserving glowing right-center tree & gifts */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#071426]/82 via-transparent to-transparent transition-opacity duration-500 lg:bg-gradient-to-r lg:from-[#061121]/86 lg:via-[#061121]/34 lg:to-transparent ${
          textReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[34vh] bg-gradient-to-t from-[#071426]/90 via-[#071426]/38 to-transparent transition-opacity duration-500 lg:h-[14vh] lg:from-[#071426]/65 lg:via-transparent ${
          textReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Interactive Opened Gift Blessing Popover tucked neatly in open upper-right sky */}
      <AnimatePresence>
        {selectedGift && (
          <motion.aside
            key={selectedGift.id}
            initial={reducedMotion ? false : { opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Lời chúc từ hộp quà dưới cây thông"
            className="pointer-events-auto absolute left-5 top-20 z-30 w-[calc(100%-2.5rem)] max-w-xs rounded-2xl border border-[#D4AF37]/55 bg-[#071426]/95 p-4 text-left shadow-gold sm:left-auto sm:right-8"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  <Gift className="h-3 w-3" strokeWidth={1.6} />
                  <span>
                    Quà gốc cây · {openedGiftIds.length}/{ALL_HERO_TREE_GIFTS.length}
                  </span>
                </span>
                <h2 className="mt-1 font-editorial text-base font-semibold text-[#FFFDF7]">
                  {selectedGift.titleVi}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGiftId(null)}
                aria-label="Đóng thông điệp hộp quà"
                className="rounded-full p-1 text-[#FFFDF7]/65 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#F6E29D]"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#FFFDF7]/90">
              {selectedGift.wishVi}
            </p>
            <p className="mt-1 font-editorial text-xs italic text-[#F6E29D]">
              &ldquo;{selectedGift.wishEn}&rdquo;
            </p>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#D4AF37]/20 pt-2.5">
              <button
                type="button"
                onClick={handleOpenNextTreeGift}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F6E29D] transition-colors hover:text-[#FFFDF7]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" strokeWidth={1.6} />
                <span>
                  {openedGiftIds.length < ALL_HERO_TREE_GIFTS.length
                    ? 'Mở thêm hộp quà khác'
                    : 'Gói lại toàn bộ hộp quà'}
                </span>
              </button>
              {openedGiftIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    christmasAudio.playChime('card');
                    setOpenedGiftIds([]);
                    setSelectedGiftId(null);
                  }}
                  aria-label="Đóng nắp các hộp quà"
                  className="inline-flex items-center gap-1 text-[11px] text-[#FFFDF7]/65 hover:text-[#F6E29D]"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                  <span>Gói lại</span>
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Asymmetric Left Editorial Overlay (leaves Tree & 15 Gifts crystal clear on Center-Right) */}
      <div className="pointer-events-none relative z-30 mx-auto flex w-full max-w-7xl flex-col items-center px-5 pb-7 pt-24 text-center sm:px-8 sm:pb-10 lg:items-start lg:px-12 lg:pb-14 lg:text-left">
        <div className="flex w-full max-w-md flex-col items-center lg:max-w-[410px] lg:items-start xl:max-w-[475px]">
          {/* Luxury Top Ornament Filigree */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={textReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.75, delay: textReady ? 0.12 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="mb-2.5 flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.26em] text-[#F6E29D]/90 sm:text-xs"
          >
            <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#D4AF37] lg:hidden" />
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" strokeWidth={1.5} />
            <span>{HERO_COPY.eyebrow}</span>
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" strokeWidth={1.5} />
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#D4AF37]" />
          </motion.div>

          {/* Main Display Heading */}
          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={textReady ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.95, delay: textReady ? 0.24 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-gold-foil text-3xl font-bold leading-[1.06] tracking-[0.09em] drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[3.1rem] xl:text-[3.65rem]"
          >
            {HERO_COPY.heading}
          </motion.h1>

          {/* Calligraphic English Subheading */}
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={textReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.85, delay: textReady ? 0.4 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="mt-2.5 font-script text-xl leading-snug text-[#F6E29D] drop-shadow-[0_2px_14px_rgba(7,20,38,0.85)] sm:text-3xl lg:text-[2rem]"
          >
            {HERO_COPY.subheading}
          </motion.p>

          {/* Warm Vietnamese Blessing */}
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={textReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.8, delay: textReady ? 0.54 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 max-w-md text-xs font-light leading-relaxed tracking-wide text-[#FFFDF7]/90 sm:text-sm lg:text-[15px]"
          >
            {HERO_COPY.vietnameseLine}
          </motion.p>

          {/* Luminous Traveling-Border CTA & Tree Base Gift Interaction Trigger */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={textReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.8, delay: textReady ? 0.66 : 0, ease: [0.16, 1, 0.3, 1] }}
            className={`mt-6 flex flex-col items-center gap-3.5 lg:items-start ${
              textReady ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              <button
                type="button"
                onClick={onExploreClick}
                className="cta-gold-border group inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFFDF7] shadow-gold transition-all duration-300 hover:scale-[1.02] hover:shadow-gold-strong active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] sm:px-7 sm:py-3.5 sm:text-xs"
              >
                <Gift
                  className="h-4 w-4 text-[#F6E29D] transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
                  strokeWidth={1.5}
                />
                <span>{HERO_COPY.ctaLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenNextTreeGift}
                className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/55 bg-[#071426]/90 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F6E29D] shadow-[0_10px_24px_rgba(2,8,18,0.65)] transition-all duration-300 hover:scale-[1.02] hover:border-[#D4AF37] hover:bg-[#0D213B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] sm:px-5 sm:py-3.5 sm:text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" strokeWidth={1.6} />
                <span>
                  {openedGiftIds.length < ALL_HERO_TREE_GIFTS.length
                    ? `Mở quà dưới gốc cây (${openedGiftIds.length}/${ALL_HERO_TREE_GIFTS.length})`
                    : 'Gói lại tất cả quà'}
                </span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#FFFDF7]/60 sm:text-[11px]">
              <span>Cuộn xuống để khám phá phép màu</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#D4AF37] ${
                  reducedMotion ? '' : 'animate-bounce'
                }`}
                strokeWidth={1.5}
              />
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
