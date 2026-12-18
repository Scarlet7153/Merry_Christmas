export type MotionOverride = 'full';

export interface MotionControlState {
  osReducedMotion: boolean;
  motionOverride: MotionOverride;
  reducedMotion: boolean;
  gentleAmbient: boolean;
  isStatic: boolean;
}

const FULL_3D_STATE: MotionControlState = {
  osReducedMotion: false,
  motionOverride: 'full',
  reducedMotion: false,
  gentleAmbient: false,
  isStatic: false,
};

/**
 * Always keeps full 3D animations and cinematic lighting enabled across the site.
 */
export function useMotionControl(): MotionControlState {
  return FULL_3D_STATE;
}

/**
 * Returns `false` so all 3D effects, particles, and camera motion remain active.
 */
export function useReducedMotion(): boolean {
  return false;
}
