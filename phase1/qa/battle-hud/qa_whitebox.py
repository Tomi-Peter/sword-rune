import functools,http.server,json,os,threading,time
from playwright.sync_api import sync_playwright
DIST=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/dist')
BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=DIST)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
MEAS="""()=>{const imgs=[...document.querySelectorAll('#profile img[data-b-asset],#topRight img[data-b-asset],#nav img[data-b-asset]')];
return{btn:document.getElementById('titleStart').textContent,disabled:document.getElementById('titleStart').disabled,
essential:imgs.length,realArt:imgs.filter(i=>i.complete&&i.naturalWidth>1).length,
visiblePlaceholder:imgs.filter(i=>!(i.complete&&i.naturalWidth>1)&&getComputedStyle(i).opacity!=='0').length,
whiteSrc:imgs.filter(i=>i.src.includes('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC')).length}}"""
res={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 ctx=b.new_context(service_workers='block',viewport={'width':360,'height':674},is_mobile=True,has_touch=True,record_video_dir=OUT,record_video_size={'width':360,'height':674})
 p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 def route(route):
  u=route.request.url
  if '/assets-b/' in u:
   if 'core' in u: time.sleep(4)  # simulate slow LTE core pack
   fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn)
   return route.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else route.fulfill(status=404,body='')
  return route.continue_()
 p.route('**/*',route)
 p.goto(URL,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_timeout(6000); res['duringCoreDelay']=p.evaluate(MEAS)
 p.screenshot(path=os.path.join(OUT,'whitebox-after-delay-title.png'))
 p.wait_for_function("document.getElementById('titleStart')&&!document.getElementById('titleStart').disabled",timeout=90000)
 res['atReady']=p.evaluate(MEAS)
 p.evaluate("document.getElementById('titleStart').click()")
 frames=[]
 for i in range(10):
  p.wait_for_timeout(300); frames.append(p.evaluate(MEAS))
 res['entryFrames']=frames
 p.screenshot(path=os.path.join(OUT,'whitebox-after-entry-360x674.png'))
 res['pageErrors']=errs
 vid=p.video;ctx.close()
 if vid: vid.save_as(os.path.join(OUT,'whitebox-after-360x674.webm'))
 b.close()
print(json.dumps(res,ensure_ascii=False,indent=1))
open(os.path.join(OUT,'whitebox-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
