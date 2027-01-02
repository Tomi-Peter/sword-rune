import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8799),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8799/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        checks['autoBtn']=await page.evaluate("""()=>{const r=document.getElementById('autoHuntHud').getBoundingClientRect();
          return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""")
        await page.screenshot(path=f'{OUT}/boss-sprite-autobtn-left.png')
        checks['snow']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.grant({level:35,quest:'done',lighthouseLit:true,clearedBosses:{forest:true,desert:true}});
          g.travel('snow'); await sleep(400); g.teleport(780,5450); await sleep(600);
          const boss=s.pois.find(p=>p.monsterId==='snowBoss');
          return {bossSprite:boss?.sprite?.texture?.key,hero:{x:Math.round(s.hero.x),y:Math.round(s.hero.y)}} }""")
        await page.screenshot(path=f'{OUT}/boss-sprite-ice-golem.png')
        checks['desert']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.travel('desert'); await sleep(400); g.teleport(780,4280); await sleep(600);
          const boss=s.pois.find(p=>p.monsterId==='desertBoss');
          return {bossSprite:boss?.sprite?.texture?.key} }""")
        await page.screenshot(path=f'{OUT}/boss-sprite-sand-lich.png')
        checks['errors']=errs
        await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    assert checks['autoBtn']['x']<40, 'auto button not left'
    assert checks['snow']['bossSprite'].startswith('boss-ice-golem')
    assert checks['desert']['bossSprite'].startswith('boss-sand-lich')
    assert not checks['errors'], checks['errors']
    print('PASS')
asyncio.run(main())
