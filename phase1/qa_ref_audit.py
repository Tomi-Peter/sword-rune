import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
SCREENS=[('hero-stats',"s.heroTab='stats';s.showHeroPanel()"),('hero-class',"s.heroTab='class';s.classDetail=null;s.showHeroPanel()"),
('hero-skill',"s.heroTab='skill';s.showHeroPanel()"),('bag',"s.showBagPanel()"),('party',"s.showPartyPanel()"),
('quest-main',"s.questTab='main';s.showQuestPanel()"),('quest-travel',"s.questTab='travel';s.showQuestPanel()"),
('map-region',"s.mapTab='region';s.showFullMap()"),('map-world',"s.mapTab='world';s.showFullMap()"),
('online',"s.showOnlinePanel()"),('settings',"s.showSettingsPanel()")]
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8805),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); report={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for vpname,vp in [('390x844',{'width':390,'height':844}),('390x720',{'width':390,'height':720})]:
            ctx=await b.new_context(viewport=vp,is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8805/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(300)
            await page.evaluate("window.__game.grant({level:35,quest:'done',lighthouseLit:true,gold:99999,clearedBosses:{forest:true,desert:true}})")
            report[vpname]={}
            for name,code in SCREENS:
                m=await page.evaluate("""async(code)=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
                  const s=window.__game.scene; eval(code); await sleep(350);
                  const mb=document.getElementById('modalBody'), modal=document.getElementById('modal');
                  const btns=[...modal.querySelectorAll('button')].filter(x=>x.offsetParent!==null);
                  const heights=btns.map(x=>Math.round(x.getBoundingClientRect().height));
                  const title=document.getElementById('modalTitle');
                  return {overflowX:mb.scrollWidth-mb.clientWidth,scrollY:mb.scrollHeight-mb.clientHeight,
                    modalH:Math.round(modal.getBoundingClientRect().height),
                    titleFs:getComputedStyle(title).fontSize,
                    btnMax:Math.max(0,...heights),btnCount:btns.length,
                    docOverflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth}}""",code)
                report[vpname][name]=m
                await page.screenshot(path=f'{OUT}/ref-{vpname}-{name}.png')
            report[vpname]['errors']=errs
            await ctx.close()
        await b.close()
    print(json.dumps(report,ensure_ascii=False,indent=1))
    open(f'{OUT}/ref-audit-results.json','w').write(json.dumps(report,ensure_ascii=False,indent=1))
asyncio.run(main())
