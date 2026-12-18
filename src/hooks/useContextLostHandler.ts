import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns an `onWebGLCreated` binder that listens for `webglcontextlost`
 * on the R3F canvas element and cleans up the listener on unmount.
 */
export function useContextLostHandler(onContextLost?: () => void) {
  const callbackRef = useRef(onContextLost);
  callbackRef.current = onContextLost;
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return useCallback((domElement: HTMLCanvasElement) => {
    cleanupRef.current?.();
    const handleLost = (event: Event) => {
      event.preventDefault();
      console.warn('[WebGL] Context lost on canvas, switching to fallback.');
      callbackRef.current?.();
    };
    domElement.addEventListener('webglcontextlost', handleLost, { once: true });
    cleanupRef.current = () => {
      domElement.removeEventListener('webglcontextlost', handleLost);
    };
  }, []);
}
