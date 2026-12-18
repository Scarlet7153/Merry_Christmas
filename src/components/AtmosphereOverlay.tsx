import { useEffect, useRef } from 'react';
import { useMotionControl } from '../hooks/useReducedMotion';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftPhase: number;
  driftAmp: number;
  depth: number;
  alpha: number;
}

interface TwinkleStar {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  speed: number;
  isCross: boolean;
}

interface GoldEmber {
  x: number;
  y: number;
  r: number;
  speedY: number;
  phase: number;
  alpha: number;
}

interface FestiveEdgeBokeh {
  xNorm: number;
  y: number;
  size: number;
  speedY: number;
  phase: number;
  alpha: number;
  paletteIndex: 0 | 1 | 2;
}

function createBokehSprite(innerColor: string, midColor: string, outerColor: string) {
  const sprite = document.createElement('canvas');
  sprite.width = 48;
  sprite.height = 48;
  const sCtx = sprite.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(24, 24, 1, 24, 24, 22);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, outerColor);
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 48, 48);
  }
  return sprite;
}

function createAuroraSprite(coreColor: string, midColor: string, edgeColor: string) {
  const sprite = document.createElement('canvas');
  sprite.width = 192;
  sprite.height = 128;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.translate(96, 64);
    ctx.scale(1.45, 0.95);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 64);
    grad.addColorStop(0, coreColor);
    grad.addColorStop(0.42, midColor);
    grad.addColorStop(1, edgeColor);
    ctx.fillStyle = grad;
    ctx.fillRect(-66, -68, 132, 136);
    ctx.restore();
  }
  return sprite;
}

/**
 * Fixed, zero-allocation atmospheric overlay using cached radial bokeh & aurora sprites
 * for multi-depth snow, twinkling stars, undulating site-wide northern lights, shooting stars,
 * and warm floating golden dust.
 */
export function AtmosphereOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion, gentleAmbient, isStatic } = useMotionControl();
  const freezeParticles = isStatic;
  const allowParallax = !reducedMotion;
  const frameIntervalMs = gentleAmbient ? 55 : 30;
  const speedMultiplier = gentleAmbient ? 0.45 : 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snowSprite = createBokehSprite(
      'rgba(255, 253, 247, 1)',
      'rgba(232, 242, 255, 0.55)',
      'rgba(232, 242, 255, 0)'
    );
    const goldSprite = createBokehSprite(
      'rgba(246, 226, 157, 1)',
      'rgba(212, 175, 55, 0.45)',
      'rgba(212, 175, 55, 0)'
    );
    const ambientBokehSprites = [
      createBokehSprite(
        'rgba(246, 226, 157, 0.55)',
        'rgba(212, 175, 55, 0.2)',
        'rgba(212, 175, 55, 0)'
      ),
      createBokehSprite(
        'rgba(248, 113, 113, 0.45)',
        'rgba(153, 27, 27, 0.18)',
        'rgba(153, 27, 27, 0)'
      ),
      createBokehSprite(
        'rgba(110, 231, 183, 0.45)',
        'rgba(6, 78, 59, 0.18)',
        'rgba(6, 78, 59, 0)'
      ),
    ];
    const auroraSprites = [
      createAuroraSprite(
        'rgba(20, 184, 166, 0.36)',
        'rgba(56, 189, 248, 0.16)',
        'rgba(56, 189, 248, 0)'
      ),
      createAuroraSprite(
        'rgba(124, 58, 237, 0.28)',
        'rgba(212, 175, 55, 0.12)',
        'rgba(212, 175, 55, 0)'
      ),
      createAuroraSprite(
        'rgba(16, 185, 129, 0.32)',
        'rgba(147, 197, 253, 0.14)',
        'rgba(16, 185, 129, 0)'
      ),
    ];

    const shootingStar = {
      active: false,
      progress: 0,
      cooldown: 2.6,
      startX: 0,
      startY: 0,
      dx: 0,
      dy: 0,
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let prevWidth = width;
    let prevHeight = height;

    const resize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const dpr = 1;

      if (prevWidth > 0 && prevHeight > 0 && (nextWidth !== prevWidth || nextHeight !== prevHeight)) {
        const sx = nextWidth / prevWidth;
        const sy = nextHeight / prevHeight;
        for (const f of flakes) {
          f.x *= sx;
          f.y *= sy;
        }
        for (const e of embers) {
          e.x *= sx;
          e.y *= sy;
        }
      }

      width = nextWidth;
      height = nextHeight;
      prevWidth = nextWidth;
      prevHeight = nextHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const isMobile = width < 768;
    const snowCount = isMobile ? 36 : 64;
    const starCount = isMobile ? 26 : 44;
    const emberCount = isMobile ? 10 : 16;

    const flakes: Snowflake[] = Array.from({ length: snowCount }, () => {
      const depth = 0.25 + Math.random() * 0.95;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + depth * 2.8,
        speedY: 16 + depth * 36,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 10 + depth * 20,
        depth,
        alpha: 0.22 + depth * 0.48,
      };
    });

    const stars: TwinkleStar[] = Array.from({ length: starCount }, () => ({
      nx: Math.random(),
      ny: Math.random() * 0.65,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.6,
      isCross: Math.random() > 0.84,
    }));

    const embers: GoldEmber[] = Array.from({ length: emberCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 2.2 + Math.random() * 3.4,
      speedY: 8 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.2 + Math.random() * 0.4,
    }));

    const edgeBokeh: FestiveEdgeBokeh[] = Array.from({ length: isMobile ? 4 : 8 }, (_, idx) => {
      const onLeft = idx % 2 === 0;
      const bandOffset = Math.random() * 0.16;
      return {
        xNorm: onLeft ? 0.02 + bandOffset : 0.82 + bandOffset,
        y: Math.random() * height,
        size: isMobile ? 48 + Math.random() * 36 : 64 + Math.random() * 52,
        speedY: 5 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.12 + Math.random() * 0.1,
        paletteIndex: (idx % 3) as 0 | 1 | 2,
      };
    });

    resize();

    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let parallaxX = 0;
    let parallaxY = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !allowParallax) return;
      targetParallaxX = ((e.clientX / Math.max(1, width)) - 0.5) * 26;
      targetParallaxY = ((e.clientY / Math.max(1, height)) - 0.5) * 16;
    };

    const drawFrame = (dt: number, elapsed: number) => {
      ctx.clearRect(0, 0, width, height);

      if (allowParallax) {
        parallaxX += (targetParallaxX - parallaxX) * 0.06;
        parallaxY += (targetParallaxY - parallaxY) * 0.06;
      }

      // Site-wide undulating Aurora Borealis ribbons across the entire background viewport
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const auroraPasses = [
        {
          sprite: auroraSprites[0],
          cx: width * (0.28 + Math.sin(elapsed * 0.16) * 0.08) + parallaxX * 0.25,
          cy: height * (0.24 + Math.cos(elapsed * 0.13) * 0.04) + parallaxY * 0.2,
          w: width * 0.85,
          h: height * 0.46,
          rot: -0.14 + Math.sin(elapsed * 0.11) * 0.04,
          alpha: 0.22,
        },
        {
          sprite: auroraSprites[1],
          cx: width * (0.72 + Math.cos(elapsed * 0.14) * 0.08) + parallaxX * 0.2,
          cy: height * (0.34 + Math.sin(elapsed * 0.15) * 0.05) + parallaxY * 0.18,
          w: width * 0.82,
          h: height * 0.48,
          rot: 0.16 + Math.cos(elapsed * 0.12) * 0.04,
          alpha: 0.19,
        },
        {
          sprite: auroraSprites[2],
          cx: width * (0.5 + Math.sin(elapsed * 0.12 + 1.5) * 0.1) + parallaxX * 0.18,
          cy: height * (0.64 + Math.cos(elapsed * 0.11 + 0.8) * 0.05) + parallaxY * 0.15,
          w: width * 0.92,
          h: height * 0.5,
          rot: -0.08 + Math.sin(elapsed * 0.09) * 0.03,
          alpha: 0.16,
        },
      ];
      for (const a of auroraPasses) {
        ctx.save();
        ctx.translate(a.cx, a.cy);
        ctx.rotate(a.rot);
        ctx.globalAlpha = freezeParticles ? a.alpha * 0.85 : a.alpha;
        ctx.drawImage(a.sprite, -a.w * 0.5, -a.h * 0.5, a.w, a.h);
        ctx.restore();
      }
      ctx.restore();

      // Occasional golden shooting star gliding diagonally across the website night sky
      if (!freezeParticles) {
        if (!shootingStar.active) {
          shootingStar.cooldown -= dt;
          if (shootingStar.cooldown <= 0) {
            shootingStar.active = true;
            shootingStar.progress = 0;
            shootingStar.cooldown = 5.2 + Math.random() * 4.5;
            const fromRight = Math.random() > 0.5;
            shootingStar.startX = width * (fromRight ? 0.65 + Math.random() * 0.25 : 0.1 + Math.random() * 0.25);
            shootingStar.startY = height * (0.08 + Math.random() * 0.24);
            shootingStar.dx = (fromRight ? -1 : 1) * width * (0.28 + Math.random() * 0.14);
            shootingStar.dy = height * (0.14 + Math.random() * 0.12);
          }
        } else {
          shootingStar.progress += dt * 1.15;
          if (shootingStar.progress >= 1) {
            shootingStar.active = false;
          } else {
            const u = shootingStar.progress;
            const ease = u * (2 - u);
            const hx = shootingStar.startX + shootingStar.dx * ease;
            const hy = shootingStar.startY + shootingStar.dy * ease;
            const tx = hx - shootingStar.dx * 0.16;
            const ty = hy - shootingStar.dy * 0.16;
            const fade = Math.sin(u * Math.PI);

            ctx.globalAlpha = fade * 0.82;
            ctx.strokeStyle = '#FFF3C4';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(hx, hy);
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Twinkling stars using static styles + globalAlpha (zero string allocation)
      ctx.fillStyle = '#FFF8E0';
      ctx.strokeStyle = '#F6E29D';
      ctx.lineWidth = 0.8;
      for (const s of stars) {
        const twinkle = freezeParticles
          ? 0.65
          : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(elapsed * s.speed * speedMultiplier + s.phase));
        const sx = s.nx * width + parallaxX * 0.15;
        const sy = s.ny * height + parallaxY * 0.15;

        ctx.globalAlpha = twinkle * 0.75;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.isCross && twinkle > 0.62) {
          ctx.globalAlpha = twinkle * 0.42;
          ctx.beginPath();
          ctx.moveTo(sx - s.r * 3.0, sy);
          ctx.lineTo(sx + s.r * 3.0, sy);
          ctx.moveTo(sx, sy - s.r * 3.0);
          ctx.lineTo(sx, sy + s.r * 3.0);
          ctx.stroke();
        }
      }

      // Multi-layer bokeh snowfall via cached sprite
      for (const f of flakes) {
        if (!freezeParticles) {
          f.y += f.speedY * dt * speedMultiplier;
          f.x += Math.sin(elapsed * 0.8 * speedMultiplier + f.driftPhase) * f.driftAmp * dt * speedMultiplier;
          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 14) f.x = -14;
          if (f.x < -14) f.x = width + 14;
        }

        const fx = f.x + parallaxX * f.depth * 0.75;
        const fy = f.y + parallaxY * f.depth * 0.45;
        const drawSize = f.r * 3.2;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(snowSprite, fx - drawSize * 0.5, fy - drawSize * 0.5, drawSize, drawSize);
      }

      // Floating golden light particles via cached sprite
      for (const e of embers) {
        if (!freezeParticles) {
          e.y -= e.speedY * dt * speedMultiplier;
          e.x += Math.cos(elapsed * 0.65 * speedMultiplier + e.phase) * 12 * dt * speedMultiplier;
          if (e.y < -14) {
            e.y = height + 14;
            e.x = Math.random() * width;
          }
        }
        const ex = e.x + parallaxX * 0.55;
        const ey = e.y + parallaxY * 0.55;
        const pulse = freezeParticles
          ? e.alpha
          : e.alpha * (0.55 + 0.45 * Math.sin(elapsed * 2.1 * speedMultiplier + e.phase));
        const drawSize = e.r * 4.4;
        ctx.globalAlpha = pulse;
        ctx.drawImage(goldSprite, ex - drawSize * 0.5, ey - drawSize * 0.5, drawSize, drawSize);
      }

      // Soft festive edge bokeh orbs framing wide viewports behind z-30 content
      for (const orb of edgeBokeh) {
        if (!freezeParticles) {
          orb.y -= orb.speedY * dt * speedMultiplier;
          if (orb.y < -orb.size) {
            orb.y = height + orb.size;
          }
        }
        const ox = orb.xNorm * width + parallaxX * 0.35;
        const oy = orb.y + parallaxY * 0.3;
        const pulse = freezeParticles
          ? orb.alpha
          : orb.alpha * (0.65 + 0.35 * Math.sin(elapsed * 0.9 * speedMultiplier + orb.phase));
        ctx.globalAlpha = pulse;
        ctx.drawImage(
          ambientBokehSprites[orb.paletteIndex],
          ox - orb.size * 0.5,
          oy - orb.size * 0.5,
          orb.size,
          orb.size
        );
      }

      ctx.globalAlpha = 1;
    };

    let rafId = 0;
    let lastDrawTs = performance.now();
    const startTs = lastDrawTs;

    if (freezeParticles) {
      drawFrame(0, 0);
      const onReducedResize = () => {
        resize();
        drawFrame(0, 0);
      };
      window.addEventListener('resize', onReducedResize);
      return () => window.removeEventListener('resize', onReducedResize);
    }

    const loop = (now: number) => {
      if (!document.hidden && now - lastDrawTs >= frameIntervalMs) {
        const dt = Math.min(0.08, (now - lastDrawTs) / 1000);
        const elapsed = (now - startTs) / 1000;
        lastDrawTs = now;
        drawFrame(dt, elapsed);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [allowParallax, frameIntervalMs, freezeParticles, speedMultiplier]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
