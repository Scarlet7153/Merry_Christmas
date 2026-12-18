import { type RefObject, useEffect, useState } from 'react';

/**
 * Observes whether a container element is currently intersecting the viewport
 * so heavy WebGL render loops pause (`frameloop="demand"`) when off-screen.
 */
export function useInViewport(
  ref: RefObject<HTMLElement | null>,
  rootMargin = '0px',
  initialInView = false
): boolean {
  const [inView, setInView] = useState<boolean>(initialInView);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}

/**
 * Latches to `true` once a section approaches the viewport (or after an idle warm-up delay)
 * so below-the-fold WebGL canvases never compete with Hero startup on initial page load.
 */
export function useDeferredMount(
  ref: RefObject<HTMLElement | null>,
  rootMargin = '420px',
  idleDelayMs = 1200
): boolean {
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    if (mounted) return;
    const element = ref.current;

    let timerId: number | null = null;
    let observer: IntersectionObserver | null = null;

    if (!element || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true);
          observer?.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 }
    );
    observer.observe(element);

    if (idleDelayMs > 0) {
      timerId = window.setTimeout(() => {
        setMounted(true);
      }, idleDelayMs);
    }

    return () => {
      observer?.disconnect();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [ref, rootMargin, idleDelayMs, mounted]);

  return mounted;
}
