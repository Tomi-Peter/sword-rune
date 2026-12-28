import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; DIST=ROOT/'dist'; QA=pathlib.Path(__file__).parent
PREFIX=sys.argv[1] if len(sys.argv)>1 else 'after'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
# fixture: level 32, many items incl. longest names, potions
FIX="""()=>{const s=window.__game.scene;
 const defs=['abyssNeck','ruinsNeck'];
 const items=[];
 for(let i=0;i<40;i++){items.push({uid:'qa'+i,defId:defs[i%2],plus:i%7,optAtk:0,optDef:0,optHp:0});}
 window.__game.grant({level:32,exp:0,gold:32920,essence:2125,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',items:items.length?items:s.save.items,consumables:{hpPotion:12,mpPotion:8}});
 s.refreshHud();s.rebuildSkillButtons()}"""
MEAS="""()=>{const R=e=>{if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{left:Math.round(r.left*10)/10,right:Math.round(r.right*10)/10,top:Math.round(r.top*10)/10,bottom:Math.round(r.bottom*10)/10,width:Math.round(r.width*10)/10,height:Math.round(r.height*10)/10,fontSize:c.fontSize,lineHeight:c.lineHeight,padding:c.padding,gap:c.gap,rowGap:c.rowGap,columnGap:c.columnGap,bg:c.backgroundImage.slice(0,60),radius:c.borderRadius,text:e.textContent.trim().slice(0,40)}};
 const cells=[...document.querySelectorAll('.bag2 .invCell')];
 const grid=document.querySelector('.bag2 .invGrid');
 let bag=null;
 if(grid&&cells.length>=10){const rs=cells.map(e=>e.getBoundingClientRect());
  const slotB=cells.map(e=>e.querySelector('.itemIc').getBoundingClientRect());
  bag={grid:R(grid),cellW:Math.round(rs[0].width*10)/10,cellH:Math.round(rs[0].height*10)/10,
   colGapActual:Math.round((rs[1].left-rs[0].right)*10)/10,
   rowGapActual:Math.round((rs[5].top-rs[0].bottom)*10)/10,
   slotToNextSlot:Math.round((slotB[5].top-slotB[0].bottom)*10)/10,
   rowPitch:Math.round((rs[5].top-rs[0].top)*10)/10,
   names:cells.slice(0,10).map(e=>{const n=e.querySelector('.nm');return n?{t:n.textContent,h:Math.round(n.getBoundingClientRect().height*10)/10,minH:getComputedStyle(n).minHeight,clipped:n.scrollHeight>n.clientHeight+1}:null}),
   emptyNameH:(()=>{const e=document.querySelector('.invEmpty .nm');return e?Math.round(e.getBoundingClientRect().height*10)/10:null})(),
   wrap:(()=>{const w=document.getElementById('bagGridWrap');return w?{...R(w),scrollRange:w.scrollHeight-w.clientHeight}:null})(),
   foot:[...document.querySelectorAll('.bagAutoRow button')].map(R),chips:[...document.querySelectorAll('.bagChip2')].map(R),bagTitle:R(document.querySelector('.bag2Title')),bagClose:R(document.querySelector('.bagX')),autoRow:R(document.querySelector('.bagAutoRow')),bag2:R(document.querySelector('.bag2')),
   head:R(document.querySelector('.bag2Head'))};}
 return{inner:[innerWidth,innerHeight],overflowX:document.documentElement.scrollWidth-innerWidth,
  modal:R(document.getElementById('modal')),head:R(document.getElementById('modalHead')),
  title:R(document.getElementById('modalTitle')),close:R(document.getElementById('modalClose')),
  body:R(document.getElementById('modalBody')),
  tabs:[...document.querySelectorAll('#modalBody .tabBtn')].slice(0,4).map(R),
  bigBtns:[...document.querySelectorAll('#modalBody .bigBtn')].slice(0,3).map(R),
  cards:[...document.querySelectorAll('#modalBody .card')].slice(0,2).map(R),
  nav:[...document.querySelectorAll('.navBtn')].map(R),bag}}"""
# UI-NOTICE-01: synchronous render probe; simulated inBattle flag only, not real combat.
NOTICE="""()=>{const s=window.__game.scene, prior=s.inBattle;
 const cases=[], gaps={};
 const check=(name,rootId,open,battle)=>{
  try {
   open();
   const root=document.getElementById(rootId);
   const visible=root&&root.getClientRects().length>0&&(rootId!=='itemSheet'||root.classList.contains('open'));
   if(!visible){cases.push({name,battle,status:'NOT_TESTED',reason:'panel not open'});return;}
   const text=root.textContent.replace(/\\s+/g,' ');
   const message=/전투\\s*중\\s*[—–-]?\\s*장비\\s*변경은\\s*즉시\\s*전투\\s*수치에\\s*반영된다/.test(text);
   const boxes=[...root.querySelectorAll('.battleNotice')].map(e=>({text:e.textContent.trim(),height:e.getBoundingClientRect().height,display:getComputedStyle(e).display,marginTop:getComputedStyle(e).marginTop,marginBottom:getComputedStyle(e).marginBottom}));
   const reserved=boxes.some(b=>b.display!=='none'&&(b.height>0||parseFloat(b.marginTop)>0||parseFloat(b.marginBottom)>0));
   let gap=null,gapDelta=null;
   if(rootId==='itemSheet'){
    const note=root.querySelector('.pnote'), actions=root.querySelector('.pbtns');
    if(note&&actions)gap=actions.getBoundingClientRect().top-note.getBoundingClientRect().bottom;
    if(!battle)gaps[name]=gap;else if(gap!==null&&gaps[name]!=null)gapDelta=gap-gaps[name];
   }
   const geometryMissing=rootId==='itemSheet'&&(gap===null||(battle&&gapDelta===null));
   cases.push({name,battle,message,boxes,reserved,gap,gapDelta,status:message||reserved||(gapDelta!==null&&Math.abs(gapDelta)>1)?'FAIL':geometryMissing?'NOT_TESTED':'PASS'});
  }catch(e){cases.push({name,battle,status:'NOT_TESTED',reason:String(e)});}
 };
 const run=(name,open,battle)=>check(name,'modalBody',open,battle);
 try{
  for(const battle of [false,true]){
   s.inBattle=battle;
   for(const tab of ['stats','class','skill'])run('character/'+tab,()=>{s.heroTab=tab;s.showHeroPanel();},battle);
   run('bag',()=>s.showBagPanel(),battle);
   check('bag/item-detail','itemSheet',()=>{s.showBagPanel();s.showItemDetail(s.save.items[0].uid);},battle);
   s.hideItemSheet();
   run('party',()=>s.showPartyPanel(),battle);
   for(const tab of ['main','sub','explore','daily','travel'])run('quest/'+tab,()=>{s.questTab=tab;s.showQuestPanel();},battle);
   for(const tab of ['region','world'])run('map/'+tab,()=>{s.mapTab=tab;s.showFullMap();},battle);
   run('settings',()=>s.showSettingsPanel(),battle);
  }
 }finally{s.inBattle=prior;s.hideItemSheet();}
 return cases;
}"""
out={'prefix':PREFIX,'viewports':{}}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(360,674),(360,730),(390,844)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(3000)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  v={}
  for name,js in [('character',"s.heroTab='stats';s.showHeroPanel()"),('bag',"s.showBagPanel()"),
                  ('party',"s.showPartyPanel()"),('quest',"s.questTab='main';s.showQuestPanel()"),
                  ('settings',"s.showSettingsPanel()")]:
   pg.evaluate(f"()=>{{const s=window.__game.scene;{js}}}");pg.wait_for_timeout(500)
   v[name]=pg.evaluate(MEAS);pg.screenshot(path=str(QA/f'{PREFIX}-{name}-{w}x{h}.png'))
  # bag function: filter/sort/popup
  pg.evaluate("()=>window.__game.scene.showBagPanel()");pg.wait_for_timeout(400)
  cell=pg.locator('.bag2 .invCell[data-item]')
  v['bagCells']=cell.count()
  if cell.count():
   cell.first.click();pg.wait_for_timeout(400)
   v['popupOpen']=pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')")
   pg.screenshot(path=str(QA/f'{PREFIX}-bag-popup-{w}x{h}.png'))
   pg.keyboard.press('Escape');pg.wait_for_timeout(300)
   v['popupClosed']=pg.evaluate("()=>!document.getElementById('itemSheet').classList.contains('open')")
  v['combatNotice']=pg.evaluate(NOTICE)
  v['errors']=errs;out['viewports'][f'{w}x{h}']=v;ctx.close()
 b.close()
(QA/f'ui-unified-{PREFIX}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
for k,v in out['viewports'].items():
 print(k,'errors404',sum('404' in e for e in v['errors']),'otherErrors',[e for e in v['errors'] if '404' not in e])
 for m in ['character','bag','party','quest','settings']:
  d=v[m];print(' ',m,'overflowX',d['overflowX'],'head',None if not d['head'] else (d['head']['height'],d['head']['bg'][:30]),'title',None if not d['title'] else d['title']['fontSize'],'close',None if not d['close'] else (d['close']['width'],d['close']['height']))
 bg=v['bag']['bag'];print('  bagGeom',json.dumps({x:bg[x] for x in ['cellW','cellH','colGapActual','rowGapActual','slotToNextSlot','rowPitch','emptyNameH']},ensure_ascii=False),'names',bg['names'][:5],'wrapScroll',bg['wrap']['scrollRange'],'cells',v['bagCells'],'popup',v.get('popupOpen'),v.get('popupClosed'))

# Do not report a notice PASS unless every simulated render case passed.
notice_cases=[c for v in out['viewports'].values() for c in v['combatNotice']]
print('UI-NOTICE-01 simulated render', {status:sum(c['status']==status for c in notice_cases) for status in ('PASS','FAIL','NOT_TESTED')})
if not notice_cases or any(c['status']!='PASS' for c in notice_cases):
 sys.exit(1)
