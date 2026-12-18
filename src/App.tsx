import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { christmasAudio } from './audio/christmasAudio';
import { AtmosphereOverlay } from './components/AtmosphereOverlay';
import { ChristmasCountdown } from './components/ChristmasCountdown';
import { ChristmasFinale } from './components/ChristmasFinale';
import { ChristmasWishes } from './components/ChristmasWishes';
import { HeroWonderland } from './components/HeroWonderland';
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
    <div ref={mainRef} className="relative min-h-[100dvh] w-full bg-[#071426] text-[#FFFDF7]">
      {/* Subtle Top Luxury Anchor Navigation */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 sm:px-8">
        <a
          href="#hero"
          className="pointer-events-auto rounded-full border border-[#D4AF37]/35 bg-[#071426]/92 px-4 py-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F6E29D] shadow-[0_8px_24px_rgba(2,8,18,0.6)] transition-colors hover:border-[#D4AF37]"
        >
          Noel Wonderland
        </a>

        <nav
          aria-label="Section Navigation"
          className="pointer-events-auto hidden items-center gap-1 rounded-full border border-[#D4AF37]/30 bg-[#071426]/92 px-2 py-1 text-[11px] font-medium tracking-wider text-[#FFFDF7]/90 shadow-[0_8px_24px_rgba(2,8,18,0.6)] md:flex"
        >
          <a
            href="#countdown"
            className="rounded-full px-3 py-1 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#F6E29D]"
          >
            Countdown
          </a>
          <a
            href="#snow-globes"
            className="rounded-full px-3 py-1 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#F6E29D]"
          >
            Snow Globes
          </a>
          <a
            href="#wishes"
            className="rounded-full px-3 py-1 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#F6E29D]"
          >
            Wishes
          </a>
          <a
            href="#mystery-gifts"
            className="rounded-full px-3 py-1 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#F6E29D]"
          >
            Mystery Gifts
          </a>
        </nav>
      </header>

      {/* Fixed Snow Bokeh, Twinkling Stars & Floating Golden Embers */}
      <AtmosphereOverlay />

      <main>
        <HeroWonderland onExploreClick={handleOpenGiftJourney} />

        <SnowGarlandDivider showLights />

        <div className="gsap-section-reveal relative z-30">
          <ChristmasCountdown />
        </div>

        <SnowGarlandDivider showLights={false} />

        <div className="relative z-30">
          <SnowGlobesShowcase />
        </div>

        <SnowGarlandDivider showLights />

        <div className="gsap-section-reveal relative z-30">
          <ChristmasWishes />
        </div>

        <SnowGarlandDivider showLights={false} />

        <div className="relative z-30">
          <MysteryGifts />
        </div>
      </main>

      <ChristmasFinale />

      <MusicPlayer />
    </div>
  );
}
