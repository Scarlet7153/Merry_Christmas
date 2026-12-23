export interface GiftAnimState {
  openTimer: number;
  prevOpen: boolean;
  scale: [number, number, number];
  lidAngle: number;
  lidY: number;
  lightIntensity: number;
  shakeZ: number;
  lightVisible: boolean;
  inShakePhase: boolean;
}

export interface GiftAnimInput {
  isOpen: boolean;
  isActive: boolean;
  hovered: boolean;
  reducedMotion: boolean;
  elapsed: number;
  rawDelta: number;
  baseScale: [number, number, number];
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createGiftAnimState(
  baseScale: [number, number, number] = [1, 1, 1]
): GiftAnimState {
  return {
    openTimer: 0,
    prevOpen: false,
    scale: [...baseScale],
    lidAngle: 0,
    lidY: 0.44,
    lightIntensity: 0,
    shakeZ: 0,
    lightVisible: false,
    inShakePhase: false,
  };
}

/**
 * Advances gift animation state with clamped frame delta (preventing resume skips)
 * and immediate snapping when `prefers-reduced-motion` is enabled.
 */
export function stepGiftAnimation(
  state: GiftAnimState,
  input: GiftAnimInput
): GiftAnimState {
  const dt = Math.min(Math.max(0, input.rawDelta), 0.05);
  let openTimer = state.openTimer;

  if (input.isOpen && !state.prevOpen) {
    openTimer = 0;
  }
  if (input.isOpen) {
    openTimer += dt;
  } else {
    openTimer = 0;
  }

  const inShakePhase = input.isOpen && !input.reducedMotion && openTimer < 0.24;
  let shakeZ = 0;
  if (inShakePhase) {
    const decay = 1 - openTimer / 0.24;
    shakeZ = Math.sin(openTimer * 52) * 0.11 * decay;
  }

  const targetScaleMult = input.hovered || input.isActive ? 1.07 : 1.0;
  const scaleFactor = input.reducedMotion ? 1 : Math.min(1, dt * 8);
  const scale: [number, number, number] = [
    lerpNum(state.scale[0], input.baseScale[0] * targetScaleMult, scaleFactor),
    lerpNum(state.scale[1], input.baseScale[1] * targetScaleMult, scaleFactor),
    lerpNum(state.scale[2], input.baseScale[2] * targetScaleMult, scaleFactor),
  ];

  const lidOpenReady = input.isOpen && (input.reducedMotion || openTimer > 0.16);
  const lidTargetAngle = lidOpenReady ? -1.28 : 0;
  const lidTargetY = lidOpenReady ? 0.56 : 0.44;
  const lidFactor = input.reducedMotion ? 1 : Math.min(1, dt * 12);

  const lidAngle = lerpNum(state.lidAngle, lidTargetAngle, lidFactor);
  const lidY = lerpNum(state.lidY, lidTargetY, lidFactor);

  const targetLight = lidOpenReady ? 3.8 : input.hovered ? 0.9 : 0;
  const lightFactor = input.reducedMotion ? 1 : Math.min(1, dt * 7);
  const lightIntensity = lerpNum(state.lightIntensity, targetLight, lightFactor);

  return {
    openTimer,
    prevOpen: input.isOpen,
    scale,
    lidAngle,
    lidY,
    lightIntensity,
    shakeZ,
    lightVisible: lidOpenReady,
    inShakePhase,
  };
}
