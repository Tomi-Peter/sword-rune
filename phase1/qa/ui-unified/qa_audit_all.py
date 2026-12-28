import functools,http.server,json,pathlib,sys,threading,collections
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; DIST=ROOT/'dist'; QA=pathlib.Path(__file__).parent
PREFIX=sys.argv[1] if len(sys.argv)>1 else 'audit-before'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
FIX="""()=>{const s=window.__game.scene;
 const defs=['abyssNeck','ruinsNeck'];const items=[];
 for(let i=0;i<40;i++)items.push({uid:'qa'+i,defId:defs[i%2],plus:i%7,optAtk:0,optDef:0,optHp:0});
 window.__game.grant({level:32,exp:0,gold:32920,essence:2125,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',items,consumables:{hpPotion:12,mpPotion:8}});
 s.refreshHud();s.rebuildSkillButtons()}"""
# enumerate every visible element in modal + hud/nav, grouped by class signature
AUDIT="""()=>{
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);
  return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>0};
 const sig=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+[...e.classList].map(c=>'.'+c).join('');
 const out=[];
 const scopes=[['modal',document.getElementById('modal')],['hud',document.getElementById('hud')],
  ['nav',document.querySelector('nav')||document.querySelector('.navBar')||document.body],
  ['sheet',document.getElementById('itemSheet')],['confirm',document.getElementById('bagConfirm')],
  ['toast',document.getElementById('toast')]];
 const seen=new Set();
 for(const [scope,root] of scopes){ if(!root) continue;
  for(const e of root.querySelectorAll('*')){
   if(seen.has(e)) continue; seen.add(e);
   if(scope==='nav'&&e.closest('#modal,#hud')) continue;
   if(!vis(e)) continue;
   const r=e.getBoundingClientRect(),c=getComputedStyle(e);
   const interactive=e.matches('button,a,input,select,[role=button],[onclick]')||c.cursor==='pointer';
   const directText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
   if(!interactive&&!directText&&!e.matches('.card,.slot,.invCell,.popcard,.skillNode,.treeNode,[class*=Card],[class*=Slot],[class*=Badge],[class*=Chip],[class*=Tab],[class*=tab]')) continue;
   out.push({scope,sig:sig(e),text:e.textContent.trim().slice(0,30),interactive,disabled:!!e.disabled,
    w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10,left:Math.round(r.left),top:Math.round(r.top),
    font:c.fontSize,weight:c.fontWeight,lh:c.lineHeight,pad:c.padding,margin:c.margin,
    radius:c.borderRadius,border:c.borderTopWidth+' '+c.borderTopColor,
    color:c.color,bg:(c.backgroundColor)+'|'+c.backgroundImage.slice(0,50),opacity:c.opacity,
    overflowX:e.scrollWidth>e.clientWidth+1,clippedY:e.scrollHeight>e.clientHeight+1&&c.overflowY==='hidden'});
  }}
 return {inner:[innerWidth,innerHeight],overflowX:document.documentElement.scrollWidth-innerWidth,els:out}}"""
STATES=[
 ('adventure-hud',"s.hideModal();s.refreshHud()"),
 ('character-stats',"s.heroTab='stats';s.showHeroPanel()"),
 ('character-class',"s.heroTab='class';s.showHeroPanel()"),
 ('character-skill-active',"s.heroTab='skill';s.skillKind='active';s.showHeroPanel()"),
 ('character-skill-passive',"s.heroTab='skill';s.skillKind='passive';s.showHeroPanel()"),
 ('character-skill-awaken',"s.heroTab='skill';s.skillKind='awaken';s.showHeroPanel()"),
 ('bag',"s.showBagPanel()"),
 ('party',"s.showPartyPanel()"),
 ('quest-main',"s.questTab='main';s.showQuestPanel()"),
 ('quest-daily',"s.questTab='daily';s.showQuestPanel()"),
 ('settings',"s.showSettingsPanel()"),
 ('quest-travel',"s.questTab='travel';s.showQuestPanel()"),
 ('map-full',"s.showFullMap()"),
 ('bag-filter-open',"s.showBagPanel();document.getElementById('bagFilterBtn').click()"),
 ('bag-set-open',"s.bagSetOpen=true;s.showBagPanel()"),
 ('bag-bulk-confirm',"s.bagSetOpen=false;s.showBagPanel();document.getElementById('autoDecomposeBtn').click()"),
 ('bag-potion-shop',"s.showBagPanel();s.showPotionDetail('hpPotion')"),
 ('toast',"s.hideModal();s.toast('알림 토스트 검증 메시지입니다')"),
 ('confirm-dialog',"s.showModal('확인','<p>확인 팝업 검증</p><div class=\"row\"><button class=\"bigBtn\" id=\"confirmYes\">확정</button><button class=\"bigBtn\" id=\"confirmNo\">취소</button></div>','dialog')"),
]
out={'prefix':PREFIX,'viewports':{}}
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--disable-gpu','--disable-software-rasterizer','--js-flags=--max-old-space-size=512'])
 VPS=[tuple(map(int,x.split('x'))) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [(360,674),(360,730),(390,844)]
 for w,h in VPS:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
  pg.route('**/assets-b/enemies-*',lambda r:r.abort());pg.route('**/assets-b/world-*',lambda r:r.abort())
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(2500)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  v={}
  for name,js in STATES:
   try:
    pg.evaluate(f"()=>{{const s=window.__game.scene;{js}}}");pg.wait_for_timeout(450)
    v[name]=pg.evaluate(AUDIT);pg.screenshot(path=str(QA/f'{PREFIX}-{name}-{w}x{h}.png'))
   except Exception as ex: v[name]={'error':str(ex)[:200]}
  # bag popup + category dropdown + confirm
  pg.evaluate("()=>{document.getElementById('bagConfirm')?.remove();const s=window.__game.scene;s.bagFilterOpen=false;s.bagSetOpen=false;s.showBagPanel()}");pg.wait_for_timeout(400)
  cell=pg.locator('.bag2 .invCell[data-item]')
  if cell.count():
   cell.first.click(timeout=10000);pg.wait_for_timeout(400)
   v['bag-popup']=pg.evaluate(AUDIT);pg.screenshot(path=str(QA/f'{PREFIX}-bag-popup-{w}x{h}.png'))
   pg.keyboard.press('Escape');pg.wait_for_timeout(300)
  # map
  try:
   pg.evaluate("()=>window.__game.scene.showMapPanel&&window.__game.scene.showMapPanel()");pg.wait_for_timeout(500)
   v['map']=pg.evaluate(AUDIT);pg.screenshot(path=str(QA/f'{PREFIX}-map-{w}x{h}.png'))
  except Exception as ex: v['map']={'error':str(ex)[:200]}
  v['errors']=[e for e in errs if '404' not in e];v['errors404']=sum('404' in e for e in errs)
  out['viewports'][f'{w}x{h}']=v;ctx.close()
 b.close()
(QA/f'ui-audit-{PREFIX}.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
# summary: distinct signatures at 360x674 with style variants
v=out['viewports'][next(iter(out['viewports']))]
for name,d in v.items():
 if not isinstance(d,dict) or 'els' not in d: print(name,d);continue
 print(f"== {name} overflowX={d['overflowX']} els={len(d['els'])}")
 groups=collections.defaultdict(list)
 for e in d['els']: groups[e['sig']].append(e)
 for sig,es in sorted(groups.items()):
  styles={(e['font'],e['weight'],e['pad'],e['radius'],round(e['h'])) for e in es}
  flag=''
  if any(e['interactive'] and (e['h']<44 or e['w']<24) for e in es): flag+=' TOUCH<44'
  if any(e['overflowX'] for e in es): flag+=' OVX'
  print(f"  {sig} n={len(es)} h={sorted({round(e['h']) for e in es})} font={sorted({e['font'] for e in es})} pad={sorted({e['pad'] for e in es})} radius={sorted({e['radius'] for e in es})}{flag} ex={es[0]['text'][:18]!r}")
print('errors',v['errors'],'404',v['errors404'])
