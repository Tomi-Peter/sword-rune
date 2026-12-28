#!/usr/bin/env python3
"""index.html + 등록 B안 원본 에셋을 data URI로 인라인한 standalone.html 생성 (원본 바이트 무변경)."""
import base64,json,pathlib,re
HERE=pathlib.Path(__file__).resolve().parent
QA=HERE.parent
assets={}
def add(rel):
    f=QA/rel
    mime='image/webp' if rel.endswith('.webp') else 'image/png'
    assets['../'+rel]=f'data:{mime};base64,'+base64.b64encode(f.read_bytes()).decode()
for root in ['bag-prototype-b-v1','potions-b-v1']:
    for f in sorted((QA/root).rglob('*.png')):
        add(str(f.relative_to(QA)))
add('character-prototype-g3/sprites/hero-knight-f.webp')
add('world-b-v1-prototype/assets/backgrounds/meadow.webp')
s=(HERE/'index.html').read_text()
s=re.sub(r'src="(\.\./[^"]+\.(?:png|webp))"',lambda m:f'src="{assets[m.group(1)]}"',s)
s=re.sub(r'url\((\.\./[^)]+\.(?:png|webp))\)',lambda m:f'url({assets[m.group(1)]})',s)
s=s.replace('src="${A}frames/${frame||x.frame}.png"','src="${asset(A+\'frames/\'+(frame||x.frame)+\'.png\')}"')
s=s.replace('src="${src}"','src="${asset(src)}"')
s=s.replace('src="${f===\'potion\'?P+\'icons/hpPotion.png\':H+\'icons/\'+FICON[f]+\'.png\'}"',
            'src="${asset(f===\'potion\'?P+\'icons/hpPotion.png\':H+\'icons/\'+FICON[f]+\'.png\')}"')
inject='<script>const ASSETS='+json.dumps(assets)+';const asset=p=>ASSETS[p]||p;</script>\n<script>'
s=s.replace('<script>\n// 가방 안정화',inject+'\n// 가방 안정화 (standalone: 원본 에셋 인라인)',1)
assert 'const ASSETS=' in s and '${A}frames' not in s
out=HERE/'standalone.html';out.write_text(s)
print(out,out.stat().st_size,'assets',len(assets))
