import pathlib, re, shutil
dist = pathlib.Path('dist')
html = (dist / 'index.html').read_text(encoding='utf-8')
m = re.search(r'<script type="module" crossorigin src="\./assets/([^"]+)"></script>', html)
assert m, 'script tag not found'
js = (dist / 'assets' / m.group(1)).read_text(encoding='utf-8')
js = js.replace('</script>', '<\\/script>')

# Extract embedded WebP data URIs into chunk files. The single-file deploy
# exceeded the GitHub connector request limit (HTTP 413 at r120); chunks of
# ~700KB are pushed in separate commits and loaded before the module script.
assets = []
def repl(match):
    assets.append(match.group(1))
    return f'window.__A[{len(assets)-1}]'
js = re.sub(r'"(data:image/webp;base64,[A-Za-z0-9+/=]+)"', repl, js)
print('extracted webp assets', len(assets))

deploy = pathlib.Path('../deploy')
for old in deploy.glob('assets-*.js'):
    old.unlink()
chunks = []
cur, cur_size = [], 0
for i, uri in enumerate(assets):
    entry = f'window.__A[{i}]="{uri}";\n'
    if cur and cur_size + len(entry) > 700_000:
        chunks.append(cur); cur, cur_size = [], 0
    cur.append(entry); cur_size += len(entry)
if cur:
    chunks.append(cur)
tags = []
for n, entries in enumerate(chunks, 1):
    name = f'assets-{n}.js'
    (deploy / name).write_text('window.__A=window.__A||[];\n' + ''.join(entries), encoding='utf-8')
    tags.append(f'<script src="./{name}"></script>')
    print(name, (deploy / name).stat().st_size)
html = html[:m.start()] + '\n'.join(tags) + '\n<script type="module">\n' + js + '\n</script>' + html[m.end():]
out = deploy / 'index.html'
out.write_text(html, encoding='utf-8')
print('deploy bytes', out.stat().st_size)
# PWA sidecar files (text only, pushable via connector)
for name in ('manifest.webmanifest', 'sw.js', 'icon.svg'):
    src = dist / name
    assert src.exists(), f'missing {name} in dist'
    shutil.copyfile(src, deploy / name)
    print(name, src.stat().st_size)
