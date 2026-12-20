import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { christmasAudio, type AudioState } from '../audio/christmasAudio';
import { WISHES_COPY, WISH_CARDS } from '../data/christmasContent';
import type { WishCardData } from '../types/christmas';
import { FireplaceRoomBackdrop } from './fireplace/FireplaceArchitecture';
import { HearthAtmosphereCanvas } from './fireplace/HearthAtmosphereCanvas';
import { HearthControlsDock } from './fireplace/HearthControlsDock';
import { HearthLetterModal } from './fireplace/HearthLetterModal';
import { HearthStocking } from './fireplace/HearthStocking';
import { exportFireplacePostcardPng } from './fireplace/exportFireplaceCard';
import {
  DEFAULT_HEARTH_SETTINGS,
  type HearthSettings,
  createRandomHearthSettings,
} from './fireplace/fireplaceConfig';

function readUrlRecipient(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('to') ?? '').trim().slice(0, 24);
}

/**
 * Interactive "Bên Lò Sưởi Ấm" Christmas room scene: moonlit arched window,
 * real-time pendulum clock, neon wall script, 3-layer turbulence brick hearth,
 * 30-bulb 5-mode LED garland, 4 spring-physics knitted stockings, parchment modal
 * with Prev/Next & progress dots, 4/4 celebration mode, live canvas particles,
 * procedural fire crackle WebAudio, and bottom 8-control dock with 1200x800 PNG export.
 */
export function ChristmasWishes() {
  const recipientName = useMemo(() => readUrlRecipient(), []);
  const [settings, setSettings] = useState<HearthSettings>(DEFAULT_HEARTH_SETTINGS);
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);
  const [audio, setAudio] = useState<AudioState>(() => christmasAudio.getState());
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);
  const [showAllOpenedToast, setShowAllOpenedToast] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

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

  useEffect(() => {
    christmasAudio.setFireCrackle(settings.fireIntensity, !audio.muted && audio.sfxEnabled);
  }, [audio.muted, audio.sfxEnabled, settings.fireIntensity]);

  const markCardOpened = useCallback((cardId: string) => {
    setOpenedIds((prev) => {
      if (prev.includes(cardId)) return prev;
      const next = [...prev, cardId];
      if (next.length >= WISH_CARDS.length && !celebratedRef.current) {
        celebratedRef.current = true;
        setCelebrationTrigger((c) => c + 1);
        setSettings((cur) => ({ ...cur, ledMode: 'rainbow' }));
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

  const handleUpdateSettings = (patch: Partial<HearthSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setSettings(DEFAULT_HEARTH_SETTINGS);
    christmasAudio.setVolume(0.55);
  };

  const handleRandomize = () => {
    setSettings(createRandomHearthSettings());
  };

  const handleExportPng = () => {
    setIsExporting(true);
    try {
      exportFireplacePostcardPng(settings, openedIds, new Date(), true);
    } finally {
      window.setTimeout(() => setIsExporting(false), 260);
    }
  };

  const handleToggleTopbarMute = () => {
    christmasAudio.setMuted(!audio.muted);
  };

  return (
    <section
      id="wishes"
      aria-label="Christmas Wishes"
      className="relative z-30 mx-auto max-w-7xl px-3 py-14 sm:px-6 sm:py-20"
    >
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

      {/* Main Cozy Hearth Room Container */}
      <div className="relative mx-auto mt-8 overflow-hidden rounded-[28px] border border-[#ffb454]/22 bg-[#140b10] shadow-[0_32px_90px_rgba(0,0,0,0.82)]">
        {/* Minimal Cozy Topbar with Single Mute Button & Opened Counter */}
        <div className="relative z-30 flex items-center justify-between border-b border-[#ffd47e]/15 bg-[#140b10]/70 px-4 py-2.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#ff7a3d] shadow-[0_0_8px_#ff7a3d]" />
            <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#f6e8cf]">
              Bên Lò Sưởi Ấm
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                allOpened
                  ? 'border-[#3ecf8e]/60 bg-[#3ecf8e]/15 text-[#3ecf8e]'
                  : 'border-[#ffd47e]/30 bg-[#241318] text-[#ffd47e]'
              }`}
            >
              {openedIds.length}/{WISH_CARDS.length} thư đã mở
            </span>

            {/* Single Topbar Audio Mute Control */}
            <button
              type="button"
              onClick={handleToggleTopbarMute}
              aria-pressed={audio.muted}
              aria-label={audio.muted ? 'Bật âm thanh lò sưởi' : 'Tắt tiếng lò sưởi'}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                audio.muted
                  ? 'border-[#ff5a5e]/45 bg-[#ff5a5e]/15 text-[#ff5a5e]'
                  : 'border-[#ffd47e]/45 bg-[#241318] text-[#ffd47e] hover:border-[#ffd47e]'
              }`}
            >
              {audio.muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Đã tắt tiếng</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Âm thanh bật</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Fireplace Stage (1200x760 proportional on lg+) */}
        <div className="relative min-h-[600px] w-full pb-12 pt-36 sm:min-h-[660px] sm:pt-40 lg:aspect-[1200/760] lg:min-h-0 lg:p-0">
          <FireplaceRoomBackdrop settings={settings} allOpened={allOpened} />
          <HearthAtmosphereCanvas settings={settings} celebrationTrigger={celebrationTrigger} />

          {/* 4 Spring-Physics Petite Stockings Perched Along the Fireplace Mantel */}
          <div className="relative z-30 mx-auto grid w-full max-w-[320px] grid-cols-2 justify-items-center gap-x-3 gap-y-4 px-2 sm:max-w-[360px] sm:gap-x-5 lg:absolute lg:inset-x-0 lg:top-[30.2%] lg:max-w-[60%] lg:grid-cols-4 lg:gap-x-3 lg:px-0">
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
                <span>
                  Bốn lá thư Giáng Sinh đã mở trọn vẹn ✦ Đèn cầu vồng đang tỏa sáng!
                </span>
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
      </div>

      {/* Bottom Sticky 8-Control Live Dock */}
      <HearthControlsDock
        settings={settings}
        volume={audio.volume}
        isExporting={isExporting}
        onUpdateSettings={handleUpdateSettings}
        onVolumeChange={(v) => christmasAudio.setVolume(v)}
        onReset={handleReset}
        onRandomize={handleRandomize}
        onExportPng={handleExportPng}
      />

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
