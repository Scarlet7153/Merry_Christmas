interface OrnamentProps {
  reducedMotion: boolean;
  isPlaying?: boolean;
}

const HUD_SNOWFLAKES = [
  { left: '10%', size: 3, duration: '7.5s', delay: '0s' },
  { left: '24%', size: 2, duration: '9.2s', delay: '1.8s' },
  { left: '41%', size: 3.5, duration: '8.4s', delay: '0.7s' },
  { left: '58%', size: 2, duration: '10.1s', delay: '2.9s' },
  { left: '72%', size: 3, duration: '7.9s', delay: '1.1s' },
  { left: '86%', size: 2.5, duration: '9.6s', delay: '3.4s' },
  { left: '93%', size: 2, duration: '8.1s', delay: '0.4s' },
];

/**
 * Interior winter clouds, pine silhouettes, and drifting micro-snow inside the HUD card.
 */
export function MusicBoxInteriorBackdrop({ reducedMotion }: OrnamentProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {/* Subtle misty pine & cloud filigree etched into the navy panel */}
      <svg
        viewBox="0 0 360 280"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-40"
        preserveAspectRatio="none"
      >
        <defs>
          <radialGradient id="hudMistGlow" cx="78%" cy="68%" r="55%">
            <stop offset="0%" stopColor="#3B7EA1" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#061121" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="280" fill="url(#hudMistGlow)" />
        {/* Faint evergreen silhouettes behind the tracks */}
        <path
          d="M250 132 L262 110 L256 110 L266 92 L276 110 L270 110 L282 132 Z M286 132 L295 116 L290 116 L298 102 L306 116 L301 116 L310 132 Z"
          fill="#6FA4C7"
          fillOpacity="0.16"
        />
        {/* Decorative swirl motif on the lower-right navy canvas */}
        <path
          d="M225 184 C252 172, 276 186, 294 176 C312 166, 330 176, 344 194 C354 208, 342 232, 318 232 C298 232, 292 216, 306 212"
          stroke="#6FA4C7"
          strokeOpacity="0.24"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M242 204 C264 195, 286 206, 304 198 C320 191, 334 198, 340 212"
          stroke="#F6E29D"
          strokeOpacity="0.15"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>

      {/* CSS snow particles gently drifting down the HUD */}
      {HUD_SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className={`absolute top-0 rounded-full bg-[#FFFDF7]/75 shadow-[0_0_6px_rgba(255,253,247,0.75)] ${
            reducedMotion ? '' : 'hud-snow-flake'
          }`}
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Crown crest ornaments: golden treble clef, swaying crimson-bowed Christmas bell + holly,
 * top floating music stave & animated notes, crystal snowflake, and frosted corner clouds.
 */
export function MusicBoxFrameOrnaments({ reducedMotion, isPlaying = false }: OrnamentProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {/* Top Crown Crest: Musical stave ribbon, notes, snowflake & cloud swirl */}
      <svg
        viewBox="0 0 380 72"
        fill="none"
        className="absolute -top-9 left-0 right-0 h-[72px] w-full overflow-visible"
      >
        <defs>
          <linearGradient id="hudGoldStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.2" />
            <stop offset="30%" stopColor="#F6E29D" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#D4AF37" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F6E29D" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="hudCloudGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F4FAFF" stopOpacity="0.96" />
            <stop offset="60%" stopColor="#B8D4E8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#467294" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {/* Golden treble staff arc above header */}
        <path
          d="M52 44 C112 22, 198 18, 298 32 C320 35, 342 30, 358 22"
          stroke="url(#hudGoldStroke)"
          strokeWidth="1.2"
        />
        <path
          d="M56 50 C116 28, 200 24, 300 38"
          stroke="url(#hudGoldStroke)"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />

        {/* Treble clef silhouette beside header */}
        <g transform="translate(-8 -6)" className={reducedMotion ? '' : 'hud-glow-pulse'}>
          <path
            d="M52 38 C47 35, 46 27, 53 23 C59 20, 62 26, 59 31 C55 36, 48 34, 50 27 C52 19, 59 10, 56 5 C54 2, 51 7, 53 14 L56 40 C57 44, 53 46, 50 44"
            stroke="#F6E29D"
            strokeWidth="1.9"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* Animated floating eighth & beamed notes */}
        <g
          className={reducedMotion || !isPlaying ? '' : 'hud-note-float'}
          style={{ animationDelay: '0s' }}
        >
          <path d="M98 20 L98 9 L111 6 L111 17" stroke="#F6E29D" strokeWidth="1.6" />
          <ellipse cx="95.5" cy="21" rx="3.2" ry="2.2" fill="#F6E29D" />
          <ellipse cx="108.5" cy="18" rx="3.2" ry="2.2" fill="#F6E29D" />
        </g>

        <g
          className={reducedMotion || !isPlaying ? '' : 'hud-note-float'}
          style={{ animationDelay: '0.9s' }}
        >
          <path d="M134 21 L134 9 C139 11, 141 14, 138 17" stroke="#FFE9A8" strokeWidth="1.6" />
          <ellipse cx="131.5" cy="22" rx="3" ry="2.1" fill="#FFE9A8" />
        </g>

        <g
          className={reducedMotion || !isPlaying ? '' : 'hud-note-float'}
          style={{ animationDelay: '1.6s' }}
        >
          <path d="M312 18 L312 7 C317 9, 319 12, 316 15" stroke="#F6E29D" strokeWidth="1.5" />
          <ellipse cx="309.5" cy="19" rx="2.8" ry="2" fill="#F6E29D" />
        </g>

        {/* Ornate Snowflake above right half */}
        <g
          transform="translate(260 19)"
          className={reducedMotion ? '' : 'hud-glow-pulse'}
          style={{ animationDelay: '0.5s' }}
        >
          <path
            d="M0 -9 V9 M-9 0 H9 M-6.4 -6.4 L6.4 6.4 M-6.4 6.4 L6.4 -6.4 M-2.5 -7.5 L0 -5 L2.5 -7.5 M-2.5 7.5 L0 5 L2.5 7.5 M-7.5 -2.5 L-5 0 L-7.5 2.5 M7.5 -2.5 L5 0 L7.5 2.5"
            stroke="#FFFDF7"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r="2" fill="#F6E29D" />
        </g>

        {/* Top-Right Frosted Snow Cloud Swirl */}
        <g transform="translate(332 28)">
          <path
            d="M-6 18 C-10 8, 2 0, 13 4 C19 -3, 33 -1, 35 10 C42 13, 40 26, 29 27 L0 27 C-6 27, -8 22, -6 18 Z"
            fill="url(#hudCloudGrad)"
            stroke="#F6E29D"
            strokeWidth="1.2"
          />
        </g>
      </svg>

      {/* Top-Left Hero Anchor: Holly Leaves, Berries & Swaying Gold Christmas Bell */}
      <svg
        viewBox="0 0 88 94"
        fill="none"
        className="absolute -left-6 -top-6 h-[74px] w-[70px] overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <linearGradient id="hudBellGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF5CC" />
            <stop offset="45%" stopColor="#E6B94D" />
            <stop offset="100%" stopColor="#996F1D" />
          </linearGradient>
          <linearGradient id="hudHollyGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B8754" />
            <stop offset="100%" stopColor="#144529" />
          </linearGradient>
        </defs>

        {/* Frosted curl cradling the bell */}
        <path
          d="M22 40 C10 42, 6 58, 17 68 C22 72, 20 82, 28 84"
          stroke="#F6E29D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Holly sprigs */}
        <path
          d="M36 27 C24 14, 14 21, 9 32 C16 32, 20 38, 17 44 C26 42, 34 36, 36 27 Z"
          fill="url(#hudHollyGreen)"
          stroke="#A3D9B1"
          strokeWidth="0.7"
        />
        <path
          d="M44 26 C50 11, 64 13, 72 22 C65 25, 62 32, 67 38 C56 38, 48 33, 44 26 Z"
          fill="url(#hudHollyGreen)"
          stroke="#A3D9B1"
          strokeWidth="0.7"
        />
        <path
          d="M41 25 C34 10, 44 3, 52 5 C49 12, 52 17, 57 19 C50 24, 45 26, 41 25 Z"
          fill="url(#hudHollyGreen)"
          stroke="#A3D9B1"
          strokeWidth="0.7"
        />

        {/* Swaying Gold Bell */}
        <g className={reducedMotion ? '' : 'hud-bell-sway'}>
          <path
            d="M40 30 C29 31, 27 42, 25 51 C23 57, 19 60, 21 63 L57 67 C60 64, 56 60, 54 54 C53 45, 51 32, 40 30 Z"
            fill="url(#hudBellGold)"
            stroke="#FFF4CC"
            strokeWidth="1.2"
          />
          <circle cx="38" cy="67" r="4.2" fill="#D49B2A" stroke="#FFF4CC" strokeWidth="0.9" />
          {/* Specular bell highlight */}
          <path
            d="M34 37 C31 43, 30 50, 29 56"
            stroke="#FFFDF7"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Crimson satin bow + berries */}
        <path
          d="M39 27 C31 20, 22 25, 26 32 C30 34, 35 31, 39 27 Z M39 27 C47 20, 56 26, 51 33 C47 35, 43 31, 39 27 Z"
          fill="#B91C1C"
          stroke="#F6E29D"
          strokeWidth="0.9"
        />
        <circle cx="39" cy="28" r="3.4" fill="#DC2626" stroke="#F6E29D" strokeWidth="0.9" />
        <circle cx="32" cy="30" r="2.2" fill="#EF4444" />
        <circle cx="46" cy="31" r="2.1" fill="#EF4444" />
      </svg>

      {/* Bottom-Left Frosted Cloud Cluster + Gold Scrollwork */}
      <svg
        viewBox="0 0 110 68"
        fill="none"
        className="absolute -bottom-3 -left-3 h-[56px] w-[96px] overflow-visible drop-shadow-[0_4px_12px_rgba(246,226,157,0.28)]"
      >
        <defs>
          <linearGradient id="hudBottomCloud" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4FAFF" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#B8D4E8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#3B6284" stopOpacity="0.72" />
          </linearGradient>
        </defs>
        <path
          d="M12 46 C4 36, 12 24, 24 27 C28 14, 48 14, 54 27 C64 25, 74 34, 71 45 C82 47, 81 60, 68 60 L22 60 C11 60, 6 52, 12 46 Z"
          fill="url(#hudBottomCloud)"
          stroke="#F6E29D"
          strokeWidth="1.25"
        />
        <path
          d="M72 56 C86 58, 97 54, 106 47"
          stroke="#F6E29D"
          strokeOpacity="0.75"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom-Right Frosted Cloud Curl + Snowflake */}
      <svg
        viewBox="0 0 92 72"
        fill="none"
        className="absolute -bottom-2.5 -right-2.5 h-[60px] w-[80px] overflow-visible"
      >
        <path
          d="M28 60 C40 60, 50 56, 62 58 C74 60, 82 49, 77 40 C85 33, 81 20, 69 20 C67 12, 56 11, 52 19"
          stroke="#F6E29D"
          strokeWidth="1.3"
          strokeLinecap="round"
          fill="#CFE2F0"
          fillOpacity="0.22"
        />
        {/* Tiny bottom-right crystal snowflake */}
        <g transform="translate(52 44)">
          <path
            d="M0 -6 V6 M-6 0 H6 M-4.2 -4.2 L4.2 4.2 M-4.2 4.2 L4.2 -4.2"
            stroke="#FFFDF7"
            strokeOpacity="0.9"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {/* Right-Edge Flowing Musical Staff & Floating Notes */}
      <svg
        viewBox="0 0 40 160"
        fill="none"
        className="absolute -right-5 top-16 h-[150px] w-[36px] overflow-visible"
      >
        <path
          d="M6 12 C26 42, 34 86, 18 122 C14 134, 8 144, 4 152"
          stroke="#F6E29D"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <path
          d="M3 20 C21 48, 28 88, 12 124"
          stroke="#F6E29D"
          strokeOpacity="0.4"
          strokeWidth="0.9"
        />
        <g
          transform="translate(18 28)"
          className={reducedMotion || !isPlaying ? '' : 'hud-note-float'}
          style={{ animationDelay: '0.4s' }}
        >
          <path d="M5 10 V-2 C9 0, 11 3, 8 6" stroke="#F6E29D" strokeWidth="1.5" />
          <ellipse cx="2.8" cy="10.5" rx="2.8" ry="1.9" fill="#F6E29D" />
        </g>
        <g
          transform="translate(22 92)"
          className={reducedMotion || !isPlaying ? '' : 'hud-note-float'}
          style={{ animationDelay: '1.3s' }}
        >
          <path d="M5 10 V-1 C9 1, 10 4, 8 6" stroke="#FFE9A8" strokeWidth="1.4" />
          <ellipse cx="2.8" cy="10.5" rx="2.6" ry="1.8" fill="#FFE9A8" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Animated 3-bar equalizer waveform shown inside the active track's PLAYING badge.
 */
export function AudioWaveformBars({
  isPlaying,
  reducedMotion,
}: {
  isPlaying: boolean;
  reducedMotion: boolean;
}) {
  const heights = ['62%', '100%', '76%'];
  const delays = ['0ms', '180ms', '340ms'];

  return (
    <span aria-hidden="true" className="inline-flex h-3 items-end gap-[2.5px]">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[2.5px] rounded-full bg-[#FFFDF7] ${
            isPlaying && !reducedMotion ? 'hud-wave-bar' : ''
          }`}
          style={{
            height: isPlaying ? h : '45%',
            animationDelay: delays[i],
          }}
        />
      ))}
    </span>
  );
}

/**
 * Bottom floating dock fantasy frame: snow-cloud swirls, holly sprig & gold trim cradling
 * the distinct Crimson Play/Pause capsule and Sapphire Settings medallion.
 */
export function MusicDockOrnaments({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {/* Left holly leaves + berries + frosted snow cloud curl */}
      <svg
        viewBox="0 0 88 76"
        fill="none"
        className="absolute -bottom-2.5 -left-9 h-[64px] w-[74px] overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <linearGradient id="dockCloudGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4FAFF" stopOpacity="0.96" />
            <stop offset="60%" stopColor="#BAD5E9" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#467294" stopOpacity="0.72" />
          </linearGradient>
        </defs>
        {/* Subtle staff flourish curving below */}
        <path
          d="M14 58 C24 68, 42 70, 56 64"
          stroke="#F6E29D"
          strokeOpacity="0.65"
          strokeWidth="1.1"
        />
        {/* Holly leaves */}
        <path
          d="M36 27 C24 12, 16 14, 14 25 C20 28, 22 33, 18 39 C26 40, 34 35, 36 27 Z"
          fill="#22683E"
          stroke="#9CE0B4"
          strokeWidth="0.7"
        />
        <path
          d="M37 26 C35 12, 43 5, 50 9 C48 16, 51 20, 55 22 C49 27, 43 29, 37 26 Z"
          fill="#1B5532"
          stroke="#9CE0B4"
          strokeWidth="0.7"
        />
        <circle cx="38" cy="27" r="3" fill="#DC2626" stroke="#F6E29D" strokeWidth="0.8" />
        <circle cx="33" cy="30" r="2.2" fill="#EF4444" />
        <circle cx="43" cy="29" r="2" fill="#EF4444" />
        {/* Frosted snow cloud swirl */}
        <path
          d="M25 56 C18 50, 22 39, 31 40 C36 31, 50 32, 54 42 C62 44, 62 56, 52 58 L30 58 C27 58, 25 57, 25 56 Z"
          fill="url(#dockCloudGrad)"
          stroke="#F6E29D"
          strokeWidth="1.15"
        />
      </svg>

      {/* Right frosted snow cloud & gold filigree curl */}
      <svg
        viewBox="0 0 64 46"
        fill="none"
        className={`absolute -bottom-2 -right-3 h-[42px] w-[58px] overflow-visible ${
          reducedMotion ? '' : 'hud-glow-pulse'
        }`}
      >
        <path
          d="M8 36 C16 38, 24 38, 34 38 C46 38, 52 29, 46 21 C50 14, 42 7, 34 11 C28 6, 17 10, 17 19"
          stroke="#F6E29D"
          strokeWidth="1.15"
          strokeLinecap="round"
          fill="#CFE2F0"
          fillOpacity="0.22"
        />
      </svg>
    </div>
  );
}
