import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCw, Snowflake, Sparkles } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { SNOW_GLOBES } from '../data/christmasContent';
import { useDeferredMount, useInViewport } from '../hooks/useInViewport';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { WebGLErrorBoundary, supportsWebGL } from './WebGLErrorBoundary';

const LazySnowGlobeScene3D = lazy(() =>
  import('./three/SnowGlobeScene3D').then((m) => ({ default: m.SnowGlobeScene3D }))
);

function SnowGlobesFallback({
  selectedGlobeId,
  onSelectGlobe,
}: {
  selectedGlobeId: string;
  onSelectGlobe: (id: string) => void;
}) {
  const active =
    SNOW_GLOBES.find((g) => g.id === selectedGlobeId) ?? SNOW_GLOBES[1];

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
      <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-2 border-[#D4AF37]/65 bg-[radial-gradient(circle_at_35%_28%,rgba(255,253,247,0.35),rgba(13,34,64,0.92)_68%)] shadow-[inset_0_2px_20px_rgba(255,253,247,0.35),0_18px_40px_rgba(0,0,0,0.45)]">
        <Snowflake className="h-12 w-12 text-[#F6E29D]" strokeWidth={1.4} />
        <span className="absolute -bottom-3 rounded-full border border-[#D4AF37]/60 bg-[#271713] px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F6E29D]">
          360° Diorama
        </span>
      </div>
      <p className="mt-6 font-editorial text-lg font-semibold text-[#FFFDF7]">
        {active.titleVi}
      </p>
      <p className="mt-1 text-xs text-[#F6E29D]/80">{active.titleEn}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {SNOW_GLOBES.map((globe) => (
          <button
            key={globe.id}
            type="button"
            onClick={() => onSelectGlobe(globe.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs transition-all ${
              globe.id === selectedGlobeId
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F6E29D]'
                : 'border-[#FFFDF7]/20 bg-[#071426]/80 text-[#FFFDF7]/80'
            }`}
          >
            {globe.titleVi}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Unified 360° interactive Crystal Snow Globe showcase combining three miniature
 * winter worlds inside a single physical glass sphere that users can freely orbit.
 */
export function SnowGlobesShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewport(sectionRef, '80px', false);
  const shouldMountWebGL = useDeferredMount(sectionRef, '650px', 0);
  const reducedMotion = useReducedMotion();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);

  const [selectedGlobeId, setSelectedGlobeId] = useState<string>(SNOW_GLOBES[1].id);
  const [focusTick, setFocusTick] = useState<number>(0);
  const [shakeCount, setShakeCount] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const activeGlobe =
    SNOW_GLOBES.find((g) => g.id === selectedGlobeId) ?? SNOW_GLOBES[1];

  const handleSelectGlobe = (id: string) => {
    setSelectedGlobeId(id);
    setFocusTick((t) => t + 1);
    setAutoRotate(false);
    christmasAudio.playChime('star');
  };

  const handleShake = () => {
    setShakeCount((c) => c + 1);
    christmasAudio.playChime('card');
  };

  const handleToggleAutoRotate = () => {
    setAutoRotate((prev) => !prev);
    christmasAudio.playChime('star');
  };

  const fallback = (
    <SnowGlobesFallback
      selectedGlobeId={selectedGlobeId}
      onSelectGlobe={handleSelectGlobe}
    />
  );

  return (
    <section
      ref={sectionRef}
      id="snow-globes"
      aria-label="Enchanted 360 Crystal Snow Globe"
      className="relative z-30 mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>360° Refractive Crystal World</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[0.1em] text-gold-foil sm:text-4xl">
          ENCHANTED CRYSTAL SNOW GLOBE
        </h2>

        <p className="mt-3 font-editorial text-lg italic text-[#F6E29D]/90 sm:text-xl">
          Một quả cầu pha lê khổng lồ hội tụ cả ba thế giới Giáng Sinh thu nhỏ — kéo xoay 360° mọi góc nhìn hoặc chạm để khuấy tuyết
        </p>
      </div>

      {/* Unified 360° 3D Crystal Snow Globe Stage */}
      <div className="relative mt-10 overflow-hidden rounded-3xl border border-[#D4AF37]/40 bg-[radial-gradient(ellipse_at_50%_30%,rgba(28,60,104,0.42),rgba(4,12,23,0.94)_74%)] shadow-glass">
        <div className="relative h-[440px] w-full sm:h-[540px]">
          {canUseWebGL && !contextLost && shouldMountWebGL ? (
            <WebGLErrorBoundary fallback={fallback}>
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70">
                    Đang thổi thủy tinh &amp; đánh bóng quả cầu pha lê 360°…
                  </div>
                }
              >
                <LazySnowGlobeScene3D
                  selectedGlobeId={selectedGlobeId}
                  focusTick={focusTick}
                  shakeCount={shakeCount}
                  autoRotate={autoRotate}
                  onSelectGlobe={handleSelectGlobe}
                  inView={inView}
                  reducedMotion={reducedMotion}
                  onContextLost={() => setContextLost(true)}
                />
              </Suspense>
            </WebGLErrorBoundary>
          ) : canUseWebGL && !contextLost ? (
            <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.22em] text-[#F6E29D]/70">
              Đang chuẩn bị quả cầu pha lê 360°…
            </div>
          ) : (
            fallback
          )}

          {canUseWebGL && !contextLost && shouldMountWebGL && (
            <div className="pointer-events-none absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#071426]/90 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#F6E29D]/90">
              <RotateCw className="h-3 w-3 text-[#D4AF37]" strokeWidth={1.6} />
              <span>Kéo xoay 360° tự do</span>
            </div>
          )}
        </div>

        {/* 360° Viewpoints & Shake Controls */}
        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#D4AF37]/25 bg-[#040C17]/85 p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
            {SNOW_GLOBES.map((globe) => {
              const active = globe.id === selectedGlobeId;
              return (
                <button
                  key={globe.id}
                  type="button"
                  onClick={() => handleSelectGlobe(globe.id)}
                  className={`rounded-xl border px-4 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F6E29D] shadow-gold'
                      : 'border-[#FFFDF7]/15 bg-[#071426]/70 text-[#FFFDF7]/85 hover:border-[#D4AF37]/45'
                  }`}
                >
                  <span className="block text-xs font-semibold">{globe.titleVi}</span>
                  <span className="block text-[10px] tracking-wider opacity-75">
                    {globe.titleEn}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={autoRotate}
              onClick={handleToggleAutoRotate}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
                autoRotate
                  ? 'border-[#F6E29D] bg-[#D4AF37]/25 text-[#FFFDF7] shadow-gold'
                  : 'border-[#D4AF37]/45 bg-[#071426]/80 text-[#F6E29D]/90 hover:border-[#D4AF37]'
              }`}
            >
              <RotateCw className={`h-3.5 w-3.5 ${autoRotate && !reducedMotion ? 'animate-spin' : ''}`} strokeWidth={1.6} />
              <span>Xoay 360°</span>
            </button>

            <button
              type="button"
              onClick={handleShake}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/60 bg-gradient-to-r from-[#8B0000]/90 to-[#5E0A0A]/90 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FFFDF7] shadow-gold transition-all hover:scale-[1.02] hover:from-[#A81818] hover:to-[#8B0000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
            >
              <Snowflake className="h-4 w-4 text-[#F6E29D]" strokeWidth={1.5} />
              <span>Lắc quả cầu tuyết</span>
            </button>
          </div>
        </div>
      </div>

      {/* Selected Angle World Narrative */}
      <div className="mt-6 min-h-[120px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGlobe.id}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-3xl rounded-2xl border border-[#D4AF37]/30 bg-[linear-gradient(160deg,rgba(12,30,58,0.92),rgba(6,16,32,0.96))] px-6 py-5 text-center shadow-glass"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37]">
              {activeGlobe.editionLabel} · {activeGlobe.titleEn}
            </span>
            <p className="mt-2 text-sm leading-relaxed text-[#FFFDF7]/90 sm:text-base">
              {activeGlobe.descriptionVi}
            </p>
            <p className="mt-1.5 font-editorial text-sm italic text-[#F6E29D]">
              &ldquo;{activeGlobe.quoteEn}&rdquo;
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
