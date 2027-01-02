import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8796),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw); ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8796/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload(); await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        checks['new_save']=await page.evaluate("""()=>{const s=window.__game.scene; s.showPartyPanel();
          return {level:s.save.level, petVisible:s.pet.visible,
            cards:[...document.querySelectorAll('.compCard')].map(c=>c.innerText.replace(/\\n/g,' | ')),
            recruitDisabled:[...document.querySelectorAll('[data-recruit]')].map(b=>b.disabled)};}""")
        await page.screenshot(path=f'{OUT}/companion-unlock-locked.png')
        checks['lv30']=await page.evaluate("""()=>{const g=window.__game; g.grant({level:30,gold:9999,quest:'done'}); const s=g.scene; s.showPartyPanel();
          return {recruitDisabled:[...document.querySelectorAll('[data-recruit]')].map(b=>b.disabled)};}""")
        checks['legacy']=await page.evaluate("""()=>{const g=window.__game; g.grant({level:1}); const s=g.scene;
          s.save.companions.somi={recruited:true,deployed:true,plus:3,hp:100}; s.refreshFollowers(); s.showPartyPanel();
          return {petVisible:s.pet.visible, card:[...document.querySelectorAll('.compCard')].map(c=>c.innerText).join(' ').includes('솜이')};}""")
        checks['errors']=errs; print(json.dumps(checks,ensure_ascii=False,indent=1))
        json.dump(checks,open(f'{OUT}/companion-unlock-results.json','w'),ensure_ascii=False,indent=1)
        await b.close()
asyncio.run(main())
