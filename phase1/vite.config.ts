import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 1024 * 1024 * 16,
    chunkSizeWarningLimit: 4096,
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
});
