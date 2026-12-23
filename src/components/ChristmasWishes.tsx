import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { christmasAudio, type AudioState } from '../audio/christmasAudio';
import { WISHES_COPY, WISH_CARDS } from '../data/christmasContent';
import type { WishCardData } from '../types/christmas';
import { FireplaceRoomBackdrop } from './fireplace/FireplaceArchitecture';
import { HearthAtmosphereCanvas } from './fireplace/HearthAtmosphereCanvas';
import { HearthLetterModal } from './fireplace/HearthLetterModal';
import { HearthStocking } from './fireplace/HearthStocking';
import { DEFAULT_HEARTH_SETTINGS } from './fireplace/fireplaceConfig';

function readUrlRecipient(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('to') ?? '').trim().slice(0, 24);
}

/**
 * Seamless frameless "Bên Lò Sưởi Ấm" Christmas hearth integrated organically
 * into the winter wonderland scene with locked default settings, scroll-triggered
 * soft firewood crackling audio, spring-physics mantel stockings, and 6-step 3D
 * envelope extraction/reveal modal.
 */
export function ChristmasWishes() {
  const recipientName = useMemo(() => readUrlRecipient(), []);
  const settings = DEFAULT_HEARTH_SETTINGS;
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);
  const [audio, setAudio] = useState<AudioState>(() => christmasAudio.getState());
  const [isHearthInView, setIsHearthInView] = useState(false);
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);
  const [showAllOpenedToast, setShowAllOpenedToast] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const celebratedRef = useRef(false);
  const stockingElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const allOpened = openedIds.length >= WISH_CARDS.length;

  useEffect(() => {
    const unsub = christmasAudio.subscribe(setAudio);
    return () => {
      unsub();
      christmasAudio.setFireCrackle(0, false);
    };
  }, []);

  // Detect when user scrolls to the fireplace section to trigger gentle crackling firewood
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsHearthInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsHearthInView(entry.isIntersecting);
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const shouldCrackle = isHearthInView && !audio.muted && audio.sfxEnabled;
    christmasAudio.setFireCrackle(settings.fireIntensity, shouldCrackle);

    if (!shouldCrackle || typeof window === 'undefined') return;

    const unlock = () => {
      void christmasAudio.unlockHearthAmbience();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('wheel', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('wheel', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audio.muted, audio.sfxEnabled, isHearthInView, settings.fireIntensity]);

  const markCardOpened = useCallback((cardId: string) => {
    setOpenedIds((prev) => {
      if (prev.includes(cardId)) return prev;
      const next = [...prev, cardId];
      if (next.length >= WISH_CARDS.length && !celebratedRef.current) {
        celebratedRef.current = true;
        setCelebrationTrigger((c) => c + 1);
        setShowAllOpenedToast(true);
        christmasAudio.playChime('celebrate');
      }
      return next;
    });
  }, []);

  const handleSelectStocking = (card: WishCardData, rect?: DOMRect) => {
    const idx = WISH_CARDS.findIndex((c) => c.id === card.id);
    if (idx === -1) return;
    const measuredRect = rect ?? stockingElsRef.current[idx]?.getBoundingClientRect() ?? null;
    setOriginRect(measuredRect);
    void christmasAudio.unlockHearthAmbience();
    christmasAudio.playChime('letter-open');
    markCardOpened(card.id);
    setActiveIndex(idx);
  };

  const handleSelectModalIndex = (nextIdx: number) => {
    const bounded = ((nextIdx % WISH_CARDS.length) + WISH_CARDS.length) % WISH_CARDS.length;
    const target = WISH_CARDS[bounded];
    const measuredRect = stockingElsRef.current[bounded]?.getBoundingClientRect() ?? null;
    setOriginRect(measuredRect);
    if (target) {
      christmasAudio.playChime('letter-open');
      markCardOpened(target.id);
    }
    setActiveIndex(bounded);
  };

  return (
    <section
      id="wishes"
      ref={sectionRef}
      data-fullpage-section="wishes"
      aria-label="Christmas Wishes"
      className="relative z-30 flex min-h-[100dvh] w-full snap-start snap-always flex-col justify-center overflow-hidden px-2 pb-20 pt-5 sm:px-6 sm:py-7"
    >
      {/* Full-Bleed Warm Fireside Atmosphere Veil Eliminating Left/Right & Top/Bottom Segmentation */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: [
            'linear-gradient(180deg, transparent 0%, rgba(20, 10, 16, 0.64) 18%, rgba(24, 11, 16, 0.72) 56%, rgba(18, 9, 14, 0.56) 84%, transparent 100%)',
            'radial-gradient(ellipse 74% 66% at 50% 58%, rgba(62, 24, 18, 0.44) 0%, rgba(36, 14, 16, 0.22) 52%, transparent 86%)',
            'radial-gradient(ellipse 64% 40% at 50% 72%, rgba(255, 134, 52, 0.14) 0%, rgba(176, 44, 24, 0.08) 48%, transparent 82%)',
          ].join(', '),
        }}
      />

      {/* Preserved Luxury Editorial Section Header */}
      <div className="relative z-20 mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{WISHES_COPY.eyebrow}</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[0.1em] text-gold-foil sm:text-4xl">
          {WISHES_COPY.heading}
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#FFFDF7]/85 sm:text-base">
          {WISHES_COPY.introVi}
        </p>
      </div>

      {/* Frameless Seamless Fireplace Stage Blended Organically Into Full-Bleed Fireside Wash */}
      <div className="relative z-10 mx-auto mt-2 aspect-[780/760] w-full max-w-[460px] lg:aspect-[1200/760] lg:w-[min(100%,calc(66dvh*1200/760))] lg:max-w-none">
        <FireplaceRoomBackdrop settings={settings} allOpened={allOpened} />
        <HearthAtmosphereCanvas settings={settings} celebrationTrigger={celebrationTrigger} />

        {/* 4 Spring-Physics Petite Blank Stockings Hung Tilted Across the Oak Mantel Above the Fire */}
        <div className="absolute inset-x-0 top-[30.2%] z-30 mx-auto grid w-full max-w-[92%] grid-cols-4 justify-items-center gap-x-1 lg:max-w-[60%] lg:gap-x-3">
          {WISH_CARDS.map((card, index) => (
            <HearthStocking
              key={card.id}
              card={card}
              index={index}
              isOpened={openedIds.includes(card.id)}
              onSelect={handleSelectStocking}
              containerRef={(el) => {
                stockingElsRef.current[index] = el;
              }}
            />
          ))}
        </div>

        {/* 4/4 Celebration Toast Allowing Quick Reread */}
        {showAllOpenedToast && (
          <div
            role="status"
            aria-live="polite"
            className="relative z-40 mx-auto mt-4 flex w-[min(92%,540px)] items-center justify-between gap-3 rounded-2xl border border-[#3ecf8e]/55 bg-[#140b10]/92 px-4 py-2.5 text-xs text-[#f6e8cf] shadow-[0_14px_36px_rgba(0,0,0,0.75)] backdrop-blur-md lg:absolute lg:bottom-4 lg:left-1/2 lg:mt-0 lg:-translate-x-1/2"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3ecf8e]" />
              <span>Bốn lá thư Giáng Sinh đã mở trọn vẹn ✦ Ngọn lửa ấm áp đang tỏa sáng!</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectModalIndex(0)}
                className="rounded-full bg-[#3ecf8e] px-2.5 py-1 text-[10px] font-bold text-[#071426] hover:brightness-110"
              >
                Đọc lại
              </button>
              <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={() => setShowAllOpenedToast(false)}
                className="rounded-full p-1 text-[#f6e8cf]/65 hover:text-[#fffdf7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6-Step 3D Envelope Extraction + Tri-Fold Unfolding Aged Parchment Letter Modal */}
      <HearthLetterModal
        cards={WISH_CARDS}
        activeIndex={activeIndex}
        originRect={originRect}
        openedIds={openedIds}
        recipientName={recipientName}
        onClose={() => setActiveIndex(null)}
        onSelectIndex={handleSelectModalIndex}
      />
    </section>
  );
}
