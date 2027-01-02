import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa')
URL = 'http://127.0.0.1:8793/?qa=1'

async def boot(page):
    await page.goto(URL)
    await page.wait_for_function('window.__game !== undefined', timeout=30000)
    await page.wait_for_timeout(1500)

async def main():
    checks = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        # QA-001 single tab
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844})
        page = await ctx.new_page()
        await boot(page)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1500)
        await page.evaluate('window.__game.grant({gold:5000})')
        await page.wait_for_timeout(800)
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1200)
        checks['single_tab_gold_after_reload'] = await page.evaluate('window.__game.state().gold')
        # QA-001 multi tab: B loaded stale, A saves newer, B periodic persist overwrites
        page_b = await ctx.new_page()
        await boot(page_b)
        await page.evaluate('window.__game.grant({gold:9000})')
        await page.wait_for_timeout(800)
        checks['multi_tab_b_stale_gold'] = await page_b.evaluate('window.__game.state().gold')
        await page_b.bring_to_front()
        await page_b.wait_for_timeout(5500)  # B foreground periodic save (4s) with stale state
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1200)
        checks['multi_tab_gold_after_reload'] = await page.evaluate('window.__game.state().gold')
        await ctx.close()
        # QA-002 landscape battle foe positions (screen coords)
        ctx2 = await browser.new_context(viewport={'width': 844, 'height': 390})
        p2 = await ctx2.new_page()
        await boot(p2)
        await p2.evaluate('localStorage.clear()'); await p2.reload()
        await p2.wait_for_function('window.__game !== undefined', timeout=30000)
        await p2.wait_for_timeout(1500)
        await p2.evaluate("window.__game.grant({level:6, hp:9999, mp:9999, companions:{ria:{recruited:true,deployed:true,plus:1,hp:9999},kai:{recruited:true,deployed:true,plus:1,hp:9999},somi:{recruited:true,deployed:true,plus:1,hp:9999}}})")
        await p2.evaluate('window.__game.teleport(720,1240)')
        await p2.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
        await p2.wait_for_timeout(1600)
        checks['landscape_battle'] = await p2.evaluate("""() => {
          const s = window.__game.scene; const cam = s.cameras.main;
          const toScreen = (x,y) => ({x: Math.round((x-cam.worldView.x)*cam.zoom), y: Math.round((y-cam.worldView.y)*cam.zoom)});
          return { view: {w: Math.round(cam.worldView.width), h: Math.round(cam.worldView.height), zoom: cam.zoom},
            hero: toScreen(s.hero.x, s.hero.y),
            foes: s.foes.map(f => toScreen(f.homeX, f.homeY)),
            allies: s.allies.map(a => toScreen(a.homeX, a.homeY)) };
        }""")
        await p2.screenshot(path=f'{OUT}/qa002-landscape-battle.png')
        await browser.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
asyncio.run(main())
