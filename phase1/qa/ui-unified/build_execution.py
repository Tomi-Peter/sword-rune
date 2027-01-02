import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = pathlib.Path(__file__).parent
sha = sys.argv[1]  # commit containing parts/
js = next((ROOT/'dist/assets').glob('index-*.js')).read_text()
css = next((ROOT/'dist/assets').glob('index-*.css')).read_text()
# split JS into 8 parts (base64-safe plain text chunks)
n = 16; size = (len(js)+n-1)//n
(QA/'parts').mkdir(exist_ok=True)
for i in range(n):
    (QA/'parts'/f'part{i+1}.txt').write_text(js[i*size:(i+1)*size])
html = (ROOT/'dist/index.html').read_text()
html = re.sub(r'<link rel="stylesheet"[^>]*>', '<style>'+css+'</style>', html)
loader = """<script>
(async()=>{const PROD='https://tomi-peter.github.io/sword-rune/';
const apply=()=>{const reg=window.__SR_B_ASSETS__||{};
 document.querySelectorAll('[data-b-asset]').forEach(img=>{const d=reg[img.dataset.bAsset];if(d&&img.src!==d)img.src=d;});
 const vars={'--b-button-cream':'hud-component:button_cream','--b-button-gold':'hud-component:button_gold','--b-panel-cream':'hud-component:panel_cream','--b-nav-bar':'hud-component:nav_bar','--b-currency':'hud-component:currency_capsule','--b-level-badge':'hud-component:level_badge'};
 for(const[k,v]of Object.entries(vars)){if(reg[v])document.documentElement.style.setProperty(k,'url("'+reg[v]+'")');}};
await Promise.all([1,2,3,4,5,6,7,8,9,10].map(i=>new Promise(r=>{const s=document.createElement('script');s.src=PROD+'assets-b/core-'+i+'.js?v=130';s.onload=r;s.onerror=r;document.head.appendChild(s);})));
apply();setInterval(apply,1000);
const base='https://raw.githubusercontent.com/Tomi-Peter/sword-rune/PARTSSHA/phase1/qa/ui-unified/parts/';
let code='';for(let i=1;i<=16;i++){code+=await(await fetch(base+'part'+i+'.txt')).text();}
const s=document.createElement('script');s.type='module';s.textContent=code;document.body.appendChild(s);apply();})();
</script>""".replace('PARTSSHA', sha)
html = re.sub(r'<script type="module"[^>]*></script>', loader, html)
html = html.replace('<head>', '<head>\n<base href="https://tomi-peter.github.io/sword-rune/">\n<!-- UI unified candidate execution loader: core B-asset packs preloaded from production absolute path (white-box fix), candidate JS parts at '+sha+'. Not merged, not deployed. -->', 1)
(QA/'execution.html').write_text(html)
print('execution', len(html), 'js', len(js), 'parts sha', sha)
