import threading,http.server,functools,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path.home()/'workspace/sword-rune/deploy';qa=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
regions='meadow forest desert snow dungeon canyon ruins plateau citadel trench forge storm temple'.split()
with sync_playwright() as pw:
 b=pw.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844});errs=[]
 pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(url);pg.wait_for_function('window.__game!==undefined',timeout=90000);pg.wait_for_timeout(1500)
 for r in regions:
  pg.evaluate(f"""()=>{{const s=window.__game.scene;Object.assign(s.save,{{level:200,autoHunt:false,hp:999999,maxHp:999999,lighthouseLit:true,clearedBosses:Object.fromEntries('forest desert snow dungeon canyon ruins plateau citadel trench forge storm'.split(' ').map(k=>[k,true]))}});s.travelTo('{r}')}}""")
  pg.wait_for_timeout(800);pg.screenshot(path=str(qa/f'r126-region-{r}.png'));print(r,'ok')
 print('errs',errs)
 b.close()
