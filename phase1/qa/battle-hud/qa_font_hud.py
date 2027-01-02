import functools,http.server,json,os,threading,time
from playwright.sync_api import sync_playwright
ROOT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/integrated')
BROOT=os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT=os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/execution.html'
CS="""(sel)=>{const e=document.querySelector(sel);if(!e)return null;const c=getComputedStyle(e);const r=e.getBoundingClientRect();return{text:e.textContent.trim().slice(0,30),font:c.fontFamily.split(',')[0],size:c.fontSize,weight:c.fontWeight,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}}"""
res={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for name,(w,hh) in {'360x674':(360,674),'360x730':(360,730),'390x844':(390,844)}.items():
  for mode in ['normal','fontfail']:
   if mode=='fontfail' and name!='360x674': continue
   p=b.new_page(viewport={'width':w,'height':hh},is_mobile=True,has_touch=True)
   errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   def route(route):
    u=route.request.url
    if mode=='fontfail' and 'pretendard' in u: return route.abort()
    if '/assets-b/' in u:
     fn=u.split('/assets-b/')[-1].split('?')[0];path=os.path.join(BROOT,fn)
     return route.fulfill(path=path,content_type='text/javascript') if os.path.isfile(path) else route.fulfill(status=404,body='')
    if 'raw.githubusercontent.com' in u and '/phase1/qa/integrated/' in u:
     rel=u.split('/phase1/qa/integrated/')[-1].split('?')[0];path=os.path.join(ROOT,rel)
     return route.fulfill(path=path) if os.path.isfile(path) else route.fulfill(status=404,body='')
    return route.continue_()
   p.route('**/*',route)
   t0=time.time();p.goto(URL,wait_until='domcontentloaded',timeout=60000)
   p.wait_for_function("document.getElementById('titleStart')&&!document.getElementById('titleStart').disabled",timeout=60000)
   ready=round(time.time()-t0,2)
   box=p.locator('#titleStart').bounding_box();p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2);p.wait_for_timeout(3000)
   menus={}
   for idx,label in enumerate(['adventure','character','bag','companion','quest','settings']):
    p.locator('.navBtn').nth(idx).click(timeout=5000);p.wait_for_timeout(800)
    menus[label]=p.evaluate("""(cs)=>{const f=eval(cs);return{title:f('#modalTitle'),section:f('.sr-section-title,.heroG3 .secT'),body:f('#modal p,.psub,.pnote,.desc'),btn:f('#modal button'),overflowX:document.documentElement.scrollWidth-innerWidth,clipped:[...document.querySelectorAll('#modal *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX==='hidden').slice(0,3).map(e=>e.textContent.trim().slice(0,30))}}""",CS)
    if mode=='normal': p.screenshot(path=os.path.join(OUT,f'fontfix-{label}-{name}.png'))
   hud=p.evaluate("""(cs)=>{const f=eval(cs);const atb=[...document.querySelectorAll('#atbTrack .atbUnit,#atbTrack>*')].map(e=>{const i=e.querySelector('.atbIcon'),bd=e.querySelector('.atbBadge');if(!i||!bd)return null;const a=i.getBoundingClientRect(),c=bd.getBoundingClientRect();return{icon:[a.x,a.y,a.width,a.height].map(Math.round),badge:[c.x,c.y,c.width,c.height].map(Math.round),overlap:!(a.right<=c.left||c.right<=a.left||a.bottom<=c.top||c.bottom<=a.top)}}).filter(Boolean);
   return{hero:f('#heroName'),power:f('#power'),gold:f('#goldPill'),quest:f('#questTitle'),nav:f('.navBtn'),navActive:f('.navBtn.active'),body:f('body'),fontCheck:document.fonts.check('600 12px "Pretendard Variable"'),atb,overflowX:document.documentElement.scrollWidth-innerWidth,weights:[...new Set([...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.textContent.trim()).map(e=>getComputedStyle(e).fontWeight))]}}""",CS)
   if mode=='normal':
    p.evaluate("document.body.classList.add('battle');const bu=document.getElementById('battleUi');if(bu)bu.style.display='block'")
    p.wait_for_timeout(500);p.screenshot(path=os.path.join(OUT,f'fontfix-battle-{name}.png'))
   res[f'{name}-{mode}']={'readySec':ready,'menus':menus,'hud':hud,'pageErrors':errs}
   p.close()
 b.close()
srv.shutdown();print(json.dumps(res,ensure_ascii=False,indent=1))
open(os.path.join(OUT,'font-hud-qa.json'),'w').write(json.dumps(res,ensure_ascii=False,indent=1))
