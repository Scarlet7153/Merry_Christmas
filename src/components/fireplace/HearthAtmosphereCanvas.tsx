import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { HEARTH_PALETTE, type HearthSettings } from './fireplaceConfig';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  phase: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  life: number;
  maxLife: number;
}

interface HearthAtmosphereCanvasProps {
  settings: HearthSettings;
  celebrationTrigger: number;
}

const CONFETTI_COLORS = [
  HEARTH_PALETTE.flameCore,
  HEARTH_PALETTE.berry,
  HEARTH_PALETTE.ledMint,
  HEARTH_PALETTE.ledPink,
  HEARTH_PALETTE.ledCyan,
  '#FFFDF7',
];

/**
 * Unified 2D Canvas atmospheric particle engine rendering:
 * - Window snowfall clipped cleanly inside the left arched window region
 * - Buoyant rising embers from the terracotta firebox
 * - Warm golden dust motes floating through the firelit room air
 * - Celebration confetti shower when all 4 stockings have been opened
 */
export function HearthAtmosphereCanvas({
  settings,
  celebrationTrigger,
}: HearthAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const confettiRef = useRef<ConfettiPiece[]>([]);
  const prevTriggerRef = useRef(celebrationTrigger);

  useEffect(() => {
    if (celebrationTrigger <= prevTriggerRef.current) return;
    prevTriggerRef.current = celebrationTrigger;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    const width = canvas?.clientWidth || 1100;
    const height = canvas?.clientHeight || 680;
    const burst: ConfettiPiece[] = [];
    for (let i = 0; i < 85; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 3.2 + Math.random() * 5.8;
      burst.push({
        x: width * (0.28 + Math.random() * 0.44),
        y: height * 0.34,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life: 0,
        maxLife: 130 + Math.random() * 70,
      });
    }
    confettiRef.current = burst;
  }, [celebrationTrigger, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let rafId = 0;
    let width = Math.max(320, canvas.clientWidth || 1100);
    let height = Math.max(300, canvas.clientHeight || 680);
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    const resize = () => {
      if (!canvas) return;
      width = Math.max(320, canvas.clientWidth || 1100);
      height = Math.max(300, canvas.clientHeight || 680);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const snow: Particle[] = Array.from({ length: 34 }, (_, i) => ({
      x: (i / 34) * 150,
      y: Math.random() * 418,
      vx: -0.22 + Math.random() * 0.44,
      vy: 0.45 + Math.random() * 0.75,
      size: 1.4 + Math.random() * 2.1,
      alpha: 0.45 + Math.random() * 0.45,
      life: 0,
      maxLife: 999,
      color: '#fffdf7',
      phase: Math.random() * Math.PI * 2,
    }));

    const embers: Particle[] = Array.from({ length: 42 }, () => ({
      x: 600 + (Math.random() - 0.5) * 165,
      y: 520 + Math.random() * 105,
      vx: (Math.random() - 0.5) * 0.48,
      vy: -(0.75 + Math.random() * 1.45),
      size: 1.4 + Math.random() * 2.2,
      alpha: 0.6 + Math.random() * 0.4,
      life: Math.random() * 90,
      maxLife: 80 + Math.random() * 75,
      color: Math.random() > 0.38 ? HEARTH_PALETTE.flameCore : HEARTH_PALETTE.flameOuter,
      phase: Math.random() * Math.PI * 2,
    }));

    const dust: Particle[] = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.1 - Math.random() * 0.2,
      size: 1.1 + Math.random() * 1.6,
      alpha: 0.18 + Math.random() * 0.3,
      life: 0,
      maxLife: 999,
      color: HEARTH_PALETTE.flameMid,
      phase: Math.random() * Math.PI * 2,
    }));

    let flickerPhase = 0;

    const drawStaticOrFrame = (animate: boolean) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const cur = settingsRef.current;

      // Project SVG viewBox (1200x760 preserveAspectRatio="xMidYMid slice") onto canvas coordinates
      const svgScale = Math.max(width / 1200, height / 760);
      const svgOffsetX = (width - 1200 * svgScale) / 2;
      const svgOffsetY = (height - 760 * svgScale) / 2;
      const sx = (vx: number) => svgOffsetX + vx * svgScale;
      const sy = (vy: number) => svgOffsetY + vy * svgScale;

      if (animate) {
        flickerPhase += 0.08;
      }

      // 0. Subtle Real-Time Hearth Flicker Radiance Wash
      if (cur.fireIntensity > 0.15 && cur.warmLight > 0.1) {
        const flicker = animate
          ? 0.9 + Math.sin(flickerPhase * 1.9) * 0.06 + Math.sin(flickerPhase * 4.3) * 0.04
          : 0.94;
        const glowRadius = 210 * svgScale * Math.min(1.25, 0.72 + cur.fireIntensity * 0.32);
        const cx = sx(600);
        const cy = sy(566);
        const radGrad = ctx.createRadialGradient(cx, cy, 8 * svgScale, cx, cy, glowRadius);
        const peakAlpha = Math.min(0.24, 0.11 * cur.warmLight * cur.fireIntensity * flicker);
        radGrad.addColorStop(0, `rgba(255, 200, 110, ${peakAlpha.toFixed(3)})`);
        radGrad.addColorStop(0.5, `rgba(255, 118, 42, ${(peakAlpha * 0.45).toFixed(3)})`);
        radGrad.addColorStop(1, 'rgba(255, 118, 42, 0)');
        ctx.save();
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 1. Snowfall aligned exactly inside left arched window & occluded by window muntin bars
      if (cur.snowEnabled && width >= 768) {
        const winVx = 42;
        const winVw = 150;
        const winTop = 124;
        const winBottom = 542;
        const winArchCy = 200;
        const winArchR = 75;

        ctx.save();
        if (typeof ctx.closePath === 'function' && typeof ctx.clip === 'function') {
          ctx.beginPath();
          ctx.moveTo(sx(winVx), sy(winBottom));
          ctx.lineTo(sx(winVx), sy(winArchCy));
          ctx.arc(sx(winVx + winArchR), sy(winArchCy), winArchR * svgScale, Math.PI, 0, false);
          ctx.lineTo(sx(winVx + winVw), sy(winBottom));
          ctx.closePath();
          ctx.clip();
        }

        snow.forEach((p) => {
          if (animate) {
            p.phase += 0.025;
            p.x += p.vx + Math.sin(p.phase) * 0.22;
            p.y += p.vy;
            if (p.y > winBottom - winTop + 12) {
              p.y = -4;
              p.x = Math.random() * winVw;
            }
            if (p.x < 0) p.x = winVw;
            if (p.x > winVw) p.x = 0;
          }
          const vx = winVx + p.x;
          const vy = winTop + p.y;
          // Hide snowflakes whose visual circle touches any window frame muntin bar
          const rPad = 2.4 + p.size;
          const behindMullion =
            Math.abs(vx - 117) < rPad ||
            Math.abs(vy - 242) < rPad ||
            Math.abs(vy - 342) < rPad ||
            Math.abs(vy - 442) < rPad;
          if (behindMullion) return;

          ctx!.globalAlpha = p.alpha;
          ctx!.fillStyle = p.color;
          ctx!.beginPath();
          ctx!.arc(sx(vx), sy(vy), p.size * svgScale, 0, Math.PI * 2);
          ctx!.fill();
        });
        ctx.restore();
      }

      // 2. Buoyant Glowing Hearth Embers Aligned Strictly Inside Firebox Opening
      const activeEmberCount = Math.round(
        Math.min(embers.length, embers.length * (cur.emberLevel / 1.5) * (0.45 + cur.fireIntensity * 0.55))
      );
      if (cur.emberLevel > 0.05) {
        for (let i = 0; i < activeEmberCount; i += 1) {
          const e = embers[i];
          if (animate) {
            e.life += 1;
            e.phase += 0.06;
            e.x += e.vx + Math.sin(e.phase) * 0.38;
            e.y += e.vy * (0.65 + cur.fireIntensity * 0.45);
            if (e.life >= e.maxLife || e.y < 335 || e.x < 435 || e.x > 765) {
              e.x = 600 + (Math.random() - 0.5) * 160;
              e.y = 595 + Math.random() * 28;
              e.life = 0;
            }
          }
          const lifeRatio = 1 - e.life / e.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, lifeRatio * e.alpha * Math.min(1.2, cur.emberLevel));
          ctx.fillStyle = e.color;
          ctx.shadowColor = HEARTH_PALETTE.flameOuter;
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.arc(sx(e.x), sy(e.y), e.size * svgScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3. Warm Room Floating Dust Motes
      dust.forEach((d) => {
        if (animate) {
          d.phase += 0.018;
          d.x += d.vx + Math.sin(d.phase) * 0.14;
          d.y += d.vy;
          if (d.y < 0) d.y = height;
          if (d.x < 0) d.x = width;
          if (d.x > width) d.x = 0;
        }
        ctx.save();
        ctx.globalAlpha = d.alpha * Math.min(1.3, cur.warmLight);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 4. Celebration Confetti Burst (when 4/4 letters unlocked)
      if (confettiRef.current.length > 0) {
        const nextConfetti: ConfettiPiece[] = [];
        confettiRef.current.forEach((c) => {
          c.life += 1;
          c.vy += 0.085;
          c.vx *= 0.99;
          c.x += c.vx;
          c.y += c.vy;
          c.rot += c.vRot;
          if (c.life < c.maxLife && c.y < height + 30) {
            nextConfetti.push(c);
            const fade = Math.min(1, (c.maxLife - c.life) / 30);
            ctx!.save();
            ctx!.globalAlpha = fade;
            ctx!.translate(c.x, c.y);
            ctx!.rotate(c.rot);
            ctx!.fillStyle = c.color;
            ctx!.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
            ctx!.restore();
          }
        });
        confettiRef.current = nextConfetti;
      }
    };

    if (reducedMotion) {
      drawStaticOrFrame(false);
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const tick = () => {
      drawStaticOrFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-hearth-canvas="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-25 h-full w-full"
      style={{ zIndex: 25 }}
    />
  );
}
