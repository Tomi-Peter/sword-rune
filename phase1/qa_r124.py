import threading,http.server,functools,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path.home()/'workspace/sword-rune/deploy';qa=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1';fails=[]
def check(n,c,d=''):
 print(('PASS' if c else 'FAIL'),n,d)
 if not c:fails.append(n)
keys="foe-moon-hound foe-citadel-knight foe-silver-statue foe-moon-weaver boss-lunar-sovereign foe-coral-beast foe-star-jelly foe-trench-crab foe-star-shark foe-trench-guide boss-trench-nahar".split()
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h,tag in [(390,844,'390x844'),(390,720,'390x720'),(360,640,'360x640'),(844,390,'844x390')]:
  pg=b.new_page(viewport={'width':w,'height':h});errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  pg.goto(url);pg.wait_for_function('window.__game!==undefined',timeout=90000);pg.wait_for_timeout(1500)
  info=pg.evaluate("""(keys)=>{const s=window.__game.scene;return{
   textures:keys.map(k=>s.textures.exists(k)),
   fallback:s.resolveSpriteKey('foe-moon-hound'),
   nav:document.querySelectorAll('.navBtn').length,
   profileBg:getComputedStyle(document.getElementById('profile')).backgroundImage,
   overflow:document.documentElement.scrollWidth-innerWidth}}""",keys)
  print(tag,info)
  check(f'{tag} 11 textures',all(info['textures']))
  check(f'{tag} 6 tabs',info['nav']==6)
  check(f'{tag} no h-overflow',info['overflow']<=1)
  if tag=='390x844':
   pg.screenshot(path=str(qa/'bstage5-r124-field.png'))
   for nav,name in [('hero','character'),('bag','bag'),('party','party'),('quest','quest'),('settings','settings')]:
    pg.click(f'[data-nav={nav}]');pg.wait_for_timeout(700);pg.screenshot(path=str(qa/f'bstage5-r124-{name}.png'))
   pg.evaluate("()=>{const s=window.__game.scene;s.heroTab='skill';s.showHeroPanel()}")
   pg.wait_for_timeout(800);pg.screenshot(path=str(qa/'bstage5-r124-skill.png'))
   pg.evaluate("()=>{const s=window.__game.scene;Object.assign(s.save,{level:80,autoHunt:false});s.mapTab='world';s.showFullMap()}")
   pg.wait_for_timeout(700);pg.screenshot(path=str(qa/'bstage5-r124-map.png'))
   pg.evaluate("""()=>{const s=window.__game.scene;Object.assign(s.save,{level:120,autoHunt:false});
     const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);poi.monsterId='citadelBoss';s.startBattle(poi)}""")
   pg.wait_for_timeout(2500);pg.screenshot(path=str(qa/'bstage5-r124-battle-citadel.png'))
   pg.evaluate("""()=>{const s=window.__game.scene;s.endBattleCleanup?.();const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);poi.monsterId='trenchBoss';s.startBattle(poi)}""")
   pg.wait_for_timeout(2500);pg.screenshot(path=str(qa/'bstage5-r124-battle-trench.png'))
  check(f'{tag} console 0',not errs,';'.join(errs[:3]))
  pg.close()
 b.close()
print('FAILS',fails);raise SystemExit(1 if fails else 0)
