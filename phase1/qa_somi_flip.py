import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]
def check(n,c,d=''):
    print('PASS' if c else 'FAIL',n,d)
    if not c: fails.append(n)
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(900)
    pg.evaluate("""() => { const s=window.__game.scene;
      s.save.companions.somi={recruited:true,deployed:true,plus:0,hp:9999};
      s.save.autoHunt=false; s.refreshPet?.(); s.pet.setVisible(true);
      s.hero.setPosition(780,1010); s.pet.setPosition(730,1022);
      s.moveTarget={x:1200,y:1010}; }""")
    pg.wait_for_timeout(1600)
    right=pg.evaluate("() => ({flip:window.__game.scene.pet.flipX, dir:window.__game.scene.petDir, x:window.__game.scene.pet.x})")
    print('moving right',right)
    check('somi flipped when moving right (asset faces left)', right['flip']==True, str(right))
    pg.screenshot(path=str(qa/'somi-flip-right.png'))
    pg.evaluate("""() => { const s=window.__game.scene; s.moveTarget={x:300,y:1010}; }""")
    pg.wait_for_timeout(2200)
    left=pg.evaluate("() => ({flip:window.__game.scene.pet.flipX, dir:window.__game.scene.petDir, x:window.__game.scene.pet.x})")
    print('moving left',left)
    check('somi unflipped when moving left', left['flip']==False, str(left))
    pg.screenshot(path=str(qa/'somi-flip-left.png'))
    check('console errors 0', not errs, ';'.join(errs[:3]))
    b.close()
print('FAILS',fails); raise SystemExit(1 if fails else 0)
