# Luxury Christmas Wonderland Website — Design Specification

**Date:** 2026-12-18
**Status:** Ready for User Review (Builder Check Completed)
**Project Root:** `c:\Users\ScarIet\Desktop\Mery_Christmas`

---

## 1. Intent & Aesthetic Direction

Create a flagship **Luxury European Christmas Wonderland** interactive web experience (`MERRY CHRISTMAS`) that immediately immerses visitors in a cinematic, tactile, snow-filled winter wonderland. Rather than a flat landing page with uniform cards, every section uses intentional depth, warm golden illumination, layered 3D WebGL objects, and cohesive editorial pacing.

- **Aesthetic Stance:** *Nocturnal Alpine Atelier* — deep midnight sky (`#071426`), velvet crimson (`#8B0000`), forest emerald (`#064E3B`), brushed champagne gold (`#D4AF37`), and warm candlelight snow white (`#FFFDF7`).
- **Differentiation Anchor:** A real-time 3D WebGL Christmas Plaza Hero (monumental decorated tree, instanced ornaments, glowing star, snowy wooden cabin, flanking pines, aurora, mouse camera parallax) paired with physically hinged 3D greeting cards and real 3D unwrapping gift boxes with particle bursts.
- **Typography:**
  - English Luxury Display: `Cinzel` (used exclusively for English uppercase titles such as `"MERRY CHRISTMAS"` and `"A LITTLE CHRISTMAS MAGIC FOR YOU"` — note: `Cinzel` lacks the Google Fonts `vietnamese` subset, so Vietnamese headings must never use `Cinzel`)
  - Bilingual Editorial Serif: `Playfair Display` (supports full `vietnamese` subset — used for bilingual/Vietnamese display headings and countdown numerals)
  - Calligraphic Script Accents: `Great Vibes` (supports `vietnamese` subset — used for romantic subheadings & signature seals)
  - Body & UI Controls: `Plus Jakarta Sans` (supports `vietnamese` subset — crisp legibility for Vietnamese paragraphs and UI labels)

---

## 2. Goals, Non-Goals & Constraints

### Goals
1. Deliver all 7 feature specifications (Sections 2–8 of the user brief): Hero 3D Entrance, Luxury Glass Countdown, 3D Hinged Wishing Cards, 3D Mystery Gift Boxes, Multi-layer Festive Atmosphere & Decoration, Corner Music Player, and Snowy Pine Finale with Golden Fireworks, stitched cleanly across 5 vertical page bands (`Hero` → `Countdown` → `Wishes` → `Mystery Gifts` → `Finale`) plus global atmosphere/lights/player layers.
2. Responsive across Desktop (`>=1024px`), Tablet (`768px–1023px`), and Mobile (`<768px`), using `min-h-[100dvh]` for the hero.
3. Target smooth 60 FPS using GPU-composited animations (`transform`, `opacity`), capped WebGL DPR (`[1, 1.5]` mobile / `[1, 2]` desktop), and visibility-aware 3D rendering so off-screen WebGL canvases pause when not in viewport.
4. Full `prefers-reduced-motion` support (stops continuous snowfall, parallax, rotation, and particle bursts while preserving all content and click-to-reveal states).
5. Custom festive SVG favicon, zero console errors, zero dead buttons, zero emoji substitutes for visual artwork.

### Non-Goals & Anti-Goals
- No backend server, database, or external copyrighted MP3 hotlinks that could fail or violate licensing.
- No generic uniform square card grids across sections, no unrequested neon-purple SaaS glows, and no autoplay audio prior to user interaction.

---

## 3. Tech Stack & Architecture

- **Core:** React `18.3.x`, Vite `6.x`, TypeScript `5.x`, Tailwind CSS `3.4.x` (pinned React 18 for stable `@react-three/fiber@8` + `@react-three/drei@9` compatibility).
- **3D & Motion:**
  - `three` + `@react-three/fiber` + `@react-three/drei` for the Hero 3D Christmas Wonderland (`HeroScene3D`) and Mystery 3D Gift Boxes (`GiftBoxScene3D`).
  - `framer-motion` for UI spring transitions (3D card tilt & unfolding, countdown digit transitions, unwrapped message banners, music player popover).
  - `gsap` (`ScrollTrigger`) for scroll-linked section reveals and Finale horizon lighting — strictly isolated from Framer Motion component trees and cleaned up via `gsap.context()`.
  - `lucide-react` (`strokeWidth={1.5}`) for clean UI controls.
- **Audio:** Self-contained Web Audio API polyphonic synthesizer (`src/audio/christmasAudio.ts`) generating celesta, warm strings, and festive chime SFX with zero external audio failures.
- **Fallback / Resilience:** WebGL ErrorBoundary + `webglcontextlost` / unsupported fallback (`HeroFallback2D` and accessible interactive fallback boxes) so low-end or non-WebGL browsers still enjoy the complete luxury experience.

### Proposed File Structure
- `index.html` — Google Fonts (`Cinzel`, `Playfair Display`, `Great Vibes`, `Plus Jakarta Sans`), metadata, Christmas SVG favicon (`public/favicon.svg`).
- `src/types/christmas.ts` — Strongly typed data models for wishes, mystery gifts, music tracks, and countdown state.
- `src/data/christmasContent.ts` — All Vietnamese & English copy, 4 luxury wish card definitions, 4 mystery gift definitions.
- `src/audio/christmasAudio.ts` — Polyphonic Web Audio holiday music box & SFX synthesizer (Silent Night, We Wish You a Merry Christmas, Jingle Bells + unwrap/sparkle chimes).
- `src/hooks/useReducedMotion.ts` & `src/hooks/useInViewport.ts` — Accessibility & GPU optimization hooks.
- `src/components/AtmosphereOverlay.tsx` — Fixed `pointer-events-none` global snowfall, twinkling stars, floating gold embers, and subtle aurora/lights layers.
- `src/components/SnowGarlandDivider.tsx` — Luxury animated Christmas string lights & delicate snow-cap architectural molding between sections.
- `src/components/HeroWonderland.tsx` + `src/components/three/HeroScene3D.tsx` — Full-screen 3D winter plaza with monumental tree, instanced ornaments, glowing star, gift boxes, snowy wooden cabin, flanking pines, aurora shader, mouse parallax, and typographic hero overlay + animated CTA.
- `src/components/ChristmasCountdown.tsx` — Real-time countdown to Dec 25 (midnight local time) with 4 Luxury Glass Cards and rolling digits.
- `src/components/ChristmasWishes.tsx` — Asymmetric 3D tactile greeting card showcase (Red Velvet, Emerald Green, Champagne Gold, Snow & Pine) with cursor tilt, sheen sweep, micro snowflakes on hover, and 3D hinged fold-open reveal on click.
- `src/components/MysteryGifts.tsx` + `src/components/three/GiftBoxScene3D.tsx` — Interactive 3D WebGL stage with 4 varied glossy gift boxes & 3D bows; click triggers shake → lid pop → golden light & particle burst → unique Christmas message reveal (plus accessible card triggers & re-wrap reset).
- `src/components/MusicPlayer.tsx` — Floating bottom-right luxury audio controller with rotating icon, play/pause, track switcher, volume slider, and SFX toggle.
- `src/components/ChristmasFinale.tsx` — Night-sky snowy pine forest panorama with golden horizon glow, gentle golden fireworks & rising stars canvas, and progressive text reveal.

---

## 4. Detailed Section Behavior & Calls Made

### 4.1 Hero Section — Magical Christmas Entrance
- **3D Scene (`HeroScene3D`):** Constructed procedurally in Three.js (`InstancedMesh` for 140+ metallic gold/crimson baubles & blinking LED points for 60fps performance), layered snow-tipped pine tiers, spiral golden garland curves, radiant multi-point 3D gold star on top, 7 clustered 3D gifts at the base, distant snowy alpine cabin with glowing amber window panes, flanking snow-laden pines, subtle aurora shader dome, and gentle mouse-driven camera parallax (clamped safely on mobile/gyro-free touch devices).
- **Copy (verbatim):**
  - `"MERRY CHRISTMAS"`
  - `"May Your Christmas Be Filled With Magic, Love & Happiness"`
  - `"Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc."`
  - CTA `"OPEN YOUR CHRISTMAS GIFT"` — animated traveling golden border light, luminous hover glow, smooth-scrolls to the Countdown / Gifts journey and triggers subtle chime if audio is enabled.
- **Builder Call:** Because loading large external `.glb` models or third-party images risks slow load times or broken URLs, all Hero & Gift 3D objects use crisp procedural PBR Three.js geometry + instancing + custom canvas roughness/snow textures wrapped in `React.Suspense` with an atmospheric night-gold preloader fade.

### 4.2 Language Architecture & Copy Integrity (Builder Call)
- **Fixed Bilingual Experience (Builder Call):** Matches the user brief directly (no language-switcher chrome): luxury English display headlines paired with warm Vietnamese body copy and festive bilingual wishes, keeping the UI editorial and uncluttered.
- **Exact Verbatim Copy Included:**
  - Hero: `"MERRY CHRISTMAS"`, `"May Your Christmas Be Filled With Magic, Love & Happiness"`, `"Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc."`, CTA `"OPEN YOUR CHRISTMAS GIFT"`
  - Wishes Section: `"A LITTLE CHRISTMAS MAGIC FOR YOU"`, `"Giáng Sinh không chỉ là ánh đèn lung linh hay những món quà xinh xắn. Đó còn là thời khắc để yêu thương, sẻ chia và trân trọng những người quan trọng trong cuộc sống."`
  - Finale: `"WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU."`, `"MERRY CHRISTMAS & HAPPY NEW YEAR!"`

### 4.3 Christmas Countdown
- Real-time calculation targeting the upcoming `Dec 25 00:00:00` local time (if current local date is Dec 25, displays celebratory `"IT'S CHRISTMAS DAY!"` state; if Dec 26–31, targets next year's Dec 25).
- 4 Luxury Glass Cards (`Days`, `Hours`, `Minutes`, `Seconds`) with champagne-gold hairline borders, warm radial back-glow, snow-dusted top trim, and rolling numeral animation.

### 4.4 Christmas Wishes (`A LITTLE CHRISTMAS MAGIC FOR YOU`)
- Displays the exact English heading (`Cinzel`) and Vietnamese introduction paragraph (`Plus Jakarta Sans` / `Playfair Display`) verbatim from Section 4.2 above.
- 4 distinct 3D cards styled asymmetrically in a staggered 2-column showcase (`md:grid-cols-2` with deliberate vertical offset and bespoke SVG botanical/snowflake crests — never plain uniform squares):
  1. **Red Velvet** (`#8B0000` plush radial shading + gold filigree frame)
  2. **Emerald Satin** (`#064E3B` deep sheen + gold pine crest)
  3. **Champagne Gold** (brushed metallic `#D4AF37` + ivory interior)
  4. **Snow & Pine** (Midnight frost `#071426` + delicate snow-pine pattern)
- Hover produces 3D pointer tilt (`perspective(1200px)`), sweeping light sheen, and floating micro-snowflakes.
- Click opens the card (`rotateY` hinged cover on desktop / smooth layered unfold on mobile) to reveal an inner parchment wish (warm Vietnamese wish + poetic English subtitle) and a working `"Copy Wish / Sao chép lời chúc"` button.

### 4.5 Mystery 3D Gift Boxes (`Hộp Quà Bí Ẩn`)
- Section title `"MYSTERY CHRISTMAS GIFTS"` (`Cinzel`) paired with Vietnamese subtitle `"Hộp Quà Bí Ẩn — Chạm để mở điều kỳ diệu"` (`Playfair Display`).
- **4 interactive 3D gift boxes** inside an on-demand WebGL canvas (`GiftBoxScene3D`) + accessible selection pills below for mobile/keyboard users.
- Clicking any unopened box triggers: shake animation (`0.35s`) → 3D lid + bow pops upward and tilts back → golden volumetric cone glow + 3D golden spark & snowflake burst → reveals that box's unique Vietnamese & English Christmas wish with `"Đã mở X / 4 hộp quà"` progress status and `"Gói lại quà / Re-wrap Gifts"` reset.

### 4.6 Atmosphere, Music Player & Footer Finale
- **Atmosphere:** Fixed lightweight 2D canvas behind content for multi-depth snow, twinkling stars, and floating gold sparkles; CSS/SVG string lights & snow accumulation trim on section dividers.
- **Music Player:** Floating bottom-right luxury controller; starts paused (no autoplay); expands smoothly to adjust volume, switch between 3 festive melodies, and toggle click chimes.
- **Footer Finale:** Layered snowy pine forest silhouette against a midnight-to-golden horizon sky, interactive Canvas golden fireworks + rising stars, and progressive GSAP reveal of `"WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU."` and `"MERRY CHRISTMAS & HAPPY NEW YEAR!"`.

---

## 5. Verification Strategy

1. `npm run build` & `npx tsc --noEmit` succeed with zero TypeScript or bundle errors.
2. Inspect rendered desktop (`1440×900`) and mobile (`390×844`) viewports in a headless/live browser check: verify zero console errors, zero horizontal overflow, Hero 3D canvas renders cleanly, Countdown ticks live, Wishing Cards tilt & open on click, Mystery 3D Gift Boxes shake/open/burst & display distinct wishes, Music Player toggles Play/Pause/Volume cleanly, Finale fireworks & copy render cleanly, and `prefers-reduced-motion` suppresses continuous motion.
