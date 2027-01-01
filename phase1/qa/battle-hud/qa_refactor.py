import functools,http.server,json,os,threading,time
from playwright.sync_api import sync_playwright
DIST=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/dist')
BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=DIST)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
MEAS="""()=>{const R=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{rect:[r.x,r.y,r.width,r.height].map(Math.round),display:c.display,size:c.fontSize,weight:c.fontWeight}};
const hn=document.getElementById('heroName'),pi=document.getElementById('profileInfo').getBoundingClientRect(),hr=hn.getBoundingClientRect();
const prof=R('profile'),atb=R('atbWrap');
return{heroName:R('heroName'),heroInside:hr.left>=pi.left&&hr.right<=pi.right+1&&hr.top>=pi.top&&hr.bottom<=pi.bottom,
profile:prof,atb:atb,atbBelowProfile:atb&&prof?atb.rect[1]>=prof.rect[1]+prof.rect[3]:null,
atbGap:atb&&prof?Math.round(atb.rect[1]-(prof.rect[1]+prof.rect[3])):null,
styleBlocks:document.querySelectorAll('style').length,
whitePlaceholders:[...document.querySelectorAll('img[data-b-asset]')].filter(i=>!i.classList.contains('b-loaded')&&getComputedStyle(i).opacity!=='0').length,
loadedB:[...document.querySelectorAll('img[data-b-asset].b-loaded')].length,
overflowX:document.documentElement.scrollWidth-innerWidth,
weights:[...new Set([...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.textContent.trim()).map(e=>getComputedStyle(e).fontWeight))].sort(),
navY:[...document.querySelectorAll('.navBtn')].map(e=>Math.round(e.getBoundingClientRect().y))}}"""
res={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for name,(w,hh) in {'360x674':(360,674),'360x730':(360,730),'390x844':(390,844)}.items():
  ctx=b.new_context(service_workers='block',viewport={'width':w,'height':hh},is_mobile=True,has_touch=True,
    record_video_dir=OUT if name=='360x674' else None,record_video_size={'width':w,'height':hh} if name=='360x674' else None)
  p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  def route(route):
   u=route.request.url
   if '/assets-b/' in u:
    fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn)
    return route.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else route.fulfill(status=404,body='')
   return route.continue_()
  p.route('**/*',route)
  t0=time.time();p.goto(URL,wait_until='domcontentloaded',timeout=60000)
  p.wait_for_function("document.getElementById('titleStart')&&!document.getElementById('titleStart').disabled",timeout=90000)
  ready=round(time.time()-t0,2)
  p.screenshot(path=os.path.join(OUT,f'refactor-title-{name}.png'))
  p.evaluate("document.getElementById('titleStart').click()");p.wait_for_timeout(1500)
  p.screenshot(path=os.path.join(OUT,f'refactor-adventure-{name}.png'))
  adv=p.evaluate(MEAS)
  # boss battle
  p.wait_for_function("window.__game&&window.__game.scene",timeout=30000)
  p.evaluate("""()=>{const s=window.__game.scene;const poi=s.pois.find(x=>x.kind==='boss'&&x.alive)||s.pois.find(x=>x.kind==='boss');s.hero.setPosition(poi.x,poi.y+120);window.__poi=poi}""")
  p.wait_for_timeout(1000);p.evaluate("window.__game.scene.startBattle(window.__poi)")
  samples=[]
  for i in range(12):
   p.wait_for_timeout(500)
   samples.append(p.evaluate("""()=>{const s=window.__game.scene;const ov=(a,b)=>!(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
   const hero={x:s.hero.x-34,y:s.hero.y-74,w:68,h:104};const hud=s.hudWorldBoxes();
   return{inBattle:s.inBattle,foes:s.foes.filter(f=>!f.dead).map(f=>{const nb={x:f.name.x-f.name.width/2,y:f.name.y,w:f.name.width,h:41};
    return{name:f.def.name,overlapHero:ov(nb,hero),overlapHud:hud.some(b=>ov(nb,b)),labelDy:f.labelDy}})}}"""))
  p.screenshot(path=os.path.join(OUT,f'refactor-battle-{name}.png'))
  bat=p.evaluate(MEAS)
  res[name]={'readySec':ready,'adventure':adv,'battle':bat,'bossSamples':samples,'pageErrors':errs}
  vid=p.video;ctx.close()
  if vid and name=='360x674':
   try: vid.save_as(os.path.join(OUT,'refactor-boss-360x674.webm'))
   except Exception as e: res[name]['videoError']=str(e)
 b.close()
srv.shutdown()
open(os.path.join(OUT,'refactor-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
print(json.dumps(res,ensure_ascii=False,indent=1)[:4000])
