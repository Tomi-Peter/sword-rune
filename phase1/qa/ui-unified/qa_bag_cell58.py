import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; DIST=ROOT/'dist'; QA=pathlib.Path(__file__).parent
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
FIX="""()=>{const s=window.__game.scene;const defs=['abyssNeck','ruinsNeck'];const items=[];
 for(let i=0;i<40;i++)items.push({uid:'qa'+i,defId:defs[i%2],plus:i%7,optAtk:0,optDef:0,optHp:0});
 window.__game.grant({level:32,exp:0,gold:32920,essence:2125,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',items,consumables:{hpPotion:12,mpPotion:8}});
 s.refreshHud();s.rebuildSkillButtons()}"""
MEAS="""()=>{const cells=[...document.querySelectorAll('.bag2 .invCell')];const grid=document.querySelector('.bag2 .invGrid');
 const rs=cells.map(e=>e.getBoundingClientRect());const slot=cells.map(e=>e.querySelector('.itemIc').getBoundingClientRect());
 const names=cells.map(e=>e.querySelector('.nm')).filter(Boolean);
 // overlap: any name rect intersecting next-row slot rect, or name clipped
 let nameSlotOverlap=0;for(let i=0;i+5<cells.length;i++){const n=cells[i].querySelector('.nm');if(!n)continue;const a=n.getBoundingClientRect(),b=slot[i+5];
  if(a.bottom>b.top+0.5&&a.left<b.right&&a.right>b.left)nameSlotOverlap++;}
 const head=document.querySelector('.bag2Head').getBoundingClientRect();
 return{overflowX:document.documentElement.scrollWidth-innerWidth,
 gridLeft:Math.round(grid.getBoundingClientRect().left*10)/10,gridW:Math.round(grid.getBoundingClientRect().width*10)/10,
 cssRowGap:getComputedStyle(grid).rowGap,cssColGap:getComputedStyle(grid).columnGap,
 cols:rs.filter(r=>Math.abs(r.top-rs[0].top)<1).length,
 cellW:Math.round(rs[0].width*10)/10,slotW:Math.round(slot[0].width*10)/10,slotH:Math.round(slot[0].height*10)/10,
 colGap:Math.round((rs[1].left-rs[0].right)*10)/10,rowPitch:Math.round((rs[5].top-rs[0].top)*10)/10,
 slotToNextSlot:Math.round((slot[5].top-slot[0].bottom)*10)/10,
 headLeft:Math.round(head.left*10)/10,headW:Math.round(head.width*10)/10,headH:Math.round(head.height*10)/10,
 nameHeights:[...new Set(names.map(n=>Math.round(n.getBoundingClientRect().height*10)/10))],
 clippedNames:names.filter(n=>n.scrollHeight>n.clientHeight+1).length,
 nameSlotOverlap,
 longNames:names.slice(0,10).map(n=>({t:n.textContent,h:Math.round(n.getBoundingClientRect().height*10)/10}))}}"""
out={}
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--disable-dev-shm-usage'])
 for w,h in [(360,674),(360,730),(390,844)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True);pg=ctx.new_page();errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(2500)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  pg.evaluate("()=>window.__game.scene.showBagPanel()");pg.wait_for_timeout(600)
  m=pg.evaluate(MEAS);m['errors404']=sum('404' in e for e in errs);m['otherErrors']=[e for e in errs if '404' not in e]
  pg.screenshot(path=str(QA/f'after3-bag-{w}x{h}.png'))
  out[f'{w}x{h}']=m;print(w,h,json.dumps(m,ensure_ascii=False));ctx.close()
 b.close()
(QA/'ui-unified-after3-bag.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
