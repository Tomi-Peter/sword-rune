#!/usr/bin/env python3
"""터치 영역 결함 수정 측정: 분류 드롭다운+정렬 버튼, 조작 버튼 44x44 이상.
Design Freeze 독립 검증기는 보안 차단으로 NOT_TESTED (이 스크립트는 대체 아님)."""
import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
OUT=BASE/'bag-stable-prototype'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/bag-stable-prototype/index.html'
VIEWPORTS=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
MEASURE="""()=>{
 const r=e=>{const b=e.getBoundingClientRect();return{top:b.top,left:b.left,width:b.width,height:b.height,bottom:b.bottom,right:b.right}};
 const hit=e=>{const b=r(e),h=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
  return !!h&&(h===e||e.contains(h))};
 const ops={};
 const named={filterBtn:'#filterBtn',sortBtn:'#sortBtn',closeBtn:'#closeBtn'};
 for(const a of ['auto','bulk','setToggle','enhance','equip','decompose'])named[a]=`[data-act="${a}"]`;
 named.detailClose='[data-act="closeDetail"]';
 for(const [k,sel] of Object.entries(named)){const e=document.querySelector(sel);
  ops[k]=e?{exists:true,...r(e),hit:hit(e),
   inViewport:r(e).top>=0&&r(e).bottom<=innerHeight&&r(e).left>=0&&r(e).right<=innerWidth}:{exists:false};}
 const chips=[...document.querySelectorAll('#chips > .chip')];
 const detail=document.getElementById('detail'),gw=document.getElementById('gridwrap');
 const slots=[...document.querySelectorAll('.slot')].map(r);
 const cells=[...document.querySelectorAll('.cell')].slice(0,5).map(r);
 return {chipTops:[...new Set(chips.map(c=>Math.round(r(c).top)))],chipCount:chips.length,
  ops,slotMin:Math.min(...slots.flatMap(b=>[b.width,b.height])),
  cellMin:Math.min(...cells.flatMap(b=>[b.width,b.height])),
  detail:{...r(detail),scrollHeight:detail.scrollHeight,clientHeight:detail.clientHeight},
  gridScrollable:gw.scrollHeight>gw.clientHeight,
  overflowX:document.documentElement.scrollWidth-innerWidth,
  cnt:document.getElementById('cnt').textContent,
  navSelected:document.querySelector('.nav .on .nav-label').textContent,
  brokenImages:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length};
}"""
results={'candidate':'bag touch-fix (local, uncommitted at measure time)',
 'designFreezeVerifier':'NOT_TESTED - security block, not executed',
 'viewports':{},'errors':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in VIEWPORTS:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<h,device_scale_factor=2)
  pg=ctx.new_page();errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(1400)
  m=pg.evaluate(MEASURE);m['errors']=errs
  # 드롭다운 실제 조작: 열기 -> 옵션 8종 측정 -> 물약 선택 -> 상세 갱신 확인
  pg.click('#filterBtn');pg.wait_for_timeout(350)
  m['menu']=pg.evaluate("""()=>{const opts=[...document.querySelectorAll('#filterMenu [data-f]')];
   return {count:opts.length,labels:opts.map(o=>o.textContent.trim()),
    minW:Math.min(...opts.map(o=>o.getBoundingClientRect().width)),
    minH:Math.min(...opts.map(o=>o.getBoundingClientRect().height)),
    icons:opts.filter(o=>o.querySelector('img')).length}}""")
  if (w,h)==(390,844):pg.screenshot(path=str(OUT/'bag-touch-dropdown-390x844.png'))
  before=pg.evaluate("()=>document.querySelector('.dname').textContent")
  pg.click('[data-f="potion"]');pg.wait_for_timeout(400)
  m['filterTransition']={'detailBefore':before,
   'detailAfter':pg.evaluate("()=>document.querySelector('.dname').textContent"),
   'cells':pg.evaluate("()=>document.querySelectorAll('.cell').length"),
   'btnLabel':pg.evaluate("()=>document.getElementById('filterBtn').textContent.trim()"),
   'menuClosed':pg.evaluate("()=>document.getElementById('filterMenu').hidden")}
  pg.click('#filterBtn');pg.wait_for_timeout(250);pg.click('[data-f="all"]');pg.wait_for_timeout(400)
  results['viewports'][f'{w}x{h}']=m
  if (w,h) in [(390,844),(320,568),(844,390)]:
   pg.screenshot(path=str(OUT/f'bag-touch-after-{w}x{h}.png'))
  ctx.close()
 # 상태 전이 회귀 (?qa=1 fixture, 8종 분류 전환 포함)
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL+'?qa=1');pg.wait_for_timeout(1600)
 results['stateTransitions']=json.loads(pg.evaluate("()=>document.getElementById('qa-result').textContent"))
 results['stateErrors']=errs;ctx.close()
 # 조작 영상 390x844
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();verrs=[];pg.on('pageerror',lambda e:verrs.append(str(e)))
 pg.goto(URL);pg.wait_for_timeout(1400)
 pg.mouse.move(195,470)
 for _ in range(4):
  pg.mouse.wheel(0,220);pg.wait_for_timeout(240)
 pg.click('#filterBtn');pg.wait_for_timeout(900)
 pg.click('[data-f="potion"]');pg.wait_for_timeout(800)
 pg.click('[data-act="use"]');pg.wait_for_timeout(800)
 pg.click('#sortBtn');pg.wait_for_timeout(700)
 pg.click('#filterBtn');pg.wait_for_timeout(600);pg.click('[data-f="all"]');pg.wait_for_timeout(700)
 pg.evaluate("()=>{const c=document.querySelector('[data-uid=\"1\"]');c.scrollIntoView({block:'center'});c.click()}")
 pg.wait_for_timeout(700);pg.click('[data-act="enhance"]');pg.wait_for_timeout(800)
 pg.click('[data-act="equip"]');pg.wait_for_timeout(800)
 pg.click('[data-act="auto"]');pg.wait_for_timeout(900);pg.click('#cfNo');pg.wait_for_timeout(600)
 pg.click('#closeBtn');pg.wait_for_timeout(600);pg.click('#reopen');pg.wait_for_timeout(800)
 results['videoErrors']=verrs;video=pg.video;ctx.close();b.close()
 if video:
  src=pathlib.Path(video.path());dst=OUT/'bag-touch-prototype-390x844.webm'
  src.replace(dst);results['video']=dst.name;results['videoBytes']=dst.stat().st_size
def verdict(m):
 return {'filterOneLine':len(m['chipTops'])==1 and m['chipCount']==2,
  'menu8WithIcons':m['menu']['count']==8 and m['menu']['icons']==8 and m['menu']['minW']>=44 and m['menu']['minH']>=44,
  'ops44x44':all(v.get('exists') and v['width']>=44 and v['height']>=44 and v['hit'] and v['inViewport'] for v in m['ops'].values()),
  'bulkWidth':round(m['ops']['bulk']['width'],1),
  'filterTransition':m['filterTransition']['detailAfter'].startswith('체력 물약') and m['filterTransition']['cells']==4 and m['filterTransition']['menuClosed'],
  'detailNoDoubleScroll':m['detail']['scrollHeight']<=m['detail']['clientHeight']+1,
  'gridScrollable':m['gridScrollable'],'overflowX0':m['overflowX']==0,
  'broken0':m['brokenImages']==0,'errors0':not m['errors']}
results['checks']={k:verdict(v) for k,v in results['viewports'].items()}
st=results['stateTransitions']
results['stateCheck']={'cnt':st['cntText'],
 'allFilters8':len(st['allFilters'])==8 and all(f['detailMatches'] for f in st['allFilters']),
 'filterNoStale':not st['filterAfter']['staleDetail'],
 'sortCycle':[x['sort'] for x in st['sortCycle']]==['power','plus','grade'],
 'potionUse':st['potionUse']['count']==st['potionUse']['expected'],
 'enhance':st['enhance']['plus']==st['enhance']['expected'] and st['enhance']['goldSpent']==st['enhance']['expectedGold'],
 'equip':st['equip']['equippedUid']==st['equip']['expected'],
 'decompose':st['decompose']['removed'],'autoCancel':st['autoCancelNoChange'],'autoApplied':st['autoApplied'],
 'minTouch':round(st['minTouch'],1)}
ok=all(all(v for k2,v in c.items() if k2!='bulkWidth') and c['bulkWidth']>=44 for c in results['checks'].values())
results['localMeasure']='PASS' if ok and all(v for k2,v in results['stateCheck'].items() if k2 not in('cnt','minTouch')) and results['stateCheck']['minTouch']>=44 else 'FAIL'
(OUT/'touch-fix-qa-result.json').write_text(json.dumps(results,ensure_ascii=False,indent=1))
for k,c in results['checks'].items():print(k,c)
print('state',results['stateCheck'],'video',results.get('videoBytes'))
print(results['localMeasure'],'verifier NOT_TESTED')
