import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AtmosphereOverlay } from './components/AtmosphereOverlay';
import { ChristmasCountdown } from './components/ChristmasCountdown';
import { ChristmasFinale } from './components/ChristmasFinale';
import { ChristmasWishes } from './components/ChristmasWishes';
import { HeroWonderland } from './components/HeroWonderland';
import { LowerWonderlandBackdrop } from './components/LowerWonderlandBackdrop';
import { MusicPlayer } from './components/MusicPlayer';
import { MysteryGifts } from './components/MysteryGifts';
import { NorthPoleSkyCitadelSection } from './components/NorthPoleSkyCitadelSection';
import { SnowGarlandDivider } from './components/SnowGarlandDivider';
import { SnowGlobesShowcase } from './components/SnowGlobesShowcase';
import { useFullPageScroll } from './hooks/useFullPageScroll';
import { useMotionControl } from './hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Root Luxury Christmas Wonderland application orchestrating the UE5-inspired
 * 3D Winter Valley Hero, Countdown, Crystal Snow Globes, 3D Hinged Wishes,
 * Mystery PBR 3D Gifts, Atmospheric Snow Bokeh, Music Box Player, and Alpine Finale.
 */
export default function App() {
  const mainRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useMotionControl();
  useFullPageScroll(reducedMotion);

  useEffect(() => {
    if (reducedMotion || !mainRef.current) return;

    const ctx = gsap.context(() => {
      const bands = gsap.utils.toArray<HTMLElement>('.gsap-section-reveal');
      bands.forEach((band) => {
        gsap.fromTo(
          band,
          { opacity: 0.4, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: band,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, mainRef);

    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 280);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div ref={mainRef} className="relative min-h-[100dvh] w-full bg-[#040A18] text-[#FFFDF7]">
      {/* Fixed Snow Bokeh, Twinkling Stars & Floating Golden Embers */}
      <AtmosphereOverlay />

      <main>
        <HeroWonderland />

        {/* Continuous Multi-Zone Winter Backdrop (Aurora -> Crimson Hearth -> Champagne Gold) */}
        <div className="relative overflow-x-clip bg-[linear-gradient(180deg,#040B1A_0%,#07182E_22%,#150B15_56%,#091628_84%,#050E1C_100%)]">
          <LowerWonderlandBackdrop />

          {/* Zero-height seam dividers keep sections flush for 1-page-per-scroll snapping */}
          <div aria-hidden="true" className="pointer-events-none relative z-40 h-0 w-full overflow-visible">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2">
              <SnowGarlandDivider showLights tone="aurora" />
            </div>
          </div>

          <div className="gsap-section-reveal relative z-30">
            <ChristmasCountdown />
          </div>

          <div aria-hidden="true" className="pointer-events-none relative z-40 h-0 w-full overflow-visible">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2">
              <SnowGarlandDivider showLights={false} tone="aurora" />
            </div>
          </div>

          <div className="relative z-30">
            <SnowGlobesShowcase />
          </div>

          <div aria-hidden="true" className="pointer-events-none relative z-40 h-0 w-full overflow-visible">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2">
              <SnowGarlandDivider showLights tone="crimson" />
            </div>
          </div>

          <div className="gsap-section-reveal relative z-30">
            <ChristmasWishes />
          </div>

          <div aria-hidden="true" className="pointer-events-none relative z-40 h-0 w-full overflow-visible">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2">
              <SnowGarlandDivider showLights={false} tone="gold" />
            </div>
          </div>

          <div className="relative z-30">
            <MysteryGifts />
          </div>

          <div aria-hidden="true" className="pointer-events-none relative z-40 h-0 w-full overflow-visible">
            <div className="absolute inset-x-0 top-0 -translate-y-1/2">
              <SnowGarlandDivider showLights tone="gold" />
            </div>
          </div>

          <div className="relative z-30">
            <NorthPoleSkyCitadelSection />
          </div>
        </div>
      </main>

      <ChristmasFinale />

      <MusicPlayer />
    </div>
  );
}
