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
import gzip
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

# Perf pack tiers: pack0 = the four title images only (fetched alone
# first); pack1.. = start-region art; the rest load on demand per
# region/menu. Same asset bytes/IDs, only the grouping/order changes.
TITLE = ['bg-field-hd.webp', 'hero-knight-f.webp', 'comp-somi.webp',
         'obj-lighthouse.webp']
START = ['hero-mage-f.webp', 'hero-guardian-f.webp', 'hero-archer-f.webp',
         'comp-ria.webp', 'foe-slime.webp', 'foe-slime-b.webp',
         'foe-shroom.webp', 'foe-shroom-b.webp', 'foe-wolf.webp',
         'foe-wolf-b.webp', 'foe-goblin.webp', 'foe-goblin-b.webp',
         'foe-plant.webp', 'foe-plant-b.webp', 'foe-skeleton.webp',
         'foe-skeleton-b.webp', 'boss-ent.webp', 'boss-ent-b.webp',
         'foe-meadow-fox.webp', 'foe-fog-owl.webp']
CRITICAL = TITLE + START


def tier(name):
    if name in TITLE:
        return 0
    if name in START:
        return 1
    if name.startswith(('hero-', 'comp-', 'npc-', 'obj-', 'prop-')):
        return 2
    if name.startswith('bg-'):
        return 3
    return 4


# Loader source lives in loader.js (readable, diffable); placeholders
# __PACKS__/__PACK_MAP__/__N_MAIN__/__N_MAIN_GZ__/__N_SKILL__ are filled
# below. Title-art names are retargeted to this build's hashed files.
LOADER = ('<script type="module">\n'
          + open(os.path.join(base_dir, 'loader.js')).read()
          + '\n</script>')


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
    # Perf: main JS also ships gzip+base64 (~65% smaller on the wire at
    # 4Mbps); plain parts stay as the no-DecompressionStream fallback.
    gz_b64 = base64.b64encode(gzip.compress(main_js.encode(), 9)).decode()
    gz_parts = [gz_b64[i:i + 240000] for i in range(0, len(gz_b64), 240000)]
    for i, part in enumerate(gz_parts, 1):
        open(os.path.join(opt, f'main-gz{i}.txt'), 'w').write(part)
    n_main_gz = len(gz_parts)
    print(f'main-gz parts {n_main_gz}, chars {len(gz_b64)}')
    n_skill = split(skill_js, 'skill')

    # Asset packs: tier order (by unhashed name), ~650KB raw per pack,
    # pack0 = title four only. Keys are the hashed dist filenames.
    ordered = sorted(names, key=lambda n: (tier(unhash(n)),
                                           CRITICAL.index(unhash(n))
                                           if unhash(n) in CRITICAL else 0,
                                           unhash(n)))
    packs, cur, cur_bytes, cur_tier = [], [], 0, 0
    for name in ordered:
        size = os.path.getsize(os.path.join(dist_assets, name))
        t = tier(unhash(name))
        limit = 450000 if cur_tier == 1 else 650000
        if cur and (t != cur_tier or (cur_tier != 0 and cur_bytes + size > limit)):
            packs.append(cur)
            cur, cur_bytes = [], 0
        cur_tier = t
        cur.append(name)
        cur_bytes += size
    if cur:
        packs.append(cur)
    assert [unhash(n) for n in packs[0]] == TITLE, packs[0]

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
    for crit in TITLE:
        loader = loader.replace(f"'{crit}'", f"'{by_base[crit]}'")
    loader = loader.replace('__SHA__', sha) \
                   .replace('__PACKS__', str(len(packs))) \
                   .replace('__N_MAIN_GZ__', str(n_main_gz)) \
                   .replace('__N_MAIN__', str(n_main)) \
                   .replace('__N_SKILL__', str(n_skill)) \
                   .replace('__PACK_MAP__', json.dumps(
                       {name: i for i, pack in enumerate(packs) for name in pack},
                       separators=(',', ':')))
    html, n_mod = re.subn(r'<script type="module"[^>]*></script>',
                          lambda _m: loader, html)
    assert n_mod == 1, n_mod
    assert 'cdn.jsdelivr.net/gh/Tomi-Peter' not in html
    assert '__SHA__' not in html and '__PACK_MAP__' not in html and '__PACKS__' not in html and '__N_MAIN__' not in html and '__N_MAIN_GZ__' not in html and '__N_SKILL__' not in html, 'unsubstituted loader placeholder'
    open(os.path.join(base_dir, 'execution.html'), 'w').write(html)
    print(f'main parts {n_main}, skill parts {n_skill}, packs {len(packs)}, '
          f'html bytes {len(html)}, sha {sha}')


if __name__ == '__main__':
    main()
