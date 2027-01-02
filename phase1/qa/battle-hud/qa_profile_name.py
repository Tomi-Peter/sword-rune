import functools,http.server,os,threading,json
from playwright.sync_api import sync_playwright
ROOT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/integrated');BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b');OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
res={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for name,(w,h) in {'360x674':(360,674),'360x730':(360,730),'390x844':(390,844)}.items():
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  def route(r):
   u=r.request.url
   if '/assets-b/' in u:
    fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn)
    return r.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else r.fulfill(status=404,body='')
   if '/phase1/qa/integrated/' in u:
    rel=u.split('/phase1/qa/integrated/')[-1].split('?')[0];path=os.path.join(ROOT,rel)
    return r.fulfill(path=path) if os.path.isfile(path) else r.fulfill(status=404,body='')
   return r.continue_()
  p.route('**/*',route);p.goto(f'http://127.0.0.1:{srv.server_address[1]}/execution.html',wait_until='domcontentloaded',timeout=60000)
  p.wait_for_function("document.getElementById('titleStart')&&!document.getElementById('titleStart').disabled",timeout=60000)
  for _ in range(20):
   if p.evaluate("(()=>{const e=document.getElementById('profileInfo');return e&&e.getBoundingClientRect().width>0})()"): break
   box=p.locator('#titleStart').bounding_box()
   if box: p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
   p.wait_for_timeout(1000)
  p.wait_for_timeout(2500)
  res[name]=p.evaluate("""()=>{const g=s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return{text:e.textContent.trim(),size:c.fontSize,weight:c.fontWeight,rect:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)}};return{plate:g('#profileInfo'),name:g('#heroName'),power:g('#power'),lv:g('#lvBadge')}}""")
  res[name]['errors']=errs
  p.screenshot(path=os.path.join(OUT,f'profile-name-{name}.png'),clip={'x':0,'y':0,'width':230,'height':105})
  p.close()
 b.close()
srv.shutdown();print(json.dumps(res,ensure_ascii=False,indent=1));open(os.path.join(OUT,'profile-name-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
