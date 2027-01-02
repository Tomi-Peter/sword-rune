import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]
def check(n,c,d=''):
    print(('PASS' if c else 'FAIL'),n,d)
    if not c: fails.append(n)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(1200)
    keys=['foe-slime-b','foe-shroom-b','foe-wolf-b','foe-goblin-b','foe-plant-b','foe-skeleton-b',
          'boss-ent-b','boss-golem-b','boss-abyss-b','boss-ice-golem-b','boss-sand-lich-b']
    info=pg.evaluate("""(keys)=>{const s=window.__game.scene;
      return {textures:keys.map(k=>s.textures.exists(k)),
        resolved:keys.map(k=>s.resolveSpriteKey(k)),
        fallback:s.resolveSpriteKey('foe-nonexistent-b'),
        poiSprites:s.pois.filter(p=>p.monsterId).slice(0,20).map(p=>p.sprite.getData('charKey'))};}""",keys)
    print(info)
    check('11 textures loaded',all(info['textures']))
    check('11 keys resolve to -b',info['resolved']==keys)
    check('missing -b falls back',info['fallback']=='foe-nonexistent')
    pg.screenshot(path=str(qa/'monsters-batch1-field.png'))
    # start a field battle against the nearest monster poi
    pg.evaluate("""()=>{const s=window.__game.scene;
      const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);
      s.startBattle(poi);}""")
    pg.wait_for_timeout(1800)
    pg.screenshot(path=str(qa/'monsters-batch1-battle.png'))
    check('console 0',not errs,';'.join(errs[:3]))
    b.close()
print('FAILS',fails)
raise SystemExit(1 if fails else 0)
