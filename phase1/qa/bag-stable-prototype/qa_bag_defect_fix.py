#!/usr/bin/env python3
"""결함 수정 후보 측정: 필터 한 줄, 상세 이중 스크롤 없음, 버튼 hit-test.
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
 const chips=[...document.querySelectorAll('#chips .chip')];
 const detail=document.getElementById('detail'),gw=document.getElementById('gridwrap');
 const acts=['auto','bulk','setToggle','enhance','equip','decompose'];
 const buttons={};
 for(const a of acts){const e=document.querySelector(`[data-act="${a}"]`);
  if(!e){buttons[a]={exists:false};continue}
  const b=r(e),cx=b.left+b.width/2,cy=b.top+b.height/2;
  const hit=document.elementFromPoint(cx,cy);
  buttons[a]={exists:true,...b,hit:!!hit&&(hit===e||e.contains(hit)),
   inViewport:b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth};}
 return {chipTops:[...new Set(chips.map(c=>Math.round(r(c).top)))],
  chipCount:chips.length,chipMinHeight:Math.min(...chips.map(c=>r(c).height)),
  chipMinWidth:Math.min(...chips.map(c=>r(c).width)),
  detail:{...r(detail),scrollHeight:detail.scrollHeight,clientHeight:detail.clientHeight,
   overflowY:getComputedStyle(detail).overflowY},
  grid:{...r(gw),scrollHeight:gw.scrollHeight,clientHeight:gw.clientHeight,
   scrollable:gw.scrollHeight>gw.clientHeight},
  buttons,overflowX:document.documentElement.scrollWidth-innerWidth,
  cnt:document.getElementById('cnt').textContent,
  navSelected:document.querySelector('.nav .on .nav-label').textContent,
  brokenImages:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length};
}"""
results={'candidate':'bag defect-fix (local, uncommitted at measure time)',
 'designFreezeVerifier':'NOT_TESTED - security block, not executed',
 'viewports':{},'errors':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in VIEWPORTS:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<h,device_scale_factor=2)
  pg=ctx.new_page();errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(1500)
  m=pg.evaluate(MEASURE);m['errors']=errs
  results['viewports'][f'{w}x{h}']=m
  if (w,h) in [(390,844),(320,568),(844,390)]:
   pg.screenshot(path=str(OUT/f'bag-fix-after-{w}x{h}.png'))
  ctx.close()
 # 상태 전이 회귀 (?qa=1 fixture)
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
 pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL+'?qa=1');pg.wait_for_timeout(1600)
 results['stateTransitions']=json.loads(pg.evaluate("()=>document.getElementById('qa-result').textContent"))
 results['stateErrors']=errs;ctx.close()
 # 조작 영상 390x844
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();verrs=[];pg.on('pageerror',lambda e:verrs.append(str(e)))
 pg.goto(URL);pg.wait_for_timeout(1500)
 pg.mouse.move(195,470)
 for _ in range(5):
  pg.mouse.wheel(0,220);pg.wait_for_timeout(240)
 pg.wait_for_timeout(500)
 pg.click('[data-f="potion"]');pg.wait_for_timeout(900)
 pg.click('[data-act="use"]');pg.wait_for_timeout(900)
 pg.click('[data-f="all"]');pg.wait_for_timeout(700)
 pg.evaluate("()=>{const c=document.querySelector('[data-uid=\"1\"]');c.scrollIntoView({block:'center'});c.click()}")
 pg.wait_for_timeout(800);pg.click('[data-act="enhance"]');pg.wait_for_timeout(900)
 pg.click('[data-act="equip"]');pg.wait_for_timeout(900)
 pg.click('[data-act="auto"]');pg.wait_for_timeout(1000);pg.click('#cfNo');pg.wait_for_timeout(700)
 pg.click('#closeBtn');pg.wait_for_timeout(700);pg.click('#reopen');pg.wait_for_timeout(900)
 results['videoErrors']=verrs;video=pg.video;ctx.close();b.close()
 if video:
  src=pathlib.Path(video.path());dst=OUT/'bag-fix-prototype-390x844.webm'
  src.replace(dst);results['video']=dst.name;results['videoBytes']=dst.stat().st_size
def verdict(m):
 return {'filterOneLine':len(m['chipTops'])==1 and m['chipCount']==9,
  'detailNoDoubleScroll':m['detail']['scrollHeight']<=m['detail']['clientHeight']+1,
  'detailVisible':m['detail']['height']>=140,
  'buttonsHit':all(v.get('hit') and v.get('inViewport') and v.get('height',0)>=44 for v in m['buttons'].values()),
  'gridScrollable':m['grid']['scrollable'],'overflowX0':m['overflowX']==0,
  'broken0':m['brokenImages']==0,'errors0':not m['errors']}
results['checks']={k:verdict(v) for k,v in results['viewports'].items()}
st=results['stateTransitions']
results['stateCheck']={'cnt':st['cntText'],'potionUse':st['potionUse']['count']==st['potionUse']['expected'],
 'enhance':st['enhance']['plus']==st['enhance']['expected'] and st['enhance']['goldSpent']==st['enhance']['expectedGold'],
 'equip':st['equip']['equippedUid']==st['equip']['expected'],
 'decompose':st['decompose']['removed'],'autoCancel':st['autoCancelNoChange'],'autoApplied':st['autoApplied']}
results['localMeasure']='PASS' if all(all(c.values()) for c in results['checks'].values()) and all(results['stateCheck'].values()) else 'FAIL'
(OUT/'defect-fix-qa-result.json').write_text(json.dumps(results,ensure_ascii=False,indent=1))
for k,c in results['checks'].items():print(k,c)
print('state',results['stateCheck'],'video',results.get('videoBytes'))
print(results['localMeasure'],'verifier NOT_TESTED')
