#!/usr/bin/env python3
"""실기기 캡처 결함 수정 QA: compare 라벨 줄바꿈 0 + 잠재 표기. 실제 터치, 상태 전후 수치.
Design Freeze 독립 검증기는 보안 차단으로 NOT_TESTED (대체 아님)."""
import functools,http.server,json,pathlib,sys,threading,shutil
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1/qa';OUT=BASE/'bag-stable-prototype'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/bag-stable-prototype/index.html'
VP=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
MEASURE="""()=>{const labs=[...document.querySelectorAll('.compare .lab')].map(e=>{const b=e.getBoundingClientRect(),c=getComputedStyle(e);
 return{text:e.textContent,width:b.width,height:b.height,scrollW:e.scrollWidth,clientW:e.clientWidth,whiteSpace:c.whiteSpace,wordBreak:c.wordBreak,fontSize:parseFloat(c.fontSize)}});
 const spans=[...document.querySelectorAll('.compare>span')].map(e=>{const b=e.getBoundingClientRect();return{text:e.textContent,height:b.height,right:b.right}});
 const ops={};for(const [k,sel] of Object.entries({filterBtn:'#filterBtn',sortBtn:'#sortBtn',auto:'[data-act="auto"]',bulk:'[data-act="bulk"]',setToggle:'[data-act="setToggle"]',enhance:'[data-act="enhance"]',equip:'[data-act="equip"]',decompose:'[data-act="decompose"]'})){
  const e=document.querySelector(sel);if(!e){ops[k]={exists:false};continue}const b=e.getBoundingClientRect();
  const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
  ops[k]={exists:true,width:b.width,height:b.height,hit:!!hit&&(hit===e||e.contains(hit)),inViewport:b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth};}
 const d=document.getElementById('detail');
 return{labs,spans,compareText:document.querySelector('.compare')?.innerText||null,
  dname:document.querySelector('.dname')?.textContent||null,ops,
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  detailDoubleScroll:d.scrollHeight>d.clientHeight+1,
  compareRight:Math.max(...spans.map(s=>s.right)),viewportW:innerWidth,
  citems:[...document.querySelectorAll('.compare .citem')].map(e=>{const b=e.getBoundingClientRect();return{text:e.textContent,top:Math.round(b.top),left:Math.round(b.left),right:b.right,scrollW:e.scrollWidth,clientW:e.clientWidth,height:b.height}}),
  setline:(()=>{const e=document.querySelector('.setline');if(!e)return null;const b=e.getBoundingClientRect();return{text:e.textContent,height:b.height,scrollW:e.scrollWidth,clientW:e.clientWidth,right:b.right}})(),
  grid:(()=>{const g=document.querySelector('.gridwrap').getBoundingClientRect();const rows={};[...document.querySelectorAll('.cell')].forEach(c=>{const r=c.getBoundingClientRect();rows[Math.round(r.top)]=r});
   const cellH=document.querySelector('.cell')?.getBoundingClientRect().height||0;return{height:g.height,cellH,capacity:Math.floor((g.height+6)/(cellH+6)),fullRows:Object.values(rows).filter(r=>r.top>=g.top-1&&r.bottom<=g.bottom+1).length}})(),
  detailH:d.getBoundingClientRect().height}}"""
def swipe(pg,x,y1,y2):
 cdp=pg.context.new_cdp_session(pg)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y1,'id':1}]})
 for i in range(1,9):
  cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y1+(y2-y1)*i/8,'id':1}]});pg.wait_for_timeout(40)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(350)
res={}
with sync_playwright() as p:
 b=p.chromium.launch()
 for w,h in VP:
  pg=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,
    user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
  errs=[];pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(900)
  # 신발 필터 -> 황갈 장화(uid44) 실제 터치 선택 (캡처 재현 조건)
  pg.tap('#filterBtn');pg.wait_for_timeout(250);pg.tap('[data-f="boots"]');pg.wait_for_timeout(300)
  pg.evaluate("()=>document.querySelector('[data-uid=\"44\"]').scrollIntoView({block:'center'})");pg.wait_for_timeout(300)
  pg.tap('[data-uid="44"]');pg.wait_for_timeout(350)
  m=pg.evaluate(MEASURE)
  if (w,h) in [(390,844),(320,568),(844,390)]:pg.screenshot(path=str(OUT/f'bag-compact-after-{w}x{h}.png'))
  # 장착품(성휘의 검 uid0) 상세도 확인
  pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="weapon"]');pg.wait_for_timeout(300)
  pg.tap('[data-uid="0"]');pg.wait_for_timeout(300)
  m2=pg.evaluate(MEASURE)
  # 마지막 행 선택 가시성: 전체 목록 맨 아래 셀 + 물약 마지막 셀
  pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="all"]');pg.wait_for_timeout(300)
  pg.evaluate("()=>{const g=document.querySelector('.gridwrap');g.scrollTop=g.scrollHeight}");pg.wait_for_timeout(300)
  last=pg.evaluate("()=>{const cs=[...document.querySelectorAll('.cell')];return +cs[cs.length-1].dataset.uid}")
  pg.tap(f'[data-uid="{last}"]');pg.wait_for_timeout(400)
  vis=pg.evaluate("""()=>{const r=document.querySelector('.cell.sel').getBoundingClientRect(),g=document.querySelector('.gridwrap').getBoundingClientRect();
   return{selTop:r.top,selBottom:r.bottom,gTop:g.top,gBottom:g.bottom,visible:r.top>=g.top-1&&r.bottom<=g.bottom+1,scrollTop:document.querySelector('.gridwrap').scrollTop}}""")
  pg.tap('.dx');pg.wait_for_timeout(300)
  vis['afterCloseScrollTop']=pg.evaluate("()=>document.querySelector('.gridwrap').scrollTop")
  pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="potion"]');pg.wait_for_timeout(300)
  pg.tap('[data-uid="103"]');pg.wait_for_timeout(400)
  pvis=pg.evaluate("""()=>{const r=document.querySelector('.cell.sel').getBoundingClientRect(),g=document.querySelector('.gridwrap').getBoundingClientRect();
   return{visible:r.top>=g.top-1&&r.bottom<=g.bottom+1,selBottom:r.bottom,gBottom:g.bottom}}""")
  res[f'{w}x{h}']={'bootsDetail':m,'swordDetail':m2,'consoleErrors':errs,'lastRow':vis,'potionLast':pvis}
  pg.close()
 # 상태 전이 390
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 pg.goto(URL);pg.wait_for_timeout(900);fn={}
 pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="potion"]');pg.wait_for_timeout(250)
 pg.tap('[data-uid="100"]');pg.wait_for_timeout(250)
 fn['potionBefore']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold})")
 pg.tap('[data-act="use"]');pg.wait_for_timeout(250);fn['potionUse']=pg.evaluate("()=>({count:S.potions[0].count})")
 pg.tap('[data-act="buy"]');pg.wait_for_timeout(250);fn['potionBuy']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold})")
 pg.tap('.dx');pg.wait_for_timeout(200)
 pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="boots"]');pg.wait_for_timeout(250)
 pg.evaluate("()=>document.querySelector('[data-uid=\"44\"]').scrollIntoView({block:'center'})");pg.wait_for_timeout(250)
 pg.tap('[data-uid="44"]');pg.wait_for_timeout(250)
 fn['bootsBefore']=pg.evaluate("()=>({plus:byUid(44).plus,gold:S.gold,essence:S.essence,equipped:S.equipped.boots,cost:enhanceCost(byUid(44).plus)})")
 pg.tap('[data-act="enhance"]');pg.wait_for_timeout(250)
 fn['enhance']=pg.evaluate("()=>({plus:byUid(44).plus,gold:S.gold,essence:S.essence})")
 pg.tap('[data-act="equip"]');pg.wait_for_timeout(250)
 fn['equip']=pg.evaluate("()=>({equipped:S.equipped.boots,checks:document.querySelectorAll('.eqcheck').length})")
 res['functional390']=fn;pg.close()
 # 영상
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();pg.goto(URL);pg.wait_for_timeout(900)
 pg.tap('#filterBtn');pg.wait_for_timeout(400);pg.tap('[data-f="boots"]');pg.wait_for_timeout(500)
 pg.evaluate("()=>document.querySelector('[data-uid=\"44\"]').scrollIntoView({block:'center'})");pg.wait_for_timeout(400)
 pg.tap('[data-uid="44"]');pg.wait_for_timeout(900)
 pg.tap('.dx');pg.wait_for_timeout(500)
 vid=pg.video;pg.close();ctx.close()
 if vid:shutil.move(vid.path(),OUT/'bag-compact-prototype-390x844.webm')
 b.close()
def lab_ok(m):
 return len(m['labs'])==6 and all(l['whiteSpace']=='nowrap' and l['height']<=l['fontSize']*1.7 and l['scrollW']<=l['clientW']+1 for l in m['labs'])
def ops_ok(m):
 return all((not v['exists']) or (v['width']>=44 and v['height']>=44 and v['hit'] and v['inViewport']) for v in m['ops'].values())
checks={}
for k,v in res.items():
 if k=='functional390':continue
 m,m2=v['bootsDetail'],v['swordDetail']
 checks[k]={'labelsOneLineBoots':lab_ok(m),'labelsOneLineSword':lab_ok(m2),
  'potentialLabel':'잠재(강화 제외)' in (m['compareText'] or ''),'statsRows':all(k in (m['compareText'] or '') for k in ['공격력','방어력','HP']),
  'compareWithinViewport':m['compareRight']<=m['viewportW']+1 and m2['compareRight']<=m2['viewportW']+1,
  'ops44Hit':ops_ok(m),'overflowX0':m['overflowX']==0,'broken0':m['broken']==0,
  'noDetailDoubleScroll':not m['detailDoubleScroll'],'console0':len(v['consoleErrors'])==0,'lastRowVisible':v['lastRow']['visible'],'potionLastVisible':v['potionLast']['visible'],
  'compare2col3row':len(m['citems'])==6 and len(set(c['top'] for c in m['citems']))==3 and len(set(c['left'] for c in m['citems']))==2,
  'citemNoOverflow':all(c['scrollW']<=c['clientW']+1 and c['right']<=m['viewportW']+1 for c in m['citems']),
  'setlineOneLine':bool(m['setline']) and m['setline']['height']<=16 and m['setline']['scrollW']<=m['setline']['clientW']+1,
  'fullRows390ge3':(m['grid']['capacity']>=3 if k=='390x844' else True)}
f=res['functional390']
checks['functional390']={
 'potionUse':f['potionUse']['count']==f['potionBefore']['count']-1,
 'potionBuy':f['potionBuy']['count']==f['potionUse']['count']+1 and f['potionBuy']['gold']==f['potionBefore']['gold']-60,
 'enhance':f['enhance']['plus']==f['bootsBefore']['plus']+1 and f['enhance']['gold']==f['bootsBefore']['gold']-f['bootsBefore']['cost']['gold'] and f['enhance']['essence']==f['bootsBefore']['essence']-f['bootsBefore']['cost']['essence'],
 'equip':f['equip']['equipped']==44}
allpass=all(all(v.values()) for v in checks.values())
out={'baseCandidate':'874cc233b5f4ae7e9ad39ca40d3b3a605f7d9d80','checks':checks,'results':res,
 'potentialAudit':{'formula':'potential=round(power*2.2/(1+0.12*plus)), power=round(base*(1+0.12*plus)) => base*2.2 (강화 배율 상쇄)',
  'minus385':{'uid50':{'base':4500,'potential':9900},'uid25':{'base':4675,'potential':10285},'diff':-385,'verdict':'버그 아님, base 차이'},
  'swordUid0':{'base':3950,'plus':10,'power':8690,'potential':8690},
  'tanBootsUid44':{'base':1978,'plus':9,'power':4114,'potential':4352},
  'equippedBootsUid15':{'base':4205,'plus':8,'power':8242,'potential':9251},
  'calcChanged':False,'labelChanged':'잠재 점수 -> 잠재(강화 제외)'},
 'independentVerifier':'NOT_TESTED','allLocalPass':allpass}
(OUT/'compact-qa-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print(json.dumps(checks,ensure_ascii=False,indent=1));print('ALL_LOCAL_PASS',allpass)
for k,v in res.items():
 if k!='functional390':print(k,v['bootsDetail']['labs'],repr(v['bootsDetail']['compareText']))
