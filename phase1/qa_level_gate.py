import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8801),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8801/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        checks['gate']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.grant({level:19,quest:'done',lighthouseLit:true,clearedBosses:{forest:true,desert:true,snow:true}});
          const before={x:Math.round(s.hero.x),y:Math.round(s.hero.y),region:s.currentRegion().id};
          s.travelTo('dungeon'); await sleep(300);
          const toast=document.getElementById('toast').textContent;
          const after={x:Math.round(s.hero.x),y:Math.round(s.hero.y),region:s.currentRegion().id};
          s.startDungeon(0,false); await sleep(300);
          const toast2=document.getElementById('toast').textContent;
          const objective=s.mainObjectiveText();
          g.grant({level:40}); s.travelTo('dungeon'); await sleep(300);
          const okRegion=s.currentRegion().id;
          return {before,after,toast,toast2,objective,okRegion,inBattle:s.inBattle}}""")
        await page.screenshot(path=f'{OUT}/level-gate-dungeon.png')
        checks['errors']=errs
        await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    g=checks['gate']
    assert g['before']['region']==g['after']['region']!='dungeon'
    assert '입장 불가' in g['toast'] and 'Lv.40' in g['toast']
    assert '입장 불가' in g['toast2']
    assert g['okRegion']=='dungeon'
    assert not checks['errors']
    print('PASS')
asyncio.run(main())
