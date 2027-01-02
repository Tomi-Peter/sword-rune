import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
MEASURE="""()=>{const mb=document.getElementById('modalBody'),m=document.getElementById('modal');
 const btns=[...document.querySelectorAll('#modalBody button')].filter(b=>b.getBoundingClientRect().width>0);
 const hs=btns.map(b=>Math.round(b.getBoundingClientRect().height));
 return {scroll:mb.scrollHeight-mb.clientHeight,hOverflow:mb.scrollWidth-mb.clientWidth,
  modalH:Math.round(m.getBoundingClientRect().height),btnMaxH:hs.length?Math.max(...hs):0,
  textLen:mb.innerText.length,text:mb.innerText.replace(/\\n+/g,' | ').slice(0,400)}}"""
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8797),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for w,h in [(390,844),(390,720),(360,640)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8797/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(400)
            await page.evaluate("""()=>{const g=window.__game;
              g.grant({level:32,gold:9999,essence:99,quest:'done',lighthouseLit:true,clearedBosses:{forest:true},
                companions:{ria:{recruited:true,deployed:true,plus:0,hp:999},
                            kai:{recruited:true,deployed:true,plus:0,hp:999},
                            somi:{recruited:true,deployed:true,plus:0,hp:999}}});}""")
            tag=f'{w}x{h}'
            for nav in ['hero','bag','party','quest','online','settings']:
                await page.evaluate(f"()=>document.querySelector('[data-nav={nav}]').click()"); await page.wait_for_timeout(350)
                checks[f'{tag}-{nav}']=await page.evaluate(MEASURE)
                if w==390 and h==844: await page.screenshot(path=f'{OUT}/menus-compact-{nav}.png')
                n=await page.evaluate("()=>document.querySelectorAll('#modalBody .tabBtn').length")
                for i in range(min(n,6)):
                    await page.evaluate(f"()=>{{const t=document.querySelectorAll('#modalBody .tabBtn');if(t[{i}])t[{i}].click()}}")
                    await page.wait_for_timeout(250)
                    checks[f'{tag}-{nav}-tab{i}']=await page.evaluate(MEASURE)
                    if w==390 and h==844 and nav=='hero': await page.screenshot(path=f'{OUT}/menus-compact-hero-tab{i}.png')
            # battle notice text
            await page.evaluate("""()=>{const g=window.__game,s=g.scene;g.travel('desert');
              const poi=s.pois.find(p=>p.kind==='monster'&&p.regionId==='desert');
              g.teleport(poi.x,poi.y+60);}""")
            await page.wait_for_timeout(2200)
            checks[tag+'-battle-notice']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              document.querySelector('[data-nav=hero]').click(); await sleep(300);
              const t=document.querySelectorAll('#modalBody .tabBtn'); if(t[1])t[1].click(); await sleep(300);
              const notice=document.querySelector('.battleNotice')?.textContent??null;
              const cta=document.getElementById('classCta');
              const r=cta?cta.getBoundingClientRect():null;
              return {notice,ctaVisible:r?r.bottom<=innerHeight&&r.top>=0:null,
                      inBattle:window.__game.scene.inBattle}}""")
            if w==390 and h==844: await page.screenshot(path=f'{OUT}/menus-compact-class-battle.png')
            checks[tag+'-errors']=errs
            await ctx.close()
        await b.close()
    bad=[f"{k} hOverflow={v['hOverflow']}" for k,v in checks.items() if isinstance(v,dict) and v.get('hOverflow',0)>2]
    checks['summary']={'bad':bad,'scrolls':{k:v['scroll'] for k,v in checks.items() if isinstance(v,dict) and v.get('scroll',0)>0}}
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    json.dump(checks,open(f'{OUT}/menus-compact-results.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
