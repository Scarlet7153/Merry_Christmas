import { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Sparkles } from 'lucide-react';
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
  const shouldMountWebGL = useDeferredMount(sectionRef, '650px', 1800);
  const reducedMotion = useReducedMotion();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);

  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  const handleSelectGift = useCallback((id: string) => {
    christmasAudio.playChime('gift');
    setOpenedIds([id]);
    setActiveId(id);
    setHoveredId(null);
    setLetterOpen(true);
  }, []);

  const handleHoverGift = useCallback((id: string | null, exitedId?: string) => {
    if (id !== null) {
      setHoveredId(id);
    } else if (exitedId) {
      setHoveredId((prev) => (prev === exitedId ? null : prev));
    } else {
      setHoveredId(null);
    }
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const handleCloseLetter = useCallback(() => {
    const closingId = activeIdRef.current;
    christmasAudio.playChime('card');
    if (closingId) {
      setOpenedIds((prev) => prev.filter((id) => id !== closingId));
    }
    setActiveId(null);
    setLetterOpen(false);
  }, []);

  const activeGift = MYSTERY_GIFTS.find((g) => g.id === activeId) ?? null;
  const hoveredGift = MYSTERY_GIFTS.find((g) => g.id === hoveredId) ?? null;
  const moodGift = activeGift ?? hoveredGift;

  const stageFallback = (
    <GiftBoxesFallback openedIds={openedIds} onSelectGift={handleSelectGift} />
  );

  return (
    <section
      ref={sectionRef}
      id="mystery-gifts"
      data-fullpage-section="mystery-gifts"
      aria-label="Mystery Christmas Gifts"
      className="relative z-30 mx-auto flex min-h-[100dvh] max-w-6xl snap-start snap-always flex-col justify-center overflow-x-clip px-4 pb-16 pt-4 sm:px-8 sm:py-6"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Interactive 3D Presents</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-2 font-display text-2xl font-semibold tracking-[0.1em] text-gold-foil sm:text-4xl">
          MYSTERY CHRISTMAS GIFTS
        </h2>

        <p className="mt-2 font-editorial text-base italic text-[#F6E29D]/90 sm:text-xl">
          Hộp Quà Bí Ẩn — Chạm để mở điều kỳ diệu
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-[#FFFDF7]/75">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#071426]/70 px-4 py-1.5 font-medium text-[#F6E29D] shadow-[0_6px_20px_rgba(4,10,24,0.45)] backdrop-blur-sm">
            <span
              className="h-2 w-2 rounded-full transition-colors duration-300"
              style={{ backgroundColor: moodGift?.accentHex ?? '#D4AF37' }}
            />
            <span>
              Đã mở {openedIds.length} / {MYSTERY_GIFTS.length} hộp quà
            </span>
          </span>
        </div>
      </div>

      {/* Frameless 3D Enchanted Plinth Stage + Jewel-Tone Ribbon Selector Cards */}
      <div className="relative mt-2 sm:mt-3">
        {/* Ambient Halo Aura synced to hovered/active gift accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-2 h-[clamp(220px,34dvh,310px)] rounded-full blur-3xl transition-all duration-500"
          style={{
            background: moodGift
              ? `radial-gradient(ellipse at 50% 56%, ${moodGift.accentHex}38 0%, rgba(212,175,55,0.12) 42%, transparent 74%)`
              : 'radial-gradient(ellipse at 50% 56%, rgba(125,211,252,0.18) 0%, rgba(212,175,55,0.14) 44%, transparent 74%)',
          }}
        />

        <div className="relative h-[clamp(215px,31dvh,275px)] w-full sm:h-[clamp(260px,36dvh,325px)]">
          {canUseWebGL && !contextLost && shouldMountWebGL ? (
            <WebGLErrorBoundary fallback={stageFallback}>
              <Suspense
                fallback={
                  <div className="flex h-[clamp(215px,31dvh,275px)] w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70 sm:h-[clamp(260px,36dvh,325px)]">
                    Đang chuẩn bị sân khấu quà 3D…
                  </div>
                }
              >
                <LazyGiftBoxScene3D
                  openedIds={openedIds}
                  activeId={activeId}
                  hoveredId={hoveredId}
                  onSelectGift={handleSelectGift}
                  onHoverGift={handleHoverGift}
                  inView={inView}
                  reducedMotion={reducedMotion}
                  onContextLost={handleContextLost}
                />
              </Suspense>
            </WebGLErrorBoundary>
          ) : canUseWebGL && !contextLost ? (
            <div className="flex h-[clamp(215px,31dvh,275px)] w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70 sm:h-[clamp(260px,36dvh,325px)]">
              Đang chuẩn bị sân khấu quà 3D…
            </div>
          ) : (
            stageFallback
          )}
        </div>

        {/* Accessible Jewel-Tone Ribbon Selector Cards (2-row layout prevents label truncation) */}
        {canUseWebGL && !contextLost && (
          <div className="relative z-10 mx-auto mt-1 grid max-w-6xl grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
            {MYSTERY_GIFTS.map((gift) => {
              const isOpen = openedIds.includes(gift.id);
              const isSelected = activeId === gift.id;
              const isHovered = hoveredId === gift.id;
              const editionLabel =
                gift.badge.split('·')[1]?.replace(/\s*Edition$/i, '').trim() ??
                gift.badge;
              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => handleSelectGift(gift.id)}
                  onMouseEnter={() => setHoveredId(gift.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === gift.id ? null : prev))
                  }
                  onFocus={() => setHoveredId(gift.id)}
                  onBlur={() =>
                    setHoveredId((prev) => (prev === gift.id ? null : prev))
                  }
                  style={{
                    borderColor:
                      isSelected || isHovered
                        ? gift.accentHex
                        : 'rgba(212, 175, 55, 0.28)',
                    boxShadow:
                      isSelected || isHovered
                        ? `0 10px 26px -6px ${gift.accentHex}44, inset 0 1px 0 rgba(255,253,247,0.2)`
                        : '0 8px 22px -8px rgba(3, 8, 20, 0.72), inset 0 1px 0 rgba(255,253,247,0.08)',
                  }}
                  className={`group relative flex flex-col justify-between gap-2 overflow-hidden rounded-2xl border bg-[linear-gradient(145deg,rgba(12,28,54,0.88),rgba(5,13,27,0.92))] px-2.5 py-2.5 text-left backdrop-blur-md transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] sm:px-3.5 sm:py-3 ${
                    isSelected || isHovered ? '-translate-y-1' : 'hover:-translate-y-0.5'
                  }`}
                >
                  {/* Silk Specular Sweep on Hover / Selected */}
                  <span
                    aria-hidden="true"
                    className={`card-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 transition-opacity duration-300 ${
                      isSelected || isHovered
                        ? 'animate-sheen-sweep opacity-90'
                        : 'opacity-0 group-hover:opacity-60'
                    }`}
                  />

                  <div className="relative flex w-full items-center justify-between gap-1 sm:gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      {/* Miniature Wrapped Gift Swatch with Ribbon Cross */}
                      <span
                        aria-hidden="true"
                        className="relative flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#F6E29D]/55 shadow-sm transition-transform duration-300 group-hover:scale-105 sm:h-7 sm:w-7 sm:rounded-lg"
                        style={{
                          background: `linear-gradient(135deg, ${gift.boxColor}, #071222 140%)`,
                        }}
                      >
                        <span
                          className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 opacity-90 sm:h-[2.5px]"
                          style={{ backgroundColor: gift.ribbonColor }}
                        />
                        <span
                          className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 opacity-90 sm:w-[2.5px]"
                          style={{ backgroundColor: gift.ribbonColor }}
                        />
                        <Gift
                          className="relative z-10 h-2.5 w-2.5 drop-shadow sm:h-3.5 sm:w-3.5"
                          style={{ color: '#FFFDF7' }}
                          strokeWidth={1.8}
                        />
                      </span>

                      <span
                        className="truncate text-[8px] font-semibold uppercase tracking-[0.04em] opacity-85 sm:text-[10px] sm:tracking-[0.14em]"
                        style={{ color: gift.accentHex }}
                      >
                        {editionLabel}
                      </span>
                    </div>

                    <span
                      className="relative inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider transition-colors sm:px-2 sm:text-[10px]"
                      style={{
                        borderColor: isOpen
                          ? gift.accentHex
                          : 'rgba(246, 226, 157, 0.28)',
                        backgroundColor: isOpen
                          ? 'rgba(212, 175, 55, 0.18)'
                          : 'rgba(7, 20, 38, 0.65)',
                        color: isOpen ? gift.accentHex : '#F6E29D',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: gift.accentHex }}
                      />
                      <span>{isOpen ? 'Đã mở' : 'Mở'}</span>
                    </span>
                  </div>

                  <span className="relative block w-full text-[12px] font-semibold leading-snug text-[#FFFDF7] sm:text-xs">
                    {gift.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Revealed Blessing / Enchanted Hover Preview Panel */}
      <div className="mt-3 min-h-[104px] sm:mt-4" role="status" aria-live="polite">
        <AnimatePresence mode="wait">
          {activeGift ? (
            <motion.div
              key={activeGift.id}
              initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-3xl rounded-3xl border border-[#D4AF37]/55 bg-[linear-gradient(135deg,rgba(139,0,0,0.48),rgba(74,4,8,0.92))] px-5 py-5 text-center shadow-gold sm:px-8 sm:py-6"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#F6E29D]">
                <Gift className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{activeGift.badge}</span>
              </span>
              <h3 className="mt-1.5 font-editorial text-xl font-bold text-[#FFFDF7] sm:text-2xl">
                {activeGift.heading}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#FFFDF7]/90 sm:text-sm">
                {activeGift.messageVi}
              </p>
              <p className="mt-2 font-script text-xl text-[#F6E29D] sm:text-2xl">
                {activeGift.messageEn}
              </p>
            </motion.div>
          ) : hoveredGift ? (
            <motion.div
              key="hover-preview"
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
              className="mx-auto flex min-h-[78px] max-w-2xl flex-col items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[linear-gradient(145deg,rgba(12,28,54,0.82),rgba(7,16,32,0.88))] px-5 py-3.5 text-center shadow-[0_12px_30px_rgba(3,8,20,0.6)] backdrop-blur-md sm:min-h-[82px]"
            >
              <span
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: hoveredGift.accentHex }}
              >
                <Sparkles className="h-3 w-3" strokeWidth={1.6} />
                <span>{hoveredGift.badge}</span>
              </span>
              <p className="mt-1 font-editorial text-base font-semibold text-[#FFFDF7] sm:text-lg">
                {hoveredGift.title} — Chạm để mở bức thư Giáng Sinh
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="empty-prompt"
              initial={false}
              animate={{ opacity: 1 }}
              className="relative mx-auto flex min-h-[78px] max-w-2xl items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[linear-gradient(145deg,rgba(10,24,46,0.68),rgba(5,13,27,0.78))] px-5 py-3.5 text-center text-xs text-[#FFFDF7]/80 shadow-[0_10px_28px_rgba(3,8,20,0.55)] backdrop-blur-md sm:min-h-[82px] sm:px-6 sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#F6E29D]" strokeWidth={1.6} />
              <span>
                Rê chuột để soi hào quang hoặc chạm trực tiếp hộp quà 3D / thẻ bên trên để mở lá thư chúc mừng.
              </span>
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
        onClose={handleCloseLetter}
      />
    </section>
  );
}
