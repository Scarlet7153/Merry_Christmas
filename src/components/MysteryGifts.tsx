import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, RotateCcw, Sparkles } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { MYSTERY_GIFTS } from '../data/christmasContent';
import { useDeferredMount, useInViewport } from '../hooks/useInViewport';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ChristmasLetterPopup } from './ChristmasLetterPopup';
import { WebGLErrorBoundary, supportsWebGL } from './WebGLErrorBoundary';

const LazyGiftBoxScene3D = lazy(() =>
  import('./three/GiftBoxScene3D').then((m) => ({ default: m.GiftBoxScene3D }))
);

function GiftBoxesFallback({
  openedIds,
  onSelectGift,
}: {
  openedIds: string[];
  onSelectGift: (id: string) => void;
}) {
  return (
    <div className="grid h-full w-full grid-cols-2 items-center justify-center gap-4 p-6 sm:grid-cols-4">
      {MYSTERY_GIFTS.map((gift) => {
        const isOpen = openedIds.includes(gift.id);
        return (
          <button
            key={gift.id}
            type="button"
            onClick={() => onSelectGift(gift.id)}
            className="flex flex-col items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#071426]/70 p-4 text-center transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#D4AF37]/60 shadow-gold"
              style={{ backgroundColor: gift.boxColor }}
            >
              <Gift className="h-7 w-7 text-[#F6E29D]" strokeWidth={1.5} />
            </div>
            <span className="mt-3 text-xs font-medium text-[#FFFDF7]">{gift.title}</span>
            <span className="mt-1 text-[10px] uppercase tracking-wider text-[#F6E29D]/80">
              {isOpen ? 'Đã mở' : 'Mở quà'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Interactive 3D Mystery Gift Box showcase where clicking boxes shakes, pops lids,
 * bursts golden particles, and reveals unique bilingual Christmas blessings.
 */
export function MysteryGifts() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewport(sectionRef, '80px', false);
  const shouldMountWebGL = useDeferredMount(sectionRef, '650px', 0);
  const reducedMotion = useReducedMotion();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);

  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleSelectGift = (id: string) => {
    const alreadyOpen = openedIds.includes(id);
    if (!alreadyOpen) {
      christmasAudio.playChime('gift');
      setOpenedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    } else {
      christmasAudio.playChime('star');
    }
    setActiveId(id);
    setLetterOpen(true);
  };

  const handleReset = () => {
    setOpenedIds([]);
    setActiveId(null);
    setLetterOpen(false);
  };

  const nextUnopenedGift = MYSTERY_GIFTS.find((g) => !openedIds.includes(g.id)) ?? null;

  const handleOpenNextGift = () => {
    if (nextUnopenedGift) {
      handleSelectGift(nextUnopenedGift.id);
      return;
    }
    christmasAudio.playChime('card');
    handleReset();
  };

  const activeGift = MYSTERY_GIFTS.find((g) => g.id === activeId) ?? null;

  const stageFallback = (
    <GiftBoxesFallback openedIds={openedIds} onSelectGift={handleSelectGift} />
  );

  return (
    <section
      ref={sectionRef}
      id="mystery-gifts"
      aria-label="Mystery Christmas Gifts"
      className="relative z-30 mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Interactive 3D Presents</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[0.1em] text-gold-foil sm:text-4xl">
          MYSTERY CHRISTMAS GIFTS
        </h2>

        <p className="mt-3 font-editorial text-lg italic text-[#F6E29D]/90 sm:text-xl">
          Hộp Quà Bí Ẩn — Chạm để mở điều kỳ diệu
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#FFFDF7]/75">
          <span className="rounded-full border border-[#D4AF37]/35 bg-[#071426]/65 px-4 py-1.5 font-medium text-[#F6E29D]">
            Đã mở {openedIds.length} / {MYSTERY_GIFTS.length} hộp quà
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FFFDF7]/20 bg-[#FFFDF7]/5 px-4 py-1.5 font-medium text-[#FFFDF7]/85 transition-colors hover:border-[#D4AF37]/50 hover:text-[#F6E29D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Gói lại quà</span>
          </button>
        </div>
      </div>

      {/* 3D Interactive Gift Stage */}
      <div className="relative mt-10 overflow-hidden rounded-3xl border border-[#D4AF37]/35 bg-[radial-gradient(ellipse_at_50%_35%,rgba(212,175,55,0.14),rgba(7,20,38,0.82)_70%)] shadow-glass">
        <div className="h-[360px] w-full sm:h-[400px]">
          {canUseWebGL && !contextLost && shouldMountWebGL ? (
            <WebGLErrorBoundary fallback={stageFallback}>
              <Suspense
                fallback={
                  <div className="flex h-[360px] w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70 sm:h-[400px]">
                    Đang chuẩn bị sân khấu quà 3D…
                  </div>
                }
              >
                <LazyGiftBoxScene3D
                  openedIds={openedIds}
                  activeId={activeId}
                  onSelectGift={handleSelectGift}
                  inView={inView}
                  reducedMotion={reducedMotion}
                  onContextLost={() => setContextLost(true)}
                />
              </Suspense>
            </WebGLErrorBoundary>
          ) : canUseWebGL && !contextLost ? (
            <div className="flex h-[360px] w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70 sm:h-[400px]">
              Đang chuẩn bị sân khấu quà 3D…
            </div>
          ) : (
            stageFallback
          )}
        </div>

        {/* Accessible Tactile Gift Selector Pills (shown when WebGL canvas handles stage) */}
        {canUseWebGL && !contextLost && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-[#D4AF37]/20 bg-[#040C17]/75 p-4 sm:grid-cols-4 sm:gap-3 sm:px-6">
            {MYSTERY_GIFTS.map((gift) => {
              const isOpen = openedIds.includes(gift.id);
              const isSelected = activeId === gift.id;
              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => handleSelectGift(gift.id)}
                  className={`group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 shadow-gold'
                      : 'border-[#FFFDF7]/15 bg-[#071426]/65 hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#F6E29D]/70"
                      style={{ backgroundColor: gift.boxColor }}
                    />
                    <span className="truncate text-xs font-medium text-[#FFFDF7]">
                      {gift.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#F6E29D]">
                    {isOpen ? 'Đã mở' : 'Mở'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Revealed Blessing Panel */}
      <div className="mt-6 min-h-[150px]" role="status" aria-live="polite">
        <AnimatePresence mode="wait">
          {activeGift ? (
            <motion.div
              key={activeGift.id}
              initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-3xl rounded-3xl border border-[#D4AF37]/50 bg-[linear-gradient(135deg,rgba(139,0,0,0.45),rgba(74,4,8,0.92))] px-6 py-7 text-center shadow-gold sm:px-10"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#F6E29D]">
                <Gift className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{activeGift.badge}</span>
              </span>
              <h3 className="mt-2 font-editorial text-2xl font-bold text-[#FFFDF7] sm:text-3xl">
                {activeGift.heading}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#FFFDF7]/90 sm:text-base">
                {activeGift.messageVi}
              </p>
              <p className="mt-2.5 font-script text-2xl text-[#F6E29D]">
                {activeGift.messageEn}
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setLetterOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F6E29D]/60 bg-[#5C060B]/85 px-4 py-1.5 text-xs font-semibold text-[#FFE8A3] transition-colors hover:border-[#FFFDF7] hover:bg-[#8B0000]"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Xem bức thư Giáng Sinh</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-prompt"
              initial={false}
              animate={{ opacity: 1 }}
              className="mx-auto flex max-w-xl items-center justify-center rounded-2xl border border-dashed border-[#D4AF37]/25 bg-[#071426]/40 px-6 py-8 text-center text-sm text-[#FFFDF7]/65"
            >
              Chạm trực tiếp vào một hộp quà 3D phía trên hoặc chọn nút bên dưới để mở điều bất ngờ dành riêng cho bạn.
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Crimson Christmas Letter Popup on Gift Open */}
      <ChristmasLetterPopup
        isOpen={Boolean(activeGift && letterOpen)}
        badgeText={activeGift?.badge ?? ''}
        title={activeGift?.heading ?? ''}
        wishVi={activeGift?.messageVi ?? ''}
        wishEn={activeGift?.messageEn ?? ''}
        footerMeta={activeGift?.title}
        nextActionLabel={nextUnopenedGift ? 'Mở hộp quà tiếp theo' : 'Gói lại tất cả hộp quà'}
        resetActionLabel="Gói lại"
        onNextAction={handleOpenNextGift}
        onResetAction={handleReset}
        onClose={() => setLetterOpen(false)}
      />
    </section>
  );
}
