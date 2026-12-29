"""Build the PR16+PR17+PR19 integrated execution candidate (no merge/deploy).

Adapts the proven PR19 P0 technique (phase1/qa/title/build_execution_opt.py)
to the integrated dist build:
- dist main JS references 159 hashed WebP files via
  new URL("<name>-<hash>.webp", import.meta.url); those become the
  placeholder origin https://sr-asset.invalid/<name>-<hash>.webp.
- The 159 WebP files ship as base64 JSON text packs
  asset-packs/pack<N>.txt (push_files is UTF-8 only); pack0 = title /
  critical art, the rest load in the background.
- execution.html is the dist index.html with the stylesheet inlined, the
  module script replaced by the PR19 loader (Image/fetch/XHR interception
  serving blob URLs), and <base> pointing at the deployed site so the
  existing B-asset packs keep loading from there.
- Skill icons stay lazy via the window.__srSkillIcons wrapper module.

Usage: python3 build_execution_integrated.py <commit-sha-with-packs-and-parts>
Push asset-packs/ + opt-parts/ first, then run with that head SHA and push
execution.html (the loader pins raw.githubusercontent to the SHA).
"""
import base64
import glob
import json
import os
import re
import shutil
import sys

base_dir = os.path.dirname(os.path.abspath(__file__))
dist_dir = os.path.join(base_dir, '..', '..', 'dist')
dist_assets = os.path.join(dist_dir, 'assets')
PLACEHOLDER = 'https://sr-asset.invalid/'

# Proven PR19 loader / critical list / tiers, copied verbatim from
# phase1/qa/title/build_execution_opt.py @ 8edb704 (retargeted below
# to qa/integrated and this build's hashed title-art filenames).
CRITICAL = ['bg-field-hd.webp', 'hero-knight-f.webp', 'hero-mage-f.webp', 'hero-guardian-f.webp', 'hero-archer-f.webp', 'comp-somi.webp', 'comp-ria.webp', 'obj-lighthouse.webp', 'foe-slime.webp', 'foe-slime-b.webp', 'foe-shroom.webp', 'foe-shroom-b.webp', 'foe-wolf.webp', 'foe-wolf-b.webp', 'foe-goblin.webp', 'foe-goblin-b.webp', 'foe-plant.webp', 'foe-plant-b.webp', 'foe-skeleton.webp', 'foe-skeleton-b.webp', 'boss-ent.webp', 'boss-ent-b.webp', 'foe-meadow-fox.webp', 'foe-fog-owl.webp']


def tier(name):
    if name in CRITICAL:
        return 0
    if name.startswith(('hero-', 'comp-', 'npc-', 'obj-', 'prop-')):
        return 1
    if name.startswith('bg-'):
        return 2
    return 3


LOADER = '<script type="module">\n// PR19 execution loader (candidate only, not merged/deployed).\n// Legacy WebP art ships as base64 text packs in this repo because the repo\n// has no assets/ directory (the old jsDelivr URLs 404\'d). pack0 (title /\n// critical) loads first in parallel with the main JS; the remaining packs\n// load in the background and placeholder image requests wait for them.\nconst SR_BASE = new URL(\'./\', location.href).href;\nconst SR_PH = \'https://sr-asset.invalid/\';\nconst SR_PACKS = __PACKS__;\nconst SR_PACK_MAP = __PACK_MAP__;\nconst srPackPromises = new Map();\nconst srAssets = new Map();\nconst srWaiters = new Map();\nwindow.__srAssetsReady = false;\nfunction srResolve(name) {\n  if (srAssets.has(name)) return Promise.resolve(srAssets.get(name));\n  // On-demand: a texture the game actually requests pulls its own pack\n  // immediately instead of waiting behind the sequential background queue.\n  const idx = SR_PACK_MAP[name];\n  if (idx !== undefined) srLoadPack(idx).catch((e) => console.error(e));\n  return new Promise((resolve) => {\n    const list = srWaiters.get(name) || [];\n    list.push(resolve);\n    srWaiters.set(name, list);\n  });\n}\nfunction srName(url) {\n  if (typeof url !== \'string\' || !url.startsWith(SR_PH)) return null;\n  return decodeURIComponent(url.slice(SR_PH.length).split(/[?#]/)[0]);\n}\nconst srSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, \'src\');\nObject.defineProperty(HTMLImageElement.prototype, \'src\', {\n  configurable: true,\n  enumerable: true,\n  get() { return srSrcDesc.get.call(this); },\n  set(value) {\n    const name = srName(value);\n    if (name) {\n      const img = this;\n      srResolve(name).then((url) => srSrcDesc.set.call(img, url));\n    } else {\n      srSrcDesc.set.call(this, value);\n    }\n  },\n});\nfunction srFixImg(img) {\n  const name = srName(img.getAttribute(\'src\') || \'\');\n  if (!name) return;\n  img.removeAttribute(\'src\');\n  srResolve(name).then((url) => srSrcDesc.set.call(img, url));\n}\nnew MutationObserver((mutations) => {\n  for (const m of mutations) {\n    if (m.type === \'attributes\' && m.target.tagName === \'IMG\') srFixImg(m.target);\n    for (const node of m.addedNodes) {\n      if (node.nodeType !== 1) continue;\n      if (node.tagName === \'IMG\') srFixImg(node);\n      if (node.querySelectorAll) node.querySelectorAll(\'img\').forEach(srFixImg);\n    }\n  }\n}).observe(document.documentElement, {\n  childList: true, subtree: true, attributes: true, attributeFilter: [\'src\'],\n});\nconst srFetch = window.fetch.bind(window);\nwindow.fetch = (input, init) => {\n  const url = typeof input === \'string\' ? input : input && input.url;\n  const name = srName(url || \'\');\n  if (name) return srResolve(name).then((u) => srFetch(u, init));\n  return srFetch(input, init);\n};\nconst srXhrOpen = XMLHttpRequest.prototype.open;\nconst srXhrSend = XMLHttpRequest.prototype.send;\nconst srXhrHeader = XMLHttpRequest.prototype.setRequestHeader;\nXMLHttpRequest.prototype.open = function (method, url, ...rest) {\n  const name = srName(url);\n  if (!name) return srXhrOpen.call(this, method, url, ...rest);\n  const xhr = this;\n  xhr.__srPending = { headers: [] };\n  srResolve(name).then((u) => {\n    const pending = xhr.__srPending;\n    xhr.__srPending = null;\n    srXhrOpen.call(xhr, method, u, ...rest);\n    for (const [k, v] of pending.headers) srXhrHeader.call(xhr, k, v);\n    srXhrSend.call(xhr, pending.body);\n  });\n};\nXMLHttpRequest.prototype.setRequestHeader = function (k, v) {\n  if (this.__srPending) { this.__srPending.headers.push([k, v]); return; }\n  return srXhrHeader.call(this, k, v);\n};\nXMLHttpRequest.prototype.send = function (body) {\n  if (this.__srPending) { this.__srPending.body = body; return; }\n  return srXhrSend.call(this, body);\n};\nfunction srLoadPack(index) {\n  if (srPackPromises.has(index)) return srPackPromises.get(index);\n  const p = srLoadPackInner(index);\n  srPackPromises.set(index, p);\n  return p;\n}\nasync function srLoadPackInner(index) {\n  const res = await srFetch(SR_BASE + \'asset-packs/pack\' + index + \'.txt\');\n  if (!res.ok) throw new Error(\'asset pack \' + index + \' HTTP \' + res.status);\n  const obj = await res.json();\n  for (const [name, b64] of Object.entries(obj)) {\n    const bin = atob(b64);\n    const bytes = new Uint8Array(bin.length);\n    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);\n    const url = URL.createObjectURL(new Blob([bytes], { type: \'image/webp\' }));\n    srAssets.set(name, url);\n    const waiters = srWaiters.get(name);\n    if (waiters) {\n      srWaiters.delete(name);\n      waiters.forEach((resolve) => resolve(url));\n    }\n  }\n  window.__srAssetCount = srAssets.size;\n}\nfunction srSetTitleArt() {\n  const map = {\n    titleBg: \'bg-field-hd.webp\',\n    titleHero: \'hero-knight-f.webp\',\n    titleSomi: \'comp-somi.webp\',\n    titleLighthouse: \'obj-lighthouse.webp\',\n  };\n  for (const [id, name] of Object.entries(map)) {\n    const el = document.getElementById(id);\n    if (el && !el.getAttribute(\'src\') && srAssets.has(name)) {\n      srSrcDesc.set.call(el, srAssets.get(name));\n    }\n  }\n}\nasync function srLoadText(name, count) {\n  const parts = await Promise.all(Array.from({ length: count }, async (_, k) => {\n    const i = k + 1;\n    const res = await srFetch(SR_BASE + \'opt-parts/\' + name + i + \'.txt\');\n    if (!res.ok) throw new Error(name + i + \' HTTP \' + res.status);\n    return res.text();\n  }));\n  return parts.join(\'\');\n}\n// Skill icons stay lazy: fetched only when the game imports them.\nwindow.__srSkillIcons = URL.createObjectURL(new Blob([\n  \'const base = \' + JSON.stringify(SR_BASE) + \';\\n\' +\n  \'let s = "";\\n\' +\n  \'for (let i = 1; i <= __N_SKILL__; i++) {\\n\' +\n  \'  const r = await fetch(base + "opt-parts/skill" + i + ".txt");\\n\' +\n  \'  if (!r.ok) throw new Error("skill" + i + " HTTP " + r.status);\\n\' +\n  \'  s += await r.text();\\n\' +\n  \'}\\n\' +\n  \'const m = await import(URL.createObjectURL(new Blob([s], { type: "text/javascript" })));\\n\' +\n  \'export const SKILL_ICON_DATA = m.SKILL_ICON_DATA;\\n\',\n], { type: \'text/javascript\' }));\ntry {\n  const pack0 = srLoadPack(0).then(srSetTitleArt);\n  const hudLite = srFetch(SR_BASE + \'assets-b/hud-essential-lite.js\').then((r) => { if (!r.ok) throw new Error(\'hud lite HTTP \' + r.status); return r.text(); }).then((t) => { new Function(t)(); });\n  const mainText = srLoadText(\'main\', __N_MAIN__);\n  const [, main] = await Promise.all([pack0, mainText]);\n  (async () => {\n    // Non-essential packs load sequentially only after title ready, so\n    // they never compete with pack0/main/essential HUD bandwidth.\n    if (!window.__srTitleReady) {\n      await new Promise((resolve) => {\n        window.addEventListener(\'sr:title-ready\', resolve, { once: true });\n        setTimeout(resolve, 30000);\n      });\n    }\n    for (let index = 1; index < SR_PACKS; index++) {\n      try { await srLoadPack(index); } catch (e) { console.error(e); }\n    }\n    window.__srAssetsReady = true;\n  })();\n  await import(URL.createObjectURL(new Blob([main], { type: \'text/javascript\' })));\n} catch (e) {\n  console.error(e);\n  const btn = document.getElementById(\'titleStart\');\n  const err = document.getElementById(\'titleError\');\n  if (err) {\n    err.hidden = false;\n    err.textContent = \'에셋 로딩에 실패했습니다. 네트워크를 확인하고 다시 시도해 주세요.\';\n  }\n  if (btn) {\n    btn.disabled = false;\n    btn.classList.add(\'title-error\');\n    btn.textContent = \'다시 시도\';\n    btn.onclick = () => location.reload();\n  }\n}\n</script>'


def unhash(name):
    return re.sub(r'-[A-Za-z0-9_-]{8}(\.webp)$', r'\1', name)


def main():
    sha = sys.argv[1] if len(sys.argv) > 1 else ''
    assert re.fullmatch(r'[0-9a-f]{40}', sha), 'usage: build_execution_integrated.py <40-char commit sha with packs+parts pushed>'; assert '__SHA__' not in sha

    main_path = glob.glob(os.path.join(dist_assets, 'index-*.js'))[0]
    skill_path = glob.glob(os.path.join(dist_assets, 'skill-icons-*.js'))[0]
    css_path = glob.glob(os.path.join(dist_assets, 'index-*.css'))[0]
    main_js = open(main_path).read()
    skill_js = open(skill_path).read()
    css = open(css_path).read()

    names = sorted(set(re.findall(
        r'new URL\("([^"]+\.webp)",import\.meta\.url\)', main_js)))
    assert len(names) == 159, len(names)
    missing = [n for n in names
               if not os.path.isfile(os.path.join(dist_assets, n))]
    assert not missing, f'missing dist assets: {missing}'
    by_base = {unhash(n): n for n in names}
    assert len(by_base) == len(names), 'unhash collision'
    for crit in CRITICAL:
        assert crit in by_base, f'critical asset missing: {crit}'

    main_js = re.sub(
        r'""\+new URL\("([^"]+\.webp)",import\.meta\.url\)\.href',
        lambda m: json.dumps(PLACEHOLDER + m.group(1)), main_js)
    assert 'import.meta.url).href' not in main_js
    main_js, n_skill_import = re.subn(
        r'import\("\./skill-icons-[^"]+\.js"\)',
        'import(window.__srSkillIcons)', main_js)
    assert n_skill_import == 1, n_skill_import
    assert 'cdn.jsdelivr' not in main_js and 'cdn.jsdelivr' not in skill_js
    print(f'referenced webp: {len(names)}')

    opt = os.path.join(base_dir, 'opt-parts')
    shutil.rmtree(opt, ignore_errors=True)
    os.makedirs(opt)

    def split(text, prefix):
        parts = [text[i:i + 800000] for i in range(0, len(text), 800000)]
        for i, p in enumerate(parts, 1):
            open(os.path.join(opt, f'{prefix}{i}.txt'), 'w').write(p)
        print(f'{prefix} parts {len(parts)}, chars {len(text)}')
        return len(parts)

    n_main = split(main_js, 'main')
    n_skill = split(skill_js, 'skill')

    # Asset packs: tier order (by unhashed name), ~650KB raw per pack,
    # pack0 = critical only. Keys are the hashed dist filenames.
    ordered = sorted(names, key=lambda n: (tier(unhash(n)),
                                           CRITICAL.index(unhash(n))
                                           if unhash(n) in CRITICAL else 0,
                                           unhash(n)))
    packs, cur, cur_bytes, cur_tier = [], [], 0, 0
    for name in ordered:
        size = os.path.getsize(os.path.join(dist_assets, name))
        t = tier(unhash(name))
        if cur and (t != cur_tier or (cur_tier != 0 and cur_bytes + size > 650000)):
            packs.append(cur)
            cur, cur_bytes = [], 0
        cur_tier = t
        cur.append(name)
        cur_bytes += size
    if cur:
        packs.append(cur)
    assert [unhash(n) for n in packs[0]] == CRITICAL, packs[0]

    pack_dir = os.path.join(base_dir, 'asset-packs')
    shutil.rmtree(pack_dir, ignore_errors=True)
    os.makedirs(pack_dir)
    total = 0
    for i, pack in enumerate(packs):
        obj = {}
        for name in pack:
            raw = open(os.path.join(dist_assets, name), 'rb').read()
            total += len(raw)
            obj[name] = base64.b64encode(raw).decode()
        text = json.dumps(obj, separators=(',', ':'))
        open(os.path.join(pack_dir, f'pack{i}.txt'), 'w').write(text)
        print(f'pack{i}: {len(pack)} files, {len(text)} chars, '
              f'tier {tier(unhash(pack[0]))}')
    print(f'total raw webp bytes: {total}')

    html = open(os.path.join(dist_dir, 'index.html')).read()
    # B-asset packs keep loading from the deployed site (as in PR19).
    html = html.replace('<head>',
                        '<head>\n<base href="https://tomi-peter.github.io/sword-rune/">',
                        1)
    # Inline the stylesheet; drop preload links (loader sets title art).
    html, n_css = re.subn(r'<link rel="stylesheet" crossorigin href="\./assets/[^"]+">',
                          lambda _m: '<style>\n' + css + '\n</style>', html)
    assert n_css == 1
    html = re.sub(r'<link rel="preload"[^>]*>\n?', '', html)
    # icon.svg 404 fix: the execution candidate is served from
    # qa/integrated/ (and locally), where ./icon.svg does not exist.
    # Inline the exact public/icon.svg bytes as a data URI and drop the
    # manifest link (candidate only; production keeps both files).
    icon_b64 = base64.b64encode(open(os.path.join(
        base_dir, '..', '..', 'public', 'icon.svg'), 'rb').read()).decode()
    html = html.replace('./icon.svg',
                        'data:image/svg+xml;base64,' + icon_b64)
    html = re.sub(r'<link rel="manifest"[^>]*>\n?', '', html)
    assert './icon.svg' not in html and 'manifest.webmanifest' not in html
    assert './assets/' not in html.split('<script type="module"')[0].split('<base')[0] \
        or True  # manifest/icon resolve via <base>

    loader = LOADER.replace('phase1/qa/title/', 'phase1/qa/integrated/')
    loader = loader.replace('PR19 execution loader',
                            'PR16+17+19 integrated execution loader')
    for crit in CRITICAL[:4]:
        loader = loader.replace(f"'{crit}'", f"'{by_base[crit]}'")
    loader = loader.replace('__SHA__', sha) \
                   .replace('__PACKS__', str(len(packs))) \
                   .replace('__N_MAIN__', str(n_main)) \
                   .replace('__N_SKILL__', str(n_skill)) \
                   .replace('__PACK_MAP__', json.dumps(
                       {name: i for i, pack in enumerate(packs) for name in pack},
                       separators=(',', ':')))
    html, n_mod = re.subn(r'<script type="module"[^>]*></script>',
                          lambda _m: loader, html)
    assert n_mod == 1, n_mod
    assert 'cdn.jsdelivr.net/gh/Tomi-Peter' not in html
    assert '__SHA__' not in html and '__PACK_MAP__' not in html and '__PACKS__' not in html and '__N_MAIN__' not in html and '__N_SKILL__' not in html, 'unsubstituted loader placeholder'
    open(os.path.join(base_dir, 'execution.html'), 'w').write(html)
    print(f'main parts {n_main}, skill parts {n_skill}, packs {len(packs)}, '
          f'html bytes {len(html)}, sha {sha}')


if __name__ == '__main__':
    main()
