import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2];DIST=ROOT/'dist';QA=pathlib.Path(__file__).parent
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(DIST)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
FIX="""()=>{const s=window.__game.scene;const defs=['sword1','sword2','staff1','bow1','armor1'];
const items=defs.map((d,i)=>({uid:'bw'+i,defId:d,plus:0,optAtk:0,optDef:0,optHp:0}));
window.__game.grant({level:32,exp:0,gold:32920,essence:2125,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',items,consumables:{hpPotion:12}});
s.refreshHud();s.rebuildSkillButtons()}"""
label=sys.argv[1] if len(sys.argv)>1 else 'after'
out={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(360,674),(360,730),(390,844)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  pg=ctx.new_page();errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=90000);pg.wait_for_timeout(3500)
  pg.evaluate("()=>document.body.classList.remove('title-on')");pg.evaluate(FIX)
  pg.evaluate("()=>window.__game.scene.showBagPanel()");pg.wait_for_timeout(800)
  info=pg.evaluate("""()=>{const cells=[...document.querySelectorAll('.bag2 .invCell[data-item]')].slice(0,5);
   return {overflowX:document.documentElement.scrollWidth-innerWidth,
   cells:cells.map(c=>{const i=c.querySelector('img.bAssetIcon');const r=c.getBoundingClientRect(),ir=i.getBoundingClientRect();
    return {cls:i.className,cell:[Math.round(r.width),Math.round(r.height)],icon:[Math.round(ir.width),Math.round(ir.height)],transform:getComputedStyle(i).transform,natural:i.naturalWidth,complete:i.complete}})}}""")
  pg.screenshot(path=str(QA/f'bag-weapons-{label}-{w}x{h}.png'))
  info['errors']=errs;out[f'{w}x{h}']=info;ctx.close()
 b.close()
(QA/f'scale-{label}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps(out,ensure_ascii=False,indent=2))
