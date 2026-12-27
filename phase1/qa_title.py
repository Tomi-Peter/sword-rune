import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8811),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for name,vp in [('390x844',{'width':390,'height':844}),('360x640',{'width':360,'height':640}),
                        ('320x568',{'width':320,'height':568}),('844x390',{'width':844,'height':390})]:
            ctx=await b.new_context(viewport=vp,is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            # no ?qa=1: title must show; seed idle time via qa build on localhost first
            await page.goto('http://127.0.0.1:8811/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('window.__game.setIdleHours(1)')
            await page.goto('http://127.0.0.1:8811/')
            await page.wait_for_timeout(1800)
            res=await page.evaluate("""()=>{
              const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();
                return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right,
                        visible:getComputedStyle(e).display!=='none'&&b.width>0}};
              const modal=document.getElementById('modal');
              return {title:r('titleScreen'),logo:r('titleLogo'),hero:r('titleHero'),
                lighthouse:r('titleLighthouse'),somi:r('titleSomi'),features:r('titleFeatures'),
                start:r('titleStart'),hint:r('titleHint'),
                modalOpen:modal.style.display==='flex',
                overflowX:document.documentElement.scrollWidth-innerWidth,
                imgs:['titleBg','titleHero','titleLighthouse','titleSomi'].map(id=>{
                  const i=document.getElementById(id);return {id,ok:i.complete&&i.naturalWidth>0}})};
            }""")
            await page.screenshot(path=f'{OUT}/title-{name}.png')
            # start: title hides, idle modal then appears (not over title)
            await page.locator('#titleStart').click(); await page.wait_for_timeout(1100)
            res['afterStart']=await page.evaluate("""()=>({
              titleDisplay:getComputedStyle(document.getElementById('titleScreen')).display,
              modalOpen:document.getElementById('modal').style.display==='flex',
              modalTitle:document.getElementById('modalTitle').textContent})""")
            await page.locator('#idleClaim').click(); await page.wait_for_timeout(300)
            await page.locator('[data-nav="quest"]').click(); await page.wait_for_timeout(400)
            res['menu']=await page.evaluate("""()=>{const m=document.getElementById('modal').getBoundingClientRect();
              return {h:m.height,ratio:m.height/innerHeight,top:m.top,bottom:m.bottom}}""")
            await page.screenshot(path=f'{OUT}/title-menu80-{name}.png')
            checks[name]={'res':res,'errors':errs}
            await ctx.close()
        await b.close()
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    for name,c in checks.items():
        r=c['res']; assert not c['errors'],(name,c['errors'])
        assert r['title']['visible'] and r['start']['visible'],(name,r)
        assert all(i['ok'] for i in r['imgs']),(name,r['imgs'])
        assert r['modalOpen'] is False,(name,'idle modal over title')
        assert r['overflowX']<=0,(name,r['overflowX'])
        assert r['logo']['bottom']<=r['features']['y']+1,(name,'logo/features overlap')
        assert r['features']['bottom']<=r['start']['y']+1,(name,'features/start overlap')
        assert r['afterStart']['titleDisplay']=='none',(name,r['afterStart'])
        assert r['afterStart']['modalOpen'] and '방치' in r['afterStart']['modalTitle'],(name,r['afterStart'])
        assert abs(r['menu']['ratio']-0.8)<0.01,(name,r['menu'])
    print('PASS')
asyncio.run(main())
