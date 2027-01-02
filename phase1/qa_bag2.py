import threading,http.server,functools,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path.home()/'workspace/sword-rune/deploy';qa=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h,tag in [(390,844,'390x844'),(360,640,'360x640')]:
  pg=b.new_page(viewport={'width':w,'height':h});errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(url);pg.wait_for_function('window.__game!==undefined',timeout=90000);pg.wait_for_timeout(1200)
  pg.evaluate("""()=>{const s=window.__game.scene;
   const defs=Object.values(s.constructor===Object?{}:{});
   // seed via save items using known defIds from DOM-free list
   const ids=['abyssSword','desertSword','sword2','canyonSword','stormSword','helm1','helm2','desertHelm','snowHelm','canyonHelm','armor1','armor2','desertArmor','snowArmor','ruinsArmor','boots1','boots2','desertBoots','snowBoots','canyonBoots','ring1','ring2','abyssRing','canyonRing','stormRing'];
   s.save.items=ids.map((d,i)=>({uid:'qa'+i,defId:d,plus:i%3,optAtk:0,optDef:0,optHp:0}));
   s.save.equipped={weapon:'qa0',helm:'qa6',armor:'qa11',boots:'qa16',ring:'qa21',neck:'qa22'};
   s.selectedItemUid='qa0';s.showBagPanel()}""")
  pg.wait_for_timeout(800)
  info=pg.evaluate("()=>({overflow:document.documentElement.scrollWidth-innerWidth,cells:document.querySelectorAll('.bag2 .invCell').length,chips:document.querySelectorAll('.bag2Chip').length,detail:!!document.querySelector('.bag2Detail')})")
  print(tag,info,'errs',errs)
  pg.screenshot(path=str(qa/f'bag2-{tag}.png'));pg.close()
 b.close()
