import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Check, ChevronLeft, ChevronRight, Copy, Sparkles, X } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { WishCardData, WishCardTheme } from '../../types/christmas';
import { ENVELOPE_THEME_CONFIG, type EnvelopeState } from '../EnvelopeLetter';
import {
  CardCornerFiligree,
  NoelPostageStamp,
  OpenedCardBookmark,
  WaxSealEmblem,
} from '../WishCardOrnaments';
import { HEARTH_PALETTE } from './fireplaceConfig';

const SEAL_PALETTE: Record<WishCardTheme, { bg: string; ring: string; ink: string }> = {
  'red-velvet': { bg: '#9e141a', ring: '#d4af37', ink: '#fff7d6' },
  emerald: { bg: '#0c5d41', ring: '#d4af37', ink: '#fff7d6' },
  'champagne-gold': { bg: '#b88824', ring: '#fff3c4', ink: '#291704' },
  'snow-pine': { bg: '#1e4b85', ring: '#93c5fd', ink: '#eff6ff' },
};

interface HearthLetterModalProps {
  cards: WishCardData[];
  activeIndex: number | null;
  originRect?: DOMRect | null;
  openedIds: string[];
  recipientName?: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

/**
 * Restored 6-step 3D GSAP Envelope-from-Stocking extraction & tri-fold parchment reveal modal:
 * 1. Sealed opaque envelope pulls vertically out of the clicked mantel stocking & rotates horizontal
 * 2. Wax seal dissolves as top triangular flap rotates open 180deg (with z-index swap past 90deg)
 * 3. Cream letter slides up from inside the opaque V-pocket without see-through overlap
 * 4. Envelope slips away while letter flies cleanly to center screen over blurred backdrop
 * 5. Two folded cover wings peel open 3D (`-175deg` & `+175deg`), revealing full Vietnamese letter
 * 6. Reverses smoothly when closed, while supporting instant Prev/Next navigation between letters
 */
export function HearthLetterModal({
  cards,
  activeIndex,
  originRect = null,
  openedIds,
  recipientName = '',
  onClose,
  onSelectIndex,
}: HearthLetterModalProps) {
  const reducedMotion = useReducedMotion();
  const flapGradId = useId();

  const [renderedIndex, setRenderedIndex] = useState<number | null>(activeIndex);
  const [phase, setPhase] = useState<EnvelopeState>(() =>
    activeIndex !== null ? 'opened' : 'closed'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const prevActiveRef = useRef<number | null>(null);
  const originRectRef = useRef<DOMRect | null>(originRect);
  originRectRef.current = originRect;

  // Refs for 3D animated stages
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const envelopeStageRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const waxSealRef = useRef<HTMLDivElement | null>(null);
  const inlineLetterRef = useRef<HTMLDivElement | null>(null);

  const portalLetterRef = useRef<HTMLDivElement | null>(null);
  const paperSheetRef = useRef<HTMLDivElement | null>(null);
  const wingsOverlayRef = useRef<HTMLDivElement | null>(null);
  const topWingRef = useRef<HTMLDivElement | null>(null);
  const bottomWingRef = useRef<HTMLDivElement | null>(null);
  const letterContentRef = useRef<HTMLDivElement | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < cards.length;
  const displayIndex = isOpen ? activeIndex : renderedIndex;
  const isPortalVisible = displayIndex !== null && displayIndex >= 0 && displayIndex < cards.length;
  const card = isPortalVisible ? cards[displayIndex] : null;
  const palette = card ? ENVELOPE_THEME_CONFIG[card.theme] : ENVELOPE_THEME_CONFIG['red-velvet'];
  const trimmedRecipient = recipientName.trim();

  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const playOpenSequence = useCallback(() => {
    const backdrop = backdropRef.current;
    const stage = envelopeStageRef.current;
    const flap = flapRef.current;
    const seal = waxSealRef.current;
    const inlineLetter = inlineLetterRef.current;
    const portalLetter = portalLetterRef.current;
    const paperSheet = paperSheetRef.current;
    const wingsOverlay = wingsOverlayRef.current;
    const topWing = topWingRef.current;
    const bottomWing = bottomWingRef.current;
    const contentEl = letterContentRef.current;

    timelineRef.current?.kill();
    timelineRef.current = null;

    if (
      reducedMotion ||
      !backdrop ||
      !stage ||
      !flap ||
      !inlineLetter ||
      !portalLetter ||
      !paperSheet ||
      !topWing ||
      !bottomWing
    ) {
      if (backdrop) gsap.set(backdrop, { opacity: 1 });
      if (stage) gsap.set(stage, { opacity: 0 });
      if (portalLetter) gsap.set(portalLetter, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0 });
      if (paperSheet) gsap.set(paperSheet, { scaleY: 1 });
      if (wingsOverlay) gsap.set(wingsOverlay, { display: 'none' });
      if (topWing) gsap.set(topWing, { rotationX: -175, opacity: 0 });
      if (bottomWing) gsap.set(bottomWing, { rotationX: 175, opacity: 0 });
      if (contentEl) gsap.set(contentEl, { opacity: 1, y: 0 });
      setPhase('opened');
      return;
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const envW = Math.min(vw * 0.82, 320);

    // Measure clicked stocking origin on screen so the envelope literally extracts from it
    const rect = originRectRef.current;
    const hasRect = Boolean(rect && rect.width > 0 && rect.height > 0);
    const startX = hasRect && rect ? rect.left + rect.width / 2 - vw / 2 : 0;
    const startY = hasRect && rect ? rect.top + rect.height * 0.25 - vh / 2 : -vh * 0.14;
    const startScale =
      hasRect && rect ? Math.max(0.32, Math.min(0.56, rect.width / (envW * 0.72))) : 0.42;

    const stageRestY = Math.min(vh * 0.08, 64);
    const portalStartScale = Math.max(0.45, Math.min(0.62, envW / Math.min(vw * 0.92, 672)));

    setPhase('opening');

    // Initial closed tucked pose inside clicked stocking
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(stage, {
      x: startX,
      y: startY,
      scale: startScale,
      rotation: -84,
      opacity: 1,
      zIndex: 42,
    });
    gsap.set(flap, { rotationX: 0, zIndex: 40 });
    if (seal) gsap.set(seal, { opacity: 1, scale: 1 });
    gsap.set(inlineLetter, { yPercent: 0, zIndex: 25, opacity: 0 });

    gsap.set(portalLetter, {
      opacity: 0,
      x: 0,
      y: stageRestY - envW * 0.74,
      scale: portalStartScale,
      rotation: -3,
    });
    gsap.set(paperSheet, { scaleY: 0.72 });
    if (wingsOverlay) gsap.set(wingsOverlay, { display: 'block' });
    gsap.set(topWing, { rotationX: 0, opacity: 1 });
    gsap.set(bottomWing, { rotationX: 0, opacity: 1 });
    if (contentEl) gsap.set(contentEl, { opacity: 0, y: 10 });

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        setPhase('opened');
      },
      onReverseComplete: () => {
        timelineRef.current = null;
        setRenderedIndex(null);
        setPhase('closed');
      },
    });

    // Bước 0 (0.00 -> 0.50s): Rút bì thư dọc khỏi tất trên lò sưởi & xoay ngang ở trung tâm
    tl.to(
      stage,
      {
        x: 0,
        y: startY - 36,
        rotation: -18,
        scale: 0.85,
        duration: 0.24,
        ease: 'power2.out',
        force3D: true,
      },
      0
    );
    tl.to(
      stage,
      {
        y: stageRestY,
        rotation: 0,
        scale: 1,
        duration: 0.3,
        ease: 'power2.inOut',
        force3D: true,
      },
      0.22
    );
    tl.to(backdrop, { opacity: 0.55, duration: 0.48, ease: 'none' }, 0.05);

    // Bước 1 (0.48 -> 1.04s): Con dấu tan nhẹ & nắp tam giác bật mở 180deg (đổi z-index tại 90deg)
    if (seal) {
      tl.to(seal, { opacity: 0, scale: 0.55, duration: 0.2, ease: 'power2.out' }, 0.48);
    }
    tl.to(
      flap,
      { rotationX: 180, duration: 0.56, ease: 'power2.inOut', force3D: true },
      0.48
    );
    tl.set(flap, { zIndex: 15 }, 0.76);

    // Bước 2 (0.88 -> 1.48s): Tờ thư kem trượt lên từ trong khe V đục và thoát khỏi miệng bì thư
    tl.to(inlineLetter, { opacity: 1, duration: 0.14, ease: 'none' }, 0.84);
    tl.to(
      inlineLetter,
      { yPercent: -58, duration: 0.44, ease: 'power1.out', force3D: true },
      0.92
    );
    tl.to(
      inlineLetter,
      { yPercent: -108, duration: 0.24, ease: 'power2.inOut', force3D: true },
      1.36
    );
    tl.set(inlineLetter, { zIndex: 55 }, 1.56);

    // Bước 3 & 4 (1.60 -> 2.18s): Bì thư trượt xuống mờ dần, thư bay ra giữa màn hình & phủ blur full
    tl.set(inlineLetter, { opacity: 0 }, 1.6);
    tl.set(portalLetter, { opacity: 1 }, 1.6);
    tl.to(
      stage,
      { y: stageRestY + 72, opacity: 0, duration: 0.52, ease: 'power2.in', force3D: true },
      1.6
    );
    tl.to(backdrop, { opacity: 1, duration: 0.56, ease: 'none' }, 1.6);
    tl.to(
      portalLetter,
      {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 0.62,
        ease: 'power3.out',
        force3D: true,
      },
      1.6
    );

    // Bước 5 (2.14 -> 2.74s): Duỗi thân giấy & lật mở hai cánh giấy gập trên/dưới, rồi hiện nội dung
    tl.to(
      paperSheet,
      { scaleY: 1, duration: 0.5, ease: 'power2.out', force3D: true },
      2.14
    );
    tl.to(
      topWing,
      { rotationX: -175, opacity: 0, duration: 0.46, ease: 'power2.out', force3D: true },
      2.14
    );
    tl.to(
      bottomWing,
      { rotationX: 175, opacity: 0, duration: 0.46, ease: 'power2.out', force3D: true },
      2.28
    );
    if (wingsOverlay) {
      tl.set(wingsOverlay, { display: 'none' }, 2.75);
    }
    if (contentEl) {
      tl.to(contentEl, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, 2.42);
    }

    timelineRef.current = tl;
    tl.timeScale(1).play();
  }, [reducedMotion]);

  // Orchestrate open, instant Prev/Next switch, and reverse-fold close
  useLayoutEffect(() => {
    const prev = prevActiveRef.current;
    prevActiveRef.current = activeIndex;

    if (activeIndex !== null) {
      setRenderedIndex(activeIndex);
      if (prev === null) {
        // Fresh open from fireplace stocking (also handles reopening during a closing reverse)
        playOpenSequence();
      } else if (prev !== activeIndex && letterContentRef.current && !reducedMotion) {
        // Snappy paper crossfade when paging Prev/Next while already open
        gsap.fromTo(
          letterContentRef.current,
          { opacity: 0.35, y: 5 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }
        );
      }
      return;
    }

    // Transitioning closed (`activeIndex === null`)
    if (prev !== null && renderedIndex !== null) {
      if (reducedMotion || !timelineRef.current) {
        timelineRef.current?.kill();
        timelineRef.current = null;
        setRenderedIndex(null);
        setPhase('closed');
      } else {
        setPhase('closing');
        timelineRef.current.timeScale(1.38).reverse();
      }
    }
  }, [activeIndex, playOpenSequence, reducedMotion, renderedIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + cards.length) % cards.length);
      } else if (e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % cards.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, cards.length, isOpen, onClose, onSelectIndex]);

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

  const handleCopy = async (target: WishCardData) => {
    const salutation = trimmedRecipient ? `Gửi ${trimmedRecipient},\n` : '';
    const text = `${salutation}${target.wishHeading}\n${target.wishVi}\nĐiều ước: ${target.wishGift}\n"${target.wishEn}"\n— ${target.signature}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        ok = legacyCopy(text);
      }
    } catch {
      ok = legacyCopy(text);
    }
    if (ok) {
      setCopiedId(target.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const modalContent = (
    <div
      aria-hidden={!isOpen}
      onClick={isOpen ? onClose : undefined}
      style={{ perspective: '1200px' }}
      className={
        isPortalVisible
          ? `fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${
              isOpen ? '' : 'pointer-events-none'
            }`
          : 'invisible pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6'
      }
    >
      {/* Dim Blurred Backdrop */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        style={{
          opacity: reducedMotion ? (isOpen ? 1 : 0) : 0,
          willChange: 'opacity',
        }}
      />

      {card && (
        <>
          {/* Floating 3D Opaque Envelope Stage (Step 0 -> Step 3) */}
          <div
            ref={envelopeStageRef}
            aria-hidden="true"
            data-hearth-envelope-stage="true"
            style={{
              width: 'min(82vw, 320px)',
              perspective: '1000px',
              willChange: 'transform, opacity',
              zIndex: 42,
              opacity: reducedMotion ? 0 : 1,
            }}
            className="pointer-events-none fixed aspect-[320/220] select-none"
          >
            {/* Layer 1: Solid opaque envelope back */}
            <div
              className={`pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border ${palette.border}`}
              style={{ backgroundColor: palette.backFill, zIndex: 10 }}
            />

            {/* Layer 2: Cream parchment preview rising inside V-pocket before clearing mouth */}
            <div
              ref={inlineLetterRef}
              style={{
                backgroundColor: HEARTH_PALETTE.cream,
                willChange: 'transform, opacity',
                zIndex: 25,
                opacity: 0,
              }}
              className={`pointer-events-none absolute inset-x-4 bottom-3 top-4 flex flex-col items-center justify-center rounded-xl border ${palette.paperBorder} p-3 text-center shadow-[0_10px_28px_rgba(0,0,0,0.42)]`}
            >
              <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#D4AF37]/40" />
              <span className="text-[7px] font-bold uppercase tracking-[0.22em] text-[#7c3a28]">
                {card.label} · {card.coverTitle}
              </span>
              <p className="mt-0.5 font-editorial text-sm font-bold text-[#1e110a]">
                {card.wishHeading}
              </p>
              <p className="mt-0.5 font-script text-sm text-[#7A4E15]">{card.coverTitle}</p>
            </div>

            {/* Layer 3: Solid opaque front V-pocket (pure SVG polygons, no border cut) */}
            <div
              style={{ zIndex: 30 }}
              className="pointer-events-none absolute inset-[1px] overflow-hidden rounded-[15px]"
            >
              <svg viewBox="0 0 320 220" preserveAspectRatio="none" className="h-full w-full">
                <polygon points="0,0 160,118 0,220" fill={palette.pocketShade} />
                <polygon points="320,0 160,118 320,220" fill={palette.pocketShade} />
                <polygon points="0,220 160,104 320,220" fill={palette.pocketFill} />
                <polyline
                  points="0,0 160,118 320,0"
                  fill="none"
                  stroke="#D4AF37"
                  strokeOpacity="0.48"
                  strokeWidth="1.2"
                />
                <polyline
                  points="0,220 160,104 320,220"
                  fill="none"
                  stroke="#F6E29D"
                  strokeOpacity="0.44"
                  strokeWidth="1.2"
                />
              </svg>
              <CardCornerFiligree toneClass="text-[#F6E29D]/55" />
            </div>

            {/* Layer 4: Triangular 3D Top Flap */}
            <div
              ref={flapRef}
              style={{
                transformOrigin: 'top center',
                transformStyle: 'preserve-3d',
                willChange: 'transform',
                zIndex: 40,
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[56%] rounded-t-2xl"
            >
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className="h-full w-full overflow-hidden rounded-t-2xl"
              >
                <svg viewBox="0 0 320 124" preserveAspectRatio="none" className="h-full w-full">
                  <defs>
                    <linearGradient id={flapGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={palette.flapFill} />
                      <stop offset="100%" stopColor={palette.pocketShade} />
                    </linearGradient>
                  </defs>
                  <polygon points="0,0 320,0 160,122" fill={`url(#${flapGradId})`} />
                  <polyline
                    points="1,1 160,121 319,1"
                    fill="none"
                    stroke="#F6E29D"
                    strokeOpacity="0.62"
                    strokeWidth="1.4"
                  />
                </svg>
              </div>
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateX(180deg)',
                }}
                className="absolute inset-0 h-full w-full overflow-hidden rounded-t-2xl"
              >
                <svg viewBox="0 0 320 124" preserveAspectRatio="none" className="h-full w-full">
                  <polygon points="0,124 320,124 160,2" fill="#EBD7AE" />
                  <polyline
                    points="2,122 160,4 318,122"
                    fill="none"
                    stroke="#B88920"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>
            </div>

            {/* Wax Seal */}
            <div
              ref={waxSealRef}
              style={{
                zIndex: 45,
                willChange: 'transform, opacity',
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute left-1/2 top-[48%]"
            >
              <WaxSealEmblem theme={card.theme} />
            </div>
          </div>

          {/* Centered Unfolding Hearth Parchment Dialog */}
          <div
            ref={portalLetterRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Bức thư bên lò sưởi: ${card.wishHeading}`}
            data-letter-phase={phase}
            onClick={(e) => e.stopPropagation()}
            style={{
              transformStyle: 'preserve-3d',
              willChange: 'transform, opacity',
            }}
            className="relative z-10 w-full max-w-2xl"
          >
            <div
              ref={paperSheetRef}
              style={{
                transformOrigin: 'center center',
                transformStyle: 'preserve-3d',
                willChange: 'transform',
              }}
              className={`relative rounded-[28px] border-2 ${palette.border} ${palette.outerFrameBg} p-2 shadow-[0_32px_80px_rgba(0,0,0,0.85),0_0_45px_rgba(255,180,84,0.24)] sm:p-2.5`}
            >
              {/* Parchment Sheet Frame */}
              <div
                style={{ backgroundColor: HEARTH_PALETTE.cream }}
                className="relative rounded-[20px] border border-[#D4AF37]/50 bg-[radial-gradient(circle_at_85%_12%,rgba(255,212,126,0.28),transparent_48%),linear-gradient(180deg,#fffaf0_0%,#f6e8cf_100%)] text-[#2b1810]"
              >
                {/* Isolated Non-Scrolling Wing Overlay (hidden cleanly once unfolded so wings never add ghost scrollHeight) */}
                <div
                  ref={wingsOverlayRef}
                  aria-hidden="true"
                  style={{ perspective: '1100px' }}
                  className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-[20px]"
                >
                  <div
                    ref={topWingRef}
                    style={{
                      transformOrigin: 'top center',
                      backfaceVisibility: 'hidden',
                      willChange: 'transform, opacity',
                    }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[20px] border-b border-[#D4AF37]/40 bg-[linear-gradient(180deg,#F5E8CD_0%,#EAD6B1_100%)] shadow-[0_8px_18px_rgba(0,0,0,0.12)]"
                  >
                    <div className="flex h-full items-center justify-center">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#8B0000]/75">
                        Bên Lò Sưởi Ấm · 2026
                      </span>
                    </div>
                  </div>

                  <div
                    ref={bottomWingRef}
                    style={{
                      transformOrigin: 'bottom center',
                      backfaceVisibility: 'hidden',
                      willChange: 'transform, opacity',
                    }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-[20px] border-t border-[#D4AF37]/40 bg-[linear-gradient(0deg,#F5E8CD_0%,#EAD6B1_100%)] shadow-[0_-8px_18px_rgba(0,0,0,0.12)]"
                  >
                    <div className="flex h-full items-center justify-center">
                      <span className="font-editorial text-sm italic text-[#7A4E15]/80">
                        {card.coverTitle}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scroll viewport (compact typography avoids mobile overflow altogether; inner relative box keeps ornaments attached if zoomed) */}
                <div className="max-h-[calc(90dvh-24px)] overflow-y-auto overflow-x-hidden rounded-[20px]">
                  <div className="relative mb-1 px-4 pb-5 pt-4 sm:px-7 sm:py-6">
                    {/* Decorative Corner Filigree & Bookmark Sized to Full Parchment Sheet */}
                    <div className="pointer-events-none absolute inset-2.5 rounded-[16px] border border-[#b88920]/35" />
                    <CardCornerFiligree toneClass="text-[#B88920]/40" />
                    <OpenedCardBookmark theme={card.theme} />

                    <div ref={letterContentRef} className="relative z-10">
                      {/* Header: Theme Wax Seal + Playfair Heading + Stamp + Close */}
                      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <div
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 shadow-md sm:h-11 sm:w-11"
                            style={{
                              backgroundColor: SEAL_PALETTE[card.theme].bg,
                              borderColor: SEAL_PALETTE[card.theme].ring,
                              color: SEAL_PALETTE[card.theme].ink,
                            }}
                          >
                            <span className="text-sm font-bold sm:text-base">{card.symbol}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[#7c3a28] sm:text-[10px] sm:tracking-[0.22em]">
                              {card.label} · {card.coverTitle}
                            </span>
                            <h3 className="mt-0.5 font-editorial text-lg font-bold leading-tight text-[#1e110a] sm:text-2xl">
                              {card.wishHeading}
                            </h3>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <NoelPostageStamp theme={card.theme} />
                          <button
                            type="button"
                            tabIndex={isOpen ? 0 : -1}
                            onClick={onClose}
                            aria-label="Đóng bức thư"
                            className="rounded-full border border-[#7c3a28]/35 bg-[#fffdf7] p-1.5 text-[#7c3a28] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3a28] sm:p-2"
                          >
                            <X className="h-4 w-4" strokeWidth={1.8} />
                          </button>
                        </div>
                      </div>

                      <div className="my-2.5 h-px bg-gradient-to-r from-[#d4af37]/80 via-[#7c3a28]/25 to-transparent sm:my-3" />

                      {trimmedRecipient && (
                        <p className="mb-1.5 font-script text-xl font-semibold text-[#8b0000] sm:text-2xl">
                          Gửi tặng {trimmedRecipient},
                        </p>
                      )}

                      {/* ~130-Word Hearth Letter Copy in Cormorant Garamond */}
                      <p className="font-cormorant text-[15px] font-medium leading-[1.46] text-[#2e1b12] sm:text-[17.5px] sm:leading-[1.56]">
                        {card.wishVi}
                      </p>

                      {/* Accompanying Wish Callout */}
                      <div className="mt-2.5 rounded-xl border border-[#d4af37]/55 bg-[#fffdf7]/72 px-3.5 py-2 shadow-sm sm:mt-3 sm:px-4 sm:py-2.5">
                        <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#7c3a28] sm:text-[10px]">
                          <Sparkles className="h-3 w-3 text-[#d4af37]" />
                          <span>Điều ước gửi kèm</span>
                        </div>
                        <p className="mt-0.5 font-cormorant text-[14.5px] font-semibold italic leading-snug text-[#4a2614] sm:text-[16.5px]">
                          {card.wishGift}
                        </p>
                        <p className="mt-0.5 font-editorial text-[11px] italic text-[#7a5429] sm:text-xs">
                          &ldquo;{card.wishEn}&rdquo;
                        </p>
                      </div>

                      {/* Handwritten Signature & Copy Action */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#d4af37]/40 pt-2.5 sm:mt-3.5 sm:pt-3">
                        <div>
                          <span className="block font-script text-xl font-bold leading-none text-[#8b0000] sm:text-2xl">
                            {card.signature}
                          </span>
                          <span className="mt-1 block text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#7c582b] sm:text-[9px] sm:tracking-[0.2em]">
                            Bên Lò Sưởi Ấm · 2026
                          </span>
                        </div>

                        <button
                          type="button"
                          tabIndex={isOpen ? 0 : -1}
                          onClick={() => void handleCopy(card)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d4af37]/60 bg-gradient-to-r from-[#8b0000] to-[#7c3a28] px-3 py-1.5 text-[11px] font-medium text-[#fffdf7] shadow-sm transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b0000] sm:px-3.5 sm:text-xs"
                        >
                          {copiedId === card.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#3ecf8e]" />
                              <span>Đã sao chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#ffd47e]" />
                              <span>Sao chép lời chúc</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Footer Prev/Next Buttons + Progress Dots */}
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#d4af37]/30 pt-2.5 sm:mt-3.5 sm:pt-3">
                        <button
                          type="button"
                          tabIndex={isOpen ? 0 : -1}
                          onClick={() =>
                            onSelectIndex((((displayIndex ?? 0) - 1) + cards.length) % cards.length)
                          }
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#7c3a28]/30 bg-[#fffdf7] px-2.5 py-1 text-[11px] font-semibold text-[#5a291a] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7] sm:px-3 sm:py-1.5 sm:text-xs"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          <span>Thư trước</span>
                        </button>

                        <div className="flex items-center gap-1.5 sm:gap-2" aria-label="Tiến độ đọc 4 lá thư">
                          {cards.map((c, idx) => {
                            const isActive = idx === displayIndex;
                            const done = openedIds.includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                aria-label={`Chọn ${c.coverTitle}`}
                                onClick={() => onSelectIndex(idx)}
                                className={`h-2 rounded-full transition-all sm:h-2.5 ${
                                  isActive
                                    ? 'w-5 bg-[#7c3a28] sm:w-7'
                                    : done
                                      ? 'w-2 bg-[#3ecf8e] sm:w-2.5'
                                      : 'w-2 bg-[#d4af37]/45 hover:bg-[#d4af37] sm:w-2.5'
                                }`}
                              />
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          tabIndex={isOpen ? 0 : -1}
                          onClick={() => onSelectIndex(((displayIndex ?? 0) + 1) % cards.length)}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#7c3a28]/30 bg-[#fffdf7] px-2.5 py-1 text-[11px] font-semibold text-[#5a291a] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7] sm:px-3 sm:py-1.5 sm:text-xs"
                        >
                          <span>Thư sau</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  // Hidden accessible copy buttons when modal is closed remain compatible with tabIndex=-1 queries
  const hiddenCopyFallback = !isOpen && (
    <div aria-hidden="true" className="hidden">
      {cards.map((c) => (
        <button key={c.id} type="button" tabIndex={-1} onClick={() => void handleCopy(c)}>
          Sao chép lời chúc {c.coverTitle}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {hiddenCopyFallback}
      {typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent}
    </>
  );
}
