import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Sparkles } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { HERO_COPY } from '../data/christmasContent';
import { useInViewport } from '../hooks/useInViewport';
import { useMotionControl } from '../hooks/useReducedMotion';
import { ChristmasLetterPopup } from './ChristmasLetterPopup';
import { HeroFallback2D } from './HeroFallback2D';
import { WebGLErrorBoundary, supportsWebGL } from './WebGLErrorBoundary';
import {
  ALL_HERO_TREE_GIFTS,
  type HeroTreeGiftSpec,
} from './three/HeroBaseGifts';
import { HeroScene3D } from './three/HeroScene3D';

/**
 * Full-viewport 3D Christmas Wonderland Hero with cinematic typography reveal
 * and mouse-driven 3D camera parallax + interactive 3D tree-base gift letters.
 */
export function HeroWonderland() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewport(sectionRef, '120px', true);
  const { reducedMotion, isStatic } = useMotionControl();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState<boolean>(() => !canUseWebGL || reducedMotion);
  const [openedGiftIds, setOpenedGiftIds] = useState<string[]>([]);
  const [selectedGiftId, setSelectedGiftId] = useState<string | null>(null);
  const openedGiftIdsRef = useRef<string[]>([]);
  openedGiftIdsRef.current = openedGiftIds;
  const selectedGiftIdRef = useRef<string | null>(null);
  selectedGiftIdRef.current = selectedGiftId;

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

  const handleToggleGift = useCallback((gift: HeroTreeGiftSpec) => {
    const isClosing = openedGiftIdsRef.current.includes(gift.id);
    setOpenedGiftIds((prev) =>
      prev.includes(gift.id) ? prev.filter((id) => id !== gift.id) : [...prev, gift.id]
    );
    setSelectedGiftId((prevSelected) =>
      isClosing && prevSelected === gift.id ? null : gift.id
    );
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const handleCloseGiftLetter = useCallback(() => {
    const closingId = selectedGiftIdRef.current;
    christmasAudio.playChime('card');
    if (closingId) {
      setOpenedGiftIds((prev) => prev.filter((id) => id !== closingId));
    }
    setSelectedGiftId(null);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      data-fullpage-section="hero"
      aria-label="Magical Christmas Entrance"
      className="relative flex min-h-screen min-h-[100dvh] w-full snap-start snap-always flex-col justify-end overflow-hidden bg-[#040A18] bg-[radial-gradient(ellipse_at_68%_45%,rgba(16,42,78,0.52),rgba(4,10,24,1)_72%)]"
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
              onContextLost={handleContextLost}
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
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[36vh] bg-gradient-to-t from-[#040B1A] via-[#040B1A]/65 to-transparent transition-opacity duration-500 lg:h-[22vh] lg:from-[#040B1A] lg:via-[#040B1A]/45 ${
          textReady ? 'opacity-100' : 'opacity-80'
        }`}
      />

      {/* Festive Crimson Christmas Letter Popup when opening a tree-base gift */}
      <ChristmasLetterPopup
        isOpen={Boolean(selectedGift)}
        badgeText={`Quà gốc cây · ${openedGiftIds.length}/${ALL_HERO_TREE_GIFTS.length}`}
        title={selectedGift?.titleVi ?? ''}
        wishVi={selectedGift?.wishVi ?? ''}
        wishEn={selectedGift?.wishEn ?? ''}
        footerMeta="Gửi từ Cây Thông Noel Kỳ Diệu"
        onClose={handleCloseGiftLetter}
        closeAriaLabel="Đóng thông điệp hộp quà"
        ariaLabel="Lời chúc từ hộp quà dưới cây thông"
      />

      {/* Asymmetric Left Editorial Overlay (leaves Tree & 15 Gifts crystal clear on Center-Right) */}
      <div className="pointer-events-none relative z-30 mx-auto flex w-full max-w-7xl flex-col items-center px-5 pb-24 pt-16 text-center sm:px-8 sm:pb-12 lg:items-start lg:px-12 lg:pb-14 lg:pt-24 lg:text-left">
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

          {/* Subtle Scroll Hint */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={textReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.8, delay: textReady ? 0.66 : 0, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none mt-6 flex flex-col items-center lg:items-start"
          >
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
