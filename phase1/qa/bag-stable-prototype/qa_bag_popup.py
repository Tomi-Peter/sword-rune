#!/usr/bin/env python3
"""팝업 모달형 상세 QA: 실제 터치, 상태 전후 수치, 해상도 7종.
Design Freeze 독립 검증기는 보안 차단으로 NOT_TESTED (대체 아님)."""
import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1/qa';OUT=BASE/'bag-stable-prototype'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/bag-stable-prototype/index.html'
VP=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
BEFORE={'320x568':3,'360x740':4,'390x720':4,'390x844':5,'412x915':5,'430x932':5,'844x390':1}
MEASURE="""()=>{const g=document.querySelector('.gridwrap').getBoundingClientRect();const rows={};
[...document.querySelectorAll('.cell')].forEach(c=>{const r=c.getBoundingClientRect();rows[Math.round(r.top)]=r});
const full=Object.values(rows).filter(r=>r.top>=g.top-1&&r.bottom<=g.bottom+1);
const ops={};for(const [k,sel] of Object.entries({filterBtn:'#filterBtn',sortBtn:'#sortBtn',auto:'[data-act="auto"]',bulk:'[data-act="bulk"]',setToggle:'[data-act="setToggle"]'})){
 const e=document.querySelector(sel);const b=e.getBoundingClientRect();
 const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
 ops[k]={width:b.width,height:b.height,hit:!!hit&&(hit===e||e.contains(hit)),inViewport:b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth};}
return{gridH:g.height,fullRows:full.length,fullCells:full.length*5,detailH:document.getElementById('detail').getBoundingClientRect().height,
 footerBtns:document.querySelectorAll('#detail .autoRow button').length,
 bottomDetailBox:!!document.querySelector('#detail .dtop,#detail .dbtns,#detail .compare'),
 popupHidden:document.getElementById('popdim').hidden,ops,
 overflowX:document.documentElement.scrollWidth-innerWidth,
 broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
 cnt:document.getElementById('cnt').textContent,
 nav:[...document.querySelectorAll('.nav .nav-label')].map(e=>e.textContent)}}"""
POP="""()=>{const d=document.getElementById('popdim'),c=document.getElementById('popcard');
const r=c.getBoundingClientRect();
const btns=[...c.querySelectorAll('button')].map(e=>{const b=e.getBoundingClientRect();
 const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
 return{act:e.dataset.act,text:e.textContent.trim(),width:b.width,height:b.height,
  hit:!!hit&&(hit===e||e.contains(hit)),disabled:e.disabled}});
return{open:!d.hidden,card:{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,
  inViewport:r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1,
  scrollable:c.scrollHeight>c.clientHeight+1,scrollH:c.scrollHeight,clientH:c.clientHeight},
 pname:c.querySelector('.pname')?.textContent||null,badge:c.querySelector('.pbadge')?.textContent||null,
 labs:[...c.querySelectorAll('.pstats .lab')].map(e=>e.textContent),
 note:c.querySelector('.pnote')?.innerText||null,btns,
 closeBtns:c.querySelectorAll('[data-act="closeDetail"]').length,
 dimBg:getComputedStyle(d).backgroundColor,
 gridScrollTop:document.querySelector('.gridwrap').scrollTop,
 overflowX:document.documentElement.scrollWidth-innerWidth}}"""
res={};checks={}
with sync_playwright() as p:
 b=p.chromium.launch()
 for w,h in VP:
  key=f'{w}x{h}'
  pg=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,
    user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
  errs=[];pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(900)
  base=pg.evaluate(MEASURE)
  if (w,h) in [(390,844),(320,568),(844,390)]:pg.screenshot(path=str(OUT/f'bag-popup-list-{w}x{h}.png'))
  # 스크롤 후 셀 탭 -> 팝업, 닫기 3종 스크롤 유지
  aligned=pg.evaluate("""()=>{const gw=document.querySelector('.gridwrap');const c=document.querySelectorAll('.cell')[20];
   gw.scrollTop=c.offsetTop-gw.offsetTop-1;return{uid:+c.dataset.uid,scrollTop:gw.scrollTop}}""")
  pg.wait_for_timeout(250);scroll0=aligned['scrollTop'];uid=aligned['uid']
  pg.tap(f'[data-uid="{uid}"]');pg.wait_for_timeout(350)
  pop=pg.evaluate(POP)
  if (w,h) in [(390,844),(320,568),(844,390)]:pg.screenshot(path=str(OUT/f'bag-popup-after-{w}x{h}.png'))
  pg.tap('[data-act="closeDetail"]');pg.wait_for_timeout(250)
  closeX=pg.evaluate("()=>({hidden:document.getElementById('popdim').hidden,scrollTop:document.querySelector('.gridwrap').scrollTop,selected:S.selected})")
  pg.tap(f'[data-uid="{uid}"]');pg.wait_for_timeout(300)
  pg.touchscreen.tap(8,8);pg.wait_for_timeout(300)
  closeDim=pg.evaluate("()=>({hidden:document.getElementById('popdim').hidden,scrollTop:document.querySelector('.gridwrap').scrollTop,selected:S.selected})")
  pg.tap(f'[data-uid="{uid}"]');pg.wait_for_timeout(300)
  pg.keyboard.press('Escape');pg.wait_for_timeout(250)
  closeEsc=pg.evaluate("()=>({hidden:document.getElementById('popdim').hidden,scrollTop:document.querySelector('.gridwrap').scrollTop,selected:S.selected})")
  # 장착품 팝업 + 물약 팝업
  pg.evaluate("()=>{document.querySelector('.gridwrap').scrollTop=0}");pg.wait_for_timeout(200)
  pg.tap('[data-uid="0"]');pg.wait_for_timeout(300);eqpop=pg.evaluate(POP)
  pg.keyboard.press('Escape');pg.wait_for_timeout(200)
  pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="potion"]');pg.wait_for_timeout(300)
  pg.tap('[data-uid="103"]');pg.wait_for_timeout(300);potpop=pg.evaluate(POP)
  if (w,h)==(390,844):pg.screenshot(path=str(OUT/'bag-popup-potion-390x844.png'))
  pg.keyboard.press('Escape');pg.wait_for_timeout(200)
  res[key]={'base':base,'scroll0':scroll0,'tappedUid':uid,'popup':pop,'closeX':closeX,'closeDim':closeDim,
            'closeEsc':closeEsc,'equippedPopup':eqpop,'potionPopup':potpop,'consoleErrors':errs}
  checks[key]={
   'footerOnly':base['footerBtns']==3 and not base['bottomDetailBox'] and base['popupHidden'],
   'rows390ge5':base['fullRows']>=5 if key=='390x844' else True,
   'popupOpen':pop['open'] and pop['card']['inViewport'],
   'popupStats6':pop['labs']==['공격력','방어력','HP','전투력','잠재(강화 제외)','강화 비용'],
   'popupBtns44Hit':all(x['width']>=44 and x['height']>=44 and (x['hit'] or x['disabled']) for x in pop['btns']),
   'closeXScrollKeep':closeX['hidden'] and closeX['selected'] is None and abs(closeX['scrollTop']-scroll0)<=1,
   'closeDimScrollKeep':closeDim['hidden'] and abs(closeDim['scrollTop']-scroll0)<=1,
   'closeEscScrollKeep':closeEsc['hidden'] and abs(closeEsc['scrollTop']-scroll0)<=1,
   'equippedBadge':bool(eqpop['badge']) and '장착' in eqpop['badge'],
   'potionBtns2NoDupClose':potpop['closeBtns']==1 and [x['act'] for x in potpop['btns'] if x['act'] in('buy','use')]==['buy','use'],
   'ops44Hit':all(v['width']>=44 and v['height']>=44 and v['hit'] and v['inViewport'] for v in base['ops'].values()),
   'overflow0':base['overflowX']==0 and pop['overflowX']==0,
   'broken0':base['broken']==0,'console0':not errs,
   'cntLabel':base['cnt'].startswith('장비 64 · 물약 '),
   'nav6':base['nav']==['모험','캐릭터','가방','동료','퀘스트','설정']}
  pg.close()
 # 상태 전이 390 (팝업 내)
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
   user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL);pg.wait_for_timeout(900);fn={}
 pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="potion"]');pg.wait_for_timeout(250)
 pg.tap('[data-uid="100"]');pg.wait_for_timeout(250)
 fn['potionBefore']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold,popup:!document.getElementById('popdim').hidden})")
 pg.tap('[data-act="use"]');pg.wait_for_timeout(250)
 fn['potionUse']=pg.evaluate("()=>({count:S.potions[0].count,popup:!document.getElementById('popdim').hidden})")
 pg.tap('[data-act="buy"]');pg.wait_for_timeout(250)
 fn['potionBuy']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold})")
 pg.keyboard.press('Escape');pg.wait_for_timeout(200)
 pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="weapon"]');pg.wait_for_timeout(250)
 tgt=pg.evaluate("()=>{const t=S.items.find(i=>i.cat==='weapon'&&!isEquipped(i)&&i.plus<10);return{uid:t.uid,plus:t.plus,gold:S.gold,ess:S.essence,cost:enhanceCost(t.plus)}}")
 pg.tap(f'[data-uid="{tgt["uid"]}"]');pg.wait_for_timeout(250)
 pg.tap('[data-act="enhance"]');pg.wait_for_timeout(250)
 fn['enhance']=pg.evaluate(f"()=>({{plus:byUid({tgt['uid']}).plus,gold:S.gold,ess:S.essence,popup:!document.getElementById('popdim').hidden}})")
 fn['enhanceTarget']=tgt
 pg.tap('[data-act="equip"]');pg.wait_for_timeout(250)
 fn['equip']=pg.evaluate(f"()=>({{equipped:S.equipped.weapon,checks:document.querySelectorAll('.eqcheck').length,badge:document.querySelector('.pbadge')?.textContent}})")
 pg.keyboard.press('Escape');pg.wait_for_timeout(200)
 # 분해 확인 z-index: 팝업 위 확인 모달
 pg.tap('#filterBtn');pg.wait_for_timeout(200);pg.tap('[data-f="all"]');pg.wait_for_timeout(250)
 dec=pg.evaluate("()=>{const d=S.items.find(i=>!isEquipped(i));return{uid:d.uid,n:S.items.length,ess:S.essence,y:decomposeYield(d)}}")
 pg.evaluate(f"()=>document.querySelector('[data-uid=\"{dec['uid']}\"]').scrollIntoView({{block:'center'}})");pg.wait_for_timeout(250)
 pg.tap(f'[data-uid="{dec["uid"]}"]');pg.wait_for_timeout(250)
 pg.tap('[data-act="decompose"]');pg.wait_for_timeout(300)
 fn['decomposeConfirm']=pg.evaluate("""()=>{const c=document.getElementById('confirm'),y=document.getElementById('cfYes');
  const b=y.getBoundingClientRect();const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
  return{shown:!c.hidden,popupOpen:!document.getElementById('popdim').hidden,
   confirmZ:getComputedStyle(c).zIndex,popupZ:getComputedStyle(document.getElementById('popdim')).zIndex,
   yesHit:hit===y}}""")
 pg.tap('#cfNo');pg.wait_for_timeout(250)
 fn['decomposeCancel']=pg.evaluate("()=>({n:S.items.length,ess:S.essence,popup:!document.getElementById('popdim').hidden})")
 pg.tap('[data-act="decompose"]');pg.wait_for_timeout(250);pg.tap('#cfYes');pg.wait_for_timeout(300)
 fn['decompose']=pg.evaluate(f"()=>({{n:S.items.length,ess:S.essence,removed:!byUid({dec['uid']}),popupHidden:document.getElementById('popdim').hidden}})")
 fn['decomposeTarget']=dec
 # 자동 장착 / 일괄 분해 취소 무변경
 eq0=pg.evaluate("()=>JSON.stringify(S.equipped)")
 pg.tap('[data-act="auto"]');pg.wait_for_timeout(300)
 fn['autoPreview']=pg.evaluate("()=>!document.getElementById('confirm').hidden")
 if fn['autoPreview']:pg.tap('#cfNo');pg.wait_for_timeout(250)
 fn['autoCancelNoChange']=pg.evaluate("()=>JSON.stringify(S.equipped)")==eq0
 pg.tap('[data-act="auto"]');pg.wait_for_timeout(300)
 if pg.evaluate("()=>!document.getElementById('confirm').hidden"):pg.tap('#cfYes');pg.wait_for_timeout(300)
 fn['autoApplied']=pg.evaluate("()=>CATS.every(cat=>S.equipped[cat]===S.items.filter(i=>i.cat===cat).reduce((m,i)=>potential(i)>potential(m)?i:m).uid)")
 n1=pg.evaluate("()=>S.items.length")
 pg.tap('[data-act="bulk"]');pg.wait_for_timeout(300)
 fn['bulkPreview']=pg.evaluate("()=>!document.getElementById('confirm').hidden")
 if fn['bulkPreview']:pg.tap('#cfNo');pg.wait_for_timeout(250)
 fn['bulkCancelNoChange']=pg.evaluate("()=>S.items.length")==n1
 fn['consoleErrors']=errs
 res['functional390']=fn
 checks['functional390']={
  'potionUse':fn['potionUse']['count']==fn['potionBefore']['count']-1 and fn['potionUse']['popup'],
  'potionBuy':fn['potionBuy']['count']==fn['potionBefore']['count'] and fn['potionBefore']['gold']-fn['potionBuy']['gold']==60,
  'enhance':fn['enhance']['plus']==tgt['plus']+1 and tgt['gold']-fn['enhance']['gold']==tgt['cost']['gold'] and tgt['ess']-fn['enhance']['ess']==tgt['cost']['essence'],
  'equip':fn['equip']['equipped']==tgt['uid'],
  'decomposeConfirmAbovePopup':fn['decomposeConfirm']['shown'] and fn['decomposeConfirm']['popupOpen'] and fn['decomposeConfirm']['yesHit'] and int(fn['decomposeConfirm']['confirmZ'])>int(fn['decomposeConfirm']['popupZ']),
  'decomposeCancelNoChange':fn['decomposeCancel']['n']==dec['n'] and fn['decomposeCancel']['ess']==dec['ess'] and fn['decomposeCancel']['popup'],
  'decompose':fn['decompose']['n']==dec['n']-1 and fn['decompose']['ess']-dec['ess']==dec['y'] and fn['decompose']['removed'] and fn['decompose']['popupHidden'],
  'autoCancelNoChange':fn['autoCancelNoChange'],'autoApplied':fn['autoApplied'],
  'bulkCancelNoChange':fn['bulkCancelNoChange'],'console0':not errs}
 # 영상 390
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
   record_video_dir=str(OUT),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();pg.goto(URL);pg.wait_for_timeout(900)
 pg.evaluate("()=>{const gw=document.querySelector('.gridwrap');const c=document.querySelectorAll('.cell')[20];gw.scrollTop=c.offsetTop-gw.offsetTop-1}");pg.wait_for_timeout(400)
 uid=pg.evaluate("""()=>{const g=document.querySelector('.gridwrap').getBoundingClientRect();
  return +[...document.querySelectorAll('.cell')].find(c=>{const r=c.getBoundingClientRect();return r.top+r.height/2>=g.top&&r.top+r.height/2<=g.bottom}).dataset.uid}""")
 pg.tap(f'[data-uid="{uid}"]');pg.wait_for_timeout(900)
 pg.tap('[data-act="closeDetail"]');pg.wait_for_timeout(500)
 pg.tap('#filterBtn');pg.wait_for_timeout(300);pg.tap('[data-f="potion"]');pg.wait_for_timeout(400)
 pg.tap('[data-uid="100"]');pg.wait_for_timeout(700)
 pg.touchscreen.tap(8,8);pg.wait_for_timeout(600)
 vid=pg.video.path();ctx.close()
 import shutil;shutil.move(vid,str(OUT/'bag-popup-prototype-390x844.webm'))
 b.close()
rows={k:{'before':BEFORE[k],'after':res[k]['base']['fullRows']} for k in BEFORE}
allpass=all(all(v.values()) for v in checks.values())
out={'baseCandidate':'e76d45da7fb7f8e828ac3f01d6eb8c2403ddebb4','reference':'main 7169112 bag-popup-mockup-20261228',
 'fullRowsBeforeAfter':rows,'checks':checks,'allLocalPass':allpass,'results':res,
 'notTested':['Design Freeze 독립 검증기 (보안 차단)','실기기 Android Chrome 주소창/회전 재확인','실게임·세이브 연동','원본 에셋 해시 재확인']}
(OUT/'popup-qa-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print(json.dumps({'rows':rows,'allLocalPass':allpass,
 'failed':{k:[x for x,v in c.items() if not v] for k,c in checks.items() if not all(c.values())}},ensure_ascii=False))
