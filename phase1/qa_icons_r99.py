import asyncio, functools, http.server, os, threading
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa')
ROOT = os.path.join(os.path.dirname(__file__), '..', 'deploy')

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8822),
        functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        page = await (await b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:8822/?qa=1')
        await page.wait_for_function('window.__game!==undefined', timeout=60000)
        await page.wait_for_timeout(2000)
        # contact sheet: every equipment def at bag size (44) and small size (28)
        sheet = await page.evaluate("""()=>{
          const s=window.__game.scene;
          const ids=['sword1','sword2','staff1','bow1','armor1','armor2','helm1','helm2','boots1','boots2','ring1','ring2','neck1','neck2',
            'forestSword','forestArmor','forestHelm','forestBoots','desertSword','desertArmor','desertHelm','desertBoots',
            'snowSword','snowArmor','snowHelm','snowBoots','abyssSword','abyssArmor','abyssHelm','abyssBoots','abyssRing','abyssNeck',
            'canyonSword','canyonArmor','canyonHelm','canyonBoots','canyonRing','canyonNeck',
            'ruinsSword','ruinsArmor','ruinsHelm','ruinsBoots','ruinsRing','ruinsNeck'];
          const slotOf=id=>/Sword|sword|staff|bow/.test(id)?'weapon':/Armor|armor/.test(id)?'armor':/Helm|helm/.test(id)?'helmet':/Boots|boots/.test(id)?'boots':/Ring|ring/.test(id)?'ring':'necklace';
          const seen=new Set(); let dup=0;
          const cells=ids.map(id=>{const svg=s.itemIconSvg(slotOf(id),id);
            if(seen.has(svg))dup++; seen.add(svg);
            return `<div style="text-align:center;color:#fff;font:10px sans-serif"><div style="width:52px;height:52px;margin:auto">${svg}</div><div style="width:28px;height:28px;margin:auto">${svg}</div>${id}</div>`}).join('');
          const d=document.createElement('div');
          d.id='iconSheet';
          d.style.cssText='position:fixed;inset:0;z-index:9999;background:#22303a;display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:10px;overflow:auto';
          d.innerHTML=cells; document.body.appendChild(d);
          return {count:ids.length, unique:seen.size, dup};
        }""")
        await page.wait_for_timeout(400)
        await page.screenshot(path=f'{OUT}/icons-r99-sheet.png')
        print(sheet, 'errs', errs)
        assert sheet['count']==44 and sheet['unique']==44 and not errs
        print('QA_ICONS_R99 PASS')
        await b.close()
asyncio.run(main())
