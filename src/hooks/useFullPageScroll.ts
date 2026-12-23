import { useEffect } from 'react';

const COOLDOWN_MS = 680;
const REDUCED_COOLDOWN_MS = 120;
const MIN_WHEEL_DELTA = 8;
const EDGE_TOLERANCE_PX = 14;
const SNAP_BACK_THRESHOLD_PX = 80;

export interface SectionRectSnapshot {
  id: string;
  top: number;
  bottom: number;
  height: number;
}

/**
 * Resolves the target page index and target scrollY when paginating one full section
 * at a time, returning null when native scrolling should continue (e.g. tall content on short screens
 * or already settled at first/last boundary).
 */
export function resolveFullPageScrollTarget(
  sections: SectionRectSnapshot[],
  currentScrollY: number,
  viewportHeight: number,
  direction: 1 | -1
): { targetIndex: number; top: number } | null {
  if (sections.length === 0 || viewportHeight <= 0) return null;

  const probeY = viewportHeight * 0.48;
  let activeIdx = sections.findIndex((s) => s.top <= probeY && s.bottom >= probeY);
  if (activeIdx === -1) {
    let minDistance = Infinity;
    sections.forEach((s, idx) => {
      const dist = Math.abs(s.top);
      if (dist < minDistance) {
        minDistance = dist;
        activeIdx = idx;
      }
    });
  }
  if (activeIdx < 0) activeIdx = 0;

  const active = sections[activeIdx];
  const exceedsViewport = active.height > viewportHeight + EDGE_TOLERANCE_PX;

  // On compact mobile screens where a section exceeds 100dvh, let native scroll reveal
  // the unseen part of that section before snapping to an adjacent page.
  if (exceedsViewport) {
    if (direction > 0 && active.bottom > viewportHeight + EDGE_TOLERANCE_PX) {
      return null;
    }
    if (direction < 0 && active.top < -EDGE_TOLERANCE_PX) {
      return null;
    }
  }

  let targetIndex = Math.max(0, Math.min(sections.length - 1, activeIdx + direction));
  if (direction < 0 && active.top < -SNAP_BACK_THRESHOLD_PX) {
    targetIndex = activeIdx;
  }

  const target = sections[targetIndex];
  if (!target) return null;

  if (targetIndex === activeIdx && Math.abs(target.top) <= EDGE_TOLERANCE_PX) {
    return null;
  }

  return {
    targetIndex,
    top: Math.max(0, Math.round(currentScrollY + target.top)),
  };
}

function shouldIgnoreTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      '[role="dialog"], [aria-modal="true"], [data-allow-native-scroll], input, textarea, select, [contenteditable="true"]'
    )
  ) {
    return true;
  }
  return false;
}

function canScrollAncestorNatively(target: EventTarget | null, direction: 1 | -1): boolean {
  let node: HTMLElement | null = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
      if (direction > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) {
        return true;
      }
      if (direction < 0 && node.scrollTop > 2) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Enables smooth, one-page-per-scroll navigation across `[data-fullpage-section]` bands
 * while preserving modals, inputs, and oversized-content fallback on very small screens.
 */
export function useFullPageScroll(reducedMotion: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let lockedUntil = 0;

    const getSnapshots = (): SectionRectSnapshot[] => {
      const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-fullpage-section]'));
      return elements.map((el, idx) => {
        const rect = el.getBoundingClientRect();
        return {
          id: el.dataset.fullpageSection || el.id || `section-${idx}`,
          top: rect.top,
          bottom: rect.bottom,
          height: rect.height,
        };
      });
    };

    const stepScroll = (direction: 1 | -1): boolean => {
      const now = Date.now();
      const snapshots = getSnapshots();
      const plan = resolveFullPageScrollTarget(
        snapshots,
        window.scrollY,
        window.innerHeight,
        direction
      );
      if (!plan) return false;

      lockedUntil = now + (reducedMotion ? REDUCED_COOLDOWN_MS : COOLDOWN_MS);
      window.scrollTo({
        top: plan.top,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      return true;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.deltaY === 0) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (shouldIgnoreTarget(e.target)) return;

      const direction: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      if (canScrollAncestorNatively(e.target, direction)) return;

      const now = Date.now();
      if (now < lockedUntil) {
        // Keep preventing default while animated page scroll finishes so trackpad momentum
        // cannot land halfway or jump past an extra page.
        if (e.cancelable) e.preventDefault();
        return;
      }

      if (Math.abs(e.deltaY) < MIN_WHEEL_DELTA) return;

      const navigated = stepScroll(direction);
      if (navigated && e.cancelable) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (shouldIgnoreTarget(e.target)) return;

      let direction: 1 | -1 | null = null;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') direction = 1;
      else if (e.key === 'PageUp' || e.key === 'ArrowUp') direction = -1;
      if (!direction) return;

      const now = Date.now();
      if (now < lockedUntil) {
        e.preventDefault();
        return;
      }

      if (stepScroll(direction)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reducedMotion]);
}
