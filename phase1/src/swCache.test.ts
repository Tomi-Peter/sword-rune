import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { computeBuildId } from '../build-id.mjs';
import { BUILD_ID, assetVersionQuery } from './buildInfo';

const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const viteConfig = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
const bAssets = readFileSync(new URL('./b-assets.ts', import.meta.url), 'utf8');

// ---------- Stage 16: SW / static cache busting ----------
describe('Stage 16 — service worker cache versioning', () => {
  it('takes the SW cache name from the build-time __BUILD_ID__ placeholder (no hardcoded release name)', () => {
    expect(sw).toContain("const CACHE = 'sword-rune-__BUILD_ID__';");
    expect(sw).not.toMatch(/const CACHE = 'sword-rune-v\d+'/);
    expect(viteConfig).toContain('swCacheVersion(BUILD_ID)');
    expect(viteConfig).toContain('__BUILD_ID__');
    expect(viteConfig).toMatch(/replaceAll\('__BUILD_ID__', buildId\)/);
    // The plugin must fail the build if the placeholder is missing.
    expect(viteConfig).toContain('missing the __BUILD_ID__ placeholder');
  });

  it('matches cached assets with the query string (no ignoreSearch on asset lookups)', () => {
    // Asset lookup line must be a plain caches.match(e.request) so ?v=<build id> misses old entries.
    expect(sw).toContain('e.respondWith(caches.match(e.request)\n');
    expect(sw).not.toMatch(/caches\.match\(e\.request,\s*\{[^}]*ignoreSearch/);
    // The offline navigation fallback may still ignore the search string.
    expect(sw).toContain("caches.match('./index.html', { ignoreSearch: true })");
  });

  it('caches only successful same-origin 200 responses and purges old caches on activate', () => {
    expect(sw).toContain('res.ok && res.status === 200 && res.type === \'basic\'');
    expect(sw).toContain("k !== CACHE && !k.startsWith('sword-rune-qa-')");
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain('self.clients.claim()');
    // Old-SW in-flight responses can recreate its cache after activate; the
    // new SW prunes other prod caches again on its first fetch.
    expect(sw).toContain('pruneOldCaches()');
  });

  it('registers a versioned SW script URL with updateViaCache none and versions audio + packs', () => {
    expect(main).toContain('navigator.serviceWorker.register(`./sw.js?v=${BUILD_ID}`, { updateViaCache: \'none\' })');
    expect(main).not.toContain("register('./sw.js')");
    // A page that loaded under an older SW reloads once on the title screen when the new SW claims.
    expect(main).toContain("addEventListener('controllerchange'");
    expect(main).toContain('sr-sw-reloaded-${BUILD_ID}');
    expect(main).toMatch(/new AudioManager\(\{[\s\S]*?version: BUILD_ID,/);
    expect(bAssets).toContain('assetVersionQuery()');
    expect(bAssets).not.toContain('?v=130');
  });

  it('exposes assetVersionQuery from the injected build id with a safe unit-test fallback', () => {
    expect(assetVersionQuery('abc123')).toBe('?v=abc123');
    expect(assetVersionQuery('')).toBe('');
    expect(BUILD_ID).toMatch(/^[0-9a-z]+$/);
  });
});

describe('Stage 16 — deterministic build id', () => {
  it('is a stable 10-hex hash of the shipped sources and extra flags', () => {
    const root = new URL('..', import.meta.url).pathname;
    const a = computeBuildId(root, 'r138|prod|local');
    const b = computeBuildId(root, 'r138|prod|local');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{10}$/);
    expect(computeBuildId(root, 'r139|prod|local')).not.toBe(a);
  });

  it('changes when any shipped source file changes, stays equal across identical trees', () => {
    const root = mkdtempSync(join(tmpdir(), 'sr-build-id-'));
    try {
      writeFileSync(join(root, 'index.html'), '<html></html>');
      mkdirSync(join(root, 'src'), { recursive: true });
      mkdirSync(join(root, 'public'), { recursive: true });
      writeFileSync(join(root, 'src', 'a.ts'), 'export const a = 1;\n');
      writeFileSync(join(root, 'public', 'sw.js'), 'const CACHE = "sword-rune-__BUILD_ID__";\n');
      const id1 = computeBuildId(root, 'extra');
      expect(computeBuildId(root, 'extra')).toBe(id1);
      writeFileSync(join(root, 'src', 'a.ts'), 'export const a = 2;\n');
      expect(computeBuildId(root, 'extra')).not.toBe(id1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
