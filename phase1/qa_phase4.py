import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'

async def main():
    errors=[]; checks={}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={'width':390,'height':844})
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(URL)
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1800)
        checks['idle_anim'] = await page.evaluate('window.__game.heroAnim()')
        checks['anim_keys'] = await page.evaluate('window.__game.animCount()')
        await page.screenshot(path=f'{OUT}/p4-01-explore-idle.png')
        # walk: near tap
        await page.mouse.click(250, 430); await page.wait_for_timeout(450)
        checks['walk_anim'] = await page.evaluate('window.__game.heroAnim()')
        await page.screenshot(path=f'{OUT}/p4-02-walk.png')
        await page.wait_for_timeout(2500)
        # run: far tap
        await page.evaluate('window.__game.teleport(430,1010)')
        await page.mouse.click(360, 180); await page.wait_for_timeout(500)
        checks['run_anim'] = await page.evaluate('window.__game.heroAnim()')
        await page.screenshot(path=f'{OUT}/p4-03-run.png')
        checks['fps_explore'] = await page.evaluate('window.__game.fps()')
        checks['overflow'] = await page.evaluate('document.documentElement.scrollWidth - innerWidth')
        # battle with party, capture mid-action frames
        await page.evaluate("""window.__game.grant({level:6, hp:9999, mp:9999, gold:3000,
          companions:{ria:{recruited:true,deployed:true,plus:1,hp:9999},
                      kai:{recruited:true,deployed:true,plus:1,hp:9999},
                      somi:{recruited:true,deployed:true,plus:1,hp:9999}}})""")
        await page.evaluate('window.__game.teleport(720,1240)')
        await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
        await page.wait_for_timeout(1400)
        await page.screenshot(path=f'{OUT}/p4-04-battle.png')
        checks['fps_battle'] = await page.evaluate('window.__game.fps()')
        # sample animation states during battle
        states=set()
        for _ in range(30):
            states.add(await page.evaluate('window.__game.heroAnim()'))
            await page.wait_for_timeout(160)
            if await page.evaluate("document.getElementById('modal').style.display==='flex'"): break
        checks['battle_anim_states'] = sorted(states)
        await page.wait_for_function("document.getElementById('modal').style.display==='flex'", timeout=60000)
        checks['victory_modal'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.screenshot(path=f'{OUT}/p4-05-victory.png')
        await page.click('#modalClose'); await page.wait_for_timeout(400)
        # settings: quality low + fps meter
        await page.click('[data-nav="settings"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p4-06-settings.png')
        await page.click('#qualityToggle'); await page.wait_for_timeout(300)  # auto->high
        await page.click('#qualityToggle'); await page.wait_for_timeout(300)  # high->low
        checks['quality_low'] = await page.evaluate('window.__game.quality()')
        await page.click('#fpsToggle'); await page.wait_for_timeout(300)
        checks['fps_meter'] = await page.evaluate("document.getElementById('fpsMeter').style.display")
        await page.click('#modalClose'); await page.wait_for_timeout(900)
        checks['fps_meter_text'] = await page.evaluate("document.getElementById('fpsMeter').textContent")
        await page.screenshot(path=f'{OUT}/p4-07-low-fps.png')
        # back to auto/high for landscape shot
        await page.evaluate("window.__game.grant({quality:'high', showFps:false})")
        # PWA: manifest + service worker + offline
        checks['manifest'] = await page.evaluate("""fetch('./manifest.webmanifest').then(r=>r.json()).then(m=>({name:m.name,display:m.display,icons:m.icons.length}))""")
        checks['sw'] = await page.evaluate("""navigator.serviceWorker.ready.then(r=>!!r.active)""")
        await page.reload(); await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1200)
        await ctx.set_offline(True)
        await page.reload()
        try:
            await page.wait_for_function('window.__game !== undefined', timeout=20000)
            checks['offline_play'] = True
            await page.wait_for_timeout(1000)
            await page.screenshot(path=f'{OUT}/p4-08-offline.png')
        except Exception as e:
            checks['offline_play'] = f'FAIL {e}'
        await ctx.set_offline(False)
        # landscape
        page2 = await ctx.new_page()
        await page2.set_viewport_size({'width':844,'height':390})
        await page2.goto(URL)
        await page2.wait_for_function('window.__game !== undefined', timeout=30000)
        await page2.wait_for_timeout(1800)
        checks['landscape_overflow'] = await page2.evaluate('document.documentElement.scrollWidth - innerWidth')
        await page2.screenshot(path=f'{OUT}/p4-09-landscape.png')
        # installability errors via CDP
        try:
            cdp = await ctx.new_cdp_session(page2)
            res = await cdp.send('Page.getInstallabilityErrors')
            checks['installability'] = [e.get('errorId') for e in res.get('installabilityErrors',[])]
        except Exception as e:
            checks['installability'] = f'CDP unavailable: {e}'
        await browser.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    print('CONSOLE ERRORS:', errors if errors else 'none')
asyncio.run(main())
