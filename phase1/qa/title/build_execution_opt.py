"""Build the PR19 optimized execution candidate (htmlpreview, no deploy).

P0 fix (2026-12-29): the previous loader rewrote 159 WebP URLs to
cdn.jsdelivr.net/gh/Tomi-Peter/sword-rune@<sha>/assets/*.webp, but the repo
has no assets/ directory, so every image 404'd on a real phone.

New approach, keeping critical-first loading:
- The 159 legacy WebP files referenced by the optimized main JS are packed
  as base64 JSON text packs under asset-packs/pack<N>.txt (push_files only
  accepts UTF-8 text, so binary WebP cannot be pushed directly).
  pack0 = title/critical art; the rest load in the background.
- opt-parts/main*.txt WebP URLs use the placeholder origin
  https://sr-asset.invalid/<name>.webp (no CDN references remain).
- execution-opt.html loader fetches pack0 + main parts in parallel, sets
  the title images from pack0 blob URLs, imports main, then fetches the
  remaining packs in the background. Image src / DOM img / fetch / XHR
  requests for the placeholder origin wait for their pack and are then
  served the blob URL, so deferred Phaser textures never 404.
- Skill icons stay lazy: __srSkillIcons is a wrapper module that fetches
  the skill parts only when the game first imports it.

Usage: python3 build_execution_opt.py <commit-sha-with-packs-and-parts>
The SHA must be a commit that already contains asset-packs/ and opt-parts/
(push those first, then run this and push execution-opt.html).
"""
import base64
import glob
import json
import os
import re
import shutil
import sys

base_dir = os.path.dirname(os.path.abspath(__file__))
assets_dir = os.path.join(base_dir, '..', '..', '..', 'assets')
PLACEHOLDER = 'https://sr-asset.invalid/'
CDN_RE = re.compile(
    r'https://cdn\.jsdelivr\.net/gh/Tomi-Peter/sword-rune@[0-9a-f]+/assets/')

CRITICAL = [
    'bg-field-hd.webp', 'hero-knight-f.webp', 'comp-somi.webp',
    'obj-lighthouse.webp', 'comp-ria.webp',
    'foe-slime.webp', 'foe-shroom.webp', 'foe-wolf.webp', 'foe-goblin.webp',
    'foe-plant.webp', 'foe-skeleton.webp', 'boss-ent.webp',
    'foe-meadow-fox.webp', 'foe-fog-owl.webp', 'foe-wolf-b.webp',
]


def tier(name):
    if name in CRITICAL:
        return 0
    if name.startswith(('hero-', 'comp-', 'npc-', 'obj-', 'prop-')):
        return 1
    if name.startswith('bg-'):
        return 2
    return 3


def main():
    sha = sys.argv[1] if len(sys.argv) > 1 else '__SHA__'

    opt = os.path.join(base_dir, 'opt-parts')
    main_js = ''.join(
        open(f).read() for f in sorted(glob.glob(os.path.join(opt, 'main*.txt'))))
    main_js = CDN_RE.sub(PLACEHOLDER, main_js)
    assert 'cdn.jsdelivr' not in main_js, 'CDN reference remains in main JS'
    names = sorted(set(re.findall(
        re.escape(PLACEHOLDER) + r'([A-Za-z0-9_-]+\.webp)', main_js)))
    missing = [n for n in names
               if not os.path.isfile(os.path.join(assets_dir, n))]
    assert not missing, f'missing local assets: {missing}'
    print(f'referenced webp: {len(names)}')

    # Re-split main parts (placeholder prefix is shorter than the CDN one).
    parts = [main_js[i:i + 800000] for i in range(0, len(main_js), 800000)]
    for i, p in enumerate(parts, 1):
        open(os.path.join(opt, f'main{i}.txt'), 'w').write(p)
    for stale in glob.glob(os.path.join(opt, 'main*.txt')):
        if int(re.search(r'main(\d+)\.txt', stale).group(1)) > len(parts):
            os.remove(stale)
    n_main = len(parts)
    n_skill = len(glob.glob(os.path.join(opt, 'skill*.txt')))

    # Asset packs: tier order, ~650KB raw per pack, pack0 = critical only.
    ordered = sorted(names, key=lambda n: (tier(n),
                                           CRITICAL.index(n)
                                           if n in CRITICAL else 0, n))
    packs, cur, cur_bytes, cur_tier = [], [], 0, 0
    for name in ordered:
        size = os.path.getsize(os.path.join(assets_dir, name))
        if cur and (tier(name) != cur_tier
                    or (cur_tier != 0 and cur_bytes + size > 650000)):
            packs.append(cur)
            cur, cur_bytes = [], 0
        cur_tier = tier(name)
        cur.append(name)
        cur_bytes += size
    if cur:
        packs.append(cur)
    assert set(packs[0]) == set(CRITICAL), packs[0]

    pack_dir = os.path.join(base_dir, 'asset-packs')
    shutil.rmtree(pack_dir, ignore_errors=True)
    os.makedirs(pack_dir)
    total = 0
    for i, pack in enumerate(packs):
        obj = {}
        for name in pack:
            raw = open(os.path.join(assets_dir, name), 'rb').read()
            total += len(raw)
            obj[name] = base64.b64encode(raw).decode()
        text = json.dumps(obj, separators=(',', ':'))
        open(os.path.join(pack_dir, f'pack{i}.txt'), 'w').write(text)
        print(f'pack{i}: {len(pack)} files, {len(text)} chars, tier {tier(pack[0])}')
    print(f'total raw webp bytes: {total}')

    html = open(os.path.join(base_dir, 'execution-opt.html')).read()
    # Drop the dead CDN preload links; the loader sets title art from pack0.
    html = re.sub(r'<link rel="preload"[^>]*cdn\.jsdelivr[^>]*>\n?', '', html)
    assert 'cdn.jsdelivr' not in html.split('<script type="module">')[0]

    loader = LOADER.replace('__SHA__', sha) \
                   .replace('__PACKS__', str(len(packs))) \
                   .replace('__N_MAIN__', str(n_main)) \
                   .replace('__N_SKILL__', str(n_skill))
    # Lambda replacement: a plain string would interpret \n etc. in the loader.
    html = re.sub(r'<script type="module">.*?</script>\s*</body>',
                  lambda _m: loader + '\n</body>', html, flags=re.S)
    open(os.path.join(base_dir, 'execution-opt.html'), 'w').write(html)
    print(f'main parts {n_main}, skill parts {n_skill}, packs {len(packs)}, '
          f'html bytes {len(html)}, sha {sha}')


LOADER = r'''<script type="module">
// PR19 execution loader (candidate only, not merged/deployed).
// Legacy WebP art ships as base64 text packs in this repo because the repo
// has no assets/ directory (the old jsDelivr URLs 404'd). pack0 (title /
// critical) loads first in parallel with the main JS; the remaining packs
// load in the background and placeholder image requests wait for them.
const SR_BASE = 'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/__SHA__/phase1/qa/title/';
const SR_PH = 'https://sr-asset.invalid/';
const SR_PACKS = __PACKS__;
const srAssets = new Map();
const srWaiters = new Map();
window.__srAssetsReady = false;
function srResolve(name) {
  if (srAssets.has(name)) return Promise.resolve(srAssets.get(name));
  return new Promise((resolve) => {
    const list = srWaiters.get(name) || [];
    list.push(resolve);
    srWaiters.set(name, list);
  });
}
function srName(url) {
  if (typeof url !== 'string' || !url.startsWith(SR_PH)) return null;
  return decodeURIComponent(url.slice(SR_PH.length).split(/[?#]/)[0]);
}
const srSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
Object.defineProperty(HTMLImageElement.prototype, 'src', {
  configurable: true,
  enumerable: true,
  get() { return srSrcDesc.get.call(this); },
  set(value) {
    const name = srName(value);
    if (name) {
      const img = this;
      srResolve(name).then((url) => srSrcDesc.set.call(img, url));
    } else {
      srSrcDesc.set.call(this, value);
    }
  },
});
function srFixImg(img) {
  const name = srName(img.getAttribute('src') || '');
  if (!name) return;
  img.removeAttribute('src');
  srResolve(name).then((url) => srSrcDesc.set.call(img, url));
}
new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.type === 'attributes' && m.target.tagName === 'IMG') srFixImg(m.target);
    for (const node of m.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.tagName === 'IMG') srFixImg(node);
      if (node.querySelectorAll) node.querySelectorAll('img').forEach(srFixImg);
    }
  }
}).observe(document.documentElement, {
  childList: true, subtree: true, attributes: true, attributeFilter: ['src'],
});
const srFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input && input.url;
  const name = srName(url || '');
  if (name) return srResolve(name).then((u) => srFetch(u, init));
  return srFetch(input, init);
};
const srXhrOpen = XMLHttpRequest.prototype.open;
const srXhrSend = XMLHttpRequest.prototype.send;
const srXhrHeader = XMLHttpRequest.prototype.setRequestHeader;
XMLHttpRequest.prototype.open = function (method, url, ...rest) {
  const name = srName(url);
  if (!name) return srXhrOpen.call(this, method, url, ...rest);
  const xhr = this;
  xhr.__srPending = { headers: [] };
  srResolve(name).then((u) => {
    const pending = xhr.__srPending;
    xhr.__srPending = null;
    srXhrOpen.call(xhr, method, u, ...rest);
    for (const [k, v] of pending.headers) srXhrHeader.call(xhr, k, v);
    srXhrSend.call(xhr, pending.body);
  });
};
XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
  if (this.__srPending) { this.__srPending.headers.push([k, v]); return; }
  return srXhrHeader.call(this, k, v);
};
XMLHttpRequest.prototype.send = function (body) {
  if (this.__srPending) { this.__srPending.body = body; return; }
  return srXhrSend.call(this, body);
};
async function srLoadPack(index) {
  const res = await srFetch(SR_BASE + 'asset-packs/pack' + index + '.txt');
  if (!res.ok) throw new Error('asset pack ' + index + ' HTTP ' + res.status);
  const obj = await res.json();
  for (const [name, b64] of Object.entries(obj)) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    srAssets.set(name, url);
    const waiters = srWaiters.get(name);
    if (waiters) {
      srWaiters.delete(name);
      waiters.forEach((resolve) => resolve(url));
    }
  }
  window.__srAssetCount = srAssets.size;
}
function srSetTitleArt() {
  const map = {
    titleBg: 'bg-field-hd.webp',
    titleHero: 'hero-knight-f.webp',
    titleSomi: 'comp-somi.webp',
    titleLighthouse: 'obj-lighthouse.webp',
  };
  for (const [id, name] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el && !el.getAttribute('src') && srAssets.has(name)) {
      srSrcDesc.set.call(el, srAssets.get(name));
    }
  }
}
async function srLoadText(name, count) {
  let text = '';
  for (let i = 1; i <= count; i++) {
    const res = await srFetch(SR_BASE + 'opt-parts/' + name + i + '.txt');
    if (!res.ok) throw new Error(name + i + ' HTTP ' + res.status);
    text += await res.text();
  }
  return text;
}
// Skill icons stay lazy: fetched only when the game imports them.
window.__srSkillIcons = URL.createObjectURL(new Blob([
  'const base = ' + JSON.stringify(SR_BASE) + ';\n' +
  'let s = "";\n' +
  'for (let i = 1; i <= __N_SKILL__; i++) {\n' +
  '  const r = await fetch(base + "opt-parts/skill" + i + ".txt");\n' +
  '  if (!r.ok) throw new Error("skill" + i + " HTTP " + r.status);\n' +
  '  s += await r.text();\n' +
  '}\n' +
  'const m = await import(URL.createObjectURL(new Blob([s], { type: "text/javascript" })));\n' +
  'export const SKILL_ICON_DATA = m.SKILL_ICON_DATA;\n',
], { type: 'text/javascript' }));
try {
  const pack0 = srLoadPack(0).then(srSetTitleArt);
  const mainText = srLoadText('main', __N_MAIN__);
  const [, main] = await Promise.all([pack0, mainText]);
  (async () => {
    let next = 1;
    const workers = Array.from({ length: 3 }, async () => {
      while (next < SR_PACKS) {
        const index = next++;
        try { await srLoadPack(index); } catch (e) { console.error(e); }
      }
    });
    await Promise.all(workers);
    window.__srAssetsReady = true;
  })();
  await import(URL.createObjectURL(new Blob([main], { type: 'text/javascript' })));
} catch (e) {
  console.error(e);
  const btn = document.getElementById('titleStart');
  const err = document.getElementById('titleError');
  if (err) {
    err.hidden = false;
    err.textContent = '에셋 로딩에 실패했습니다. 네트워크를 확인하고 다시 시도해 주세요.';
  }
  if (btn) {
    btn.disabled = false;
    btn.classList.add('title-error');
    btn.textContent = '다시 시도';
    btn.onclick = () => location.reload();
  }
}
</script>'''

if __name__ == '__main__':
    main()
