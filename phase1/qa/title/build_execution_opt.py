import glob, os, re, shutil
base_dir = os.path.dirname(os.path.abspath(__file__))
dist = os.path.join(base_dir, '..', '..', 'dist')
sha = '2e165f18e6b8558bdf18739c7d620af91bf4dbd8'
cdn = f'https://cdn.jsdelivr.net/gh/Tomi-Peter/sword-rune@{sha}/assets/'
src_assets = set(os.listdir(os.path.join(base_dir, '..', '..', '..', 'assets')))

def unhash(name):
    m = re.match(r'(.+)-[A-Za-z0-9_-]{8}\.webp$', name)
    return (m.group(1) + '.webp') if m else name

main_js = open(glob.glob(os.path.join(dist, 'assets', 'index-*.js'))[0]).read()
missing = []
def repl_url(m):
    orig = unhash(m.group(1))
    if orig not in src_assets:
        missing.append(orig)
    return f'"{cdn}{orig}"'
main_js2 = re.sub(r'new URL\("([^"]+\.webp)",import\.meta\.url\)\.href', repl_url, main_js)
main_js2 = main_js2.replace('import("./skill-icons-CdhZ08Vu.js")', 'import(window.__srSkillIcons)')
# any other hashed webp strings
for name in set(re.findall(r'[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.webp', main_js2)):
    orig = unhash(name)
    if orig in src_assets:
        main_js2 = main_js2.replace(name, cdn + orig)
print('missing assets:', missing)
print('remaining hashed webp:', len(set(re.findall(r'[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.webp', main_js2))))

skill_js = open(glob.glob(os.path.join(dist, 'assets', 'skill-icons-*.js'))[0]).read()
css = open(glob.glob(os.path.join(dist, 'assets', 'index-*.css'))[0]).read()
index = open(os.path.join(dist, 'index.html')).read()
# rewrite title preload webp in index
for name in set(re.findall(r'\./assets/([A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.webp)', index)):
    index = index.replace('./assets/' + name, cdn + unhash(name))
index = re.sub(r'<script type="module"[^>]*src="\./assets/index-[^"]+\.js"></script>', '', index)
index = re.sub(r'<link rel="stylesheet"[^>]*href="\./assets/index-[^"]+\.css">', '<style>' + css + '</style>', index)
index = index.replace('<head>', '<head>\n<base href="https://tomi-peter.github.io/sword-rune/">\n<!-- PR19 optimized execution loader. Not merged, not deployed. -->', 1)

out = os.path.join(base_dir, 'opt-parts')
shutil.rmtree(out, ignore_errors=True)
os.makedirs(out)
def split(name, text, size=800000):
    parts = [text[i:i+size] for i in range(0, len(text), size)]
    for i, p in enumerate(parts, 1):
        open(os.path.join(out, f'{name}{i}.txt'), 'w').write(p)
    return len(parts)
n_main = split('main', main_js2)
n_skill = split('skill', skill_js)
loader = f'''<script type="module">
const base='https://raw.githubusercontent.com/Tomi-Peter/sword-rune/__SHA__/phase1/qa/title/opt-parts/';
async function load(name,n){{let s='';for(let i=1;i<=n;i++)s+=await(await fetch(base+name+i+'.txt')).text();return s;}}
const skill=await load('skill',{n_skill});
window.__srSkillIcons=URL.createObjectURL(new Blob([skill],{{type:'text/javascript'}}));
const main=await load('main',{n_main});
await import(URL.createObjectURL(new Blob([main],{{type:'text/javascript'}})));
</script>
</body>'''
index = index.replace('</body>', loader)
open(os.path.join(base_dir, 'execution-opt.html'), 'w').write(index)
print('main parts', n_main, 'skill parts', n_skill, 'index bytes', len(index))
