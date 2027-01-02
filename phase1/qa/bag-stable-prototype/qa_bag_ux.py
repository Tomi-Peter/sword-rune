#!/usr/bin/env python3
"""가방 G1-07/G1-07-A/G1-07-B QA (글자·고정 열·2열 메뉴): 실제 터치 입력, 상태 전후 수치 검증.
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
 for(const [k,sel] of Object.entries({filterBtn:'#filterBtn',sortBtn:'#sortBtn',closeBtn:'#closeBtn',
   auto:'[data-act="auto"]',bulk:'[data-act="bulk"]',setToggle:'[data-act="setToggle"]',
   enhance:'[data-act="enhance"]',equip:'[data-act="equip"]',decompose:'[data-act="decompose"]',
   use:'[data-act="use"]',buy:'[data-act="buy"]',detailClose:'.dx'})){
  const e=document.querySelector(sel);
  ops[k]=e?{exists:true,...r(e),hit:hit(e),label:e.textContent.trim(),
   inViewport:r(e).top>=0&&r(e).bottom<=innerHeight&&r(e).left>=0&&r(e).right<=innerWidth}:{exists:false};}
 const chips=[...document.querySelectorAll('#chips > .chip')];
 const detail=document.getElementById('detail'),gw=document.getElementById('gridwrap');
 const menu=document.getElementById('filterMenu');
 const cellH=document.querySelector('.cell')?.getBoundingClientRect().height||0;
 return {notice:!!document.querySelector('.notice'),noticeText:document.body.innerText.includes('자동사냥 중'),
  chipTops:[...new Set(chips.map(c=>Math.round(r(c).top)))],chipCount:chips.length,
  detail:r(detail),grid:r(gw),gridScrollH:gw.scrollHeight,gridClientH:gw.clientHeight,
  fullRows:cellH?Math.floor(gw.clientHeight/(cellH+6)):0,
  detailScroll:detail.scrollHeight>detail.clientHeight+1,
  dname:document.querySelector('.dname')?.textContent||null,
  menu:menu&&!menu.hidden?{...r(menu),scrollH:menu.scrollHeight,clientH:menu.clientHeight,
    modalBottom:r(document.getElementById('modal')).bottom,viewportH:innerHeight,
    clipped:r(menu).bottom>r(document.getElementById('modal')).bottom+1||r(menu).bottom>innerHeight+1||r(menu).top<0}:null,
  ops,overflowX:document.documentElement.scrollWidth-innerWidth,
  brokenImages:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  cnt:document.getElementById('cnt').textContent,
  equipSlots:document.querySelectorAll('[data-slot]').length+(document.getElementById('equip')?1:0),
  eqchecks:document.querySelectorAll('.eqcheck').length,
  checkedUids:[...document.querySelectorAll('.cell')].filter(c=>c.querySelector('.eqcheck')).map(c=>+c.dataset.uid).sort((a,b)=>a-b),
  equippedUids:Object.values(S.equipped).sort((a,b)=>a-b),
  fonts:Object.fromEntries(Object.entries({title:'.mhead h1',titleIcon:'.mhead h1 img',cnt:'.mhead .cnt',chip:'.chip',chipIcon:'.chip img',dname:'.dname',dsub:'.dsub',dstat:'.dstat',action:'.dbtns button,.autoRow button',menuOpt:'.fmenu button',menuIcon:'.fmenu button img'}).map(([k,sel])=>{const e=document.querySelector(sel);if(!e)return[k,null];const c=getComputedStyle(e),b=e.getBoundingClientRect();return[k,{fontSize:parseFloat(c.fontSize),fontWeight:c.fontWeight,width:b.width,height:b.height}]})),
  headerH:r(document.querySelector('.mhead')).height,chipsH:r(document.getElementById('chips')).height,
  filterRect:r(document.getElementById('filterBtn')),sortRect:r(document.getElementById('sortBtn')),
  menuOpts:menu&&!menu.hidden?[...menu.querySelectorAll('button')].map(b=>({f:b.dataset.f,...r(b),label:b.textContent.trim()})):[],
  navOn:document.querySelector('.nav .on .nav-label')?.textContent,
  nameClipped:[...document.querySelectorAll('.cell .nm')].filter(e=>e.scrollHeight>e.clientHeight+1).length,
  selOutline:(()=>{const e=document.querySelector('.cell.sel .thumb');return e?getComputedStyle(e).outlineWidth:null})(),
  gradeFrameKept:(()=>{const e=document.querySelector('.cell.sel .frame');return e?!e.src.includes('selected_gold'):null})(),
  compare:document.querySelector('.compare')?.innerText||null,
  dthumb:!!document.querySelector('.dthumb'),
  potionCloseButtons:document.querySelectorAll('[data-act="closeDetail"]').length,
  bottomGap:(()=>{const b=document.querySelector('.autoRow').getBoundingClientRect(),m=document.getElementById('modal').getBoundingClientRect();return Math.round(m.bottom-b.bottom)})(),
  xVisual:(()=>{const e=document.querySelector('.xbtn');return e?getComputedStyle(e,'::before').width:null})()};
}"""
def swipe(pg,x,y1,y2):
 cdp=pg.context.new_cdp_session(pg)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y1,'id':1}]})
 steps=8
 for i in range(1,steps+1):
  cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y1+(y2-y1)*i/steps,'id':1}]})
  pg.wait_for_timeout(40)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 pg.wait_for_timeout(350)
results={}
with sync_playwright() as p:
 b=p.chromium.launch()
 for w,h in VIEWPORTS:
  pg=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,
                user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
  errs=[];pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(900)
  init=pg.evaluate(MEASURE)
  pg.screenshot(path=str(OUT/f'bag-ux-after-{w}x{h}.png'))
  # 실제 터치로 아이템 선택 -> 상세 표시
  pg.tap('.cell >> nth=2');pg.wait_for_timeout(300)
  sel=pg.evaluate(MEASURE)
  if (w,h)==(390,844): pg.screenshot(path=str(OUT/'bag-ux-selected-390x844.png'))
  # 상세 닫기 -> 목록 복원
  pg.tap('.dx');pg.wait_for_timeout(300)
  closed=pg.evaluate(MEASURE)
  # 드롭다운 열기 -> 잘림 확인, 메뉴 스크롤 후 마지막 물약 실제 터치
  pg.tap('#filterBtn');pg.wait_for_timeout(300)
  menu=pg.evaluate(MEASURE)
  if (w,h)==(390,844): pg.screenshot(path=str(OUT/'bag-ux-dropdown-390x844.png'))
  mb=pg.evaluate("()=>{const b=document.getElementById('filterMenu').getBoundingClientRect();return{x:b.left+b.width/2,y1:b.bottom-30,y2:b.top+30}}")
  swipe(pg,mb['x'],mb['y1'],mb['y2'])
  menu_scroll=pg.evaluate("()=>document.getElementById('filterMenu').scrollTop")
  pg.tap('[data-f="potion"]');pg.wait_for_timeout(300)
  potion=pg.evaluate("""()=>({filterLabel:document.getElementById('filterBtn').textContent.trim(),
    cells:document.querySelectorAll('.cell').length,dname:document.querySelector('.dname')?.textContent||null})""")
  # G1-07-A/B: 분류 8종 x 정렬 3종 rect 불변 (실제 터치)
  combos=[]
  for f in ['all','weapon','helmet','armor','boots','ring','necklace','potion']:
   pg.tap('#filterBtn');pg.wait_for_timeout(150)
   if (w,h)==(390,844) and f=='all': pg.screenshot(path=str(OUT/'bag-ux-menu-390x844.png'))
   pg.tap(f'[data-f="{f}"]');pg.wait_for_timeout(150)
   for _ in range(3):
    combos.append(pg.evaluate("()=>{const r=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height}};return{filter:S.filter,sort:S.sort,filterRect:r(document.getElementById('filterBtn')),sortRect:r(document.getElementById('sortBtn')),gridTop:document.getElementById('gridwrap').getBoundingClientRect().top}}"))
    pg.tap('#sortBtn');pg.wait_for_timeout(120)
  # 바깥 터치 닫힘
  pg.tap('#filterBtn');pg.wait_for_timeout(200)
  ob=pg.evaluate("()=>{const b=document.querySelector('.mhead h1').getBoundingClientRect();return{x:b.left+4,y:b.top+b.height/2}}");pg.touchscreen.tap(ob['x'],ob['y']);pg.wait_for_timeout(250)
  outside_closed=pg.evaluate("()=>document.getElementById('filterMenu').hidden")
  # 전체 복귀
  pg.tap('#filterBtn');pg.wait_for_timeout(150);pg.tap('[data-f="all"]');pg.wait_for_timeout(200)
  # 전체로 복귀 후 목록 스크롤 상/중/하 (터치 스와이프)
  pg.tap('#filterBtn');pg.wait_for_timeout(250)
  pg.tap('[data-f="all"]');pg.wait_for_timeout(300)
  gb=pg.evaluate("()=>{const b=document.getElementById('gridwrap').getBoundingClientRect();return{x:b.left+b.width/2,y1:b.bottom-(innerWidth>innerHeight?40:12),y2:b.top+12}}")
  swipe(pg,gb['x'],gb['y1'],gb['y2']);swipe(pg,gb['x'],gb['y1'],gb['y2'])
  scroll_mid=pg.evaluate("()=>document.getElementById('gridwrap').scrollTop")
  for _ in range(24):
   swipe(pg,gb['x'],gb['y1'],gb['y2'])
   if pg.evaluate("()=>{const g=document.getElementById('gridwrap');return g.scrollTop>=g.scrollHeight-g.clientHeight-2}"):break
  scroll_end=pg.evaluate("()=>{const g=document.getElementById('gridwrap');return{top:g.scrollTop,max:g.scrollHeight-g.clientHeight}}")
  results[f'{w}x{h}']={'initial':init,'selected':sel,'closed':closed,'menuOpen':menu,
    'menuScrollTop':menu_scroll,'potionPick':potion,'combos':combos,'outsideClosed':outside_closed,'scrollMid':scroll_mid,'scrollEnd':scroll_end,
    'consoleErrors':errs}
  pg.close()
 # 기능 상태 전이 (390x844, 실제 터치)
 pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 pg.goto(URL);pg.wait_for_timeout(900)
 fn={}
 # 물약: 드롭다운 -> 물약 -> 셀 선택 -> 사용/구매
 pg.tap('#filterBtn');pg.wait_for_timeout(250);pg.tap('[data-f="potion"]');pg.wait_for_timeout(250)
 pg.tap('[data-uid="100"]');pg.wait_for_timeout(250)
 fn['potionBefore']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold,hp:S.hpPct})")
 pg.tap('[data-act="use"]');pg.wait_for_timeout(250)
 fn['potionUse']=pg.evaluate("()=>({count:S.potions[0].count,hp:S.hpPct})")
 pg.tap('[data-act="buy"]');pg.wait_for_timeout(250)
 fn['potionBuy']=pg.evaluate("()=>({count:S.potions[0].count,gold:S.gold})")
 pg.tap('.dx');pg.wait_for_timeout(200)
 # 무기 필터 -> 미장착 아이템 선택 -> 강화/장착
 pg.tap('#filterBtn');pg.wait_for_timeout(250);pg.tap('[data-f="weapon"]');pg.wait_for_timeout(250)
 tgt=pg.evaluate("()=>{const t=S.items.find(i=>i.cat==='weapon'&&!isEquipped(i)&&i.plus<10);return{uid:t.uid,plus:t.plus,gold:S.gold,essence:S.essence,cost:enhanceCost(t.plus)}}")
 pg.tap(f'[data-uid="{tgt["uid"]}"]');pg.wait_for_timeout(250)
 pg.tap('[data-act="enhance"]');pg.wait_for_timeout(250)
 fn['enhance']={'before':tgt,**pg.evaluate(f"()=>({{plus:byUid({tgt['uid']}).plus,gold:S.gold,essence:S.essence}})")}
 pg.tap('[data-act="equip"]');pg.wait_for_timeout(250)
 fn['equip']=pg.evaluate(f"()=>({{equippedUid:S.equipped.weapon,expected:{tgt['uid']},checksInWeaponFilter:document.querySelectorAll('.eqcheck').length,checkedInWeaponFilter:[...document.querySelectorAll('.cell')].filter(c=>c.querySelector('.eqcheck')).map(c=>+c.dataset.uid)}})")
 pg.tap('#filterBtn');pg.wait_for_timeout(250);pg.tap('[data-f="all"]');pg.wait_for_timeout(250)
 fn['equip'].update(pg.evaluate("()=>({checks:document.querySelectorAll('.eqcheck').length,checkedUids:[...document.querySelectorAll('.cell')].filter(c=>c.querySelector('.eqcheck')).map(c=>+c.dataset.uid).sort((a,b)=>a-b),equippedUids:Object.values(S.equipped).sort((a,b)=>a-b),equipSlots:document.querySelectorAll('[data-slot]').length+(document.getElementById('equip')?1:0)})"))
 pg.tap('#filterBtn');pg.wait_for_timeout(250);pg.tap('[data-f="weapon"]');pg.wait_for_timeout(250)
 # 분해
 dec=pg.evaluate("()=>{const d=S.items.find(i=>i.cat==='weapon'&&!isEquipped(i));return{uid:d.uid,yield:decomposeYield(d),items:S.items.length,essence:S.essence}}")
 pg.tap(f'[data-uid="{dec["uid"]}"]');pg.wait_for_timeout(250)
 pg.tap('[data-act="decompose"]');pg.wait_for_timeout(250)
 fn['decomposeConfirmShown']=pg.evaluate("()=>!document.getElementById('confirm').hidden")
 pg.tap('#cfNo');pg.wait_for_timeout(250)
 fn['decomposeCancelNoChange']=pg.evaluate(f"()=>S.items.length==={dec['items']}&&S.essence==={dec['essence']}")
 pg.tap('[data-act="decompose"]');pg.wait_for_timeout(250);pg.tap('#cfYes');pg.wait_for_timeout(250)
 fn['decompose']={'before':dec,**pg.evaluate(f"()=>({{items:S.items.length,essence:S.essence,removed:!byUid({dec['uid']}),selected:S.selected}})")}
 # 자동 장착 취소 무변경 -> 적용
 eq0=pg.evaluate("()=>JSON.stringify(S.equipped)")
 pg.tap('[data-act="auto"]');pg.wait_for_timeout(300)
 fn['autoPreview']=pg.evaluate("()=>!document.getElementById('confirm').hidden")
 if fn['autoPreview']:
  pg.tap('#cfNo');pg.wait_for_timeout(250)
  fn['autoCancelNoChange']=pg.evaluate("()=>JSON.stringify(S.equipped)")==eq0
  pg.tap('[data-act="auto"]');pg.wait_for_timeout(300);pg.tap('#cfYes');pg.wait_for_timeout(300)
 fn['autoApplied']=pg.evaluate("()=>CATS.every(c=>S.equipped[c]===S.items.filter(i=>i.cat===c).reduce((m,i)=>potential(i)>potential(m)?i:m).uid)")
 # 일괄 분해 취소 무변경
 n0=pg.evaluate("()=>S.items.length")
 pg.tap('[data-act="bulk"]');pg.wait_for_timeout(300)
 fn['bulkPreview']=pg.evaluate("()=>!document.getElementById('confirm').hidden")
 if fn['bulkPreview']:
  pg.tap('#cfNo');pg.wait_for_timeout(250)
 fn['bulkCancelNoChange']=pg.evaluate("()=>S.items.length")==n0
 # 정렬 순환
 fn['sortCycle']=[]
 for _ in range(3):
  pg.tap('#sortBtn');pg.wait_for_timeout(250)
  fn['sortCycle'].append(pg.evaluate("()=>({sort:S.sort,label:document.getElementById('sortBtn').textContent.trim()})"))
 results['functional390']=fn
 pg.close()
 # 조작 영상
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();pg.goto(URL);pg.wait_for_timeout(1000)
 gb=pg.evaluate("()=>{const b=document.getElementById('gridwrap').getBoundingClientRect();return{x:b.left+b.width/2,y1:b.bottom-12,y2:b.top+12}}")
 swipe(pg,gb['x'],gb['y1'],gb['y2']);pg.wait_for_timeout(400)
 pg.tap('.cell >> nth=1');pg.wait_for_timeout(700)
 pg.tap('.dx');pg.wait_for_timeout(500)
 pg.tap('#filterBtn');pg.wait_for_timeout(600)
 mb=pg.evaluate("()=>{const b=document.getElementById('filterMenu').getBoundingClientRect();return{x:b.left+b.width/2,y1:b.bottom-30,y2:b.top+30}}")
 swipe(pg,mb['x'],mb['y1'],mb['y2']);pg.wait_for_timeout(400)
 pg.tap('[data-f="potion"]');pg.wait_for_timeout(500)
 pg.tap('[data-uid="100"]');pg.wait_for_timeout(700)
 vid=pg.video;pg.close();ctx.close()
 if vid:
  import shutil;shutil.move(vid.path(),OUT/'bag-ux-prototype-390x844.webm')
 b.close()
# 판정
def ops_ok(m):
 return all((not v['exists']) or (v['width']>=44 and v['height']>=44 and v['hit'] and v['inViewport']) for v in m['ops'].values())
checks={}
for k,v in results.items():
 if k=='functional390':continue
 checks[k]={
  'noNotice':not v['initial']['notice'] and not v['initial']['noticeText'],
  'initialUnselected':v['initial']['dname'] is None,
  'filterOneLine':len(v['initial']['chipTops'])==1 and v['initial']['chipCount']==2,
  'gridRows>=2(portrait)':v['initial']['fullRows']>=2 if int(k.split('x')[0])<int(k.split('x')[1]) else True,
  'selectedShowsDetail':v['selected']['dname'] is not None,
  'closeRestoresGrid':abs(v['closed']['grid']['height']-v['initial']['grid']['height'])<2 and v['closed']['dname'] is None,
  'menuNotClipped':v['menuOpen']['menu'] is not None and not v['menuOpen']['menu']['clipped'],
  'potionPickByTouch':'물약' in v['potionPick']['filterLabel'] and v['potionPick']['cells']==4 and v['potionPick']['dname'] is None,
  'gridScrolls':v['scrollMid']>0 and v['scrollEnd']['top']>=v['scrollEnd']['max']-2,
  'ops44HitInitial':ops_ok(v['initial']),'ops44HitSelected':ops_ok(v['selected']),
  'noDetailDoubleScroll':not v['selected']['detailScroll'],
  'overflowX0':v['initial']['overflowX']==0,'broken0':v['initial']['brokenImages']==0,
  'console0':len(v['consoleErrors'])==0,'navBag':v['initial']['navOn']=='가방',
  'equipSlots0':v['initial']['equipSlots']==0,
  'eqcheck6MatchesEquippedUid':v['initial']['eqchecks']==6 and v['initial']['checkedUids']==v['initial']['equippedUids'],
  'typography':(v['initial']['fonts']['title']['fontSize']<=16 and v['initial']['fonts']['cnt']['fontSize']<=11.5 and v['initial']['fonts']['chip']['fontSize']==12 and v['selected']['fonts']['dname']['fontSize']<=14 and v['selected']['fonts']['action']['fontSize']<=13),
  'fixedColumns8x3':len(v['combos'])==24 and max(max(abs(c['filterRect'][k]-v['combos'][0]['filterRect'][k]),abs(c['sortRect'][k]-v['combos'][0]['sortRect'][k]),abs(c['gridTop']-v['combos'][0]['gridTop'])) for c in v['combos'] for k in ('x','y','width','height'))<=1,
  'menuGrid':len(v['menuOpen']['menuOpts'])==8 and len({round(o['left']) for o in v['menuOpen']['menuOpts']})==(4 if int(k.split('x')[0])>int(k.split('x')[1]) else 2) and len({round(o['top']) for o in v['menuOpen']['menuOpts']})==(2 if int(k.split('x')[0])>int(k.split('x')[1]) else 4) and all(o['width']>=44 and o['height']>=44 for o in v['menuOpen']['menuOpts']),
  'outsideTapCloses':v['outsideClosed'],
  'nameNotClipped':v['initial']['nameClipped']==0,
  'selectedOutlineGradeKept':v['selected']['selOutline']=='3px' and v['selected']['gradeFrameKept'],
  'detailThumbCompare':v['selected']['dthumb'] and '전투력' in (v['selected']['compare'] or '') and '잠재 점수' in (v['selected']['compare'] or ''),
  'bottomGap<=12':v['initial']['bottomGap']<=12 if int(k.split('x')[0])<int(k.split('x')[1]) else True,
  'xVisual30Hit44':v['initial']['xVisual']=='30px'}
fn=results['functional390']
checks['functional390']={
 'potionUse':fn['potionUse']['count']==fn['potionBefore']['count']-1,
 'potionBuy':fn['potionBuy']['count']==fn['potionUse']['count']+1 and fn['potionBefore']['gold']-fn['potionBuy']['gold']==60,
 'enhance':fn['enhance']['plus']==fn['enhance']['before']['plus']+1 and fn['enhance']['before']['gold']-fn['enhance']['gold']==fn['enhance']['before']['cost']['gold'],
 'equip':fn['equip']['equippedUid']==fn['equip']['expected'] and fn['equip']['checks']==6,
 'decomposeConfirm':fn.get('decomposeConfirmShown') and fn.get('decomposeCancelNoChange'),
 'decompose':fn['decompose']['removed'] and fn['decompose']['items']==fn['decompose']['before']['items']-1 and fn['decompose']['selected'] is None,
 'autoCancel':fn.get('autoCancelNoChange',True),'autoApplied':fn['autoApplied'],
 'bulkCancel':fn['bulkCancelNoChange'],
 'sortCycle':[x['sort'] for x in fn['sortCycle']]==['power','plus','grade']}
BEFORE={'320x568':(229,3),'360x740':(389,5),'390x720':(369,4),'390x844':(493,6),'412x915':(564,6),'430x932':(581,6),'844x390':(161,1)}
rows={k:{'beforeGridH':BEFORE[k][0],'beforeFullRows':BEFORE[k][1],
 'afterGridH':round(v['initial']['grid']['height'],1),'afterFullRows':v['initial']['fullRows']}
 for k,v in results.items() if k!='functional390'}
out={'baseCandidate':'6cdc61714fcdf394fc0911b389cde9993052f085','review':'BAG_UX_REFERENCE_REVIEW_20261228.md','designApproved':True,'designFreezeV2':'c9503cd1f574c21325256e1f04e770213f8e3674',
 'rowsBeforeAfter':rows,'checks':checks,'allLocalPass':all(all(c.values()) for c in checks.values()),
 'independentVerifier':'NOT_TESTED (보안 점검 차단, 우회 금지)','realDevice':'NOT_TESTED',
 'realGameSave':'NOT_TESTED','results':results}
(OUT/'ux-qa-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print(json.dumps(rows,ensure_ascii=False,indent=1));print(json.dumps(checks,ensure_ascii=False,indent=1));print('ALL_LOCAL_PASS',out['allLocalPass'])
for k,v in results.items():
 if k!='functional390':print(k,'gridH init/sel',round(v['initial']['grid']['height']),round(v['selected']['grid']['height']),
  'detailH init/sel',round(v['initial']['detail']['height']),round(v['selected']['detail']['height']),
  'rows',v['initial']['fullRows'],'menu',v['menuOpen']['menu'])
