import pathlib, re, shutil
dist = pathlib.Path('dist')
html = (dist / 'index.html').read_text(encoding='utf-8')
m = re.search(r'<script type="module" crossorigin src="\./assets/([^"]+)"></script>', html)
assert m, 'script tag not found'
js = (dist / 'assets' / m.group(1)).read_text(encoding='utf-8')
js = js.replace('</script>', '<\\/script>')
html = html[:m.start()] + '<script type="module">\n' + js + '\n</script>' + html[m.end():]
out = pathlib.Path('../deploy/index.html')
out.write_text(html, encoding='utf-8')
print('deploy bytes', out.stat().st_size)
# PWA sidecar files (text only, pushable via connector)
for name in ('manifest.webmanifest', 'sw.js', 'icon.svg'):
    src = dist / name
    assert src.exists(), f'missing {name} in dist'
    shutil.copyfile(src, pathlib.Path('../deploy') / name)
    print(name, src.stat().st_size)
