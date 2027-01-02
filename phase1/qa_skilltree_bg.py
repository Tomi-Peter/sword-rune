import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright

OUT = os.path.join(os.path.dirname(__file__), 'qa')
ROOT = os.path.join(os.path.dirname(__file__), '..', 'deploy')

async def main():
    srv = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 8817),
        functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    checks = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'],
                        'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844},
                                  is_mobile=True, has_touch=True)
        page = await ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:8817/?qa=1')
        await page.wait_for_function('window.__game!==undefined', timeout=60000)
        await page.evaluate('localStorage.clear()')
        await page.reload()
        await page.wait_for_function('window.__game!==undefined', timeout=60000)
        await page.wait_for_timeout(800)

        # skill tree: 3 branches, 6 nodes, states, detail, invest, preset
        await page.evaluate("""()=>{const s=window.__game.scene;
          s.heroTab='skill'; s.showHeroPanel();}""")
        await page.wait_for_timeout(400)
        tree = await page.evaluate("""()=>({
          branches:[...document.querySelectorAll('.treeBranchName')].map(e=>e.textContent),
          nodes:[...document.querySelectorAll('[data-skill-node]')].map(e=>({
            id:e.dataset.skillNode, cls:e.className})),
          detail:document.querySelector('.skillDetail')?.innerText.slice(0,200),
          overflowX:document.getElementById('modalBody').scrollWidth-
                    document.getElementById('modalBody').clientWidth})""")
        await page.screenshot(path=f'{OUT}/skilltree-390x844.png')
        # select capstone (locked: no advancement) then passive node
        await page.click('[data-skill-node="dawnblade"]')
        await page.wait_for_timeout(300)
        cap = await page.evaluate("""()=>({
          detail:document.querySelector('.skillDetail').innerText.slice(0,220),
          investDisabled:document.querySelector('[data-invest="dawnblade"]').disabled})""")
        # invest passive p_blade requires heavy learned (default save has it)
        sp0 = await page.evaluate("window.__game.scene.skillPoints().available")
        await page.click('[data-skill-node="p_blade"]')
        await page.wait_for_timeout(300)
        await page.click('[data-invest="p_blade"]')
        await page.wait_for_timeout(300)
        after_invest = await page.evaluate("""()=>({
          lv:window.__game.scene.save.skillLevels['p_blade']??0,
          sp:window.__game.scene.skillPoints().available})""")
        # preset entry from skill tree still works
        await page.click('#skillPresetEntry')
        await page.wait_for_timeout(400)
        preset = await page.evaluate("""()=>({
          title:document.getElementById('modalTitle').textContent,
          plans:document.querySelectorAll('[data-preset-plan]').length})""")
        await page.click('[data-preset-apply="aoe"]')
        await page.wait_for_timeout(400)
        preset_applied = await page.evaluate("""()=>({
          preset:window.__game.scene.save.buildPreset,
          equipped:window.__game.scene.save.equippedActive})""")

        # region backgrounds: teleport to each region, screenshot
        await page.evaluate("window.__game.scene.hideModal()")
        regions = [('meadow', 780, 1500), ('forest', 780, 3000),
                   ('desert', 780, 4200), ('snow', 780, 5400),
                   ('dungeon', 780, 6500), ('canyon', 780, 7700),
                   ('ruins', 780, 8800)]
        bg = {}
        for rid, x, y in regions:
            await page.evaluate(f"""()=>{{const s=window.__game.scene;
              s.hero.setPosition({x},{y}); s.moveTarget=null;
              const r=s.currentRegion();
              s.cameras.main.setBounds(0,r.y0,1560,r.y1-r.y0);
              s.cameras.main.centerOn({x},{y}); s.refreshHud();}}""")
            await page.wait_for_timeout(600)
            bg[rid] = await page.evaluate(
                "window.__game.scene.currentRegion().id")
            await page.screenshot(path=f'{OUT}/bg-{rid}-390x844.png')
        checks = {'tree': tree, 'capstone': cap, 'sp0': sp0,
                  'after_invest': after_invest, 'preset': preset,
                  'preset_applied': preset_applied, 'bg': bg, 'errors': errs}
        await ctx.close()
        await b.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    assert not checks['errors'], checks['errors']
    assert checks['tree']['branches'] == ['광역', '단일', '생존']
    assert len(checks['tree']['nodes']) == 6
    assert checks['tree']['overflowX'] <= 0
    assert checks['capstone']['investDisabled'] is True
    assert checks['after_invest']['lv'] == 1
    assert checks['after_invest']['sp'] == checks['sp0'] - 1
    assert checks['preset']['plans'] == 3
    assert checks['preset_applied']['preset'] == 'aoe'
    assert checks['bg'] == {r: r for r, _, _ in
                            [('meadow',0,0),('forest',0,0),('desert',0,0),
                             ('snow',0,0),('dungeon',0,0),('canyon',0,0),
                             ('ruins',0,0)]}
    print('PASS')

asyncio.run(main())
