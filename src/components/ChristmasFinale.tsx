import { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, Sparkles } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import { FINALE_COPY } from '../data/christmasContent';
import { useInViewport } from '../hooks/useInViewport';
import { useMotionControl } from '../hooks/useReducedMotion';

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface RisingStar {
  x: number;
  y: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

const FIREWORK_PALETTE = ['#F6E29D', '#D4AF37', '#FFFDF7', '#FCA5A5'];

function traceQuadCurve(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  steps = 7,
  moveToStart = false
) {
  if (moveToStart) {
    ctx.moveTo(x0, y0);
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    ctx.lineTo(px, py);
  }
}

/**
 * Draws a luxury champagne-gold Santa sleigh & 3-reindeer silhouette onto a 2D canvas.
 * Uses primitive Canvas2D paths and translucent glow discs (no expensive shadowBlur).
 */
function drawSantaSleighSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  gallopPhase: number,
  tiltRad: number,
  nowMs: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);

  // Thin golden harness reins connecting sleigh bow to reindeer team
  ctx.strokeStyle = 'rgba(246, 226, 157, 0.48)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  traceQuadCurve(ctx, -4, -5, 18, 2, 42, -5, 6, true);
  ctx.lineTo(74, -8);
  ctx.stroke();

  // Sleigh curved golden runner + vertical support struts (x: -44 .. +2)
  ctx.strokeStyle = 'rgba(246, 226, 157, 0.92)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  traceQuadCurve(ctx, -42, 7, -22, 10, -3, 7, 7, true);
  traceQuadCurve(ctx, -3, 7, 4, 5, 2, -1, 4, false);
  ctx.moveTo(-32, 7);
  ctx.lineTo(-32, 1);
  ctx.moveTo(-12, 7);
  ctx.lineTo(-12, 1);
  ctx.stroke();

  // Sleek sleigh hull silhouette
  ctx.fillStyle = 'rgba(246, 226, 157, 0.88)';
  ctx.beginPath();
  ctx.moveTo(-40, 1);
  traceQuadCurve(ctx, -40, 1, -43, -11, -34, -15, 5, false);
  traceQuadCurve(ctx, -34, -15, -26, -8, -14, -7, 5, false);
  traceQuadCurve(ctx, -14, -7, -6, -11, -2, -5, 4, false);
  traceQuadCurve(ctx, -2, -5, -4, 2, -14, 2, 4, false);
  ctx.lineTo(-37, 2);
  ctx.lineTo(-40, 1);
  ctx.fill();

  // Brimming toy sack bulge
  ctx.fillStyle = 'rgba(212, 175, 55, 0.78)';
  ctx.beginPath();
  ctx.arc(-28, -9, 6.2, 0, Math.PI * 2);
  ctx.fill();

  // Seated Santa silhouette & iconic hat
  ctx.fillStyle = 'rgba(255, 253, 247, 0.94)';
  ctx.beginPath();
  ctx.arc(-16, -11, 4.4, 0, Math.PI * 2); // Torso
  ctx.arc(-15, -17.5, 3.1, 0, Math.PI * 2); // Head
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17.8, -18.5);
  traceQuadCurve(ctx, -17.8, -18.5, -19, -24, -23.5, -21, 5, false);
  ctx.lineTo(-13.5, -19.2);
  ctx.lineTo(-17.8, -18.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-24, -21, 1.4, 0, Math.PI * 2); // Hat pompom
  ctx.fill();

  // Warm front sleigh lantern glow
  ctx.fillStyle = 'rgba(255, 215, 110, 0.28)';
  ctx.beginPath();
  ctx.arc(-2, -6, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(-2, -6, 2.0, 0, Math.PI * 2);
  ctx.fill();

  // 3 Galloping Reindeer in staggered stride
  const deerOffsets = [22, 46, 72];
  deerOffsets.forEach((dx, idx) => {
    const stride = gallopPhase + idx * 0.95;
    const bounceY = -3 + Math.sin(stride) * 2.2 - idx * 1.4;
    const bodyTilt = -Math.sin(stride) * 0.14;
    const frontLeg = Math.sin(stride) * 0.55;
    const backLeg = -Math.sin(stride - 0.5) * 0.52;

    ctx.save();
    ctx.translate(dx, bounceY);
    ctx.rotate(bodyTilt);

    // Torso (scaled circle avoids needing CanvasRenderingContext2D.ellipse)
    ctx.fillStyle = idx === 2 ? 'rgba(255, 246, 214, 0.95)' : 'rgba(246, 226, 157, 0.88)';
    ctx.save();
    ctx.scale(2.2, 1);
    ctx.beginPath();
    ctx.arc(0, 0, 3.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neck + head
    ctx.beginPath();
    ctx.moveTo(4.5, -1.2);
    ctx.lineTo(8.5, -6.5);
    ctx.lineTo(12.2, -5.2);
    ctx.lineTo(8.2, -2.5);
    ctx.lineTo(4.5, -1.2);
    ctx.fill();

    // Branched antlers
    ctx.strokeStyle = 'rgba(246, 226, 157, 0.85)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(7.8, -6.5);
    ctx.lineTo(6.2, -11.8);
    ctx.moveTo(7.1, -9.2);
    ctx.lineTo(9.4, -10.8);
    ctx.stroke();

    // Galloping front & back legs
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(4.2, 1.5);
    ctx.lineTo(4.2 + Math.sin(frontLeg) * 6.5, 1.5 + Math.cos(frontLeg) * 6.5);
    ctx.moveTo(-4.4, 1.5);
    ctx.lineTo(-4.4 + Math.sin(backLeg) * 6.5, 1.5 + Math.cos(backLeg) * 6.5);
    ctx.stroke();

    // Glowing red Rudolph nose on lead deer
    if (idx === 2) {
      const nosePulse = 0.72 + 0.28 * Math.sin(nowMs * 0.009);
      ctx.fillStyle = `rgba(255, 72, 58, ${0.32 * nosePulse})`;
      ctx.beginPath();
      ctx.arc(12.6, -5.2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF3B30';
      ctx.beginPath();
      ctx.arc(12.6, -5.2, 1.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  });

  ctx.restore();
}

/**
 * Emotional night-sky finale with layered snowy pine forest silhouette,
 * golden horizon glow, rising stars, and interactive golden fireworks.
 */
export function ChristmasFinale() {
  const footerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inView = useInViewport(footerRef, '80px', false);
  const { reducedMotion, gentleAmbient, isStatic } = useMotionControl();
  const freezeFinaleCanvas = isStatic;
  const burstQueueRef = useRef<number>(0);
  const sleighQueueRef = useRef<number>(0);

  const triggerFireworkBurst = useCallback(() => {
    burstQueueRef.current += 2;
    sleighQueueRef.current += 1;
    christmasAudio.playChime('star');
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || 480;
    const dpr = 1;

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || 480;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const sparks: FireworkSpark[] = [];
    const risingStars: RisingStar[] = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: height * (0.4 + Math.random() * 0.55),
      vy: 14 + Math.random() * 24,
      r: 1.1 + Math.random() * 1.9,
      alpha: 0.35 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const spawnFirework = (cx: number, cy: number) => {
      const count = 34;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const speed = 55 + Math.random() * 115;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.65,
          size: 1.5 + Math.random() * 2.0,
          color: FIREWORK_PALETTE[i % FIREWORK_PALETTE.length],
        });
      }
    };

    const drawStaticStars = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#F6E29D';
      for (const star of risingStars) {
        ctx.globalAlpha = star.alpha;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (freezeFinaleCanvas || !inView) {
      drawStaticStars();
      const onIdleResize = () => {
        resize();
        drawStaticStars();
      };
      window.addEventListener('resize', onIdleResize);
      return () => window.removeEventListener('resize', onIdleResize);
    }

    let rafId = 0;
    let lastTs = performance.now();
    let autoSpawnClock = 0.6;
    const sleighPass = {
      active: true,
      progress: 0.06,
      duration: gentleAmbient ? 11.5 : 8.2,
      cooldown: 6.5,
      trailClock: 0,
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);

        // Rising golden stars (zero per-frame rgba string allocation)
        ctx.fillStyle = '#F6E29D';
        for (const star of risingStars) {
          star.y -= star.vy * dt * (gentleAmbient ? 0.45 : 1);
          if (star.y < -10) {
            star.y = height * 0.92;
            star.x = Math.random() * width;
          }
          const twinkle = 0.6 + 0.4 * Math.sin(now * 0.002 + star.phase);
          ctx.globalAlpha = star.alpha * twinkle;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Golden Santa sleigh & reindeer flight across upper starry sky
        if (!sleighPass.active) {
          if (sleighQueueRef.current > 0) {
            sleighQueueRef.current -= 1;
            sleighPass.active = true;
            sleighPass.progress = 0;
          } else {
            sleighPass.cooldown -= dt;
            if (sleighPass.cooldown <= 0) {
              sleighPass.active = true;
              sleighPass.progress = 0;
              sleighPass.cooldown = gentleAmbient ? 11 : 6.8;
            }
          }
        } else {
          sleighPass.progress += dt / sleighPass.duration;
          if (sleighPass.progress >= 1) {
            sleighPass.active = false;
            sleighPass.progress = 0;
            if (sleighQueueRef.current > 0) {
              sleighQueueRef.current -= 1;
              sleighPass.active = true;
            }
          } else {
            const u = sleighPass.progress;
            const sleighScale = width < 640 ? 0.85 : 1.12;
            const sx = -130 + u * (width + 260);
            const sy = height * 0.24 - Math.sin(u * Math.PI) * (height * 0.085);
            const slope = -Math.cos(u * Math.PI) * 0.14;
            const gallopPhase = now * (gentleAmbient ? 0.0045 : 0.0075);

            ctx.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 1.45);
            drawSantaSleighSilhouette(ctx, sx, sy, sleighScale, gallopPhase, slope, now);

            // Soft golden stardust wake behind the sleigh runners
            sleighPass.trailClock += dt;
            if (sleighPass.trailClock >= 0.045 && sparks.length < 220) {
              sleighPass.trailClock = 0;
              sparks.push({
                x: sx - 38 * sleighScale,
                y: sy + (Math.random() - 0.5) * 8,
                vx: -24 - Math.random() * 24,
                vy: -8 + Math.random() * 14,
                life: 0,
                maxLife: 0.75 + Math.random() * 0.45,
                size: 1.2 + Math.random() * 1.4,
                color: FIREWORK_PALETTE[Math.floor(Math.random() * 3)],
              });
            }
          }
        }

        // Periodic subtle golden fireworks (skip automatic firework strobes under gentleAmbient)
        if (!gentleAmbient) {
          autoSpawnClock -= dt;
        }
        if ((!gentleAmbient && autoSpawnClock <= 0) || burstQueueRef.current > 0) {
          if (burstQueueRef.current > 0) {
            burstQueueRef.current -= 1;
          } else {
            autoSpawnClock = 2.4 + Math.random() * 1.8;
          }
          spawnFirework(
            width * (0.18 + Math.random() * 0.64),
            height * (0.16 + Math.random() * 0.34)
          );
        }

        // Update & draw sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life += dt;
          if (s.life >= s.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          s.vy += 42 * dt; // Gentle gravity
          s.vx *= 0.985;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          const progress = s.life / s.maxLife;
          const alpha = Math.max(0, 1 - progress);

          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    window.addEventListener('resize', resize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [freezeFinaleCanvas, gentleAmbient, inView]);

  return (
    <footer
      ref={footerRef}
      id="finale"
      data-fullpage-section="finale"
      aria-label="Christmas Finale"
      className="relative z-30 flex min-h-[100dvh] snap-start snap-always flex-col justify-center overflow-hidden bg-[linear-gradient(180deg,#050E1C_0%,#050E1C_45%,#16131E_82%,#2A1F18_100%)] py-16"
    >
      {/* Golden Horizon Sunrise Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-[radial-gradient(ellipse_at_50%_100%,rgba(212,175,55,0.34),rgba(139,0,0,0.1)_42%,transparent_72%)]"
      />

      {/* Interactive Fireworks & Rising Stars Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Layered Snowy Alpine Mountains & Conifer Forest Horizon */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 w-full sm:h-64"
      >
        {/* Distant Moonlit Alpine Peaks */}
        <path
          d="M0,280 L0,165 L140,85 L280,148 L430,68 L590,142 L740,58 L910,138 L1075,72 L1235,146 L1365,90 L1440,130 L1440,280 Z"
          fill="#0B1E34"
          fillOpacity="0.82"
        />
        <path
          d="M140,85 L186,114 L132,126 L94,114 Z M430,68 L482,102 L426,116 L378,100 Z M740,58 L800,98 L735,112 L682,95 Z M1075,72 L1132,108 L1070,122 L1022,104 Z"
          fill="#DCEAF8"
          fillOpacity="0.16"
        />
        {/* Mid-ground Snow-Dusted Pine Ridge */}
        <path
          d="M0,280 L0,185 L38,142 L68,176 L105,126 L142,175 L188,136 L232,182 L285,122 L338,178 L392,135 L446,184 L504,124 L560,180 L615,138 L672,186 L728,120 L785,178 L842,134 L900,182 L958,125 L1015,178 L1072,136 L1128,184 L1185,122 L1242,180 L1300,138 L1356,182 L1404,134 L1440,172 L1440,280 Z"
          fill="#072B24"
          fillOpacity="0.9"
        />
        {/* Foreground Dark Evergreen Ridge */}
        <path
          d="M0,280 L0,218 L52,162 L98,215 L155,152 L212,216 L270,168 L325,220 L392,158 L455,218 L518,165 L580,222 L652,155 L718,218 L785,162 L852,220 L920,152 L988,218 L1056,166 L1124,222 L1192,154 L1260,218 L1328,168 L1392,216 L1440,192 L1440,280 Z"
          fill="#041918"
        />
        {/* Golden Snow Rim Horizon */}
        <path
          d="M0,248 Q360,226 720,244 T1440,240 L1440,280 L0,280 Z"
          fill="#FFFDF7"
          fillOpacity="0.12"
        />
      </svg>

      {/* Finale Typography & Actions */}
      <div className="relative z-20 mx-auto max-w-4xl px-5 text-center sm:px-8">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="font-display text-sm font-medium uppercase tracking-[0.26em] text-[#F6E29D]/90 sm:text-lg">
            {FINALE_COPY.quote}
          </p>

          <h2 className="mt-5 font-display text-3xl font-bold tracking-[0.12em] text-gold-foil sm:text-5xl">
            {FINALE_COPY.salutation}
          </h2>

          <p className="mt-4 font-editorial text-base italic text-[#FFFDF7]/85 sm:text-lg">
            {FINALE_COPY.subtitleVi}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={triggerFireworkBurst}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#8B0000]/85 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFDF7] shadow-gold transition-all hover:scale-[1.03] hover:bg-[#A81818] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
            >
              <Sparkles className="h-4 w-4 text-[#F6E29D]" strokeWidth={1.5} />
              <span>Thắp sáng pháo hoa vàng</span>
            </button>

            <button
              type="button"
              onClick={handleBackToTop}
              className="inline-flex items-center gap-2 rounded-full border border-[#FFFDF7]/30 bg-[#071426]/90 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFDF7] transition-all hover:border-[#D4AF37] hover:text-[#F6E29D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E29D]"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
              <span>Trở về đỉnh cây thông</span>
            </button>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
