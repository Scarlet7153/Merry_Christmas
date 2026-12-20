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
import { X } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { WishCardTheme } from '../types/christmas';
import {
  CardCornerFiligree,
  NoelPostageStamp,
  OpenedCardBookmark,
  WaxSealEmblem,
} from './WishCardOrnaments';
import {
  ChristmasStockingBackLayer,
  ChristmasStockingClipsLayer,
  ChristmasStockingFrontLayer,
} from './ChristmasStocking';

export type EnvelopeState = 'closed' | 'opening' | 'opened' | 'closing';

/**
 * Centralized Timeline & Visual Configuration (easy to customize duration, easing, sizes, and colors).
 */
export const ENVELOPE_TIMELINE_CONFIG = {
  // Bước 0 (0.0s -> 0.56s): Rút bì thư dọc (-90deg) lên khỏi cổ tất và xoay ngang về 0deg trước khi mở nắp
  extractDuration: 0.56,
  // Bước 1 (0.0s -> 0.6s sau bước 0): Nắp bì thư mở rotateX(0 -> 180deg); quá 90° (0.3s) đưa z-index nắp xuống sau thư
  flapDuration: 0.6,
  flapZSwapAt: 0.3,
  // Bước 2 (0.5s -> 1.2s): Bức thư hiện bên trong khe túi và trượt lên nhô khỏi miệng bì
  slideStart: 0.5,
  slideDuration: 0.7,
  // Bước 3 (1.2s -> 1.4s): Đổi z-index thư lên trên thân trước bì thư
  letterZRaiseAt: 1.2,
  // Bước 4 & 5 song song (1.4s -> 2.2s): Bay ra giữa màn hình + nền overlay fade-in + bì thư trượt xuống ẩn đi
  flyStart: 1.4,
  flyDuration: 0.8,
  // Bước 6 (2.2s -> 2.9s): Mở hai cánh giấy gập + duỗi lá thư liền mạch và fade-in nội dung chữ
  unfoldStart: 2.2,
  unfoldDuration: 0.5,
  unfoldStagger: 0.15,
  paperColor: '#fdf8ee',
} as const;

export const ENVELOPE_THEME_CONFIG: Record<
  WishCardTheme,
  {
    envelopeSurface: string;
    backFill: string;
    pocketFill: string;
    pocketShade: string;
    flapFill: string;
    border: string;
    accentText: string;
    paperBorder: string;
    outerFrameBg: string;
  }
> = {
  'red-velvet': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_30%_20%,#a61515_0%,#8B0000_58%,#4c0303_100%)]',
    backFill: '#4A0404',
    pocketFill: '#7F0808',
    pocketShade: '#690404',
    flapFill: '#9B1010',
    border: 'border-[#D4AF37]/70',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/55',
    outerFrameBg: 'bg-[linear-gradient(155deg,#8F0A0A_0%,#5B0404_100%)]',
  },
  emerald: {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_70%_20%,#0b6b52_0%,#064E3B_60%,#032b20_100%)]',
    backFill: '#022219',
    pocketFill: '#064736',
    pocketShade: '#043629',
    flapFill: '#09634C',
    border: 'border-[#D4AF37]/65',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/50',
    outerFrameBg: 'bg-[linear-gradient(155deg,#075742_0%,#032B20_100%)]',
  },
  'champagne-gold': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_35%_25%,#e7c96b_0%,#C99F2E_58%,#7c5c0e_100%)]',
    backFill: '#614507',
    pocketFill: '#BA8F24',
    pocketShade: '#9B7317',
    flapFill: '#D4A838',
    border: 'border-[#FFFDF7]/70',
    accentText: 'text-[#FFFDF7]',
    paperBorder: 'border-[#B88920]/45',
    outerFrameBg: 'bg-[linear-gradient(155deg,#C89D2C_0%,#7A5A0C_100%)]',
  },
  'snow-pine': {
    envelopeSurface:
      'bg-[radial-gradient(circle_at_60%_20%,#163257_0%,#0A1E38_60%,#051020_100%)]',
    backFill: '#040C18',
    pocketFill: '#0D2340',
    pocketShade: '#08182E',
    flapFill: '#14335A',
    border: 'border-[#F6E29D]/60',
    accentText: 'text-[#F6E29D]',
    paperBorder: 'border-[#D4AF37]/50',
    outerFrameBg: 'bg-[linear-gradient(155deg,#122B4D_0%,#061324_100%)]',
  },
};

export interface EnvelopeLetterProps {
  /** Main letter heading displayed inside the unfolded letter sheet */
  title: string;
  /** Primary body copy of the letter (supports accented Vietnamese characters) */
  content: string;
  /** Optional italic English or secondary quote displayed in the letter */
  subtitleEn?: string;
  /** Small eyebrow label above the letter heading */
  badgeLabel?: string;
  /** Title displayed on the closed envelope cover */
  coverTitle?: string;
  /** Subtitle displayed below the cover title */
  coverSubtitle?: string;
  /** Handwritten signature printed at the bottom of the letter */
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
): { startX: number; startY: number; startScale: number; targetScale: number } {
  const safeW = rect.width > 0 ? rect.width : 288;
  const safeH = rect.height > 0 ? rect.height : 176;
  const portalBaseW = Math.min(viewportW * 0.9, 520);
  const curCenterX = rect.left + safeW / 2;
  // Matches inlineLetter's cleared position right above the envelope mouth (`yPercent: -108`)
  const curCenterY = rect.top + safeH / 2 - safeH * 1.08;

  const startX = rect.width > 0 ? curCenterX - viewportW / 2 : 0;
  const startY = rect.width > 0 ? curCenterY - viewportH / 2 : 80;
  const startScale = Math.max(0.4, Math.min(0.85, safeW / (portalBaseW || 520)));

  // Keeps the centered letter framed crisply inside both 360px phones and desktop viewports
  const targetScale = Math.max(1.0, Math.min(1.18, (viewportW * 0.92) / 480, (viewportH * 0.86) / 440));

  return { startX, startY, startScale, targetScale };
}

/**
 * Interactive 3D Envelope-to-Letter component implementing a 6-step animation timeline
 * (~2.9s open / reverse on close) with opaque envelope pockets (no see-through bleed),
 * seamless tri-fold reveal onto one continuous framed parchment letter, and full accessibility.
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
  const envelopeStageRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const waxSealRef = useRef<HTMLDivElement | null>(null);
  const inlineLetterRef = useRef<HTMLDivElement | null>(null);

  const portalBackdropRef = useRef<HTMLDivElement | null>(null);
  const portalLetterRef = useRef<HTMLDivElement | null>(null);
  const paperSheetRef = useRef<HTMLDivElement | null>(null);
  const topUnfoldWingRef = useRef<HTMLDivElement | null>(null);
  const bottomUnfoldWingRef = useRef<HTMLDivElement | null>(null);
  const letterContentRef = useRef<HTMLDivElement | null>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const isLocked = phase === 'opening' || phase === 'closing';
  const isPortalVisible = phase !== 'closed';
  const isAccessibleOpen = phase === 'opening' || phase === 'opened';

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
    const stage = envelopeStageRef.current;
    const flap = flapRef.current;
    const seal = waxSealRef.current;
    const inlineLetter = inlineLetterRef.current;
    const backdrop = portalBackdropRef.current;
    const portalLetter = portalLetterRef.current;
    const paperSheet = paperSheetRef.current;
    const topWing = topUnfoldWingRef.current;
    const bottomWing = bottomUnfoldWingRef.current;
    const contentEl = letterContentRef.current;

    if (
      !shell ||
      !stage ||
      !flap ||
      !inlineLetter ||
      !backdrop ||
      !portalLetter ||
      !paperSheet ||
      !topWing ||
      !bottomWing
    ) {
      updatePhase('opened');
      return;
    }

    timelineRef.current?.kill();

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    // Compute exact post-Step-0 screen geometry (after lifting above cuff & unrotating to 0deg)
    const stageBox = stage.getBoundingClientRect();
    const stageW = stage.offsetWidth > 0 ? stage.offsetWidth : 223;
    const stageH = stage.offsetHeight > 0 ? stage.offsetHeight : 153;
    const extractY = -Math.round(stageW * 0.66);
    const extractScale = 1.18;
    const stageCx = stageBox.width > 0 ? stageBox.left + stageBox.width / 2 : 0;
    const stageCy = stageBox.height > 0 ? stageBox.top + stageBox.height / 2 : 0;
    const letterW = stageW * 0.89 * extractScale;
    const letterH = stageH * 0.87 * extractScale;
    const resolvedRect =
      stageBox.width > 0
        ? {
            left: stageCx - letterW / 2,
            top: stageCy + extractY - letterH / 2,
            width: letterW,
            height: letterH,
          }
        : { left: 0, top: 0, width: 0, height: 0 };

    const { startX, startY, startScale, targetScale } = computeLetterFlightMetrics(
      resolvedRect,
      vw,
      vh
    );

    // Closed initial state: 320x220 envelope sits rotated -90deg inside the cuff; inner letter invisible
    gsap.set(stage, { x: 0, y: 0, rotation: -90, scale: 1, zIndex: 18 });
    gsap.set(flap, { rotationX: 0, zIndex: 40 });
    if (seal) gsap.set(seal, { opacity: 1, scale: 1 });
    gsap.set(inlineLetter, { yPercent: 0, zIndex: 25, opacity: 0 });
    gsap.set(shell, { y: 0, opacity: 1 });
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(portalLetter, {
      opacity: 0,
      x: startX,
      y: startY,
      scale: startScale,
      rotation: -3,
    });
    gsap.set(paperSheet, { scaleY: 0.72 });
    gsap.set(topWing, { rotationX: 0, opacity: 1 });
    gsap.set(bottomWing, { rotationX: 0, opacity: 1 });
    if (contentEl) gsap.set(contentEl, { opacity: 0, y: 8 });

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

    const base = cfg.extractDuration;

    // BƯỚC 0 (0.0s -> 0.56s): Kéo bì thư 320x220 dựng dọc thoát lên khỏi cổ tất (-158px), đưa z-index lên trên tất rồi xoay ngang 0deg
    tl.to(stage, { y: extractY, duration: 0.3, ease: 'power2.out', force3D: true }, 0);
    tl.set(stage, { zIndex: 50 }, 0.26);
    tl.to(
      stage,
      { rotation: 0, scale: extractScale, duration: 0.3, ease: 'power2.inOut', force3D: true },
      0.26
    );

    // BƯỚC 1 (+0.0s -> +0.6s): Nắp bì thư mở rotateX(0 -> 180deg); quá 90° đổi z-index xuống 15
    if (seal) {
      tl.to(seal, { opacity: 0, scale: 0.55, duration: 0.22, ease: 'power2.out' }, base);
    }
    tl.to(
      flap,
      { rotationX: 180, duration: cfg.flapDuration, ease: 'power2.inOut', force3D: true },
      base
    );
    tl.set(flap, { zIndex: 15 }, base + cfg.flapZSwapAt);

    // BƯỚC 2 (+0.5s -> +1.15s): Tờ thư hiện trong khe và trượt lên -60% vẫn nằm gọn sau mặt trước chữ V (z-25 < z-30)
    tl.to(
      inlineLetter,
      { opacity: 1, duration: 0.16, ease: 'none' },
      base + cfg.flapZSwapAt + 0.08
    );
    tl.to(
      inlineLetter,
      { yPercent: -60, duration: 0.65, ease: 'power1.out', force3D: true },
      base + cfg.slideStart
    );

    // BƯỚC 3 (+1.15s -> +1.4s): Kéo nốt lá thư thoát hẳn khỏi miệng bì (-108%) rồi mới nâng z-index lên 55
    tl.to(
      inlineLetter,
      { yPercent: -108, duration: 0.23, ease: 'power2.inOut', force3D: true },
      base + 1.15
    );
    tl.set(inlineLetter, { zIndex: 55 }, base + 1.38);

    // BƯỚC 4 & 5 SONG SONG (+1.4s -> +2.2s): Thư bay từ vị trí phong bì ra giữa màn hình + overlay fade-in
    tl.set(inlineLetter, { opacity: 0 }, base + cfg.flyStart);
    tl.set(portalLetter, { opacity: 1 }, base + cfg.flyStart);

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
      base + cfg.flyStart
    );
    tl.to(
      shell,
      { y: 52, opacity: 0, duration: cfg.flyDuration * 0.9, ease: 'power2.in' },
      base + cfg.flyStart
    );
    tl.to(
      backdrop,
      { opacity: 1, duration: cfg.flyDuration, ease: 'none' },
      base + cfg.flyStart
    );

    // BƯỚC 6 (+2.2s -> +2.9s): Duỗi tờ thư liền mạch & lật mở hai cánh gập trên/dưới (stagger 0.15s), sau đó hiện nội dung
    tl.to(
      paperSheet,
      { scaleY: 1, duration: cfg.unfoldDuration + 0.12, ease: 'power2.out', force3D: true },
      base + cfg.unfoldStart
    );
    tl.to(
      topWing,
      { rotationX: -175, opacity: 0, duration: cfg.unfoldDuration, ease: 'power2.out', force3D: true },
      base + cfg.unfoldStart
    );
    tl.to(
      bottomWing,
      { rotationX: 175, opacity: 0, duration: cfg.unfoldDuration, ease: 'power2.out', force3D: true },
      base + cfg.unfoldStart + cfg.unfoldStagger
    );
    if (contentEl) {
      tl.to(
        contentEl,
        { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' },
        base + cfg.unfoldStart + cfg.unfoldStagger + 0.22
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

  // Portal Stage (Steps 4, 5, 6): Unified Single-Sheet Atelier Letter with Fold Wings
  const portalOverlay = (
    <div
      aria-hidden={!isAccessibleOpen}
      onClick={phase === 'opened' ? handleCloseClick : undefined}
      className={
        isPortalVisible
          ? `fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${
              phase === 'opened' ? '' : 'pointer-events-none'
            }`
          : 'invisible pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6'
      }
      style={{ perspective: '1200px' }}
    >
      {/* Bước 5 Overlay Backdrop: nền tối mờ blur fade-in 1.4s -> 2.2s */}
      <div
        ref={portalBackdropRef}
        aria-hidden="true"
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
        style={{
          opacity: reducedMotion ? (isPortalVisible ? 1 : 0) : 0,
          willChange: 'opacity',
          transition: reducedMotion ? 'opacity 0.2s ease' : undefined,
        }}
      />

      {/* Unified Center Letter Wrapper */}
      <div
        ref={portalLetterRef}
        role="dialog"
        aria-modal={isAccessibleOpen ? 'true' : undefined}
        aria-label={`Nội dung thư: ${title}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform, opacity',
          width: 'min(90vw, 520px)',
        }}
        className={`relative z-10 text-left ${
          reducedMotion
            ? isPortalVisible
              ? 'opacity-100 scale-100'
              : 'opacity-0'
            : ''
        }`}
      >
        {/* Outer Luxury Colored Velvet/Emerald/Gold Frame Wrapping One Seamless Cream Sheet */}
        <div
          ref={paperSheetRef}
          style={{
            transformOrigin: 'center center',
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            transform: reducedMotion ? 'scaleY(1)' : undefined,
          }}
          className={`relative rounded-[28px] border-2 ${palette.border} ${palette.outerFrameBg} p-2.5 shadow-[0_30px_70px_rgba(0,0,0,0.78),0_0_40px_rgba(212,175,55,0.22)] sm:p-3.5`}
        >
          {/* Single Seamless Parchment Page (ZERO horizontal box cuts or heavy mid-card shadows) */}
          <div
            style={{
              backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
              perspective: '1100px',
            }}
            className="relative overflow-hidden rounded-[20px] border border-[#D4AF37]/50 bg-[radial-gradient(circle_at_85%_14%,rgba(255,214,130,0.24),transparent_48%),radial-gradient(circle_at_25%_85%,rgba(246,226,157,0.16),transparent_52%),linear-gradient(180deg,#FFFDF7_0%,#F6EBD4_100%)] px-6 py-6 text-[#2B1810] shadow-[inset_0_2px_18px_rgba(120,82,22,0.1)] sm:px-8 sm:py-7"
          >
            {/* Unfolding Cover Wing Top (steps back via rotateX -175deg at 2.2s) */}
            <div
              ref={topUnfoldWingRef}
              aria-hidden="true"
              style={{
                transformOrigin: 'top center',
                backfaceVisibility: 'hidden',
                willChange: 'transform, opacity',
              }}
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1/2 rounded-t-[20px] border-b border-[#D4AF37]/40 bg-[linear-gradient(180deg,#F5E8CD_0%,#EAD6B1_100%)] shadow-[0_8px_18px_rgba(0,0,0,0.12)]"
            >
              <div className="flex h-full items-center justify-center">
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#8B0000]/75">
                  Ateliers Noel · 2026
                </span>
              </div>
            </div>

            {/* Unfolding Cover Wing Bottom (stagger +0.15s via rotateX +175deg) */}
            <div
              ref={bottomUnfoldWingRef}
              aria-hidden="true"
              style={{
                transformOrigin: 'bottom center',
                backfaceVisibility: 'hidden',
                willChange: 'transform, opacity',
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-1/2 rounded-b-[20px] border-t border-[#D4AF37]/40 bg-[linear-gradient(0deg,#F5E8CD_0%,#EAD6B1_100%)] shadow-[0_-8px_18px_rgba(0,0,0,0.12)]"
            >
              <div className="flex h-full items-center justify-center">
                <span className="font-editorial text-sm italic text-[#7A4E15]/80">
                  {coverTitle ?? title}
                </span>
              </div>
            </div>

            {/* Unified Inner Gold Filigree Frame & Corner Flourishes */}
            <div className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[#D4AF37]/45" />
            <div className="pointer-events-none absolute inset-3.5 rounded-xl border border-dashed border-[#D4AF37]/25" />
            <CardCornerFiligree toneClass="text-[#B88920]/45" />
            <OpenedCardBookmark theme={theme} />

            {/* Subtle soft central paper crease (barely perceptible gradient, zero division) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-[#B88920]/15 to-transparent"
            />

            {/* Cohesive Unified Letter Typography & Actions */}
            <div
              ref={letterContentRef}
              style={{ opacity: reducedMotion ? 1 : 1 }}
              className="relative z-10 flex flex-col"
            >
              {/* Top Row: Badge + Emblem + Title + Stamp + Close X */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  {renderHeaderEmblem && (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#FFFDF7] shadow-sm">
                      {renderHeaderEmblem()}
                    </div>
                  )}
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8B0000]">
                      {badgeLabel}
                    </span>
                    <h3 className="mt-0.5 font-editorial text-2xl font-bold leading-tight text-[#1E140E] sm:text-[1.75rem]">
                      {title}
                    </h3>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <NoelPostageStamp theme={theme} />
                  <button
                    type="button"
                    tabIndex={isAccessibleOpen ? 0 : -1}
                    onClick={handleCloseClick}
                    aria-label={closeAriaLabel}
                    className="rounded-full border border-[#D4AF37]/55 bg-[#FFFDF7] p-2 text-[#8B0000] shadow-sm transition-colors hover:bg-[#8B0000] hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              {/* Diamond Divider */}
              <div className="my-4 flex items-center gap-2.5">
                <span className="h-px flex-1 bg-gradient-to-r from-[#D4AF37]/80 via-[#D4AF37]/30 to-transparent" />
                <span className="text-[10px] text-[#B88920]" aria-hidden="true">◆</span>
                <span className="h-px w-20 bg-gradient-to-l from-[#D4AF37]/45 to-transparent" />
              </div>

              {/* Optional Personal Greeting */}
              {trimmedRecipient && (
                <p className="mb-2 font-script text-2xl font-semibold text-[#8B0000]">
                  Gửi tặng {trimmedRecipient},
                </p>
              )}

              {/* Body Message */}
              <p className="font-letter text-sm leading-relaxed text-[#352016] sm:text-[15.5px]">
                {content}
              </p>

              {/* English Calligraphic Quote */}
              {subtitleEn && (
                <blockquote className="mt-4 rounded-r-xl border-l-2 border-[#D4AF37]/75 bg-[#FFFDF7]/70 px-4 py-2.5 font-editorial text-sm italic text-[#7A4E15] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                  &ldquo;{subtitleEn}&rdquo;
                </blockquote>
              )}

              {/* Signature & Action Controls */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4AF37]/35 pt-4">
                <div>
                  <span className="block font-script text-2xl font-bold leading-none text-[#8B0000]">
                    {signature}
                  </span>
                  <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.22em] text-[#8B6A2B]/80">
                    Atelier Edition · 2026
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {renderFooterActions?.({ isAccessibleOpen })}
                  <button
                    type="button"
                    tabIndex={isAccessibleOpen ? 0 : -1}
                    onClick={handleCloseClick}
                    className="rounded-full border border-[#8B0000]/30 bg-[#FFFDF7] px-3.5 py-1.5 text-xs font-semibold text-[#8B0000] shadow-sm transition-colors hover:bg-[#8B0000] hover:text-[#FFFDF7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
                  >
                    ✕ Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`relative flex justify-center transition-opacity duration-300 ${
        phase !== 'closed' ? 'z-40' : 'z-10'
      } ${dimmed ? 'opacity-75' : 'opacity-100'}`}
    >
      {/* Responsive Extended Stocking + Deeply Tucked 90deg-Rotated 320x220 Envelope */}
      <div
        ref={envelopeShellRef}
        className={`relative w-[min(76vw,286px)] aspect-[340/525] select-none ${
          phase === 'closed' && !reducedMotion ? 'envelope-float' : ''
        }`}
        style={{
          willChange: 'transform, opacity',
        }}
      >
        <button
          type="button"
          tabIndex={phase === 'closed' ? 0 : -1}
          disabled={isLocked}
          onClick={handleOpenClick}
          aria-label={buttonAriaLabel}
          className="group relative h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426]"
        >
          {/* Layer 0 (z-4): Dây treo vàng, đèn fairy ấm áp, quai tất dệt & lòng cổ tất */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ zIndex: 4 }}>
            <ChristmasStockingBackLayer theme={theme} />
          </div>

          {/* Original 320x220 Envelope Tucked Deep (~54%) Inside the Elongated Stocking */}
          <div
            ref={envelopeStageRef}
            data-envelope-stage="true"
            className="pointer-events-none absolute aspect-[320/220]"
            style={{
              left: '23.06%',
              top: '18.44%',
              width: '78%',
              transform: 'rotate(-90deg)',
              transformOrigin: 'center center',
              perspective: '1000px',
              willChange: 'transform',
              zIndex: 18,
            }}
          >
            {/* Layer 1 (z-10): Thân sau bì thư hoàn toàn đục & viền vàng ngoài */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border ${palette.border}`}
              style={{ backgroundColor: palette.backFill, zIndex: 10 }}
            />

            {/* Layer 2 (z-25 -> z-55): Bức thư nằm trong khe bì, trượt lên sau khi bì rút khỏi tất & xoay ngang */}
            <div
              ref={inlineLetterRef}
              aria-hidden="true"
              style={{
                backgroundColor: ENVELOPE_TIMELINE_CONFIG.paperColor,
                willChange: 'transform, opacity',
                zIndex: 25,
                opacity: 0,
              }}
              className={`pointer-events-none absolute inset-x-4 bottom-3 top-4 flex flex-col items-center justify-center rounded-xl border ${palette.paperBorder} p-3 text-center shadow-[0_10px_28px_rgba(0,0,0,0.42)]`}
            >
              <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#D4AF37]/40" />
              <span className="text-[7px] font-bold uppercase tracking-[0.22em] text-[#8B0000]">
                {badgeLabel}
              </span>
              <p className="mt-0.5 font-editorial text-xs font-bold text-[#1E140E] sm:text-sm">
                {title}
              </p>
              <p className="mt-0.5 font-script text-xs text-[#7A4E15]">
                {coverTitle ?? 'Thư Giáng Sinh'}
              </p>
            </div>

            {/* Layer 3 (z-30): Thân trước bì thư hoàn toàn ĐỤC dạng chữ V hai cánh chéo (320x220 chuẩn gốc) */}
            <div
              aria-hidden="true"
              data-envelope-front="true"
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

            {/* Layer 4 (z-40 -> z-15 sau 90deg): Nắp tam giác trên cùng bì thư 320x220 (KHÔNG dùng filter) */}
            <div
              ref={flapRef}
              aria-hidden="true"
              style={{
                transformOrigin: 'top center',
                transformStyle: 'preserve-3d',
                willChange: 'transform',
                zIndex: 40,
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[56%] rounded-t-2xl"
            >
              {/* Outer opaque face of flap */}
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
                <div className="absolute inset-x-0 top-2 flex justify-center">
                  <span className="text-[8px] font-semibold uppercase tracking-[0.24em] text-[#FFFDF7]/92">
                    Noel Atelier · 2026
                  </span>
                </div>
              </div>

              {/* Inner parchment/gold lining visible after flap flips past 90deg */}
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

            {/* Center Wax Seal on Flap Tip (protruding cleanly above the cuff even when rotated -90deg) */}
            <div
              ref={waxSealRef}
              aria-hidden="true"
              style={{ zIndex: 45, willChange: 'transform, opacity', transform: 'translate(-50%, -50%)' }}
              className="pointer-events-none absolute left-1/2 top-[48%]"
            >
              <div className="scale-[0.82] sm:scale-[0.9]">
                <WaxSealEmblem theme={theme} />
              </div>
            </div>
          </div>

          {/* Layer 3.5 (z-35): Thân tất len dệt kim, cổ lông kem phủ lên đáy bì thư, tiêu đề & nút chạm */}
          <ChristmasStockingFrontLayer
            theme={theme}
            coverTitle={coverTitle}
            coverSubtitle={coverSubtitle}
          />

          {/* Layer 3.8 (z-38): Hai kẹp gỗ kẹp góc trên bì thư vào dây & cành thông quả đỏ */}
          <ChristmasStockingClipsLayer />
        </button>
      </div>

      {/* Portal overlay rendering the opened seamless framed letter centered on screen */}
      {typeof document !== 'undefined'
        ? createPortal(portalOverlay, document.body)
        : portalOverlay}
    </div>
  );
}
