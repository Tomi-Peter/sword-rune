import { defineConfig, Plugin } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from './package.json';
import { computeBuildId } from './build-id.mjs';
// Patch version shown on the title screen is injected from the actual build:
// PATCH_VERSION env (release pipeline, e.g. r138) wins, else package version.
// RELEASE GATE: patch-notes.ts is the single data source for the title and
// settings versions. A release build MUST prepend its patch-note entry
// first; if PATCH_VERSION does not match the newest entry, the build fails
// so no patch can ship with stale/missing change notes.
const patchVersion = process.env.PATCH_VERSION || `v${pkg.version}`;
if (process.env.PATCH_VERSION) {
  const notes = readFileSync(new URL('./src/patch-notes.ts', import.meta.url), 'utf8');
  const newest = notes.match(/version:\s*'(r\d+)'/)?.[1];
  if (newest !== process.env.PATCH_VERSION) {
    throw new Error(
      `PATCH_VERSION=${process.env.PATCH_VERSION} does not match newest patch-notes entry (${newest}). ` +
      'Prepend the release entry (version, date, 3-5 changes) to src/patch-notes.ts before deploying.');
  }
}
// Stage 16 cache busting: one deterministic id per shipped-source state.
// Audio/pack URLs and the SW script URL carry ?v=<id>, and dist/sw.js gets
// its cache name from the same id so a new deploy installs a new SW, purges
// the old cache, and never serves stale SFX/BGM (Samsung Internet bug).
const BUILD_ID = computeBuildId(
  fileURLToPath(new URL('.', import.meta.url)),
  `${patchVersion}|${process.env.QA_BUILD === '1' ? 'qa' : 'prod'}|${process.env.BUILD_COMMIT || 'local'}`,
);

// Perf: preload only the four title-screen images in parallel with the JS
// bundle so the title art does not wait for module execution. Same hashed
// files Phaser later loads as textures, so the browser cache dedupes them.
const TITLE_ART = ['bg-field-hd', 'hero-knight-f', 'obj-lighthouse', 'comp-somi'];
function titlePreload(): Plugin {
  let files: string[] = [];
  return {
    name: 'title-art-preload',
    generateBundle(_opts, bundle) {
      files = Object.keys(bundle).filter(f =>
        TITLE_ART.some(t => f.includes(t)) && f.endsWith('.webp')).sort();
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const links = files.map(f =>
          `  <link rel="preload" as="image" type="image/webp" fetchpriority="${f.includes('bg-field') ? 'high' : 'low'}" href="./${f}">`).join('\n');
        return links ? html.replace('</head>', `${links}\n</head>`) : html;
      },
    },
  };
}

// Stage 16: inject the build id into the emitted service worker cache name.
// public/sw.js carries the '__BUILD_ID__' placeholder; every production build
// must resolve it so the SW bytes change whenever shipped files change.
function swCacheVersion(buildId: string): Plugin {
  let outDir = 'dist';
  let root = process.cwd();
  return {
    name: 'sw-cache-version',
    apply: 'build',
    configResolved(cfg) {
      outDir = cfg.build.outDir;
      root = cfg.root;
    },
    closeBundle() {
      const file = resolve(root, outDir, 'sw.js');
      const src = readFileSync(file, 'utf8');
      if (!src.includes('__BUILD_ID__')) {
        throw new Error(`sw.js in ${file} is missing the __BUILD_ID__ placeholder`);
      }
      const out = src.replaceAll('__BUILD_ID__', buildId);
      if (out.includes('__BUILD_ID__')) throw new Error('sw.js build id placeholder was not fully replaced');
      writeFileSync(file, out);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [titlePreload(), swCacheVersion(BUILD_ID)],
  define: { __PATCH_VERSION__: JSON.stringify(patchVersion), __QA_BUILD__: JSON.stringify(process.env.QA_BUILD==='1'), __BUILD_COMMIT__: JSON.stringify(process.env.BUILD_COMMIT||'local'), __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: {
    // Perf: images ship as hashed, individually cacheable files instead of
    // base64 data URLs inside the JS bundle (was 14.4MB JS / 10MB gzip).
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 4096,
    // Allow lazy chunks (skill icons load after title ready).
    rollupOptions: { output: {} }
  }
});
