import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import {
  CITADEL_MOODS,
  CITADEL_PALETTE,
  type CitadelStateSnapshot,
  type CitadelViewId,
} from '../citadel/types';
import type { NorthPoleSkyCitadelEngine } from '../citadel/NorthPoleSkyCitadelEngine';
import { useDeferredMount, useInViewport } from '../hooks/useInViewport';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { supportsWebGL } from './WebGLErrorBoundary';

function CitadelStageFallback({
  snapshot,
  onSelectMood,
}: {
  snapshot: CitadelStateSnapshot;
  onSelectMood: () => void;
}) {
  const moodCfg = CITADEL_MOODS[snapshot.mood];
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center px-6 py-10 text-center"
      style={{
        background: `radial-gradient(circle at 50% 25%, ${moodCfg.skyHorizon}, ${CITADEL_PALETTE.navy} 75%)`,
        color: CITADEL_PALETTE.snowWhite,
        fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em]" style={{ color: CITADEL_PALETTE.gold }}>
        THÀNH GIÁNG SINH TRÊN MÂY
      </p>
      <h3 className="mt-2 text-2xl font-bold">{moodCfg.name}</h3>
      <p className="mt-2 max-w-xl text-sm text-[#f4f8ff]/80">{moodCfg.subtitle}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onSelectMood}
          className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
          style={{ borderColor: CITADEL_PALETTE.frostBlue, color: CITADEL_PALETTE.frostBlue }}
        >
          M {moodCfg.name}
        </button>
      </div>
    </div>
  );
}

const CITADEL_STAGE_FEATHER_MASK =
  'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.14) 5%, rgba(0, 0, 0, 0.52) 12%, rgba(0, 0, 0, 0.88) 20%, rgba(0, 0, 0, 0.99) 27%, rgba(0, 0, 0, 0.99) 77%, rgba(0, 0, 0, 0.84) 85%, rgba(0, 0, 0, 0.44) 93%, rgba(0, 0, 0, 0.1) 97%, transparent 100%)';

/**
 * Interactive 3D architectural diorama of North Pole Sky Citadel ("Thành Giáng Sinh Trên Mây"),
 * mounted lazily after MysteryGifts so scrolling stays smooth while preserving full
 * Three.js megastructure, Smoking Hearth Chimneys, Sleigh + 9 Reindeer, Snow-Cloud Sea & WebAudio.
 */
export function NorthPoleSkyCitadelSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NorthPoleSkyCitadelEngine | null>(null);

  const inView = useInViewport(sectionRef, '160px', false);
  const inViewRef = useRef(inView);
  inViewRef.current = inView;
  // Warm up cleanly 1.4s after Hero boot or within 1200px so Vite dev/prod never stalls mid-scroll
  const shouldMountWebGL = useDeferredMount(sectionRef, '1200px', 1400);
  const reducedMotion = useReducedMotion();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);

  const [contextLost, setContextLost] = useState(false);
  const [engineReady, setEngineReady] = useState(false);
  const [hudState, setHudState] = useState<CitadelStateSnapshot>({
    mood: 0,
    view: 1,
    magicActive: false,
    magicProgress: 0,
    ringAlignment: 0,
    muted: true,
    time: 0,
    speed: 1,
  });

  // Lazily dynamically import and boot the standalone Three.js engine when approaching viewport
  useEffect(() => {
    if (!canUseWebGL || contextLost || !shouldMountWebGL) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let cancelled = false;

    void import('../citadel/NorthPoleSkyCitadelEngine')
      .then(({ NorthPoleSkyCitadelEngine: EngineCtor }) => {
        if (cancelled || !canvasHostRef.current) return;
        const engine = new EngineCtor(canvasHostRef.current, {
          embedded: true,
          reducedMotion,
          onContextLost: () => setContextLost(true),
          onStateChange: (snapshot) => setHudState(snapshot),
        });
        engineRef.current = engine;
        engine.setPaused(!inViewRef.current);
        engine.handleResize();
        setHudState(engine.getSnapshot());
        setEngineReady(true);
      })
      .catch(() => {
        if (!cancelled) setContextLost(true);
      });

    return () => {
      cancelled = true;
      setEngineReady(false);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [canUseWebGL, contextLost, shouldMountWebGL, reducedMotion]);

  // Pause rendering whenever scrolled off-screen to guarantee buttery scrolling
  useEffect(() => {
    engineRef.current?.setPaused(!inView);
  }, [inView]);

  const handleCycleMood = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.cycleMood();
    } else {
      setHudState((prev) => ({
        ...prev,
        mood: ((prev.mood + 1) % 3) as CitadelStateSnapshot['mood'],
      }));
    }
  }, []);

  const handleSelectView = useCallback((viewId: CitadelViewId) => {
    if (engineRef.current) {
      engineRef.current.setView(viewId);
    } else {
      setHudState((prev) => ({ ...prev, view: viewId }));
    }
  }, []);

  const handleTriggerMagic = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.triggerMagic();
      // Gently chime via shared site sound if Citadel's ambient track is muted
      if (engineRef.current.getSnapshot().muted) {
        christmasAudio.playChime('celebrate');
      }
    } else {
      setHudState((prev) => ({ ...prev, magicActive: true }));
    }
  }, []);

  // Keyboard shortcuts (1..4, M, Space) active only while viewer focuses or views the Citadel stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const focusedInside =
        sectionRef.current !== null && sectionRef.current.contains(document.activeElement);
      if (!inView && !focusedInside) return;

      if (e.key === '1') handleSelectView(1);
      else if (e.key === '2') handleSelectView(2);
      else if (e.key === '3') handleSelectView(3);
      else if (e.key === '4') handleSelectView(4);
      else if (e.key === 'm' || e.key === 'M') handleCycleMood();
      else if (e.code === 'Space') {
        e.preventDefault();
        handleTriggerMagic();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inView, handleCycleMood, handleSelectView, handleTriggerMagic]);

  const currentMood = CITADEL_MOODS[hudState.mood];

  return (
    <section
      ref={sectionRef}
      id="sky-citadel"
      data-fullpage-section="sky-citadel"
      tabIndex={0}
      aria-label="Thành Giáng Sinh Trên Mây"
      className="relative z-30 flex min-h-[100dvh] w-full snap-start snap-always touch-pan-y flex-col justify-between overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#e8b64a]/60"
      style={{ fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" }}
    >
      {/* Full-Bleed Edge-to-Edge 3D Panoramic World with Feathered Top/Bottom Transitions */}
      <div
        className="absolute inset-0 z-0 h-full w-full"
        style={
          canUseWebGL && !contextLost
            ? {
                maskImage: CITADEL_STAGE_FEATHER_MASK,
                WebkitMaskImage: CITADEL_STAGE_FEATHER_MASK,
              }
            : undefined
        }
      >
        {canUseWebGL && !contextLost ? (
          <>
            <div
              ref={canvasHostRef}
              className="h-full w-full touch-pan-y"
              data-testid="citadel-canvas-host"
            />
            {!engineReady && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#081527]/75 text-center">
                <Sparkles className="h-5 w-5 animate-pulse text-[#e8b64a]" strokeWidth={1.6} />
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#f4f8ff]/80">
                  Đang thắp sáng Thành Giáng Sinh Trên Mây…
                </span>
              </div>
            )}
          </>
        ) : (
          <CitadelStageFallback
            snapshot={hudState}
            onSelectMood={handleCycleMood}
          />
        )}
      </div>

      {/* Organic Atmospheric Scrims Blending Sky & Cloud Ocean Seamlessly Into Webpage (Zero Seam Line) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden bg-[radial-gradient(ellipse_56%_40%_at_18%_17%,rgba(5,13,30,0.56),rgba(5,13,30,0.18)_48%,transparent_76%)] lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[#050E1C] via-[#050E1C]/42 to-transparent"
      />

      {/* Frameless Top Editorial Title + Floating Mood & Sound Pills (Matching Hero Style) */}
      <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-7xl flex-col gap-3 px-5 pt-10 sm:gap-4 sm:px-8 sm:pt-12 lg:flex-row lg:items-start lg:justify-between lg:px-12 lg:pt-14">
        <div className="max-w-lg text-center lg:text-left">
          <div
            className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] sm:text-[11px] sm:tracking-[0.26em] lg:justify-start"
            style={{ color: CITADEL_PALETTE.gold }}
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>NORTH POLE SKY CITADEL</span>
            </span>
            <span className="whitespace-nowrap text-[#8fd3ff]/85">· {currentMood.name}</span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[0.08em] text-gold-foil drop-shadow-[0_6px_22px_rgba(4,10,24,0.85)] sm:text-4xl">
            THÀNH GIÁNG SINH TRÊN MÂY
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-[#f4f8ff]/82 drop-shadow-[0_2px_12px_rgba(4,10,24,0.9)] sm:text-sm">
            Biển mây tuyết cuộn trào, tháp chuông cổ điển, những ống khói ấm tỏa khói bồng bềnh và cây thông khổng lồ giữa tầng mây Bắc Cực.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 lg:justify-end">
          <button
            type="button"
            onClick={handleCycleMood}
            aria-label="Đổi bầu không khí"
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md transition-colors hover:brightness-110"
            style={{
              backgroundColor: 'rgba(8, 16, 36, 0.48)',
              borderColor: 'rgba(232, 182, 74, 0.36)',
              color: CITADEL_PALETTE.snowWhite,
            }}
          >
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold"
              style={{
                backgroundColor: 'rgba(143, 211, 255, 0.16)',
                color: CITADEL_PALETTE.frostBlue,
              }}
            >
              M
            </span>
            <span>{currentMood.name}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
