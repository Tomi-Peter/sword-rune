import functools,http.server,json,os,threading,time
from playwright.sync_api import sync_playwright
DIST=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/dist')
BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=DIST))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
AUDIT="""()=>{const imgs=[...document.images].filter(i=>i.offsetParent!==null||getComputedStyle(i).position==='fixed');
const vis=imgs.filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(i).opacity!=='0'&&getComputedStyle(i).visibility!=='hidden'});
return{images:vis.length,broken:vis.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.alt||i.src.slice(0,60)),
placeholder:vis.filter(i=>i.naturalWidth<=1).length,hiddenArt:imgs.filter(i=>i.dataset.bAsset&&i.naturalWidth>1&&getComputedStyle(i).opacity==='0').length,
white:vis.filter(i=>i.src.includes('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC')).length,
overflowX:document.documentElement.scrollWidth-innerWidth}}"""
res={'menus':{},'classes':{}}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 ctx=b.new_context(service_workers='block',viewport={'width':360,'height':674},is_mobile=True,has_touch=True,record_video_dir=OUT,record_video_size={'width':360,'height':674})
 for visit in ('first','revisit'):
  p=ctx.new_page();errs=[];reqs=[]
  p.on('pageerror',lambda e:errs.append(str(e)))
  def route(route):
   u=route.request.url
   if '/assets-b/' in u:
    fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn);reqs.append(fn)
    return route.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else route.fulfill(status=404,body='')
   return route.continue_()
  p.route('**/*',route);t0=time.time()
  p.goto(URL,wait_until='domcontentloaded',timeout=60000)
  p.wait_for_function("document.getElementById('titleStart')&&document.getElementById('titleStart').textContent.includes('모험 시작')",timeout=90000)
  ready=round((time.time()-t0)*1000)
  marks=p.evaluate("()=>{const m={};for(const e of performance.getEntriesByType('mark'))m[e.name]=Math.round(e.startTime);return m}")
  p.evaluate("document.getElementById('titleStart').click()");p.wait_for_timeout(800)
  frames=[p.evaluate(AUDIT) for _ in range(5)]
  res[visit]={'imgs':p.evaluate("""()=>[...document.querySelectorAll('#profile img[data-b-asset],#topRight img[data-b-asset],#nav img[data-b-asset]')].map(i=>[i.dataset.bAsset,i.naturalWidth,i.src.length,i.complete])"""),'readyMs':ready,'marks':marks,'coreReqs':sorted(set(r for r in reqs if r.startswith('core'))),
   'whiteFrames':sum(1 for f in frames if f['white']>0),'placeholderFrames':sum(1 for f in frames if f['placeholder']>0),
   'pageErrors':errs}
  if visit=='first':
   for nav in ('hero','bag','party','quest','settings'):
    p.evaluate(f"document.querySelector('[data-nav=\"{nav}\"]').click()");p.wait_for_timeout(900)
    res['menus'][nav]=p.evaluate(AUDIT)
    p.screenshot(path=os.path.join(OUT,f'classperf-menu-{nav}-360x674.png'))
   # class tab, 4 jobs x 3 stages
   p.evaluate("document.querySelector('[data-nav=\"hero\"]').click()");p.wait_for_timeout(600)
   p.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='직업·전직').click()");p.wait_for_timeout(600)
   for cls in ('swordsman','mage','guardian','archer'):
    p.evaluate(f"document.querySelector('[data-pick-class=\"{cls}\"]').click()");p.wait_for_timeout(400)
    res['classes'][cls]=p.evaluate("""()=>[...document.querySelectorAll('.advCard')].map(c=>{const i=c.querySelector('img.ic2');
     return{stage:c.dataset.stage,name:c.dataset.advCard,img:!!i,natural:i?[i.naturalWidth,i.naturalHeight]:null,
     rect:i?(()=>{const r=i.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height)]})():null,
     badgeMark:!!c.querySelector('.stageMark')}})""")
    p.screenshot(path=os.path.join(OUT,f'classperf-class-{cls}-360x674.png'))
  p.close()
 vid=ctx.pages
 ctx.close();b.close()
print(json.dumps(res,ensure_ascii=False,indent=1))
open(os.path.join(OUT,'class-perf-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
