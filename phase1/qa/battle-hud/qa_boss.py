import functools,http.server,json,os,threading
from playwright.sync_api import sync_playwright
ROOT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/integrated')
BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/execution.html?qa=1'
res={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 ctx=b.new_context(viewport={'width':360,'height':674},is_mobile=True,has_touch=True,record_video_dir=OUT,record_video_size={'width':360,'height':674})
 p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 def route(route):
  u=route.request.url
  if '/assets-b/' in u:
   fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn)
   return route.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else route.fulfill(status=404,body='')
  if 'raw.githubusercontent.com' in u and '/phase1/qa/integrated/' in u:
   rel=u.split('/phase1/qa/integrated/')[-1].split('?')[0];path=os.path.join(ROOT,rel)
   return route.fulfill(path=path) if os.path.isfile(path) else route.fulfill(status=404,body='')
  return route.continue_()
 p.route('**/*',route)
 p.goto(URL,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_function("document.getElementById('titleStart')&&!document.getElementById('titleStart').disabled",timeout=60000)
 p.evaluate("document.getElementById('titleStart')?.click()");p.wait_for_timeout(3000)
 p.wait_for_function("window.__game&&window.__game.scene",timeout=30000)
 info=p.evaluate("""()=>{const s=window.__game.scene;const poi=s.pois.find(x=>x.kind==='boss'&&x.alive)||s.pois.find(x=>x.kind==='boss');
   if(!poi)return{error:'no boss poi',kinds:s.pois.map(x=>x.kind)};
   s.hero.setPosition(poi.x,poi.y+120);window.__poi=poi;
   return{poi:{x:poi.x,y:poi.y,monsterId:poi.monsterId}};}""")
 p.wait_for_timeout(1200);p.evaluate("window.__game.scene.startBattle(window.__poi)");p.wait_for_timeout(2500)
 meas=p.evaluate("""()=>{const s=window.__game.scene;const ov=(a,b)=>!(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
  const hero={x:s.hero.x-34,y:s.hero.y-74,w:68,h:104};
  return{inBattle:s.inBattle,hero:{x:Math.round(s.hero.x),y:Math.round(s.hero.y)},foes:s.foes.map(f=>{const nb={x:f.name.x-f.name.width/2,y:f.name.y,w:f.name.width,h:f.name.height};
   return{name:f.name.text,def:f.def.name,boss:!!f.def.boss,home:[Math.round(f.homeX),Math.round(f.homeY)],labelDy:f.labelDy,nameBox:{x:Math.round(nb.x),y:Math.round(nb.y),w:Math.round(nb.w),h:Math.round(nb.h)},nameOverlapsHero:ov(nb,hero),hpBarY:Math.round(f.homeY+32+(f.labelDy||0)),shadow:f.shadow?{x:Math.round(f.shadow.x),y:Math.round(f.shadow.y),w:Math.round(f.shadow.width),alpha:f.shadow.alpha,visible:f.shadow.visible}:null,spriteY:Math.round(f.sprite.y),spriteAlpha:f.sprite.alpha}}),
  atb:[...document.querySelectorAll('#atbTrack .atbUnit')].map(e=>{const i=e.querySelector('.atbIcon').getBoundingClientRect(),c=e.querySelector('.atbBadge').getBoundingClientRect();return{icon:[i.x,i.y,i.width,i.height].map(Math.round),badge:[c.x,c.y,c.width,c.height].map(Math.round),badgeInsideIcon:c.left>=i.left-1&&c.top>=i.top-1}}),
  titleWeight:(()=>{const e=document.querySelector('#modalTitle');return e?getComputedStyle(e).fontWeight:null})(),
  heroName:(()=>{const e=document.getElementById('heroName'),c=getComputedStyle(e),r=e.getBoundingClientRect(),pi=document.getElementById('profileInfo').getBoundingClientRect();return{size:c.fontSize,weight:c.fontWeight,rect:[r.x,r.y,r.width,r.height].map(Math.round),profile:[pi.x,pi.y,pi.width,pi.height].map(Math.round),inside:r.left>=pi.left&&r.right<=pi.right+1&&r.top>=pi.top&&r.bottom<=pi.bottom}})()};}""")
 p.screenshot(path=os.path.join(OUT,'boss-after-360x674.png'))
 # let battle run for hit effects
 samples=[]
 for _ in range(48):
  samples.append(p.evaluate("""()=>{const s=window.__game.scene;const ov=(a,b)=>!(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);const hero={x:s.hero.x-34,y:s.hero.y-74,w:68,h:104};return s.foes.map(f=>{const nb={x:f.name.x-f.name.width/2,y:f.name.y,w:f.name.width,h:f.name.height+14};return{name:f.name.text,overlap:ov(nb,hero),nameY:Math.round(f.name.y),spriteY:Math.round(f.sprite.y),shadowY:f.shadow?Math.round(f.shadow.y):null,alpha:f.sprite.alpha}})}"""))
  p.wait_for_timeout(250)
 p.screenshot(path=os.path.join(OUT,'boss-hit-360x674.png'))
 meas2=p.evaluate("()=>{const s=window.__game.scene;return{inBattle:s.inBattle,foeHp:s.foes.map(f=>Math.round(f.hp)),heroHp:Math.round(s.save.hp)}}")
 res={'info':info,'meas':meas,'after6s':meas2,'samples':samples,'sampleCount':len(samples),'overlapSamples':sum(1 for sm in samples for f in sm if f['overlap']),'pageErrors':errs}
 ctx.close();b.close()
srv.shutdown();print(json.dumps(res,ensure_ascii=False,indent=1))
open(os.path.join(OUT,'boss-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
