import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8803),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for name,vp in [('390x844',{'width':390,'height':844}),('360x640',{'width':360,'height':640})]:
            ctx=await b.new_context(viewport=vp,is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8803/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(300)
            checks[name]=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const s=window.__game.scene; s.showHeroPanel(); await sleep(400);
              const cs=document.querySelector('.charStage').getBoundingClientRect();
              const sg=document.querySelector('.statGrid').getBoundingClientRect();
              const mb=document.getElementById('modalBody');
              return {char:{x:Math.round(cs.x),w:Math.round(cs.width)},info:{x:Math.round(sg.x),w:Math.round(sg.width)},
                overflowX:mb.scrollWidth-mb.clientWidth,scrollY:mb.scrollHeight-mb.clientHeight}}""")
            await page.screenshot(path=f'{OUT}/hero-layout-{name}.png')
            checks[name]['errors']=errs
            await ctx.close()
        await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    for v in checks.values():
        assert v['char']['x'] < v['info']['x'] and v['overflowX']<=0 and not v['errors']
    print('PASS')
asyncio.run(main())
