import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Music, Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { christmasAudio, type AudioState } from '../audio/christmasAudio';
import { MUSIC_TRACKS } from '../data/christmasContent';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Floating luxury Christmas music player pinned to the bottom-right corner.
 * Respects autoplay restrictions (starts paused) and offers track + volume controls.
 */
export function MusicPlayer() {
  const [audio, setAudio] = useState<AudioState>(() => christmasAudio.getState());
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const unsubscribe = christmasAudio.subscribe(setAudio);
    void christmasAudio.play();

    const interactionEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'click',
      'scroll',
    ];

    const removeInteractionListeners = () => {
      interactionEvents.forEach((evt) => {
        window.removeEventListener(evt, handleFirstInteraction, true);
        window.removeEventListener(evt, handleFirstInteraction, false);
      });
    };

    const handleFirstInteraction = () => {
      if (!christmasAudio.getState().isPlaying) {
        removeInteractionListeners();
        return;
      }
      // Try to resume immediately inside the user gesture, then retry once the
      // context confirms it is actually running (some browsers resolve resume()
      // before the state flips).
      void christmasAudio
        .unlockAudio()
        .then((unlocked) => {
          if (unlocked) {
            removeInteractionListeners();
            return;
          }
          window.setTimeout(() => {
            void christmasAudio.unlockAudio().then((retryUnlocked) => {
              if (retryUnlocked) removeInteractionListeners();
            });
          }, 150);
        })
        .catch(() => {});
    };

    // capture:true lets scroll still fire on non-scrollable pages (Chrome only
    // dispatches non-passive wheel/touchmove to capture listeners), so the
    // fallback list also registers them in bubble phase.
    interactionEvents.forEach((evt) => {
      window.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener(evt, handleFirstInteraction, { passive: true });
    });

    return () => {
      removeInteractionListeners();
      unsubscribe();
    };
  }, []);

  const currentTrack =
    MUSIC_TRACKS.find((track) => track.id === audio.trackId) ?? MUSIC_TRACKS[0];

  return (
    <aside
      aria-label="Christmas Music Player"
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-10"
    >
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-72 rounded-2xl border border-[#D4AF37]/60 bg-[#061121] bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.16),transparent_58%),linear-gradient(170deg,#0C1F38_0%,#050E1C_100%)] p-4 text-[#FFFDF7] shadow-[0_24px_60px_rgba(2,8,18,0.96)] ring-1 ring-inset ring-[#FFFDF7]/10 sm:w-80"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/25 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#F6E29D]">
                <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Holiday Music Box</span>
              </div>
              <button
                type="button"
                onClick={() => christmasAudio.setSfxEnabled(!audio.sfxEnabled)}
                aria-label={audio.sfxEnabled ? 'Tắt hiệu ứng chuông' : 'Bật hiệu ứng chuông'}
                className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/30 px-2.5 py-1 text-[10px] font-medium text-[#F6E29D] transition-colors hover:bg-[#D4AF37]/15"
              >
                {audio.sfxEnabled ? (
                  <>
                    <Volume2 className="h-3 w-3" strokeWidth={1.5} />
                    <span>Chuông bật</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3 w-3" strokeWidth={1.5} />
                    <span>Chuông tắt</span>
                  </>
                )}
              </button>
            </div>

            {/* Track List */}
            <div className="mt-3 space-y-1.5">
              {MUSIC_TRACKS.map((track) => {
                const active = track.id === audio.trackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void christmasAudio.setTrack(track.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[#D4AF37]/20 text-[#F6E29D] ring-1 ring-[#D4AF37]/50'
                        : 'text-[#FFFDF7]/75 hover:bg-[#FFFDF7]/5 hover:text-[#FFFDF7]'
                    }`}
                  >
                    <span className="truncate font-medium">{track.title}</span>
                    {active && (
                      <span className="ml-2 shrink-0 text-[10px] uppercase tracking-wider text-[#D4AF37]">
                        {audio.isPlaying ? 'Playing' : 'Selected'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Volume Control */}
            <div className="mt-3.5 border-t border-[#D4AF37]/20 pt-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#FFFDF7]/75">
                <label htmlFor="christmas-volume-slider">Âm lượng</label>
                <span className="tabular-nums text-[#F6E29D]">
                  {Math.round(audio.volume * 100)}%
                </span>
              </div>
              <input
                id="christmas-volume-slider"
                aria-label="Âm lượng"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audio.volume}
                onChange={(e) => christmasAudio.setVolume(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#FFFDF7]/15 accent-[#D4AF37]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Compact Pill */}
      <div className="flex items-center gap-1.5 rounded-full border border-[#D4AF37]/55 bg-[#071426]/95 p-1.5 shadow-gold">
        <button
          type="button"
          onClick={() => void christmasAudio.toggle()}
          aria-pressed={audio.isPlaying}
          aria-label={audio.isPlaying ? 'Tạm dừng nhạc Giáng Sinh' : 'Phát nhạc Giáng Sinh'}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#8B0000] to-[#6B0B0B] px-3.5 py-2 text-xs font-medium text-[#FFFDF7] transition-all hover:from-[#A81818] hover:to-[#8B0000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border border-[#F6E29D]/55 bg-[#071426]/40 text-[#F6E29D] ${
              audio.isPlaying && !reducedMotion ? 'animate-slow-spin' : ''
            }`}
          >
            <Music className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
          <span className="hidden max-w-[140px] truncate sm:inline">
            {audio.isPlaying ? currentTrack.title : 'Nhạc Giáng Sinh'}
          </span>
          {audio.isPlaying ? (
            <Pause className="h-3.5 w-3.5 text-[#F6E29D]" strokeWidth={1.5} />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#F6E29D]" strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label="Cài đặt âm thanh"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#071426]/70 text-[#F6E29D] transition-colors hover:bg-[#D4AF37]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </aside>
  );
}
