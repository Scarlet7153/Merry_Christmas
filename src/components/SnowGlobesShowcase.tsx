import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Snowflake, Sparkles } from 'lucide-react';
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
 * winter worlds inside a single crystal sphere integrated directly on the night backdrop.
 */
export function SnowGlobesShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewport(sectionRef, '80px', false);
  const shouldMountWebGL = useDeferredMount(sectionRef, '650px', 0);
  const reducedMotion = useReducedMotion();
  const canUseWebGL = useMemo(() => supportsWebGL(), []);

  const [selectedGlobeId, setSelectedGlobeId] = useState<string>(SNOW_GLOBES[1].id);
  const [focusTick, setFocusTick] = useState<number>(0);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const handleSelectGlobe = (id: string) => {
    setSelectedGlobeId(id);
    setFocusTick((t) => t + 1);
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
      data-fullpage-section="snow-globes"
      aria-label="Enchanted 360 Crystal Snow Globe"
      className="relative z-30 mx-auto flex min-h-[100dvh] max-w-6xl snap-start snap-always flex-col justify-center px-5 pb-20 pt-6 sm:px-8 sm:py-8"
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
          Một quả cầu pha lê khổng lồ hội tụ cả ba thế giới Giáng Sinh thu nhỏ — kéo xoay 360° mọi góc nhìn hoặc chạm trực tiếp để khuấy tuyết
        </p>
      </div>

      {/* Unified 360° 3D Crystal Snow Globe Seamlessly Integrated Into Night Backdrop */}
      <div className="relative mt-3 sm:mt-4">
        <div className="relative h-[min(56dvh,460px)] w-full sm:h-[min(64dvh,550px)]">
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
                  shakeCount={0}
                  autoRotate={!reducedMotion}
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
        </div>
      </div>
    </section>
  );
}
