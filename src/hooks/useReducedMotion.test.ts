import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMotionControl, useReducedMotion } from './useReducedMotion';

describe('useMotionControl', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: originalMatchMedia,
    });
  });

  it('always keeps full 3D mode enabled even when OS prefers reduced motion', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { result } = renderHook(() => useMotionControl());
    expect(result.current.motionOverride).toBe('full');
    expect(result.current.reducedMotion).toBe(false);
    expect(result.current.gentleAmbient).toBe(false);
    expect(result.current.isStatic).toBe(false);
  });

  it('returns false from useReducedMotion so 3D animations remain active', () => {
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
