import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Music, Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { christmasAudio, type AudioState } from '../audio/christmasAudio';
import { MUSIC_TRACKS } from '../data/christmasContent';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  AudioWaveformBars,
  MusicBoxFrameOrnaments,
  MusicBoxInteriorBackdrop,
  MusicDockOrnaments,
} from './MusicBoxOrnaments';

/**
 * Floating Christmas Fantasy HUD music player & collapsible Holiday Music Box
 * pinned to the bottom-right corner.
 */
export function MusicPlayer() {
  const [audio, setAudio] = useState<AudioState>(() => christmasAudio.getState());
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const interactionEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'mousedown',
      'keydown',
      'touchend',
      'click',
    ];

    const removeInteractionListeners = () => {
      interactionEvents.forEach((evt) => {
        window.removeEventListener(evt, handleFirstInteraction, true);
        window.removeEventListener(evt, handleFirstInteraction, false);
      });
    };

    function handleFirstInteraction(evt: Event) {
      if ((evt.target as Element | null)?.closest('[data-music-toggle="true"]')) {
        return;
      }
      const st = christmasAudio.getState();
      if (!st.isPlaying && !st.awaitingUnlock) {
        removeInteractionListeners();
        return;
      }
      void christmasAudio
        .unlockAudio()
        .then((unlocked) => {
          if (unlocked) {
            removeInteractionListeners();
          }
        })
        .catch(() => {});
    }

    const unsubscribe = christmasAudio.subscribe((nextState) => {
      setAudio(nextState);
    });

    interactionEvents.forEach((evt) => {
      window.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true });
      window.addEventListener(evt, handleFirstInteraction, { passive: true });
    });

    // Only strip gesture listeners once initial play() genuinely resolved without browser blocking.
    void christmasAudio.play().then(() => {
      if (!active) return;
      const st = christmasAudio.getState();
      if (st.isPlaying && !st.awaitingUnlock) {
        removeInteractionListeners();
      }
    });

    return () => {
      active = false;
      removeInteractionListeners();
      unsubscribe();
    };
  }, []);

  const currentTrack =
    MUSIC_TRACKS.find((track) => track.id === audio.trackId) ?? MUSIC_TRACKS[0];
  const volumePercent = Math.round(Math.max(0, Math.min(1, audio.volume)) * 100);

  return (
    <aside
      aria-label="Christmas Music Player"
      className="fixed bottom-4 right-5 z-50 flex flex-col items-end gap-3.5 sm:bottom-6 sm:right-10"
    >
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-[min(22.5rem,calc(100vw-2.25rem))] overflow-visible rounded-2xl border-[1.5px] border-[#E8C56E]/85 bg-[#061121] bg-[radial-gradient(circle_at_top_center,rgba(36,98,136,0.34),transparent_62%),linear-gradient(175deg,#0D2442_0%,#061121_58%,#040B18_100%)] text-[#FFFDF7] shadow-[0_0_32px_rgba(246,226,157,0.22),0_26px_64px_rgba(2,8,18,0.96)] ring-1 ring-inset ring-[#FFFDF7]/15"
          >
            <MusicBoxInteriorBackdrop reducedMotion={reducedMotion} />
            <MusicBoxFrameOrnaments reducedMotion={reducedMotion} isPlaying={audio.isPlaying} />

            {/* Curved Teal-Navy Fantasy Crest Header */}
            <div className="relative z-10 flex items-center justify-between gap-2 rounded-t-[15px] border-b border-[#F6E29D]/35 bg-gradient-to-r from-[#0F314D]/92 via-[#1A4E6E]/88 to-[#0F314D]/92 px-3.5 py-2.5 pl-12 sm:pl-14">
              <h2 className="font-display text-gold-foil truncate text-[12px] font-bold uppercase tracking-[0.13em] sm:text-[13px]">
                Holiday Music Box
              </h2>

              <button
                type="button"
                onClick={() => christmasAudio.setSfxEnabled(!audio.sfxEnabled)}
                aria-label={audio.sfxEnabled ? 'Tắt hiệu ứng chuông' : 'Bật hiệu ứng chuông'}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
                  audio.sfxEnabled
                    ? 'border-[#F6E29D]/75 bg-gradient-to-b from-[#6B501C]/95 to-[#48330D]/95 text-[#FFF5CC] shadow-[0_0_12px_rgba(212,175,55,0.3)] hover:brightness-110'
                    : 'border-[#D4AF37]/30 bg-[#081A30]/80 text-[#C7D7EB]/75 hover:border-[#D4AF37]/60 hover:text-[#FFFDF7]'
                }`}
              >
                {audio.sfxEnabled ? (
                  <>
                    <Volume2 className="h-3 w-3 text-[#F6E29D]" strokeWidth={1.75} />
                    <span>Chuông bật</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3 w-3" strokeWidth={1.75} />
                    <span>Chuông tắt</span>
                  </>
                )}
              </button>
            </div>

            {/* Track List */}
            <div className="relative z-10 px-4 pt-3">
              <div className="space-y-1">
                {MUSIC_TRACKS.map((track) => {
                  const active = track.id === audio.trackId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => void christmasAudio.setTrack(track.id)}
                      className={`group flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
                        active
                          ? 'rounded-full border border-[#F6E29D]/90 bg-gradient-to-r from-[#75591F]/85 via-[#B88D3B]/55 to-[#6B4E1A]/85 text-[#FFFDF7] shadow-[0_0_20px_rgba(246,226,157,0.36),inset_0_1px_0_rgba(255,253,247,0.42)]'
                          : 'rounded-xl border-b border-[#D4AF37]/15 text-[#DCE8F6]/85 hover:bg-[#FFFDF7]/5 hover:text-[#FFFDF7]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Music
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active
                              ? 'text-[#FFEFA8] drop-shadow-[0_0_6px_rgba(246,226,157,0.85)]'
                              : 'text-[#8FAFD2] group-hover:text-[#F6E29D]'
                          }`}
                          strokeWidth={1.75}
                        />
                        <span
                          className={`truncate ${
                            active ? 'font-semibold tracking-wide text-[#FFFDF7]' : 'font-medium'
                          }`}
                        >
                          {track.title}
                        </span>
                      </span>

                      {active && (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#F6E29D]/75 bg-[#583F12]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF7] shadow-[0_0_10px_rgba(246,226,157,0.28)]">
                          <AudioWaveformBars
                            isPlaying={audio.isPlaying}
                            reducedMotion={reducedMotion}
                          />
                          <span>{audio.isPlaying ? 'Playing' : 'Selected'}</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Luminous Fantasy Volume Control */}
            <div className="relative z-10 px-4 pb-4 pt-3.5">
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#E8F1FC]/90">
                <label
                  htmlFor="christmas-volume-slider"
                  className="inline-flex cursor-pointer items-center gap-1.5"
                >
                  {volumePercent === 0 ? (
                    <VolumeX className="h-3.5 w-3.5 text-[#C7D7EB]" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#F6E29D]" strokeWidth={1.75} />
                  )}
                  <span>Âm lượng</span>
                </label>
                <span className="tabular-nums font-semibold text-[#F6E29D]">
                  {volumePercent}%
                </span>
              </div>

              <div className="relative flex h-6 items-center">
                <div className="h-2 w-full overflow-hidden rounded-full border border-[#385E88]/65 bg-[#0A1F38] shadow-inner">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C89328] via-[#F6E29D] to-[#FFE79E] shadow-[0_0_14px_rgba(246,226,157,0.85)]"
                    style={{ width: `${volumePercent}%` }}
                  />
                </div>

                {/* Glowing Music-Note Thumb Medallion */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#FFFDF7] bg-gradient-to-b from-[#FFF2B5] to-[#C89122] text-[#4A3006] shadow-[0_0_14px_rgba(255,228,140,0.95)] ${
                    reducedMotion ? '' : 'hud-glow-pulse'
                  }`}
                  style={{ left: `${volumePercent}%` }}
                >
                  <Music className="h-2.5 w-2.5" strokeWidth={2.25} />
                </span>

                <input
                  id="christmas-volume-slider"
                  aria-label="Âm lượng"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.volume}
                  onChange={(e) => christmasAudio.setVolume(parseFloat(e.target.value))}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Split Fantasy Control Dock */}
      <div className="relative flex items-center gap-2 rounded-full border-[1.5px] border-[#E8C56E]/80 bg-[#061529]/95 p-1.5 pl-3 pr-1.5 shadow-[0_0_26px_rgba(246,226,157,0.28),0_14px_34px_rgba(2,8,18,0.88)]">
        <MusicDockOrnaments reducedMotion={reducedMotion} />

        {/* Crimson Play / Pause Capsule */}
        <button
          type="button"
          data-music-toggle="true"
          onClick={() => void christmasAudio.toggle()}
          aria-pressed={audio.isPlaying}
          aria-label={
            audio.isPlaying
              ? 'Tạm dừng nhạc Giáng Sinh'
              : audio.awaitingUnlock
                ? 'Chạm để bật nhạc Giáng Sinh'
                : 'Phát nhạc Giáng Sinh'
          }
          className={`group relative z-10 flex items-center gap-2.5 rounded-full border border-[#F6E29D]/80 bg-gradient-to-b from-[#D2352A] via-[#A91E18] to-[#7D120F] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF7] shadow-[0_0_16px_rgba(210,53,42,0.45),inset_0_1px_0_rgba(255,235,210,0.45)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
            audio.awaitingUnlock && !reducedMotion ? 'hud-glow-pulse' : ''
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full border border-[#F6E29D]/55 bg-[#4D0A09]/45 text-[#FFEFA8] ${
              audio.isPlaying && !reducedMotion ? 'animate-slow-spin' : ''
            }`}
          >
            <Music className="h-3 w-3" strokeWidth={1.75} />
          </span>

          <span className="max-w-[115px] truncate tracking-wide sm:max-w-[140px]">
            {audio.isPlaying
              ? currentTrack.title
              : audio.awaitingUnlock
                ? `Bật ${currentTrack.title}`
                : 'Nhạc Giáng Sinh'}
          </span>

          <span aria-hidden="true" className="h-3.5 w-px bg-[#F6E29D]/45" />

          {audio.isPlaying ? (
            <Pause className="h-3.5 w-3.5 text-[#FFEFA8]" strokeWidth={2} />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#FFEFA8]" strokeWidth={2} />
          )}
        </button>

        {/* Distinct Deep-Navy & Gold Settings Medallion */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label="Cài đặt âm thanh"
          className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D] ${
            expanded
              ? 'border-[#FFFDF7] bg-gradient-to-b from-[#1A4B7C] to-[#0B2242] text-[#FFFDF7] shadow-[0_0_18px_rgba(246,226,157,0.65)]'
              : 'border-[#E8C56E]/75 bg-gradient-to-b from-[#13335A] to-[#081A33] text-[#F6E29D] shadow-[0_0_12px_rgba(212,175,55,0.28),inset_0_1px_0_rgba(255,253,247,0.22)] hover:border-[#FFFDF7] hover:brightness-125'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}
