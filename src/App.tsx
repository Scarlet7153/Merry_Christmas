import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { christmasAudio } from './audio/christmasAudio';
import { AtmosphereOverlay } from './components/AtmosphereOverlay';
import { ChristmasCountdown } from './components/ChristmasCountdown';
import { ChristmasFinale } from './components/ChristmasFinale';
import { ChristmasWishes } from './components/ChristmasWishes';
import { HeroWonderland } from './components/HeroWonderland';
import { LowerWonderlandBackdrop } from './components/LowerWonderlandBackdrop';
import { MusicPlayer } from './components/MusicPlayer';
import { MysteryGifts } from './components/MysteryGifts';
import { SnowGarlandDivider } from './components/SnowGarlandDivider';
import { SnowGlobesShowcase } from './components/SnowGlobesShowcase';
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

  const handleOpenGiftJourney = () => {
    christmasAudio.playChime('star');
    const target = document.getElementById('mystery-gifts');
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <div ref={mainRef} className="relative min-h-[100dvh] w-full bg-[#040A18] text-[#FFFDF7]">
      {/* Fixed Snow Bokeh, Twinkling Stars & Floating Golden Embers */}
      <AtmosphereOverlay />

      <main>
        <HeroWonderland onExploreClick={handleOpenGiftJourney} />

        {/* Continuous Multi-Zone Winter Backdrop (Aurora -> Crimson Hearth -> Champagne Gold) */}
        <div className="relative overflow-hidden bg-[linear-gradient(180deg,#040B1A_0%,#07182E_22%,#150B15_56%,#091628_84%,#050E1C_100%)]">
          <LowerWonderlandBackdrop />

          <div className="relative z-20 pt-3">
            <SnowGarlandDivider showLights tone="aurora" />
          </div>

          <div className="gsap-section-reveal relative z-30">
            <ChristmasCountdown />
          </div>

          <SnowGarlandDivider showLights={false} tone="aurora" />

          <div className="relative z-30">
            <SnowGlobesShowcase />
          </div>

          <SnowGarlandDivider showLights tone="crimson" />

          <div className="gsap-section-reveal relative z-30">
            <ChristmasWishes />
          </div>

          <SnowGarlandDivider showLights={false} tone="gold" />

          <div className="relative z-30">
            <MysteryGifts />
          </div>
        </div>
      </main>

      <ChristmasFinale />

      <MusicPlayer />
    </div>
  );
}
