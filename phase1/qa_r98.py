import asyncio, functools, http.server, os, threading, time
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa')
ROOT = os.path.join(os.path.dirname(__file__), '..', 'deploy')

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8821),
        functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.add_init_script("""window.__titleT=null; const iv=setInterval(()=>{const i=document.getElementById('titleBg'); if(i&&i.complete&&i.naturalWidth){window.__titleT=performance.now(); clearInterval(iv);}},16);""")
        t0=time.time()
        await page.goto('http://127.0.0.1:8821/')
        # title art should be set before game ready
        await page.wait_for_function("document.getElementById('titleBg').src.length>100 && document.getElementById('titleBg').complete", timeout=30000)
        title_ms = await page.evaluate('window.__titleT')
        title = await page.evaluate("""()=>({
          chips: !!document.getElementById('titleFeatures'),
          bg: document.getElementById('titleBg').naturalWidth,
          hero: document.getElementById('titleHero').naturalWidth,
          start: document.getElementById('titleStart').textContent})""")
        await page.screenshot(path=f'{OUT}/title-r98-390x844.png')
        await page.goto('http://127.0.0.1:8821/?qa=1'); await page.wait_for_function('window.__game!==undefined', timeout=60000)
        game_ms = round((time.time()-t0)*1000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.goto('http://127.0.0.1:8821/?qa=1'); await page.wait_for_function('window.__game!==undefined', timeout=60000)
        await page.wait_for_timeout(2500)
        bots = await page.evaluate("""()=>{const s=window.__game.scene;
          return {remotes:s.remoteSprites.size,
            world:(s.online.snapshot?.worldPlayers??[]).map(w=>w.name+':'+w.isBot)};}""")
        # bag filter closes detail
        bag = await page.evaluate("""async()=>{const s=window.__game.scene;
          s.save.items.push({uid:'qaBoots',defId:'boots1',plus:0,optAtk:0,optDef:0,optHp:0}); s.showBagPanel(); await new Promise(r=>setTimeout(r,300));
          const cell=document.querySelector('.invCell[data-item]');
          if(cell) cell.click(); await new Promise(r=>setTimeout(r,300));
          const before=document.getElementById('itemSheet').classList.contains('open');
          const sel=document.getElementById('bagFilterSel');
          sel.value='ring'; sel.dispatchEvent(new Event('change'));
          await new Promise(r=>setTimeout(r,300));
          return {before, after:document.getElementById('itemSheet').classList.contains('open'),
                  selected:s.selectedItemUid};}""")
        print({'title_ms':title_ms,'game_ms':game_ms,'title':title,'bots':bots,'bag':bag,'errs':errs})
        assert not title['chips'] and title['bg']>0 and title['hero']>0
        assert bots['remotes']==0, bots
        assert bag['before'] and not bag['after'], bag
        assert not errs, errs
        print('QA_R98 PASS')
        await b.close()
asyncio.run(main())
