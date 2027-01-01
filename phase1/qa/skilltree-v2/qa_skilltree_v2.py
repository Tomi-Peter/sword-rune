import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]  # phase1
DIST=ROOT/'dist'; QA=pathlib.Path(__file__).parent
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&qa034=1'
FIX="""()=>{const s=window.__game.scene;window.__game.grant({level:32,exp:0,gold:32920,essence:2125,hp:2320,mp:9999,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',advanced:{},advanced2:{},specialization:null,buildPreset:null,skillLevels:{whirl:3,heal:3,p_blade:3,p_vital:2},equippedActive:['whirl','heal'],equippedPassive:['p_blade','p_vital'],consumables:{hpPotion:12,mpPotion:8}});s.refreshHud();s.rebuildSkillButtons()}"""
MEAS="""()=>{const R=e=>e?(()=>{const r=e.getBoundingClientRect();return{top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height),text:e.textContent.trim().slice(0,120)}})():null;const t=document.getElementById('treeWrap');const s=window.__game.scene;const st=s.stats();return{overflowX:document.documentElement.scrollWidth-innerWidth,inner:[innerWidth,innerHeight],hp:[s.save.hp,st.maxHp],mp:[s.save.mp,st.maxMp],awaken:(()=>{const b=document.getElementById('awakenEntry');return b?{disabled:b.disabled,text:b.textContent.trim()}:null})(),tree:t?{...R(t),scrollHeight:t.scrollHeight,clientHeight:t.clientHeight,scrollRange:t.scrollHeight-t.clientHeight}:null,info:document.querySelector('.skillDetailV2')?.textContent.trim()||null,nodes:[...document.querySelectorAll('.conceptNode')].map(e=>{const r=e.getBoundingClientRect(),ib=e.querySelector('.iconBox'),cs=getComputedStyle(ib);return{id:e.dataset.skillNode,kind:e.dataset.kind,top:Math.round(r.top),left:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height),radius:cs.borderRadius,iconW:Math.round(ib.getBoundingClientRect().width),name:e.querySelector('.nodeName')?.textContent,nameClip:(()=>{const n=e.querySelector('.nodeName');return n?n.scrollWidth-n.clientWidth:0})()}}),detail:(()=>{const d=document.querySelector('.skillDetailV2');return d?{h:Math.round(d.getBoundingClientRect().height),prereqRows:[...d.querySelectorAll('.prereqRow')].map(e=>Math.round(e.getBoundingClientRect().height))}:null})(),spChip:(()=>{const e=document.querySelector('.treeSpChip');return e?{top:Math.round(e.getBoundingClientRect().top),bottom:Math.round(e.getBoundingClientRect().bottom)}:null})(),buttons:[...document.querySelectorAll('.conceptBottom .g3Btn')].map(e=>({...R(e),disabled:e.disabled})),brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length}}"""
def show(pg,tab,kind=None,sel=None):
 pg.evaluate(f"()=>{{const s=window.__game.scene;s.heroTab='{tab}';"+(f"s.skillKind='{kind}';" if kind else "")+(f"s.skillSel={json.dumps(sel)};" if sel is not None else "")+"s.showHeroPanel()}")
 pg.wait_for_timeout(450)
out={'base':'dc508e1+stv2-hold-css','design':'design/skill-tree-awakening-v2 a943fe1','viewports':{},'prereq':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(360,674),(360,730),(390,844)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(3000)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  v={}
  for tab,kind,name in [('stats',None,'stats'),('class',None,'class'),('skill','active','skill-active'),('skill','passive','skill-passive'),('skill','awaken','skill-awaken')]:
   show(pg,tab,kind,None if kind else None);v[name]=pg.evaluate(MEAS);pg.screenshot(path=str(QA/f'stv2-{name}-{w}x{h}.png'))
  # windstep prereq representative
  show(pg,'skill','passive','p_windstep2');v['windstep']=pg.evaluate(MEAS);pg.screenshot(path=str(QA/f'stv2-windstep-{w}x{h}.png'))
  chip=pg.locator('[data-prereq-id="bloodoath"]')
  v['windstepChipCount']=chip.count()
  if chip.count(): chip.first.click();pg.wait_for_timeout(450);v['afterChip']=pg.evaluate("()=>({kind:window.__game.scene.skillKind,sel:window.__game.scene.skillSel,node:document.querySelector('.conceptNode.sel')?.dataset.skillNode})");pg.screenshot(path=str(QA/f'stv2-bloodoath-after-chip-{w}x{h}.png'))
  show(pg,'skill','active',None)
  v['invest']=pg.evaluate("""()=>{const s=window.__game.scene;const before={sp:s.skillPoints().available,lv:s.save.skillLevels['heavy']||0};s.skillSel='heavy';s.showHeroPanel();return before}""")
  btn=pg.locator('[data-invest="heavy"]')
  if btn.count() and btn.first.is_enabled(): btn.first.click();pg.wait_for_timeout(200);btn.first.click();pg.wait_for_timeout(450)
  v['investAfter']=pg.evaluate("()=>{const s=window.__game.scene;return{sp:s.skillPoints().available,lv:s.save.skillLevels['heavy']||0}}")
  v['errors']=errs;out['viewports'][f'{w}x{h}']=v;ctx.close()
 # prereq exhaustive 148: 4 classes x active/passive, every chip
 ctx=b.new_context(viewport={'width':360,'height':674},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
 pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(3000);pg.evaluate("()=>document.body.classList.remove('title-on')")
 for classId in ['swordsman','mage','guardian','archer']:
  pg.evaluate(FIX);pg.evaluate(f"()=>window.__game.grant({{classId:'{classId}',skillLevels:{{}}}})")
  for fromKind in ['active','passive']:
   show(pg,'skill',fromKind,None)
   nodeIds=pg.evaluate("()=>[...document.querySelectorAll('[data-skill-node]')].map(e=>e.dataset.skillNode)")
   for fromId in nodeIds:
    show(pg,'skill',fromKind,fromId)
    chips=pg.evaluate("()=>[...document.querySelectorAll('.prereqRow')].map(e=>({kind:e.dataset.prereqKind,id:e.dataset.prereqId,text:e.textContent.trim()}))")
    for c in chips:
     show(pg,'skill',fromKind,fromId)
     loc=pg.locator(f".prereqRow[data-prereq-kind='{c['kind']}'][data-prereq-id='{c['id']}']")
     cnt=loc.count();ok=False;got=None
     if cnt==1:
      loc.click();pg.wait_for_timeout(120)
      got=pg.evaluate("()=>({kind:window.__game.scene.skillKind,sel:window.__game.scene.skillSel,node:document.querySelector('.conceptNode.sel')?.dataset.skillNode,treeScroll:document.getElementById('treeWrap')?.scrollTop})")
      ok=(got['kind']==c['kind'] and got['sel']==c['id'] and got['node']==c['id'])
     out['prereq'].append({'classId':classId,'fromKind':fromKind,'from':fromId,**c,'chipCount':cnt,'got':got,'ok':ok})
 out['prereqSummary']={'total':len(out['prereq']),'pass':sum(x['ok'] for x in out['prereq']),'fail':sum(not x['ok'] for x in out['prereq']),'errors':errs}
 ctx.close();b.close()
(QA/'stv2-followup.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps({'viewports':{k:{n:{'overflowX':v.get('overflowX'),'hp':v.get('hp'),'awaken':v.get('awaken'),'tree':v.get('tree'),'buttons':v.get('buttons')} for n,v in vv.items() if isinstance(v,dict)} for k,vv in out['viewports'].items()},'prereqSummary':out['prereqSummary']},ensure_ascii=False,indent=2))
