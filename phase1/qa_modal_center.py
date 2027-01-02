import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8803),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for name,vp in [('390x844',{'width':390,'height':844}),('390x720',{'width':390,'height':720}),('844x390',{'width':844,'height':390})]:
            ctx=await b.new_context(viewport=vp,is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8803/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(700)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(300)
            res={}
            for panel,fn in [('hero','showHeroPanel'),('bag','showBagPanel'),('party','showPartyPanel'),
                             ('quest','showQuestPanel'),('map','showMapPanel'),('online','showOnlinePanel'),
                             ('settings','showSettingsPanel')]:
                await page.evaluate(f'window.__game.scene.{fn}()'); await page.wait_for_timeout(200)
                res[panel]=await page.evaluate("""()=>{const r=document.getElementById('modal').getBoundingClientRect();
                  const nav=document.querySelector('nav').getBoundingClientRect();
                  return {top:r.top,bottom:r.bottom,height:r.height,center:r.top+r.height/2,
                          navTop:nav.top,usableCenter:nav.top/2,overflowX:document.documentElement.scrollWidth-innerWidth}}""")
                if name=='390x844' and panel=='quest':
                    await page.screenshot(path=f'{OUT}/modal-center-quest.png')
            # dialogue + item sheet
            await page.evaluate("""()=>{const d=document.getElementById('dialogue');d.style.display='block';
              document.getElementById('dlgName').textContent='리아';document.getElementById('dlgText').textContent='대화창 중앙 정렬 확인';}""")
            await page.wait_for_timeout(150)
            res['dialogue']=await page.evaluate("""()=>{const r=document.getElementById('dialogue').getBoundingClientRect();
              const nav=document.querySelector('nav').getBoundingClientRect();
              return {top:r.top,bottom:r.bottom,height:r.height,center:r.top+r.height/2,navTop:nav.top,usableCenter:nav.top/2}}""")
            checks[name]={'panels':res,'errors':errs}
            await ctx.close()
        await b.close()
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    for name,c in checks.items():
        assert not c['errors'], (name,c['errors'])
        for panel,r in c['panels'].items():
            assert abs(r['center']-r['usableCenter'])<=2, (name,panel,r)
            assert r['top']>=-1 and r['bottom']<=r['navTop']+1, (name,panel,r)
    print('PASS')
asyncio.run(main())
