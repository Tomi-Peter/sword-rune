#!/usr/bin/env python3
"""index.html + 등록 B안 원본 PNG를 data URI로 인라인한 standalone.html 생성 (원본 바이트 무변경)."""
import base64,json,pathlib,re
HERE=pathlib.Path(__file__).resolve().parent
QA=HERE.parent
assets={}
USED_DIRS=['bag-prototype-b-v1/icons','bag-prototype-b-v1/frames','potions-b-v1/icons']
USED_FILES={'bag-prototype-b-v1/hud/components/nav_bar.png','bag-prototype-b-v1/hud/components/nav_selected.png'}
for root in ['bag-prototype-b-v1','potions-b-v1']:
 for f in sorted((QA/root).rglob('*.png')):
  rel=str(f.relative_to(QA))
  if not (any(rel.startswith(d+'/') for d in USED_DIRS) or rel in USED_FILES or '/hud/icons/' in rel): continue
  key='../'+str(f.relative_to(QA))
  assets[key]='data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()
s=(HERE/'index.html').read_text()
# static src / css url
s=re.sub(r'src="(\.\./[^"]+\.png)"',lambda m:f'src="{assets[m.group(1)]}"',s)
s=re.sub(r'url\((\.\./[^)]+\.png)\)',lambda m:f'url({assets[m.group(1)]})',s)
# dynamic JS paths -> asset()
s=s.replace('src="${A}frames/${frame}.png"','src="${asset(A+\'frames/\'+frame+\'.png\')}"')
s=s.replace('src="${src}"','src="${asset(src)}"')
s=s.replace('src="${A}hud/icons/filter_all.png"','src="${asset(A+\'hud/icons/filter_all.png\')}"')
s=s.replace("src=\"${f==='potion'?'../potions-b-v1/icons/hpPotion.png':`${A}hud/icons/${FICON[f]}.png`}\"",
            "src=\"${asset(f==='potion'?'../potions-b-v1/icons/hpPotion.png':A+'hud/icons/'+FICON[f]+'.png')}\"")
inject='<script>const ASSETS='+json.dumps(assets)+';const asset=p=>ASSETS[p]||p;</script>\n<script>'
s=s.replace('<script>\n// 실제 HTML 프로토타입',inject+'\n// 실제 HTML 프로토타입 (standalone: 원본 에셋 인라인)',1)
assert 'const ASSETS=' in s and '${A}frames' not in s
out=HERE/'standalone.html';out.write_text(s)
print(out, out.stat().st_size, 'assets', len(assets))
