import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright

OUT = os.path.join(os.path.dirname(__file__), 'qa')
ROOT = os.path.join(os.path.dirname(__file__), '..', 'deploy')

async def main():
    srv = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 8816),
        functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    checks = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'],
                        'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        for name, vp in [('390x844', {'width': 390, 'height': 844}),
                         ('844x390', {'width': 844, 'height': 390})]:
            ctx = await b.new_context(viewport=vp, is_mobile=True, has_touch=True)
            page = await ctx.new_page()
            errs = []
            page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errs.append(str(e)))
            await page.goto('http://127.0.0.1:8816/?qa=1')
            await page.wait_for_function('window.__game!==undefined', timeout=60000)
            await page.evaluate('localStorage.clear()')
            await page.reload()
            await page.wait_for_function('window.__game!==undefined', timeout=60000)
            await page.wait_for_timeout(800)

            # 1) region-travel panel: quest tabs must be visible and switchable
            await page.evaluate('window.__game.scene.showMapPanel()')
            await page.wait_for_timeout(400)
            travel = await page.evaluate("""()=>({
              title: document.getElementById('modalTitle').textContent,
              questTab: window.__game.scene.questTab,
              tabs: [...document.querySelectorAll('[data-tab]')].map(e=>e.dataset.tab),
              active: document.querySelector('[data-tab].active')?.dataset.tab ?? null})""")
            await page.screenshot(path=f'{OUT}/map-tabs-travel-{name}.png')
            seq = []
            for tab in ['main', 'sub', 'explore', 'daily', 'travel', 'main']:
                await page.click(f'[data-tab="{tab}"]')
                await page.wait_for_timeout(300)
                seq.append(await page.evaluate("""()=>({
                  title: document.getElementById('modalTitle').textContent,
                  questTab: window.__game.scene.questTab,
                  active: document.querySelector('[data-tab].active')?.dataset.tab ?? null,
                  tabs: [...document.querySelectorAll('[data-tab]')].map(e=>e.dataset.tab)})"""))

            # 2) full-map modal tabs: region <-> world both ways
            await page.click('#modalClose')
            await page.wait_for_timeout(300)
            await page.click('#minimap')
            await page.wait_for_timeout(500)
            map_seq = []
            for tab in ['world', 'region', 'world', 'region']:
                await page.click(f'[data-map-tab="{tab}"]')
                await page.wait_for_timeout(400)
                map_seq.append(await page.evaluate("""()=>({
                  mapTab: window.__game.scene.mapTab,
                  active: document.querySelector('[data-map-tab].active')?.dataset.mapTab ?? null,
                  hasWorld: !!document.getElementById('worldMap'),
                  hasRegion: !!document.getElementById('regionMap')})"""))
            await page.screenshot(path=f'{OUT}/map-tabs-fullmap-{name}.png')

            # 3) short dialogue: content-fit height, toast on top,
            #    quest chip hidden so nothing overlaps below it
            await page.click('#modalClose')
            await page.wait_for_timeout(300)
            await page.evaluate("""window.__game.scene.dialogue(
              [['리아','토미! 드디어 왔구나. 안개 때문에 등대 불이 꺼져서 초원에 몬스터가 늘었어.'],
               ['리아','먼저 초원 몬스터 3마리를 처치해줘.']])""")
            await page.wait_for_timeout(300)
            await page.evaluate("window.__game.scene.toast('퀘스트: 초원 몬스터 처치 0/3')")
            await page.wait_for_timeout(200)
            dlg = await page.evaluate("""()=>{
              const r=id=>{const e=document.getElementById(id);
                const b=e.getBoundingClientRect();
                return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,
                        display:getComputedStyle(e).display,
                        z:getComputedStyle(e).zIndex}};
              const d=r('dialogue'), t=r('toast'), q=r('questChip'), n=r('nav');
              const cx=t.x+t.w/2, cy=t.y+t.h/2;
              const top=document.elementFromPoint(cx,cy);
              return {dialogue:d, toast:t, questChip:q, nav:n,
                toastTopId:top?.id ?? top?.className ?? null,
                dlgTextH:document.getElementById('dlgText').getBoundingClientRect().height,
                nextH:document.getElementById('dlgNext').getBoundingClientRect().height};
            }""")
            await page.screenshot(path=f'{OUT}/dialogue-short-{name}.png')
            await page.click('#dlgNext')
            await page.wait_for_timeout(200)
            await page.click('#dlgNext')
            await page.wait_for_timeout(300)
            after = await page.evaluate("""()=>({
              dialogue:getComputedStyle(document.getElementById('dialogue')).display,
              chip:getComputedStyle(document.getElementById('questChip')).display,
              chipBottom:document.getElementById('questChip').getBoundingClientRect().bottom,
              navTop:document.getElementById('nav').getBoundingClientRect().top})""")
            checks[name] = {'travel': travel, 'quest_seq': seq,
                            'map_seq': map_seq, 'dialogue': dlg,
                            'after_dialogue': after, 'errors': errs}
            await ctx.close()
        await b.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    for name, c in checks.items():
        assert not c['errors'], (name, c['errors'])
        assert c['travel']['tabs'] == ['main', 'sub', 'explore', 'daily', 'travel'], (name, c['travel'])
        assert c['travel']['active'] == 'travel', (name, c['travel'])
        for step, want in zip(c['quest_seq'], ['main', 'sub', 'explore', 'daily', 'travel', 'main']):
            assert step['questTab'] == want and step['active'] == want, (name, step, want)
            assert step['tabs'] == ['main', 'sub', 'explore', 'daily', 'travel'], (name, step)
        for step, want in zip(c['map_seq'], ['world', 'region', 'world', 'region']):
            assert step['mapTab'] == want and step['active'] == want, (name, step, want)
            assert step['hasWorld'] == (want == 'world'), (name, step)
            assert step['hasRegion'] == (want == 'region'), (name, step)
        d = c['dialogue']
        assert d['dialogue']['h'] < 190, (name, d)  # short, no empty space
        assert d['toast']['display'] == 'block', (name, d)
        assert int(d['toast']['z']) > int(d['dialogue']['z']), (name, d)
        assert d['questChip']['display'] == 'none', (name, d)
        a = c['after_dialogue']
        assert a['dialogue'] == 'none' and a['chip'] != 'none', (name, a)
        assert a['chipBottom'] <= a['navTop'] + 1, (name, a)
    print('PASS')

asyncio.run(main())
