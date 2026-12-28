import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; DIST=ROOT/'dist'; QA=pathlib.Path(__file__).parent
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&qa034=1'
FIX="""()=>{const s=window.__game.scene;window.__game.grant({level:32,exp:0,gold:32920,essence:2125,hp:2320,mp:9999,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',advanced:{},advanced2:{},specialization:null,buildPreset:null,skillLevels:{whirl:3,heal:3,p_blade:3,p_vital:2},equippedActive:['whirl','heal'],equippedPassive:['p_blade','p_vital'],consumables:{hpPotion:12,mpPotion:8}});s.refreshHud();s.rebuildSkillButtons()}"""
MEAS="""()=>{const R=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{left:Math.round(r.left*10)/10,right:Math.round(r.right*10)/10,top:Math.round(r.top*10)/10,bottom:Math.round(r.bottom*10)/10,width:Math.round(r.width*10)/10,height:Math.round(r.height*10)/10,fontSize:c.fontSize,lineHeight:c.lineHeight,padding:c.padding,margin:c.margin,gap:c.gap,whiteSpace:c.whiteSpace,overflow:c.overflow,textOverflow:c.textOverflow,scrollW:e.scrollWidth,clientW:e.clientWidth,scrollH:e.scrollHeight,clientH:e.clientHeight,text:e.textContent.trim().slice(0,80)}};
const tree=document.getElementById('treeWrap');const tr=tree?tree.getBoundingClientRect():null;
const names=[...document.querySelectorAll('.conceptNode .nodeName')].map(e=>{const r=e.getBoundingClientRect();return{...R(e),clipped:e.scrollWidth>e.clientWidth+1||(tr&&(r.left<tr.left-0.5||r.right>tr.right+0.5))}});
const growth=[...document.querySelectorAll('.growthGrid .wideRow')].map(card=>({card:R(card),title:R(card.querySelector('.t')),desc:R(card.querySelector('.d')),btn:R(card.querySelector('.g3Btn')),btnDisabled:card.querySelector('.g3Btn').disabled}));
return{inner:[innerWidth,innerHeight],overflowX:document.documentElement.scrollWidth-innerWidth,
 modal:R(document.getElementById('modal')),tabs:[...document.querySelectorAll('.tabBtn')].map(R),
 growth,names,clippedNames:names.filter(n=>n.clipped),
 tierLabels:[...document.querySelectorAll('.tierLabel')].map(R),
 tree:tree?{...R(tree),scrollRange:tree.scrollHeight-tree.clientHeight}:null,
 bottom:[...document.querySelectorAll('.conceptBottom .g3Btn')].map(e=>({...R(e),disabled:e.disabled})),
 subtabs:[...document.querySelectorAll('.skillSubtabs .chip')].map(R),
 nav:[...document.querySelectorAll('#bottomNav button, .bottomNav button')].map(R).slice(0,6)}}"""
def show(pg,tab,kind=None,sel=None):
 pg.evaluate(f"()=>{{const s=window.__game.scene;s.heroTab='{tab}';"+(f"s.skillKind='{kind}';" if kind else "")+(f"s.skillSel={json.dumps(sel)};" if sel is not None else "")+"s.showHeroPanel()}")
 pg.wait_for_timeout(450)
out={'viewports':{}}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(360,674),(360,730),(390,844)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(3000)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  v={}
  for tab,kind,name in [('stats',None,'stats'),('class',None,'class'),('skill','active','skill-active'),('skill','passive','skill-passive'),('skill','awaken','skill-awaken')]:
   show(pg,tab,kind);v[name]=pg.evaluate(MEAS);pg.screenshot(path=str(QA/f'qa034-{name}-{w}x{h}.png'))
  show(pg,'skill','passive','p_windstep2');v['windstep']=pg.evaluate(MEAS);pg.screenshot(path=str(QA/f'qa034-windstep-{w}x{h}.png'))
  chip=pg.locator('[data-prereq-id="bloodoath"]');v['windstepChipCount']=chip.count()
  if chip.count(): chip.first.click();pg.wait_for_timeout(450);v['afterChip']=pg.evaluate("()=>({kind:window.__game.scene.skillKind,sel:window.__game.scene.skillSel,node:document.querySelector('.conceptNode.sel')?.dataset.skillNode})");pg.screenshot(path=str(QA/f'qa034-bloodoath-after-chip-{w}x{h}.png'))
  v['errors']=errs;out['viewports'][f'{w}x{h}']=v;ctx.close()
 b.close()
(QA/'qa034-hold.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
for k,v in out['viewports'].items():
 print(k,'overflowX',v['stats']['overflowX'],'errors',v['errors'])
 print(' growth0',json.dumps(v['stats']['growth'][0],ensure_ascii=False))
 print(' passive clipped',[(n['text'],n['width'],n['scrollW'],n['left'],n['right']) for n in v['skill-passive']['clippedNames']],'tree',v['skill-passive']['tree'],'bottom',[(x['text'],x['width'],x['height'],x['top'],x['bottom']) for x in v['skill-passive']['bottom']])
 print(' active clipped',len(v['skill-active']['clippedNames']),'awaken clipped',len(v['skill-awaken']['clippedNames']))
