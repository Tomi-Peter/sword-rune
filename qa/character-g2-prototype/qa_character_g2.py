#!/usr/bin/env python3
"""캐릭터 G2 3탭 QA: 실제 터치, 상태 전후 수치, 해상도 7종, R-01~R-04.
Design Freeze 독립 검증기는 보안 차단으로 NOT_TESTED (대체 아님)."""
import functools,http.server,json,pathlib,sys,threading,urllib.request,hashlib
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1/qa';OUT=BASE/'character-g2-prototype'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/character-g2-prototype/index.html'
VP=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
MEASURE="""()=>{const hud=document.getElementById('hud'),modal=document.getElementById('modal');
 const hr=hud.getBoundingClientRect(),mr=modal.getBoundingClientRect();
 const btns=[...document.querySelectorAll('button')].filter(e=>e.offsetParent!==null).map(e=>{const b=e.getBoundingClientRect();
  const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
  return{text:e.textContent.trim().slice(0,24),w:b.width,h:b.height,hit:!!hit&&(hit===e||e.contains(hit)),inVp:b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1};});
 return{tab:window.__G2.S.tab,hudBottom:hr.bottom,modalTop:mr.top,hudVisible:getComputedStyle(hud).display!=='none',
  overlap:Math.max(0,hr.bottom-mr.top),overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  smallBtns:btns.filter(b=>b.w<44||b.h<44),btnCount:btns.length,
  nav:[...document.querySelectorAll('.nav .nav-label')].map(e=>e.textContent),
  navOn:document.querySelector('.nav .on .nav-label')?.textContent,
  bodyText:document.getElementById('body').innerText.slice(0,400),bodyScrollH:document.getElementById('body').scrollHeight,bodyClientH:document.getElementById('body').clientHeight,overflow:Math.max(0,document.getElementById('body').scrollHeight-document.getElementById('body').clientHeight),tree:document.getElementById('treeWrap')?{scrollHeight:document.getElementById('treeWrap').scrollHeight,clientHeight:document.getElementById('treeWrap').clientHeight,overflow:Math.max(0,document.getElementById('treeWrap').scrollHeight-document.getElementById('treeWrap').clientHeight)}:null}}"""
SKILL="""()=>{const name=document.getElementById('skillName').getBoundingClientRect();
 const badge=document.getElementById('spChip').getBoundingClientRect();
 const ix=Math.max(0,Math.min(name.right,badge.right)-Math.max(name.left,badge.left));
 const iy=Math.max(0,Math.min(name.bottom,badge.bottom)-Math.max(name.top,badge.top));
 const cv=document.getElementById('treeCanvas'),wrap=document.getElementById('treeWrap');
 const nodes=[...document.querySelectorAll('.node')];
 const tops=nodes.map(n=>n.offsetTop),bots=nodes.map(n=>n.offsetTop+n.offsetHeight);
 const head=document.querySelector('.skillHead').getBoundingClientRect();
 const preset=document.getElementById('presetBtn2').getBoundingClientRect();
 const cta=document.getElementById('skillCta').getBoundingClientRect();
 const lines=[...cv.querySelectorAll('line')].map(l=>({x1:+l.getAttribute('x1'),y1:+l.getAttribute('y1'),x2:+l.getAttribute('x2'),y2:+l.getAttribute('y2')}));
 return{r01:{name:document.getElementById('skillName').textContent,badge:document.getElementById('spChip').textContent,spChips:document.querySelectorAll('.spChip,.spBadge').length,intersect:ix*iy,nameW:name.width,badgeRight:badge.right,cardRight:document.querySelector('.detailCard').getBoundingClientRect().right},
  r02:{padTop:Math.min(...tops),padBottom:cv.offsetHeight-Math.max(...bots),canvasH:cv.offsetHeight,lines:lines.length,
   linesOutside:lines.filter(l=>l.x1<0||l.x2<0||l.y1<0||l.y2<0||l.x1>cv.offsetWidth||l.x2>cv.offsetWidth||l.y1>cv.offsetHeight||l.y2>cv.offsetHeight).length},
  r03:{nodes:nodes.length,gradients:nodes.filter(n=>getComputedStyle(n).backgroundImage.includes('gradient')).length,
   maxRibbons:document.querySelectorAll('.maxRibbon').length,ranks:document.querySelectorAll('.node .rank').length,
   lockEmoji:document.getElementById('body').innerText.includes('🔒'),pngIcons:document.querySelectorAll('.node .ic3 img[src*="skills-b-v1/icons/skill-"]').length,pngComplete:[...document.querySelectorAll('.node .ic3 img')].filter(i=>i.complete&&i.naturalWidth>0).length,pngNatural:[...document.querySelectorAll('.node .ic3 img')].map(i=>i.naturalWidth),nodeSvg:document.querySelectorAll('.node svg').length,rankOverlap:(()=>{let n=0;document.querySelectorAll('.node').forEach(e=>{const a=e.querySelector('.ic3').getBoundingClientRect(),b=e.querySelector('.rank').getBoundingClientRect();if(Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))n++});return n})(),lockedOpaque:[...document.querySelectorAll('.node.locked')].every(e=>getComputedStyle(e).opacity==='1'),tierRail:document.querySelectorAll('.tierRail span').length,subtabs:document.querySelectorAll('[data-kind]').length,kind:window.__G2.S.skillKind,iconMin:Math.min(...[...document.querySelectorAll('.node .ic3')].map(e=>e.getBoundingClientRect().width)),nodeMinW:Math.min(...nodes.map(e=>e.getBoundingClientRect().width)),nodeMinH:Math.min(...nodes.map(e=>e.getBoundingClientRect().height)),treeH:wrap.clientHeight,treeOverflow:Math.max(0,wrap.scrollHeight-wrap.clientHeight),
   selRing:getComputedStyle(document.querySelector('.node.sel')).boxShadow},
  r04:{headH:head.height,presetH:preset.height,presetW:preset.width,ctaH:cta.height,ctaW:cta.width,
   ctaBottomGap:document.querySelector('.nav').getBoundingClientRect().top-cta.bottom}}}"""
CACHE=pathlib.Path('/tmp/g2-asset-cache');CACHE.mkdir(exist_ok=True)
def route_assets(route):
 url=route.request.url
 if 'raw.githubusercontent.com' not in url:return route.continue_()
 f=CACHE/hashlib.sha256(url.encode()).hexdigest()
 try:
  if not f.exists():f.write_bytes(urllib.request.urlopen(url,timeout=20).read())
  route.fulfill(body=f.read_bytes(),content_type='image/webp' if url.endswith('.webp') else 'image/png')
 except Exception:route.abort()
res={};checks={}
with sync_playwright() as p:
 b=p.chromium.launch()
 for w,h in VP:
  key=f'{w}x{h}'
  pg=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,
   user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
  errs=[];pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.route('**/*',route_assets);pg.goto(URL);pg.wait_for_timeout(1600)
  tabs={}
  for tab in ['stats','class','skill']:
   pg.tap(f'[data-tab="{tab}"]');pg.wait_for_timeout(450)
   tabs[tab]=pg.evaluate(MEASURE)
   if tab=='skill':
    subs={}
    for kind in ['active','passive','awaken']:
     pg.tap(f'[data-kind="{kind}"]');pg.wait_for_timeout(400)
     subs[kind]=pg.evaluate(SKILL)
     if (w,h)==(390,844):pg.screenshot(path=str(OUT/f'character-g2-skill-{kind}-390x844.png'))
    tabs[tab]['subtabs']=subs;tabs[tab]['skill']=subs['active']
    pg.tap('[data-kind="active"]');pg.wait_for_timeout(300)
   if (w,h) in [(390,844),(320,568),(844,390)]:
    pg.screenshot(path=str(OUT/f'character-g2-{tab}-{w}x{h}.png'))
  res[key]={'tabs':tabs,'errors':errs}
  pg.close()
 # 상태 전이 390x844 실제 터치
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
  user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36',
  record_video_dir=str(OUT),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.route('**/*',route_assets);pg.goto(URL);pg.wait_for_timeout(1600)
 st=lambda:pg.evaluate("()=>({gold:__G2.S.gold,essence:__G2.S.essence,sp:__G2.S.sp,awakening:__G2.S.awakening,idle:__G2.S.idleGold,auto:__G2.S.autoHunt,gearPlus:__G2.S.gear[3].plus,gear:{...__G2.S.gear[3]},cls:__G2.S.cls,advSel:__G2.S.advSel,skillLv:__G2.nodes[__G2.S.skillSel].lv,tab:__G2.S.tab})")
 before=st()
 pg.tap('[data-gear="3"]');pg.wait_for_timeout(350)
 popup=pg.evaluate("()=>({open:!document.getElementById('popdim').hidden,name:document.querySelector('.pname').textContent,cardW:document.getElementById('popcard').getBoundingClientRect().width})")
 pg.screenshot(path=str(OUT/'character-g2-gear-popup-390x844.png'))
 pg.tap('#gearEnhance');pg.wait_for_timeout(350);afterEnhance=st()
 pg.keyboard.press('Escape');pg.wait_for_timeout(250)
 pg.evaluate("()=>{document.getElementById('body').scrollTop=99999}");pg.wait_for_timeout(300)
 pg.tap('#awakenBtn');pg.wait_for_timeout(300);afterAwaken=st()
 pg.tap('#exchangeBtn');pg.wait_for_timeout(300);afterExchange=st()
 pg.tap('#idleBtn');pg.wait_for_timeout(300);afterIdle=st()
 pg.tap('#autoBtn');pg.wait_for_timeout(300);afterAuto=st()
 pg.tap('[data-tab="class"]');pg.wait_for_timeout(350)
 pg.tap('[data-cls="mage"]');pg.wait_for_timeout(350);afterCls=st()
 pg.tap('[data-adv="1"]');pg.wait_for_timeout(350);afterAdv=st()
 pg.tap('[data-tab="skill"]');pg.wait_for_timeout(500)
 pg.evaluate("()=>{__G2.S.skillKind='active';__G2.S.skillSel=11;__G2.renderBody()}");pg.wait_for_timeout(400)
 for kind in ['passive','awaken','active']:
  pg.tap(f'[data-kind="{kind}"]');pg.wait_for_timeout(350)
 pg.tap('[data-node="11"]');pg.wait_for_timeout(350)
 skillBefore=st();skillMeasure=pg.evaluate(SKILL)
 pg.tap('#skillCta');pg.wait_for_timeout(350);armed=pg.evaluate("()=>document.getElementById('skillCta').textContent")
 pg.tap('#skillCta');pg.wait_for_timeout(450);afterSkill=st()
 pg.tap('#skillReset');pg.wait_for_timeout(400);afterReset=st()
 res['transitions']={'before':before,'popup':popup,'afterEnhance':afterEnhance,'afterAwaken':afterAwaken,
  'afterExchange':afterExchange,'afterIdle':afterIdle,'afterAuto':afterAuto,'afterCls':afterCls,'afterAdv':afterAdv,
  'skillBefore':skillBefore,'skillMeasure':skillMeasure,'armed':armed,'afterSkill':afterSkill,'afterReset':afterReset,'errors':errs}
 ctx.close()
 # 영상 파일명 정리
 vids=sorted(OUT.glob('*.webm'),key=lambda x:x.stat().st_mtime)
 if vids:vids[-1].replace(OUT/'character-g2-prototype-390x844.webm')
 b.close()
for key in [f'{w}x{h}' for w,h in VP]:
 r=res[key]
 checks[key]={
  'overflow0':all(r['tabs'][t]['overflowX']<=0 for t in r['tabs']),
  'broken0':all(r['tabs'][t]['broken']==0 for t in r['tabs']),
  'console0':len(r['errors'])==0,
  'hudNoOverlap':all((not r['tabs'][t]['hudVisible']) or r['tabs'][t]['overlap']<=0 for t in r['tabs']),
  'noScroll390':(key!='390x844' or all(r['tabs'][t]['overflow']==0 for t in r['tabs'])),'treeNoScroll390':(key!='390x844' or r['tabs']['skill']['tree']['overflow']==0),'png25Complete':sum(r['tabs']['skill']['subtabs'][k]['r03']['pngComplete'] for k in r['tabs']['skill']['subtabs'])==25,'navCharacter':all(r['tabs'][t]['navOn']=='캐릭터' and len(r['tabs'][t]['nav'])==6 for t in r['tabs']),
  'r01':all(r['tabs']['skill']['subtabs'][k]['r01']['intersect']==0 and r['tabs']['skill']['subtabs'][k]['r01']['spChips']==1 for k in r['tabs']['skill']['subtabs']),
  'r02':all(r['tabs']['skill']['subtabs'][k]['r02']['padTop']>=16 and r['tabs']['skill']['subtabs'][k]['r02']['padBottom']>=16 and r['tabs']['skill']['subtabs'][k]['r02']['linesOutside']==0 for k in r['tabs']['skill']['subtabs']),
  'r03':sum(r['tabs']['skill']['subtabs'][k]['r03']['pngIcons'] for k in r['tabs']['skill']['subtabs'])==25 and all(r['tabs']['skill']['subtabs'][k]['r03']['nodeSvg']==0 and r['tabs']['skill']['subtabs'][k]['r03']['rankOverlap']==0 and r['tabs']['skill']['subtabs'][k]['r03']['lockedOpaque'] and r['tabs']['skill']['subtabs'][k]['r03']['subtabs']==3 and not r['tabs']['skill']['subtabs'][k]['r03']['lockEmoji'] for k in r['tabs']['skill']['subtabs']) and sum(r['tabs']['skill']['subtabs'][k]['r03']['maxRibbons'] for k in r['tabs']['skill']['subtabs'])>0,
  'r04':r['tabs']['skill']['skill']['r04']['presetH']>=44 and r['tabs']['skill']['skill']['r04']['ctaH']>=44,
  'subtabCounts':[r['tabs']['skill']['subtabs'][k]['r03']['nodes'] for k in ['active','passive','awaken']]==[9,11,5],
  'tree460NoScroll390':(key!='390x844' or all(r['tabs']['skill']['subtabs'][k]['r03']['treeH']>=450 and r['tabs']['skill']['subtabs'][k]['r03']['treeOverflow']==0 for k in r['tabs']['skill']['subtabs'])),
  'icon56':all(r['tabs']['skill']['subtabs'][k]['r03']['iconMin']>=56 and r['tabs']['skill']['subtabs'][k]['r03']['nodeMinW']>=44 and r['tabs']['skill']['subtabs'][k]['r03']['nodeMinH']>=44 for k in r['tabs']['skill']['subtabs'])}
t=res['transitions']
checks['transitions']={
 'gearEnhance':t['afterEnhance']['gearPlus']==t['before']['gearPlus']+1 and t['afterEnhance']['gold']<t['before']['gold'] and all(t['afterEnhance']['gear'][k]>t['before']['gear'][k] for k in ['atk','def','hp','power']),
 'awaken':t['afterAwaken']['awakening']==t['before']['awakening']+1 and t['afterAwaken']['sp']==t['before']['sp']-2,
 'exchange':t['afterExchange']['essence']==t['afterAwaken']['essence']-100 and t['afterExchange']['sp']==t['afterAwaken']['sp']+1,
 'idle':t['afterIdle']['idle']==0 and t['afterIdle']['gold']>t['afterExchange']['gold'],
 'autoToggle':t['afterAuto']['auto']!=t['before']['auto'],
 'classSwitch':t['afterCls']['cls']=='mage','advSelect':t['afterAdv']['advSel']==1,
 'skillInvest':t['afterSkill']['skillLv']==t['skillBefore']['skillLv']+1 and t['afterSkill']['sp']==t['skillBefore']['sp']-1,
 'skillReset':t['afterReset']['sp']==25}
out={'viewports':res,'checks':checks,'notTested':['Design Freeze 독립 검증기 (보안 차단)','실기기 Android Chrome 주소창/회전','실게임·세이브 연동','원본 에셋 해시 재확인']}
(OUT/'g2-qa-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print(json.dumps(checks,ensure_ascii=False,indent=1))
