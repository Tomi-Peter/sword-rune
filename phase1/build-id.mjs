// Deterministic build id for cache busting (Stage 16).
// Hashes the shipped sources (index.html, src/**, public/**) plus the patch
// version, QA flag and BUILD_COMMIT so that any deploy changing what reaches
// dist/ gets a new id. Used for:
//   - __BUILD_ID__ (audio ?v=, assets-b ?v=, service worker registration ?v=)
//   - dist/sw.js cache name (sword-rune-<id>), which purges the old SW cache.
// Same inputs -> same id across clean builds (two-build SHA-256 check).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);

function collect(dir, out) {
  for (const name of readdirSync(dir).sort()) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) collect(p, out);
    else if (st.isFile()) out.push(p);
  }
  return out;
}

export function computeBuildId(root, extra = '') {
  const files = [join(root, 'index.html'), ...collect(join(root, 'src'), []), ...collect(join(root, 'public'), [])];
  const h = createHash('sha256');
  for (const f of files.map((p) => [relative(root, p).split(sep).join('/'), p]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
    const buf = readFileSync(f[1]);
    h.update(f[0]);
    h.update('\0');
    h.update(String(buf.length));
    h.update('\0');
    h.update(buf);
    h.update('\0');
  }
  h.update('extra\0');
  h.update(String(extra));
  return h.digest('hex').slice(0, 10);
}
