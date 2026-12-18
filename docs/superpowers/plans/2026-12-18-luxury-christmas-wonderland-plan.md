# Luxury Christmas Wonderland Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a cinematic, interactive, responsive 3D Luxury Christmas Wonderland web application (`MERRY CHRISTMAS`) matching all 7 feature bands and design quality standards in the specification.

**Architecture:** A React 18 + Vite + TypeScript application organized into clean, modular feature components with strict library isolation: React Three Fiber / Three.js handles real-time 3D scenes (`HeroScene3D` and `GiftBoxScene3D`) inside visibility-gated containers with WebGL fallback boundaries; Framer Motion drives tactile UI spring transitions (countdown numerals, 3D card tilt/unfold, gift banners, music player); GSAP ScrollTrigger handles scroll-linked section reveals inside strict `useEffect` `gsap.context()` cleanups; and a self-contained Web Audio API polyphonic synthesizer powers copyright-free holiday music and chimes.

**Tech Stack:** React 18.3, Vite 6, TypeScript 5, Tailwind CSS 3.4, `three` + `@react-three/fiber@8` + `@react-three/drei@9`, `framer-motion`, `gsap`, `lucide-react`, Vitest + `@testing-library/react` + `jsdom`.

**Spec:** `docs/superpowers/specs/2026-12-18-luxury-christmas-wonderland-design.md`

## Global Constraints
- Palette tokens strictly defined via CSS variables & Tailwind config: Deep Christmas Red `#8B0000`, Emerald Green `#064E3B`, Champagne Gold `#D4AF37`, Snow White `#FFFDF7`, Midnight Blue `#071426`, plus warm golden light accents.
- Fonts: `Cinzel` strictly for English uppercase display headlines (`"MERRY CHRISTMAS"`, `"A LITTLE CHRISTMAS MAGIC FOR YOU"`, etc.); `Playfair Display`, `Great Vibes`, and `Plus Jakarta Sans` (`vietnamese` subset) for all Vietnamese and bilingual copy.
- Verbatim copy:
  - Hero: `"MERRY CHRISTMAS"`, `"May Your Christmas Be Filled With Magic, Love & Happiness"`, `"Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc."`, CTA `"OPEN YOUR CHRISTMAS GIFT"`
  - Wishes: `"A LITTLE CHRISTMAS MAGIC FOR YOU"`, `"Giáng Sinh không chỉ là ánh đèn lung linh hay những món quà xinh xắn. Đó còn là thời khắc để yêu thương, sẻ chia và trân trọng những người quan trọng trong cuộc sống."`
  - Finale: `"WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU."`, `"MERRY CHRISTMAS & HAPPY NEW YEAR!"`
- Hero height uses `min-h-[100dvh]` (never `h-screen`).
- Zero emoji substitutes for art/icons (`lucide-react` with `strokeWidth={1.5}` + custom SVG filigree + 3D WebGL meshes).
- Audio never auto-plays prior to user interaction; full `prefers-reduced-motion` support across CSS, Canvas, GSAP, Framer Motion, and Three.js.
- WebGL canvases pause render loops when off-screen and wrap in `WebGLErrorBoundary` fallback.

## Review Focus
- Countdown boundary behavior on Dec 25 (`00:00:00`–`23:59:59` returns `isChristmasDay: true`) vs Dec 26–31 (rolls over to next year's Dec 25) vs pre-Dec 25.
- WebGL context loss / unsupported WebGL falls back cleanly to luxury 2D/CSS 3D scenes with zero unhandled errors.
- `prefers-reduced-motion: reduce` disables continuous snowfall, aurora motion, parallax drift, and 3D spin while keeping every click-to-open card/gift interaction working.
- Rapid double-click or keyboard activation (`Enter`/`Space`) on Mystery Gift Boxes is idempotent (`unwrappedIds` Set never duplicates count) and `Copy Wish` handles missing `navigator.clipboard`.
- Mobile `390×844` layout has zero horizontal overflow, legible contrast over 3D/dark backdrops, and touch-safe interactive buttons.

---

### Task 1: Project Scaffolding, Fonts, Theme Tokens, and Test Harness

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `.gitignore`
- Create: `index.html`, `public/favicon.svg`, `src/index.css`, `src/main.tsx`, `src/test/setup.ts`

**Interfaces:**
- Produces: runnable `npm run dev`, `npm run build`, `npm test` (Vitest + Testing Library + jsdom), CSS variables `--color-red`, `--color-emerald`, `--color-gold`, `--color-snow`, `--color-midnight`, Tailwind font families `font-display`, `font-editorial`, `font-script`, `font-sans`.

- [ ] **Step 1: Initialize `package.json` and install dependencies**
  Pin React `18.3.1`, `@react-three/fiber@^8.17.10`, `@react-three/drei@^9.117.3`, `three@^0.169.0`, `@types/three@^0.169.0`, `framer-motion@^11.11.17`, `gsap@^3.12.5`, `lucide-react@^0.460.0`, Tailwind `3.4.x`, Vite `6.x`, Vitest `2.x`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`.
- [ ] **Step 2: Configure `vite.config.ts`, `tsconfig*.json`, `tailwind.config.ts`, `postcss.config.js`, `.gitignore`**
  Include `test` config in `vite.config.ts` (`environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`), plus Tailwind custom colors and font families.
- [ ] **Step 3: Create `public/favicon.svg`, `index.html`, and `src/index.css`**
  Add custom golden-star & evergreen SVG favicon, Google Fonts links (`Cinzel`, `Playfair Display`, `Great Vibes`, `Plus Jakarta Sans` with `subset=vietnamese` support), global CSS variables, custom scrollbar, golden shimmer keyframes, and `@media (prefers-reduced-motion: reduce)` guards.
- [ ] **Step 4: Write baseline smoke test `src/test/setup.test.ts` and verify failure before `App.tsx`, then verify `npm test` passes**
  Run `npx vitest run` → verify setup works cleanly.

---

### Task 2: Domain Types, Content Data, Countdown Logic, and Hooks (TDD)

**Files:**
- Create: `src/types/christmas.ts`
- Create: `src/data/christmasContent.ts`
- Create: `src/utils/countdown.ts`
- Create: `src/hooks/useReducedMotion.ts`
- Create: `src/hooks/useInViewport.ts`
- Test: `src/utils/countdown.test.ts`

**Interfaces:**
- Produces:
  - `CountdownState` (`days`, `hours`, `minutes`, `seconds`, `isChristmasDay`, `targetYear`)
  - `getChristmasCountdown(now?: Date): CountdownState`
  - `WishCardData`, `MysteryGiftData`, `MusicTrackData`
  - `WISH_CARDS`, `MYSTERY_GIFTS`, `MUSIC_TRACKS`, `HERO_COPY`, `WISHES_COPY`, `FINALE_COPY`
  - `useReducedMotion(): boolean`, `useInViewport(ref, rootMargin?): boolean`

- [ ] **Step 1: Write failing tests in `src/utils/countdown.test.ts`**
  Cover: (a) Dec 18 2026 00:00 → 7 days remaining, (b) Dec 24 23:59:59 → 0d 0h 0m 1s, (c) Dec 25 anytime → `isChristmasDay: true` & zeroed values, (d) Dec 26 2026 → targets Dec 25 2027.
- [ ] **Step 2: Run `npx vitest run src/utils/countdown.test.ts` and confirm RED failure**
- [ ] **Step 3: Implement `src/types/christmas.ts`, `src/utils/countdown.ts`, `src/data/christmasContent.ts`, `src/hooks/useReducedMotion.ts`, `src/hooks/useInViewport.ts`**
- [ ] **Step 4: Run `npx vitest run src/utils/countdown.test.ts` and confirm GREEN pass**

---

### Task 3: Polyphonic Web Audio Holiday Engine (`src/audio/christmasAudio.ts`)

**Files:**
- Create: `src/audio/christmasAudio.ts`
- Test: `src/audio/christmasAudio.test.ts`

**Interfaces:**
- Consumes: `MUSIC_TRACKS` from `src/data/christmasContent.ts`
- Produces: `ChristmasAudioEngine` class & singleton `christmasAudio` with methods `play()`, `pause()`, `toggle()`, `setTrack(trackId)`, `setVolume(volume)`, `setSfxEnabled(enabled)`, `playChime(variant: 'card' | 'gift' | 'star')`, `subscribe(listener)`, `getState()`, `dispose()`.

- [ ] **Step 1: Write failing tests in `src/audio/christmasAudio.test.ts`**
  Verify: initial state is `isPlaying: false` (no `AudioContext` created on construction), `setVolume` clamps `[0, 1]`, `setTrack` updates active track safely, `play()`/`pause()` notifies subscribers cleanly even when Web Audio is mocked/unavailable, `playChime()` is no-op when `sfxEnabled === false`.
- [ ] **Step 2: Run `npx vitest run src/audio/christmasAudio.test.ts` and verify RED**
- [ ] **Step 3: Implement `src/audio/christmasAudio.ts`**
  Schedule polyphonic melody + warm bass/pad voices via lookahead timer (`celesta` triangle/sine harmonics + soft ADSR envelope + stereo-free clean master GainNode), plus bell sparkle chime SFX.
- [ ] **Step 4: Run `npx vitest run src/audio/christmasAudio.test.ts` and verify GREEN**

---

### Task 4: Global Atmosphere, String Lights, Snow-Cap Dividers & WebGL Fallback

**Files:**
- Create: `src/components/AtmosphereOverlay.tsx`
- Create: `src/components/SnowGarlandDivider.tsx`
- Create: `src/components/WebGLErrorBoundary.tsx`

**Interfaces:**
- Consumes: `useReducedMotion`
- Produces: `AtmosphereOverlay`, `SnowGarlandDivider`, `WebGLErrorBoundary`

- [ ] **Step 1: Implement `AtmosphereOverlay.tsx`**
  Single fixed `pointer-events-none` 2D Canvas rendering twinkling night stars, 3 parallax depth planes of soft snow flakes, and rising golden bokeh embers, paused automatically when `reducedMotion` is true or tab is hidden (`document.visibilityState`).
- [ ] **Step 2: Implement `SnowGarlandDivider.tsx` & `WebGLErrorBoundary.tsx`**
  Festive swinging string lights SVG with warm alternating glow bulbs (`#D4AF37`, `#FFFDF7`, `#8B0000`, `#064E3B`) + sculpted SVG snowdrift crest; plus clean React ErrorBoundary for WebGL canvases.

---

### Task 5: Hero Section — Magical 3D Christmas Entrance

**Files:**
- Create: `src/components/three/HeroScene3D.tsx`
- Create: `src/components/HeroFallback2D.tsx`
- Create: `src/components/HeroWonderland.tsx`
- Test: `src/components/HeroWonderland.test.tsx`

**Interfaces:**
- Consumes: `HERO_COPY`, `useReducedMotion`, `useInViewport`, `WebGLErrorBoundary`, `christmasAudio`
- Produces: `HeroWonderland({ onExploreClick: () => void })`

- [ ] **Step 1: Write failing component test `src/components/HeroWonderland.test.tsx`**
  Verify verbatim render of `"MERRY CHRISTMAS"`, `"May Your Christmas Be Filled With Magic, Love & Happiness"`, `"Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc."`, CTA `"OPEN YOUR CHRISTMAS GIFT"`, and clicking CTA invokes `onExploreClick`.
- [ ] **Step 2: Run test and confirm RED**
- [ ] **Step 3: Implement `HeroScene3D.tsx`, `HeroFallback2D.tsx`, and `HeroWonderland.tsx`**
  Build procedural Three.js Winter Wonderland inside `<Canvas>` (`frameloop={inView && !reducedMotion ? 'always' : 'demand'}`):
  - Multi-tiered evergreen hero tree with snow-dusted branch collars
  - 140+ `InstancedMesh` metallic gold & ruby ornaments + blinking warm LED points + golden spiral garland ribbon + glowing multi-pointed 3D star on crown
  - Clustered floating/resting 3D gift boxes around base
  - Distant snowy wooden cabin with warm glowing amber windows + flanking snowy pines + aurora sky dome + 3D drifting snow
  - Smooth damped mouse camera parallax (`pointermove` clamped safely)
  - Editorial Hero foreground with `min-h-[100dvh]`, shimmering `"MERRY CHRISTMAS"`, script subheading, Vietnamese blessing, and animated traveling-gold-border CTA `"OPEN YOUR CHRISTMAS GIFT"`.
- [ ] **Step 4: Run `npx vitest run src/components/HeroWonderland.test.tsx` and confirm GREEN**

---

### Task 6: Luxury Glass Countdown Section

**Files:**
- Create: `src/components/ChristmasCountdown.tsx`
- Test: `src/components/ChristmasCountdown.test.tsx`

**Interfaces:**
- Consumes: `getChristmasCountdown`, `useReducedMotion`
- Produces: `ChristmasCountdown`

- [ ] **Step 1: Write failing test `src/components/ChristmasCountdown.test.tsx`**
  Verify `Days`, `Hours`, `Minutes`, `Seconds` labels render, update in real time with `vi.useFakeTimers()`, and display celebration banner on Dec 25.
- [ ] **Step 2: Run test and confirm RED**
- [ ] **Step 3: Implement `ChristmasCountdown.tsx`**
  4 Luxury Glass Cards with midnight frosted glass, champagne-gold hairline borders, ambient golden radial backlight, snow-dusted top molding SVG, and smooth rolling Framer Motion `AnimatePresence` numerals.
- [ ] **Step 4: Run test and confirm GREEN**

---

### Task 7: 3D Hinged Christmas Wishes Gallery

**Files:**
- Create: `src/components/WishCard3D.tsx`
- Create: `src/components/ChristmasWishes.tsx`
- Test: `src/components/ChristmasWishes.test.tsx`

**Interfaces:**
- Consumes: `WISH_CARDS`, `WISHES_COPY`, `christmasAudio`, `useReducedMotion`
- Produces: `ChristmasWishes`

- [ ] **Step 1: Write failing test `src/components/ChristmasWishes.test.tsx`**
  Verify heading `"A LITTLE CHRISTMAS MAGIC FOR YOU"`, verbatim Vietnamese intro paragraph, 4 themed cards (Red Velvet, Emerald Satin, Champagne Gold, Snow & Pine), clicking a card reveals its inside wish message, and clicking Copy Wish triggers clipboard feedback.
- [ ] **Step 2: Run test and confirm RED**
- [ ] **Step 3: Implement `WishCard3D.tsx` and `ChristmasWishes.tsx`**
  Asymmetric staggered 2-column showcase (`md:translate-y-10` alternating column depth); pointer 3D tilt (`perspective(1200px)`), diagonal golden light sheen sweep on hover, micro-snowflakes rising on hover, and hinged 3D fold-open animation revealing parchment wish + bespoke SVG crest + copy-wish feedback button.
- [ ] **Step 4: Run test and confirm GREEN**

---

### Task 8: Interactive 3D Mystery Gift Boxes

**Files:**
- Create: `src/components/three/GiftBoxScene3D.tsx`
- Create: `src/components/MysteryGifts.tsx`
- Test: `src/components/MysteryGifts.test.tsx`

**Interfaces:**
- Consumes: `MYSTERY_GIFTS`, `christmasAudio`, `useReducedMotion`, `useInViewport`, `WebGLErrorBoundary`
- Produces: `MysteryGifts`

- [ ] **Step 1: Write failing test `src/components/MysteryGifts.test.tsx`**
  Verify 4 interactive gift triggers render, clicking opens box and displays its unique message, rapid re-click does not inflate `"Đã mở X / 4 hộp quà"` counter, and `"Gói lại quà"` resets unwrapped state cleanly.
- [ ] **Step 2: Run test and confirm RED**
- [ ] **Step 3: Implement `GiftBoxScene3D.tsx` and `MysteryGifts.tsx`**
  Real 3D WebGL stage with 4 varied glossy gift boxes (Crimson Velvet, Emerald Satin, Champagne Foil, Midnight Gold) with 3D crossed satin ribbons & sculpted loop bows, gentle hover/float animation; click triggers shake → 3D lid & bow lift/tilt open → glowing golden light cone + 3D golden spark & snowflake burst particles → luxury revealed wish panel + accessible keyboard triggers + reset action.
- [ ] **Step 4: Run test and confirm GREEN**

---

### Task 9: Corner Music Player, Snowy Pine Finale & Root Assembly

**Files:**
- Create: `src/components/MusicPlayer.tsx`
- Create: `src/components/ChristmasFinale.tsx`
- Create: `src/App.tsx`
- Test: `src/components/MusicPlayer.test.tsx`
- Test: `src/components/ChristmasFinale.test.tsx`

**Interfaces:**
- Consumes: `christmasAudio`, `MUSIC_TRACKS`, `FINALE_COPY`, all section components
- Produces: `MusicPlayer`, `ChristmasFinale`, `App`

- [ ] **Step 1: Write failing tests in `src/components/MusicPlayer.test.tsx` and `src/components/ChristmasFinale.test.tsx`**
  - `MusicPlayer`: Verify starts paused (no audio played automatically), clicking Play starts audio and rotates icon, expanding panel switches track and adjusts volume slider.
  - `ChristmasFinale`: Verify verbatim `"WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU."` and `"MERRY CHRISTMAS & HAPPY NEW YEAR!"` render plus golden fireworks launch button works.
- [ ] **Step 2: Run tests and confirm RED**
- [ ] **Step 3: Implement `MusicPlayer.tsx`, `ChristmasFinale.tsx`, and `App.tsx`**
  Wire `GSAP ScrollTrigger` section transitions inside `App.tsx` (strictly cleaned up with `gsap.context()`, respecting `useReducedMotion`), connect smooth scroll from Hero CTA to Countdown/Gifts, render layered snowy pine forest silhouette + Canvas golden fireworks & rising stars in Finale.
- [ ] **Step 4: Run full Vitest suite `npx vitest run` and confirm all tests pass**

---

### Task 10: Full Build Verification, Live Browser Audit & Polish

**Files:**
- Clean up stale `.superpowers/` brainstorm directory if unused, verify `public/favicon.svg` and zero console warnings.

- [ ] **Step 1: Run `npx tsc --noEmit`, `npm run build`, and `npx vitest run`**
  Confirm 0 TypeScript errors, clean Vite production bundle, 100% passing unit/component tests.
- [ ] **Step 2: Start Vite server and inspect live desktop (`1440×900`) and mobile (`390×844`) views using browser/Playwright checks**
  Verify: zero console errors, zero horizontal overflow, Hero 3D scene renders & responds, Countdown ticks, 4 Wishing Cards hover/open/copy, 4 Mystery Gift Boxes shake/open/burst/reset, Music Player plays/pauses/volumes cleanly, Finale fireworks & text render cleanly.
- [ ] **Step 3: Final review & verification gate before reporting completion**
