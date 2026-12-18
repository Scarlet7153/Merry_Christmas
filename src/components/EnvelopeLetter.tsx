import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Sparkles, X } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { WishCardTheme } from '../types/christmas';
import { CardCornerFiligree, NoelPostageStamp, WaxSealEmblem } from './WishCardOrnaments';

export type EnvelopeState = 'closed' | 'opening' | 'opened' | 'closing';

/**
 * Centralized Timeline & Visual Configuration (easy to customize duration, easing, sizes, and colors).
 */
export const ENVELOPE_TIMELINE_CONFIG = {
  // Step 1 (0.0s -> 0.6s): Triangular envelope flap rotates X from 0 -> 180deg; passes 90deg at 0.3s to swap z-index
  flapDuration: 0.6,
  flapZSwapAt: 0.3,
  // Step 2 (0.5s -> 1.2s): Letter slides upward out of the V-cut envelope pocket
  slideStart: 0.5,
  slideDuration: 0.7,
  // Step 3 (1.2s -> 1.4s): Letter z-index raises cleanly above front envelope pocket
  letterZRaiseAt: 1.2,
  // Step 4 & 5 (1.4s -> 2.2s): Parallel flight to center screen + backdrop fade-in + envelope exit down
  flyStart: 1.4,
  flyDuration: 0.8,
  // Step 6 (2.2s -> 2.9s): Tri-fold letter unfolds top & bottom panels (stagger 0.15s) then reveals text
  unfoldStart: 2.2,
  unfoldDuration: 0.48,
  unfoldStagger: 0.15,
  paperColor: '#fdf8ee',
} as const;

export const ENVELOPE_THEME_CONFIG: Record<
  WishCardTheme,
  {
    envelopeSurface: string;
    backFill: string;
    pocketFill: string;
    flapFill: string;
    border: string;
    accentText: string;
    paperBorder: string;
  }
> = {
  'red-velvet': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_30%_20%,#a61515_0%,#8B0000_58%,#4c0303_100%)]',
    backFill: '#4A0404',
    pocketFill: '#7D0606',
    flapFill: '#A21313',
    border: 'border-[#D4AF37]/65',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/55',
  },
  emerald: {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_70%_20%,#0b6b52_0%,#064E3B_60%,#032b20_100%)]',
    backFill: '#022219',
    pocketFill: '#054434',
    flapFill: '#09674F',
    border: 'border-[#D4AF37]/60',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/50',
  },
  'champagne-gold': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_35%_25%,#e7c96b_0%,#C99F2E_58%,#7c5c0e_100%)]',
    backFill: '#614507',
    pocketFill: '#B3881E',
    flapFill: '#D8AC3B',
    border: 'border-[#FFFDF7]/65',
    accentText: 'text-[#FFFDF7]',
    paperBorder: 'border-[#8B0000]/40',
  },
  'snow-pine': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_60%_20%,#163257_0%,#0A1E38_60%,#051020_100%)]',
    backFill: '#040C18',
    pocketFill: '#0C213D',
    flapFill: '#143259',
    border: 'border-[#F6E29D]/55',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/50',
  },
};

export interface EnvelopeLetterProps {
  /** Main letter heading displayed inside the unfolded letter sheet */
  title: string;
  /** Primary body copy of the letter (supports accented Vietnamese characters) */
  content: string;
  /** Optional italic English or secondary quote displayed in the bottom fold */
  subtitleEn?: string;
  /** Small eyebrow label above the letter heading */
  badgeLabel?: string;
  /** Title displayed on the closed envelope cover */
  coverTitle?: string;
  /** Subtitle displayed below the cover title */
  coverSubtitle?: string;
  /** Handwritten signature printed in the bottom fold */
  signature?: string;
  /** Optional recipient greeting ("Gửi tặng <name>,") */
  recipientName?: string;
  /** Visual color preset */
  theme?: WishCardTheme;
  /** Optional controlled open state (uncontrolled if omitted) */
  isOpen?: boolean;
  /** Callback fired when the state machine completes opening or closing */
  onOpenChange?: (open: boolean) => void;
  /** Optional hook fired immediately when user initiates opening or closing */
  onPhaseChange?: (phase: EnvelopeState) => void;
  /** Custom button aria-label (defaults to "Mở thư") */
  buttonAriaLabel?: string;
  /** Custom close aria-label */
  closeAriaLabel?: string;
  /** Optional small emblem rendered in top letter header */
  renderHeaderEmblem?: () => ReactNode;
  /** Optional extra action buttons rendered inside bottom letter footer (e.g. Copy button) */
  renderFooterActions?: (ctx: { isAccessibleOpen: boolean }) => ReactNode;
  /** Dims inactive envelopes subtly when another letter is active */
  dimmed?: boolean;
}

/**
 * Pure helper computing seamless viewport flight start coordinates & responsive scale
 * from an inline letter's bounding box so mobile vertical 360px and desktop both frame cleanly.
 */
export function computeLetterFlightMetrics(
  rect: { left: number; top: number; width: number; height: number },
  viewportW: number,
  viewportH: number
): { startX: number; startY: number; targetScale: number } {
  const safeW = rect.width > 0 ? rect.width : 288;
  const safeH = rect.height > 0 ? rect.height : 176;
  const curCenterX = rect.left + safeW / 2;
  // At t=1.4s the letter has slid upward by 60% of its height out of the pocket
  const curCenterY = rect.top + safeH / 2 - safeH * 0.6;

  const startX = rect.width > 0 ? curCenterX - viewportW / 2 : 0;
  const startY = rect.width > 0 ? curCenterY - viewportH / 2 : 80;

  // Responsive target scale: grows toward ~1.65x while capping inside mobile 360px viewport
  const unfoldedEstimateH = safeH * 2.25;
  const maxByWidth = (viewportW * 0.9) / safeW;
  const maxByHeight = (viewportH * 0.86) / unfoldedEstimateH;
  const targetScale = Math.max(1.0, Math.min(1.62, maxByWidth, maxByHeight));

  return { startX, startY, targetScale };
}

/**
 * Interactive 3D Envelope-to-Letter component implementing a strict 6-step animation timeline
 * (~2.9s open / reverse on close) with `closed -> opening -> opened -> closing -> closed` locking,
 * GPU-friendly 3D CSS transforms via GSAP, and full `prefers-reduced-motion` support.
 */
export function EnvelopeLetter({
  title,
  content,
  subtitleEn,
  badgeLabel = 'Noel Atelier · 2026',
  coverTitle,
  coverSubtitle,
  signature = 'With Warmth & Magic',
  recipientName = '',
  theme = 'red-velvet',
  isOpen: controlledOpen,
  onOpenChange,
  onPhaseChange,
  buttonAriaLabel = 'Mở thư',
  closeAriaLabel = 'Đóng bức thư',
  renderHeaderEmblem,
  renderFooterActions,
  dimmed = false,
}: EnvelopeLetterProps) {
  const reducedMotion = useReducedMotion();
  const flapGradId = useId();
  const palette = ENVELOPE_THEME_CONFIG[theme];
  const trimmedRecipient = recipientName.trim();

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const resolvedOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;

  const [phase, setPhase] = useState<EnvelopeState>(() =>
    resolvedOpen ? 'opened' : 'closed'
  );
  const phaseRef = useRef<EnvelopeState>(phase);
  phaseRef.current = phase;

  const updatePhase = useCallback(
    (next: EnvelopeState) => {
      phaseRef.current = next;
      setPhase(next);
      onPhaseChange?.(next);
    },
    [onPhaseChange]
  );

  // Refs for animated 3D envelope & portal letter elements
  const envelopeShellRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const waxSealRef = useRef<HTMLDivElement | null>(null);
  const inlineLetterRef = useRef<HTMLDivElement | null>(null);

  const portalBackdropRef = useRef<HTMLDivElement | null>(null);
  const portalLetterRef = useRef<HTMLDivElement | null>(null);
  const topFoldRef = useRef<HTMLDivElement | null>(null);
  const bottomFoldRef = useRef<HTMLDivElement | null>(null);
  const letterFadeGroupRef = useRef<HTMLDivElement | null>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const isLocked = phase === 'opening' || phase === 'closing';
  const isAccessibleOpen = phase === 'opening' || phase === 'opened';

  // Cleanup GSAP timeline on unmount
  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
    };
  }, []);

  // Build & play forward timeline from `closed` -> `opening` -> `opened`
  const startOpenSequence = useCallback(() => {
    if (phaseRef.current !== 'closed') return;
    updatePhase('opening');
    onOpenChange?.(true);

    if (reducedMotion) {
      updatePhase('opened');
      return;
    }

    const cfg = ENVELOPE_TIMELINE_CONFIG;
    const shell = envelopeShellRef.current;
    const flap = flapRef.current;
    const seal = waxSealRef.current;
    const inlineLetter = inlineLetterRef.current;
    const backdrop = portalBackdropRef.current;
    const portalLetter = portalLetterRef.current;
    const topFold = topFoldRef.current;
    const bottomFold = bottomFoldRef.current;
    const textGroup = letterFadeGroupRef.current;

    if (
      !shell ||
      !flap ||
      !inlineLetter ||
      !backdrop ||
      !portalLetter ||
      !topFold ||
      !bottomFold
    ) {
      updatePhase('opened');
      return;
    }

    timelineRef.current?.kill();

    const rect = inlineLetter.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const { startX, startY, targetScale } = computeLetterFlightMetrics(rect, vw, vh);

    // Initialize clean 3D starting transforms before playing
    gsap.set(flap, { rotationX: 0, zIndex: 40 });
    if (seal) gsap.set(seal, { opacity: 1, scale: 1 });
    gsap.set(inlineLetter, { yPercent: 0, zIndex: 20, opacity: 1 });
    gsap.set(shell, { y: 0, opacity: 1 });
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(portalLetter, {
      opacity: 0,
      x: startX,
      y: startY,
      scale: 1,
      rotation: -3,
    });
    gsap.set(topFold, { rotationX: -180 });
    gsap.set(bottomFold, { rotationX: 180 });
    if (textGroup) gsap.set(textGroup, { opacity: 0 });

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        updatePhase('opened');
      },
      onReverseComplete: () => {
        updatePhase('closed');
        onOpenChange?.(false);
        if (controlledOpen === undefined) {
          setUncontrolledOpen(false);
        }
      },
    });

    // BƯỚC 1 (0.0s -> 0.6s): Nắp bì thư mở rotateX(0 -> 180deg); khi quá 90° (0.3s) đưa z-index xuống dưới thư
    if (seal) {
      tl.to(seal, { opacity: 0, scale: 0.55, duration: 0.22, ease: 'power2.out' }, 0);
    }
    tl.to(
      flap,
      { rotationX: 180, duration: cfg.flapDuration, ease: 'power2.inOut', force3D: true },
      0
    );
    tl.set(flap, { zIndex: 10 }, cfg.flapZSwapAt);

    // BƯỚC 2 (0.5s -> 1.2s): Bức thư trượt lên nhô 60% khỏi miệng túi chữ V
    tl.to(
      inlineLetter,
      { yPercent: -60, duration: cfg.slideDuration, ease: 'power2.out', force3D: true },
      cfg.slideStart
    );

    // BƯỚC 3 (1.2s -> 1.4s): Đổi z-index thư lên trên cùng (trên thân trước bì thư)
    tl.set(inlineLetter, { zIndex: 55 }, cfg.letterZRaiseAt);

    // BƯỚC 4 & 5 SONG SONG (1.4s -> 2.2s): Chuyển sang Portal bay ra giữa màn hình + Overlay fade-in + Bì thư trượt xuống mờ dần
    tl.set(inlineLetter, { opacity: 0 }, cfg.flyStart);
    tl.set(portalLetter, { opacity: 1 }, cfg.flyStart);

    tl.to(
      portalLetter,
      {
        x: 0,
        y: 0,
        scale: targetScale,
        rotation: 0,
        duration: cfg.flyDuration,
        ease: 'power3.out',
        force3D: true,
      },
      cfg.flyStart
    );
    tl.to(
      shell,
      { y: 52, opacity: 0, duration: cfg.flyDuration * 0.9, ease: 'power2.in' },
      cfg.flyStart
    );
    tl.to(
      backdrop,
      { opacity: 1, duration: cfg.flyDuration, ease: 'none' },
      cfg.flyStart
    );

    // BƯỚC 6 (2.2s -> 2.9s): Thư gấp 3 lần lượt mở cánh trên (-180->0) & cánh dưới (+180->0, stagger 0.15s) rồi hiện chữ
    tl.to(
      topFold,
      { rotationX: 0, duration: cfg.unfoldDuration, ease: 'power2.out', force3D: true },
      cfg.unfoldStart
    );
    tl.to(
      bottomFold,
      { rotationX: 0, duration: cfg.unfoldDuration, ease: 'power2.out', force3D: true },
      cfg.unfoldStart + cfg.unfoldStagger
    );
    if (textGroup) {
      tl.to(
        textGroup,
        { opacity: 1, duration: 0.28, ease: 'power2.out' },
        cfg.unfoldStart + cfg.unfoldStagger + 0.25
      );
    }

    timelineRef.current = tl;
    tl.play();
  }, [controlledOpen, onOpenChange, reducedMotion, updatePhase]);

  // Reverse the exact timeline to fold letter and tuck back inside envelope
  const startCloseSequence = useCallback(() => {
    if (phaseRef.current !== 'opened') return;
    updatePhase('closing');

    if (reducedMotion || !timelineRef.current) {
      updatePhase('closed');
      onOpenChange?.(false);
      if (controlledOpen === undefined) {
        setUncontrolledOpen(false);
      }
      return;
    }

    timelineRef.current.reverse();
  }, [controlledOpen, onOpenChange, reducedMotion, updatePhase]);

  // Sync external `isOpen` prop changes if caller resets/toggles from parent
  useLayoutEffect(() => {
    if (controlledOpen === undefined) return;
    if (controlledOpen && phaseRef.current === 'closed') {
      startOpenSequence();
    } else if (!controlledOpen && phaseRef.current === 'opened') {
      startCloseSequence();
    }
  }, [controlledOpen, startCloseSequence, startOpenSequence]);

  const handleOpenClick = () => {
    if (isLocked || phase !== 'closed') return;
    if (controlledOpen === undefined) {
      setUncontrolledOpen(true);
    }
    startOpenSequence();
  };

  const handleCloseClick = useCallback(() => {
    if (isLocked || phaseRef.current !== 'opened') return;
    startCloseSequence();
  }, [isLocked, startCloseSequence]);

  // Close with Escape key when fully opened
  useEffect(() => {
    if (phase !== 'opened') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCloseClick, phase]);

  // Portal Stage (Steps 4, 5, 6): Tri-fold letter floating cleanly over blurred dark overlay
  const portalOverlay = (
    <div
      aria-hidden={!isAccessibleOpen}
      onClick={phase === 'opened' ? handleCloseClick : undefined}
      className={
        isAccessibleOpen
          ? 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6'
          : 'invisible pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6'
      }
      style={{ perspective: '1200px' }}
    >
      {/* Bước 5 Overlay Backdrop: rgba(0,0,0,.62) + blur, fade-in 1.4s -> 2.2s */}
      <div
        ref={portalBackdropRef}
        aria-hidden="true"
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
        style={{
          opacity: reducedMotion ? (isAccessibleOpen ? 1 : 0) : 0,
          willChange: 'opacity',
          transition: reducedMotion ? 'opacity 0.2s ease' : undefined,
        }}
      />

      {/* Flying Tri-Fold Letter Wrapper */}
      <div
        ref={portalLetterRef}
        role="dialog"
        aria-modal={isAccessibleOpen ? 'true' : undefined}
        aria-label={`Nội dung thư: ${title}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform, opacity',
          width: 'min(78vw, 310px)',
        }}
        className={`relative z-10 flex flex-col items-stretch text-left ${
          reducedMotion
            ? isAccessibleOpen
              ? 'opacity-100 scale-100'
              : 'opacity-0'
            : ''
        }`}
      >
        <div
          className="relative flex flex-col"
          style={{ perspective: '1000px', transformStyle: 'preserve-3d' }}
        >
          {/* PANEL 1 (Cánh gấp trên): Header + Tem thư + Nút Đóng */}
          <div
            ref={topFoldRef}
            style={{
              transformOrigin: 'bottom center',
              transformStyle: 'preserve-3d',
              willChange: 'transform',
              backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
              transform: reducedMotion ? 'rotateX(0deg)' : undefined,
            }}
            className={`relative rounded-t-2xl border border-b-0 ${palette.paperBorder} px-4 pb-3 pt-4 text-[#2B1810] shadow-[0_-6px_24px_rgba(0,0,0,0.22)]`}
          >
            {/* Front inner printed header face */}
            <div style={{ backfaceVisibility: 'hidden' }}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-[#A57E36]/18 to-transparent"
              />
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {renderHeaderEmblem && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/45 bg-[#FFFDF7]">
                      {renderHeaderEmblem()}
                    </div>
                  )}
                  <div>
                    <span className="block text-[8px] font-semibold uppercase tracking-[0.2em] text-[#8B0000]">
                      {badgeLabel}
                    </span>
                    <h3 className="font-editorial text-sm font-bold leading-snug text-[#1E140E] sm:text-base">
                      {title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="scale-75 origin-right">
                    <NoelPostageStamp theme={theme} />
                  </div>
                  <button
                    type="button"
                    tabIndex={isAccessibleOpen ? 0 : -1}
                    onClick={handleCloseClick}
                    aria-label={closeAriaLabel}
                    className="rounded-full border border-[#D4AF37]/50 bg-[#FFFDF7] p-1 text-[#8B0000] shadow-sm transition-colors hover:bg-[#8B0000] hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            </div>

            {/* Outer folded paper back face seen while flying folded before unfold */}
            <div
              aria-hidden="true"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
                backgroundColor: '#F3E5C8',
              }}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-t-2xl border border-[#D4AF37]/45 p-3 text-center"
            >
              <span className="text-[8px] font-semibold uppercase tracking-[0.24em] text-[#8B0000]">
                Ateliers Noel · 2026
              </span>
              <span className="mt-1 font-editorial text-xs italic text-[#7A4E15]">
                {coverTitle ?? title}
              </span>
            </div>
          </div>

          {/* PANEL 2 (Thân thư giữa): Lời chào & Nội dung chính */}
          <div
            style={{
              backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
              boxShadow: '0 22px 48px rgba(0, 0, 0, 0.52)',
            }}
            className={`relative z-10 border-x ${palette.paperBorder} px-4 py-3 text-[#2B1810]`}
          >
            <div
              ref={letterFadeGroupRef}
              style={{ opacity: reducedMotion ? 1 : 1 }}
            >
              <div className="mb-2 h-px w-full bg-gradient-to-r from-[#D4AF37]/70 via-[#D4AF37]/25 to-transparent" />
              {trimmedRecipient && (
                <p className="mb-1 font-script text-base font-semibold text-[#8B0000]">
                  Gửi tặng {trimmedRecipient},
                </p>
              )}
              <p className="font-letter text-xs leading-relaxed text-[#352016] sm:text-[13px]">
                {content}
              </p>
            </div>
          </div>

          {/* PANEL 3 (Cánh gấp dưới - stagger 0.15s): Trích dẫn + Chữ ký + Nút thao tác */}
          <div
            ref={bottomFoldRef}
            style={{
              transformOrigin: 'top center',
              transformStyle: 'preserve-3d',
              willChange: 'transform',
              backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
              transform: reducedMotion ? 'rotateX(0deg)' : undefined,
            }}
            className={`relative rounded-b-2xl border border-t-0 ${palette.paperBorder} px-4 pb-4 pt-2.5 text-[#2B1810] shadow-[0_18px_36px_rgba(0,0,0,0.4)]`}
          >
            {/* Front inner footer face */}
            <div style={{ backfaceVisibility: 'hidden' }}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-[#A57E36]/18 to-transparent"
              />
              {subtitleEn && (
                <blockquote className="mb-2.5 rounded-r-lg border-l-2 border-[#D4AF37]/70 bg-[#FFFDF7]/80 px-2.5 py-1.5 font-editorial text-[11px] italic text-[#7A4E15]">
                  &ldquo;{subtitleEn}&rdquo;
                </blockquote>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4AF37]/30 pt-2.5">
                <span className="font-script text-base font-bold text-[#8B0000]">
                  {signature}
                </span>
                <div className="flex items-center gap-1.5">
                  {renderFooterActions?.({ isAccessibleOpen })}
                  <button
                    type="button"
                    tabIndex={isAccessibleOpen ? 0 : -1}
                    onClick={handleCloseClick}
                    className="rounded-full border border-[#8B0000]/30 bg-[#FFFDF7] px-2.5 py-1 text-[10px] font-semibold text-[#8B0000] transition-colors hover:bg-[#8B0000] hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
                  >
                    ✕ Đóng
                  </button>
                </div>
              </div>
            </div>

            {/* Outer folded paper back face */}
            <div
              aria-hidden="true"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
                backgroundColor: '#EFE0BF',
              }}
              className="pointer-events-none absolute inset-0 rounded-b-2xl border border-[#D4AF37]/40"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`relative flex justify-center transition-opacity duration-300 ${
        dimmed ? 'opacity-75' : 'opacity-100'
      }`}
    >
      {/* Responsive Envelope Shell (~320x220px ratio, floats gently when closed) */}
      <div
        ref={envelopeShellRef}
        className={`relative w-[min(82vw,360px)] aspect-[320/220] select-none ${
          phase === 'closed' && !reducedMotion ? 'envelope-float' : ''
        }`}
        style={{
          perspective: '1000px',
          willChange: 'transform, opacity',
        }}
      >
        <button
          type="button"
          tabIndex={phase === 'closed' ? 0 : -1}
          disabled={isLocked}
          onClick={handleOpenClick}
          aria-label={buttonAriaLabel}
          className="group relative h-full w-full rounded-2xl text-left shadow-[0_22px_45px_rgba(0,0,0,0.58)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Layer 1 (z-0): Thân sau bì thư (back) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-2xl border border-[#D4AF37]/45"
            style={{ backgroundColor: palette.backFill }}
          />

          {/* Layer 2 (z-20 -> z-55): Bức thư nằm bên trong (letter) trượt lên -60% khỏi miệng túi */}
          <div
            ref={inlineLetterRef}
            aria-hidden="true"
            style={{
              backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
              willChange: 'transform, opacity',
              zIndex: 20,
            }}
            className={`pointer-events-none absolute inset-x-4 bottom-3 top-4 flex flex-col items-center justify-center rounded-xl border ${palette.paperBorder} p-4 text-center shadow-[0_10px_28px_rgba(0,0,0,0.42)]`}
          >
            <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#D4AF37]/40" />
            <span className="text-[8px] font-bold uppercase tracking-[0.24em] text-[#8B0000]">
              {badgeLabel}
            </span>
            <p className="mt-1 font-editorial text-sm font-bold text-[#1E140E] sm:text-base">
              {title}
            </p>
            <p className="mt-1 font-script text-sm text-[#7A4E15]">
              {coverTitle ?? 'Thư Giáng Sinh'}
            </p>
          </div>

          {/* Layer 3 (z-30): Thân trước bì thư dạng chữ V hai cánh chéo (front) che thư */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-2xl border ${palette.border}`}
          >
            <svg viewBox="0 0 320 220" preserveAspectRatio="none" className="h-full w-full">
              {/* Left & right folded side wings + bottom pocket overlap */}
              <polygon points="0,0 160,116 0,220" fill={palette.pocketFill} fillOpacity="0.92" />
              <polygon points="320,0 160,116 320,220" fill={palette.pocketFill} fillOpacity="0.86" />
              <polygon points="0,220 160,104 320,220" fill={palette.pocketFill} />
              <polyline
                points="0,0 160,116 320,0"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <polyline
                points="0,220 160,104 320,220"
                fill="none"
                stroke="#F6E29D"
                strokeOpacity="0.42"
                strokeWidth="1.2"
              />
            </svg>

            <CardCornerFiligree toneClass="text-[#F6E29D]/55" />

            {/* Lower Pocket Title & "Chạm để mở" Hint */}
            <div className="absolute inset-x-0 bottom-3.5 flex flex-col items-center px-4 text-center">
              {coverTitle && (
                <p className={`font-display text-sm font-semibold tracking-[0.14em] sm:text-base ${palette.accentText}`}>
                  {coverTitle}
                </p>
              )}
              {coverSubtitle && (
                <p className="font-editorial text-[11px] italic text-[#FFFDF7]/85">
                  {coverSubtitle}
                </p>
              )}
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#F6E29D]/35 bg-[#071426]/80 px-3 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-[#FFFDF7]/90 transition-colors group-hover:border-[#F6E29D] group-hover:text-[#F6E29D]">
                <Sparkles className="h-2.5 w-2.5 text-[#F6E29D]" />
                <span>Chạm để mở</span>
              </span>
            </div>
          </div>

          {/* Layer 4 (z-40 -> z-10 sau 90deg): Nắp tam giác trên cùng xoay rotateX(0 -> 180deg) quanh top center */}
          <div
            ref={flapRef}
            aria-hidden="true"
            style={{
              transformOrigin: 'top center',
              transformStyle: 'preserve-3d',
              willChange: 'transform',
              zIndex: 40,
              filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.4))',
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[56%] rounded-t-2xl"
          >
            {/* Outer face of flap (overflow-hidden kept inside face, never on preserve-3d parent) */}
            <div style={{ backfaceVisibility: 'hidden' }} className="h-full w-full overflow-hidden rounded-t-2xl">
              <svg viewBox="0 0 320 124" preserveAspectRatio="none" className="h-full w-full">
                <defs>
                  <linearGradient id={flapGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={palette.flapFill} />
                    <stop offset="100%" stopColor="#071426" stopOpacity="0.22" />
                  </linearGradient>
                </defs>
                <polygon points="0,0 320,0 160,122" fill={palette.flapFill} />
                <polygon points="0,0 320,0 160,122" fill={`url(#${flapGradId})`} fillOpacity="0.3" />
                <polyline
                  points="1,1 160,121 319,1"
                  fill="none"
                  stroke="#F6E29D"
                  strokeOpacity="0.6"
                  strokeWidth="1.4"
                />
              </svg>
              <div className="absolute inset-x-0 top-2.5 flex justify-center">
                <span className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#FFFDF7]/85">
                  Noel Atelier · 2026
                </span>
              </div>
            </div>

            {/* Inner parchment/gold lining visible after flap flips past 90deg */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
              }}
              className="absolute inset-0 h-full w-full"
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

          {/* Center Wax Seal on Flap Tip (vanishes when opening starts) */}
          <div
            ref={waxSealRef}
            aria-hidden="true"
            style={{ zIndex: 45, willChange: 'transform, opacity' }}
            className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2"
          >
            <WaxSealEmblem theme={theme} />
          </div>
        </button>
      </div>

      {/* Portal overlay so step 4..6 scales unobstructed to center screen */}
      {typeof document !== 'undefined'
        ? createPortal(portalOverlay, document.body)
        : portalOverlay}
    </div>
  );
}
