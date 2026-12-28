import { defineConfig } from 'vite';
import pkg from './package.json';
// Patch version shown on the title screen is injected from the actual build:
// PATCH_VERSION env (release pipeline, e.g. r138) wins, else package version.
const patchVersion = process.env.PATCH_VERSION || `v${pkg.version}`;
export default defineConfig({
  base: './',
  define: { __PATCH_VERSION__: JSON.stringify(patchVersion) },
  build: {
    assetsInlineLimit: 1024 * 1024 * 16,
    chunkSizeWarningLimit: 4096,
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
});
