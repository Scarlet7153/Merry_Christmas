import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;

function resolveViteBase(): string {
  const raw = nodeEnv?.VITE_BASE_PATH;
  if (raw) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '/') return '/';
    return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
  }
  const repo = nodeEnv?.GITHUB_REPOSITORY?.split('/')[1];
  if (nodeEnv?.GITHUB_ACTIONS === 'true' && repo) {
    return repo.endsWith('.github.io') ? '/' : `/${repo}/`;
  }
  return '/';
}

export default defineConfig({
  base: resolveViteBase(),
  plugins: [react()],
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/controls/OrbitControls.js',
      'three/examples/jsm/postprocessing/EffectComposer.js',
      'three/examples/jsm/postprocessing/OutputPass.js',
      'three/examples/jsm/postprocessing/Pass.js',
      'three/examples/jsm/postprocessing/RenderPass.js',
      'three/examples/jsm/postprocessing/ShaderPass.js',
      'three/examples/jsm/postprocessing/UnrealBloomPass.js',
      'three/examples/jsm/utils/BufferGeometryUtils.js',
    ],
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          'motion-vendor': ['framer-motion', 'gsap', 'lucide-react'],
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
          'postfx-vendor': ['@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
});
