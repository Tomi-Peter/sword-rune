// Restore build assets byte-identically from the pinned r134 gh-pages snapshot.
// The deployed chunks embed every asset as a data URL. Each decoded payload is
// matched by SHA-256 against assets-manifest.json; nothing is written unless
// all 159 originals are found and verified. No asset is remade or substituted.
import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';

const [sourceDir, targetRoot] = process.argv.slice(2);
if (!sourceDir || !targetRoot) {
  console.error('usage: restore-assets.mjs <gh-pages-checkout> <repo-root>');
  process.exit(2);
}
const manifest = JSON.parse(readFileSync(new URL('./assets-manifest.json', import.meta.url), 'utf8'));
const wanted = new Map(manifest.files.map((f) => [f.sha256, f]));
const found = new Map();

for (const name of readdirSync(sourceDir)) {
  if (!/^assets-\d+\.js$/.test(name) && name !== 'index.html') continue;
  const text = readFileSync(join(sourceDir, name), 'utf8');
  for (const m of text.matchAll(/data:([^;,]+);base64,([A-Za-z0-9+/=]+)/g)) {
    const bytes = Buffer.from(m[2], 'base64');
    const sha = createHash('sha256').update(bytes).digest('hex');
    if (wanted.has(sha) && !found.has(sha)) found.set(sha, bytes);
  }
}

const missing = manifest.files.filter((f) => !found.has(f.sha256));
if (missing.length) {
  console.error(`FAIL: ${missing.length}/${manifest.count} originals not found in pinned snapshot`);
  for (const f of missing) console.error(' missing', f.path);
  process.exit(1);
}
for (const f of manifest.files) {
  const bytes = found.get(f.sha256);
  if (bytes.length !== f.bytes) { console.error('FAIL size', f.path); process.exit(1); }
  const dest = join(targetRoot, f.path);
  if (existsSync(dest)) {
    const cur = readFileSync(dest);
    if (createHash('sha256').update(cur).digest('hex') !== f.sha256) {
      console.error('FAIL existing file differs from original:', f.path);
      process.exit(1);
    }
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, bytes);
}
console.log(`OK restored ${manifest.count} originals (${manifest.totalBytes} bytes), SHA-256 verified`);
