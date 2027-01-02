import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path.home()/'workspace/sword-rune/deploy'; qa=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'; fails=[]
def check(n,c,d=''):
    print(('PASS' if c else 'FAIL'),n,d)
    if not c: fails.append(n)
keys=["foe-ember-spirit","foe-spark-imp","foe-molten-golem","foe-anvil-guardian","foe-forge-foreman","boss-forge-colossus","foe-lightning-spirit","foe-lightning-rod-statue","foe-storm-falcon","foe-gale-titan","foe-thunder-drummer","boss-eye-of-storm","foe-judgement-eye","foe-prime-hound","foe-rune-statue","foe-oath-knight","foe-star-priest","boss-prime-rune-lord","boss-astel-shadow","boss-chaos-echo"]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h,tag in [(390,844,'390x844'),(390,720,'390x720'),(360,640,'360x640')]:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(1200)
        info=pg.evaluate("""(keys)=>{const s=window.__game.scene;
          const nav=[...document.querySelectorAll('.navBtn')];
          return {textures:keys.map(k=>s.textures.exists(k)),nav:nav.length,
            navLabels:nav.map(n=>n.textContent.trim()),
            overflow:document.documentElement.scrollWidth-innerWidth};}""",keys)
        print(tag,info)
        check(f'{tag} 20 textures',all(info['textures']))
        check(f'{tag} 6 tabs',info['nav']==6,str(info['navLabels']))
        check(f'{tag} no h-overflow',info['overflow']<=1)
        pg.click('[data-nav=bag]')
        pg.wait_for_timeout(600); pg.screenshot(path=str(qa/f'bstage2-r121-{tag}-bag.png'))
        pg.evaluate("()=>{const s=window.__game.scene;Object.assign(s.save,{level:150,autoHunt:false});s.mapTab='world';s.showFullMap()}")
        pg.wait_for_timeout(600); pg.screenshot(path=str(qa/f'bstage2-r121-{tag}-map.png'))
        check(f'{tag} console 0',not errs,';'.join(errs[:3]))
        pg.close()
    # battle screenshot with a Batch2 monster
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(1200)
    pg.evaluate("""()=>{const s=window.__game.scene;Object.assign(s.save,{level:150,autoHunt:false});
      const poi=s.pois.find(p=>p.kind==='monster'&&p.alive); poi.monsterId='forgeBoss'; s.startBattle(poi);}""")
    pg.wait_for_timeout(2000); pg.screenshot(path=str(qa/'monsters-batch2-battle.png'))
    check('battle console 0',not errs,';'.join(errs[:3]))
    b.close()
print('FAILS',fails); raise SystemExit(1 if fails else 0)
