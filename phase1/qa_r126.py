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
keys="foe-forest-wolf foe-forest-shroom boss-forest-ent foe-forest-plant bg-citadel bg-trench bg-forge bg-storm bg-temple obj-moon-crystal obj-coral-pearl obj-anvil obj-storm-rod obj-temple-pillar prop-chest-moon".split()
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h,tag in [(390,844,'390x844'),(390,720,'390x720'),(360,640,'360x640'),(844,390,'844x390')]:
  pg=b.new_page(viewport={'width':w,'height':h});errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  pg.goto(url);pg.wait_for_function('window.__game!==undefined',timeout=90000);pg.wait_for_timeout(1500)
  info=pg.evaluate("""(keys)=>{const s=window.__game.scene;return{
   textures:keys.map(k=>s.textures.exists(k)),
   nav:document.querySelectorAll('.navBtn').length,
   overflow:document.documentElement.scrollWidth-innerWidth}}""",keys)
  print(tag,info)
  check(f'{tag} 15 textures',all(info['textures']))
  check(f'{tag} 6 tabs',info['nav']==6)
  check(f'{tag} no h-overflow',info['overflow']<=1)
  if tag=='390x844':
   for y,name in [(10960,'citadel'),(13300,'forge'),(15640,'temple')]:
    pg.evaluate(f"""()=>{{const s=window.__game.scene;Object.assign(s.save,{{level:200,autoHunt:false,x:780,y:{y}}});s.hero.setPosition(780,{y});s.moveTarget=null;s.cameras.main.centerOn(780,{y})}}""")
    pg.wait_for_timeout(900);pg.screenshot(path=str(qa/f'r126-{name}.png'))
   pg.evaluate("""()=>{const s=window.__game.scene;Object.assign(s.save,{level:30,autoHunt:false,hp:99999});
     const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);poi.monsterId='forestBoss';s.startBattle(poi)}""")
   pg.wait_for_timeout(2500);pg.screenshot(path=str(qa/'r126-forest-boss-battle.png'))
  check(f'{tag} console 0',not errs,';'.join(errs[:3]))
  pg.close()
 b.close()
print('FAILS',fails);raise SystemExit(1 if fails else 0)
