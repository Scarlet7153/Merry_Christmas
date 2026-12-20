import { WISH_CARDS } from '../../data/christmasContent';
import {
  HEARTH_PALETTE,
  type HearthSettings,
  computeBulbVisualState,
  computeLedStripAccentColor,
} from './fireplaceConfig';

const STOCKING_HEX: Record<string, { body: string; dark: string }> = {
  'red-velvet': { body: '#9a1419', dark: '#540306' },
  emerald: { body: '#0d5b45', dark: '#03291e' },
  'champagne-gold': { body: '#b88c34', dark: '#684b10' },
  'snow-pine': { body: '#1c4078', dark: '#081833' },
};

/**
 * Renders the exact current interactive fireplace scene onto a 1200x800 PNG postcard
 * and triggers download (`ben-lo-suoi-giang-sinh.png`). Returns rendered data URL.
 */
export function exportFireplacePostcardPng(
  settings: HearthSettings,
  openedIds: readonly string[],
  now: Date = new Date(),
  triggerDownload = true
): string | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (
    !ctx ||
    typeof ctx.strokeRect !== 'function' ||
    typeof ctx.quadraticCurveTo !== 'function' ||
    typeof ctx.ellipse !== 'function' ||
    typeof ctx.fillText !== 'function' ||
    typeof ctx.closePath !== 'function'
  ) {
    return null;
  }

  const roundedRectPath = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  };

  const allOpened = openedIds.length >= WISH_CARDS.length;

  // 1. Espresso / Deep Plum Wall Gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 680);
  wallGrad.addColorStop(0, HEARTH_PALETTE.wallDark);
  wallGrad.addColorStop(0.55, HEARTH_PALETTE.wallPlum);
  wallGrad.addColorStop(1, '#190c11');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 1200, 800);

  // Wooden hardwood floor & red Persian rug
  const floorGrad = ctx.createLinearGradient(0, 665, 0, 800);
  floorGrad.addColorStop(0, '#2a150e');
  floorGrad.addColorStop(1, '#120805');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 665, 1200, 135);

  ctx.fillStyle = '#73131b';
  ctx.fillRect(190, 692, 820, 96);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.strokeRect(200, 700, 800, 80);

  // Ambient firelight glow bloom
  const warmRadius = 380 + settings.warmLight * 180;
  const warmGlow = ctx.createRadialGradient(600, 560, 20, 600, 520, warmRadius);
  warmGlow.addColorStop(
    0,
    `rgba(255, 152, 64, ${(0.28 * settings.warmLight * settings.fireIntensity).toFixed(2)})`
  );
  warmGlow.addColorStop(0.55, `rgba(180, 64, 24, ${(0.14 * settings.warmLight).toFixed(2)})`);
  warmGlow.addColorStop(1, 'rgba(20, 11, 16, 0)');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(0, 0, 1200, 800);

  // 2. Left Arched Window with Moon & Winter Pines
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(46, 468);
  ctx.lineTo(46, 178);
  ctx.arc(118, 178, 72, Math.PI, 0, false);
  ctx.lineTo(190, 468);
  ctx.closePath();
  ctx.clip();

  const nightSky = ctx.createLinearGradient(0, 100, 0, 468);
  nightSky.addColorStop(0, '#07152e');
  nightSky.addColorStop(1, '#122b4f');
  ctx.fillStyle = nightSky;
  ctx.fillRect(46, 100, 144, 370);

  // Glowing full moon
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(116, 176, 19, 0, Math.PI * 2);
  ctx.fill();

  // Pine silhouettes & snow inside glass
  ctx.fillStyle = '#081b2d';
  ctx.beginPath();
  ctx.moveTo(46, 468);
  ctx.lineTo(84, 340);
  ctx.lineTo(118, 415);
  ctx.lineTo(156, 320);
  ctx.lineTo(190, 468);
  ctx.closePath();
  ctx.fill();

  if (settings.snowEnabled) {
    ctx.fillStyle = 'rgba(255,253,247,0.82)';
    for (let i = 0; i < 36; i += 1) {
      const sx = 54 + ((i * 37) % 130);
      const sy = 120 + ((i * 53) % 330);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Window wooden mullions
  ctx.strokeStyle = '#331c10';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(46, 468);
  ctx.lineTo(46, 178);
  ctx.arc(118, 178, 72, Math.PI, 0, false);
  ctx.lineTo(190, 468);
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(118, 108);
  ctx.lineTo(118, 468);
  ctx.moveTo(46, 260);
  ctx.lineTo(190, 260);
  ctx.moveTo(46, 360);
  ctx.lineTo(190, 360);
  ctx.stroke();

  // 3. Right Real-Time Pendulum Clock
  ctx.fillStyle = '#381e10';
  ctx.fillRect(1070, 224, 30, 82);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1085, 240);
  ctx.lineTo(1085, 294);
  ctx.stroke();
  ctx.fillStyle = '#e5b94c';
  ctx.beginPath();
  ctx.arc(1085, 298, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f6e8cf';
  ctx.strokeStyle = '#58331a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(1085, 190, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const hrs = now.getHours() % 12;
  const mins = now.getMinutes();
  const minAngle = (mins / 60) * Math.PI * 2 - Math.PI / 2;
  const hrAngle = ((hrs + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2a160c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1085, 190);
  ctx.lineTo(1085 + Math.cos(hrAngle) * 19, 190 + Math.sin(hrAngle) * 19);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1085, 190);
  ctx.lineTo(1085 + Math.cos(minAngle) * 28, 190 + Math.sin(minAngle) * 28);
  ctx.stroke();

  // 4. Stepped Terracotta Brick Chimney Stack (Ống Khói) + Hearth Column
  ctx.fillStyle = HEARTH_PALETTE.brick;
  // Upper chimney shaft & tapered collar rising cleanly to ceiling
  ctx.fillRect(410, 14, 380, 158);
  ctx.beginPath();
  ctx.moveTo(410, 172);
  ctx.lineTo(790, 172);
  ctx.lineTo(830, 224);
  ctx.lineTo(370, 224);
  ctx.closePath();
  ctx.fill();

  // Brick mortar lines on upper chimney
  ctx.strokeStyle = '#3d1910';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row += 1) {
    const by = 18 + row * 28;
    const offset = row % 2 === 0 ? 0 : 28;
    for (let bx = 414 - offset; bx < 782; bx += 58) {
      if (bx >= 406 && bx + 54 <= 794) {
        ctx.strokeRect(bx, by, 54, 24);
      }
    }
  }
  ctx.fillStyle = 'rgba(14, 5, 6, 0.36)';
  ctx.fillRect(410, 14, 380, 158);
  ctx.fillStyle = '#4c2614';
  ctx.fillRect(386, 162, 428, 10);
  ctx.fillRect(0, 0, 1200, 14);

  // Main fireplace hearth brick body below mantel
  ctx.fillStyle = HEARTH_PALETTE.brick;
  ctx.fillRect(245, 265, 710, 412);
  ctx.strokeStyle = '#3d1910';
  ctx.lineWidth = 2;
  for (let row = 0; row < 14; row += 1) {
    const by = 270 + row * 28;
    const offset = row % 2 === 0 ? 0 : 28;
    for (let bx = 250 - offset; bx < 950; bx += 58) {
      ctx.strokeRect(Math.max(246, bx), by, 54, 24);
    }
  }

  // Dark arched firebox opening
  ctx.fillStyle = '#180704';
  ctx.beginPath();
  ctx.moveTo(410, 668);
  ctx.lineTo(410, 470);
  ctx.arc(600, 470, 190, Math.PI, 0, false);
  ctx.lineTo(790, 668);
  ctx.closePath();
  ctx.fill();

  // Stacked Newly-Lit Oak Logs (Diagonal Crossed Rear Logs + Front Split Log) & 3-Layer Flame
  ctx.save();
  ctx.translate(542, 626);
  ctx.rotate(-0.28);
  ctx.fillStyle = '#5a2e16';
  ctx.fillRect(-66, -12, 132, 24);
  ctx.fillStyle = '#c89b66';
  ctx.beginPath();
  ctx.ellipse(-64, 0, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(658, 625);
  ctx.rotate(0.26);
  ctx.fillStyle = '#4e2613';
  ctx.fillRect(-66, -12, 132, 24);
  ctx.fillStyle = '#c49763';
  ctx.beginPath();
  ctx.ellipse(64, 0, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const fH = 120 * Math.min(1.45, Math.max(0.45, settings.fireIntensity));
  ctx.fillStyle = HEARTH_PALETTE.flameOuter;
  ctx.beginPath();
  ctx.moveTo(495, 635);
  ctx.quadraticCurveTo(545, 635 - fH, 600, 635 - fH * 1.15);
  ctx.quadraticCurveTo(655, 635 - fH, 705, 635);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = HEARTH_PALETTE.flameMid;
  ctx.beginPath();
  ctx.moveTo(525, 635);
  ctx.quadraticCurveTo(568, 635 - fH * 0.85, 600, 635 - fH * 0.92);
  ctx.quadraticCurveTo(632, 635 - fH * 0.85, 675, 635);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = HEARTH_PALETTE.flameCore;
  ctx.beginPath();
  ctx.moveTo(558, 635);
  ctx.quadraticCurveTo(585, 635 - fH * 0.55, 600, 635 - fH * 0.62);
  ctx.quadraticCurveTo(615, 635 - fH * 0.55, 642, 635);
  ctx.closePath();
  ctx.fill();

  // Front oak log catching the flame & glowing ember crack
  ctx.fillStyle = '#4a2411';
  ctx.fillRect(512, 616, 176, 21);
  ctx.fillStyle = '#c89b66';
  ctx.beginPath();
  ctx.ellipse(515, 626, 5.5, 9.5, 0, 0, Math.PI * 2);
  ctx.ellipse(685, 626, 5.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff9a38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(564, 623);
  ctx.lineTo(636, 623);
  ctx.stroke();

  if (settings.emberLevel > 0) {
    ctx.fillStyle = HEARTH_PALETTE.flameCore;
    for (let i = 0; i < 16; i += 1) {
      ctx.beginPath();
      ctx.arc(485 + ((i * 39) % 230), 470 + ((i * 29) % 150), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wrought-iron hearth log grate & front charred log
  ctx.fillStyle = '#1b0f0c';
  ctx.fillRect(470, 636, 260, 7);
  for (let gx = 494; gx <= 706; gx += 42) {
    ctx.fillRect(gx - 2, 624, 5, 26);
  }

  // Hearth bottom stone sill
  ctx.fillStyle = '#3d2822';
  ctx.fillRect(218, 668, 764, 24);

  // 5. Oak Mantel Shelf, Pine Garland, 2 Candles, Snow Globe, Gift & LED Strip
  ctx.fillStyle = '#4c2b14';
  ctx.fillRect(225, 224, 750, 42);
  ctx.fillStyle = '#6c3e1d';
  ctx.fillRect(220, 214, 760, 12);

  // Evergreen garland & berries
  ctx.fillStyle = HEARTH_PALETTE.pine;
  for (let gx = 240; gx <= 960; gx += 26) {
    ctx.beginPath();
    ctx.ellipse(gx, 212, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = HEARTH_PALETTE.berry;
  for (let gx = 270; gx <= 930; gx += 85) {
    ctx.beginPath();
    ctx.arc(gx, 210, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2 Lit Candles (left) & Gift + Snow Globe (right)
  ctx.fillStyle = HEARTH_PALETTE.cream;
  ctx.fillRect(298, 162, 22, 52);
  ctx.fillRect(328, 142, 26, 72);
  ctx.fillStyle = HEARTH_PALETTE.flameCore;
  ctx.beginPath();
  ctx.ellipse(309, 152, 4, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(341, 132, 4.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#991219';
  ctx.fillRect(838, 174, 42, 40);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(855, 174, 8, 40);
  ctx.fillStyle = 'rgba(210, 232, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(918, 170, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a361a';
  ctx.fillRect(896, 200, 44, 14);

  // Under-mantel glowing LED strip
  const stripColor = computeLedStripAccentColor(settings.ledMode, 1.2, settings.ledSpeed);
  ctx.strokeStyle = stripColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(234, 267);
  ctx.lineTo(966, 267);
  ctx.stroke();

  // 3-Swag 30-Bulb Fairy Light String across Mantel
  const swags = [
    [255, 252, 375, 312, 495, 252],
    [495, 252, 615, 312, 735, 252],
    [735, 252, 855, 312, 975, 252],
  ];
  swags.forEach((s, si) => {
    for (let i = 0; i < 10; i += 1) {
      const t = (i + 0.5) / 10;
      const bx = (1 - t) * (1 - t) * s[0] + 2 * (1 - t) * t * s[2] + t * t * s[4];
      const by = (1 - t) * (1 - t) * s[1] + 2 * (1 - t) * t * s[3] + t * t * s[5];
      const bulb = computeBulbVisualState(
        si * 10 + i,
        30,
        1.2,
        settings.ledMode,
        settings.ledSpeed,
        settings.ledBrightness
      );
      ctx.save();
      ctx.globalAlpha = Math.min(1, bulb.opacity);
      ctx.fillStyle = bulb.color;
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  // 6. 4 Petite Blank Knitted Stockings Hung Tilted Like Real Mantel Stockings
  const xs = [330, 505, 695, 870];
  const tilts = [-0.2, -0.13, -0.22, -0.15];
  WISH_CARDS.forEach((card, idx) => {
    const sx = xs[idx];
    const pal = STOCKING_HEX[card.theme] ?? STOCKING_HEX['red-velvet'];
    const isOpened = openedIds.includes(card.id);
    const pivotX = sx + 16;
    const pivotY = 236;

    // Brass pin on carved oak mantel face
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(tilts[idx]);

    // Satin ribbon loop to cuff top-right corner
    ctx.strokeStyle = pal.body;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 28);
    ctx.stroke();

    // Tucked miniature blank envelope peeking
    ctx.fillStyle = pal.dark;
    ctx.fillRect(-34, 6, 36, 24);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-34, 6, 36, 24);

    // Petite stocking boot + cream cuff tilted naturally under gravity
    ctx.fillStyle = pal.body;
    ctx.beginPath();
    roundedRectPath(-37, 40, 42, 84, 12);
    roundedRectPath(-58, 90, 56, 32, 15);
    ctx.fill();

    ctx.fillStyle = HEARTH_PALETTE.cream;
    ctx.beginPath();
    roundedRectPath(-40, 28, 48, 19, 6);
    ctx.fill();

    if (isOpened) {
      ctx.fillStyle = HEARTH_PALETTE.success;
      ctx.beginPath();
      ctx.arc(4, 35, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#071426';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', 4, 39);
    }

    ctx.restore();
  });

  // 7. Sleeping Cat & Cocoa Cup on Red Rug
  ctx.fillStyle = '#b9692a';
  ctx.beginPath();
  ctx.ellipse(365, 738, 56, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(406, 734, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8b141a';
  ctx.fillRect(468, 720, 34, 34);
  ctx.strokeStyle = '#8b141a';
  ctx.lineWidth = 4;
  ctx.strokeRect(500, 726, 10, 18);

  // 8. Neon Wall Headline ("Giáng Sinh An Lành" / "Bốn Lá Thư Đã Mở ✦")
  ctx.save();
  ctx.textAlign = 'center';
  const signText = allOpened ? 'Bốn Lá Thư Đã Mở ✦' : 'Giáng Sinh An Lành';
  ctx.font = 'italic 700 58px "Dancing Script", Georgia, serif';
  ctx.shadowColor = stripColor;
  ctx.shadowBlur = 24;
  ctx.fillStyle = settings.ledMode === 'rainbow' ? stripColor : HEARTH_PALETTE.flameCore;
  ctx.fillText(signText, 600, 102);

  ctx.shadowBlur = 0;
  ctx.font = '600 15px "Cinzel", Georgia, serif';
  ctx.fillStyle = 'rgba(246, 232, 207, 0.86)';
  ctx.fillText('M E R R Y   C H R I S T M A S   ·   2 0 2 6', 600, 134);
  ctx.restore();

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    dataUrl = 'data:image/png;base64,';
  }

  if (triggerDownload && dataUrl) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'ben-lo-suoi-giang-sinh.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return dataUrl;
}
