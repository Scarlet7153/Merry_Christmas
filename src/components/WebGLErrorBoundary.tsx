import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

let cachedWebGLSupport: boolean | null = null;

/**
 * Checks whether the current browser context can create a WebGL rendering context
 * once per session and releases the probe cleanly without churning GPU contexts.
 */
export function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    if (!window.WebGLRenderingContext) {
      cachedWebGLSupport = false;
      return false;
    }
    const attrs: WebGLContextAttributes = { failIfMajorPerformanceCaveat: false };
    const gl =
      (canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', attrs) as WebGLRenderingContext | null);
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

/**
 * Catches WebGL initialization or runtime context failures and renders a luxury 2D fallback.
 */
export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[WebGLErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
