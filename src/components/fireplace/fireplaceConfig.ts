export type LedMode = 'chase' | 'twinkle' | 'wave' | 'rainbow' | 'warm';

export interface HearthSettings {
  fireIntensity: number;
  ledSpeed: number;
  ledBrightness: number;
  ledMode: LedMode;
  snowEnabled: boolean;
  emberLevel: number;
  warmLight: number;
}

export const DEFAULT_HEARTH_SETTINGS: HearthSettings = {
  fireIntensity: 1,
  ledSpeed: 1,
  ledBrightness: 1,
  ledMode: 'wave',
  snowEnabled: true,
  emberLevel: 1,
  warmLight: 1,
};

export const HEARTH_PALETTE = {
  wallDark: '#140b10',
  wallPlum: '#241318',
  brick: '#7c3a28',
  flameOuter: '#ff7a3d',
  flameMid: '#ffb454',
  flameCore: '#ffd47e',
  cream: '#f6e8cf',
  pine: '#2e8f63',
  berry: '#e0344a',
  ice: '#5aa8ff',
  ledPink: '#ff5ad0',
  ledMint: '#45e08a',
  ledCyan: '#4fd8ff',
  success: '#3ecf8e',
  danger: '#ff5a5e',
} as const;

export const LED_FESTIVE_COLORS = [
  HEARTH_PALETTE.flameOuter,
  HEARTH_PALETTE.flameCore,
  HEARTH_PALETTE.ledMint,
  HEARTH_PALETTE.ledPink,
  HEARTH_PALETTE.ledCyan,
  HEARTH_PALETTE.berry,
] as const;

export const LED_MODE_OPTIONS: ReadonlyArray<{ id: LedMode; label: string }> = [
  { id: 'chase', label: 'Đuổi màu' },
  { id: 'twinkle', label: 'Nhấp nháy' },
  { id: 'wave', label: 'Sóng màu' },
  { id: 'rainbow', label: 'Cầu vồng' },
  { id: 'warm', label: 'Ấm áp' },
];

export interface BulbVisualState {
  color: string;
  opacity: number;
  glowRadius: number;
}

/**
 * Pure realtime solver driving all 30 garland bulbs across 5 selectable LED modes.
 */
export function computeBulbVisualState(
  index: number,
  total: number,
  timeSec: number,
  mode: LedMode,
  speed: number,
  brightness: number
): BulbVisualState {
  const safeTotal = Math.max(1, total);
  const t = timeSec * speed;
  const clampedBright = Math.max(0.2, Math.min(1.5, brightness));

  if (mode === 'warm') {
    const breathe = 0.72 + 0.28 * Math.sin(t * 1.9 + index * 0.7);
    return {
      color: index % 2 === 0 ? '#ffd47e' : '#ffb454',
      opacity: Math.min(1, breathe * clampedBright),
      glowRadius: 8 * clampedBright,
    };
  }

  if (mode === 'chase') {
    const active = Math.floor(t * 6) % safeTotal;
    const dist = Math.min(
      Math.abs(index - active),
      safeTotal - Math.abs(index - active)
    );
    const pulse = dist === 0 ? 1 : dist === 1 ? 0.68 : 0.22;
    return {
      color: LED_FESTIVE_COLORS[index % LED_FESTIVE_COLORS.length],
      opacity: Math.min(1, pulse * clampedBright),
      glowRadius: (dist <= 1 ? 11 : 4) * clampedBright,
    };
  }

  if (mode === 'twinkle') {
    const s = Math.sin(t * 4.4 + index * 2.13) * Math.cos(t * 2.1 + index * 1.37);
    const level = s > 0.15 ? 0.95 : s > -0.25 ? 0.55 : 0.22;
    return {
      color: LED_FESTIVE_COLORS[(index * 2) % LED_FESTIVE_COLORS.length],
      opacity: Math.min(1, level * clampedBright),
      glowRadius: (s > 0.15 ? 10 : 5) * clampedBright,
    };
  }

  if (mode === 'wave') {
    const wave = 0.5 + 0.5 * Math.sin(t * 3.2 - index * 0.48);
    const paletteIdx = Math.floor((wave * 3 + index * 0.25) % LED_FESTIVE_COLORS.length);
    return {
      color: LED_FESTIVE_COLORS[paletteIdx],
      opacity: Math.min(1, (0.35 + 0.65 * wave) * clampedBright),
      glowRadius: (5 + 6 * wave) * clampedBright,
    };
  }

  // rainbow mode
  const hue = Math.round(((index / safeTotal) * 360 + t * 95) % 360);
  const shimmer = 0.78 + 0.22 * Math.sin(t * 3 + index * 0.6);
  return {
    color: `hsl(${hue} 92% 65%)`,
    opacity: Math.min(1, shimmer * clampedBright),
    glowRadius: 10 * clampedBright,
  };
}

/**
 * Computes neon rainbow hue rotation angle when LED mode is set to `rainbow`.
 */
export function computeLedStripAccentColor(
  mode: LedMode,
  timeSec: number,
  speed: number
): string {
  if (mode === 'rainbow') {
    const hue = Math.round((timeSec * speed * 75) % 360);
    return `hsl(${hue} 90% 66%)`;
  }
  if (mode === 'chase') return HEARTH_PALETTE.ledPink;
  if (mode === 'twinkle') return HEARTH_PALETTE.ledCyan;
  if (mode === 'wave') return HEARTH_PALETTE.ledMint;
  return HEARTH_PALETTE.flameCore;
}

export function createRandomHearthSettings(): HearthSettings {
  const modes = LED_MODE_OPTIONS.map((m) => m.id);
  const pick = modes[Math.floor(Math.random() * modes.length)] ?? 'rainbow';
  const r = (min: number, max: number) =>
    Math.round((min + Math.random() * (max - min)) * 100) / 100;
  return {
    fireIntensity: r(0.65, 1.5),
    ledSpeed: r(0.7, 2.1),
    ledBrightness: r(0.75, 1.45),
    ledMode: pick,
    snowEnabled: Math.random() > 0.2,
    emberLevel: r(0.6, 1.5),
    warmLight: r(0.65, 1.45),
  };
}
