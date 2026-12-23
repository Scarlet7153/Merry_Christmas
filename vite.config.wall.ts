import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Strictly offline single-file Vite configuration producing `dist-wall/index.html`
 * with zero external network dependencies.
 */
export default defineConfig({
  root: 'src/citadel/standalone',
  plugins: [viteSingleFile()],
  build: {
    outDir: '../../../dist-wall',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
