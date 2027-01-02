import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'
async def main():
    errors=[]; checks={}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        # title (no qa param)
        page = await browser.new_page(viewport={'width':390,'height':844})
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto('http://127.0.0.1:8793/')
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f'{OUT}/phase6-after-title.png')
        checks['title_visible'] = await page.evaluate("document.getElementById('titleScreen').style.display !== 'none'")
        await page.click('#titleStart'); await page.wait_for_timeout(900)
        checks['title_hidden'] = await page.evaluate("document.getElementById('titleScreen').style.display === 'none'")
        await page.close()
        # main qa
        page = await browser.new_page(viewport={'width':390,'height':844})
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(URL)
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.wait_for_timeout(1500)
        await page.evaluate("""window.__game.grant({level:8, gold:5000, essence:200, hp:999, mp:999,
          items:[{uid:'a1',defId:'sword2',plus:2,optAtk:2,optDef:0,optHp:0},
                 {uid:'a2',defId:'helm2',plus:1,optAtk:0,optDef:1,optHp:5},
                 {uid:'a3',defId:'ring1',plus:0,optAtk:0,optDef:0,optHp:0},
                 {uid:'a4',defId:'armor1',plus:0,optAtk:0,optDef:2,optHp:10}],
          companions:{ria:{recruited:true,deployed:true,plus:1,hp:9999},
                      kai:{recruited:true,deployed:true,plus:1,hp:9999},
                      somi:{recruited:true,deployed:true,plus:1,hp:9999}}})""")
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase6-after-world.png')
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase6-after-hero.png')
        checks['hero_tabs'] = await page.evaluate("document.querySelectorAll('[data-tab]').length")
        checks['modal_flex'] = await page.evaluate("document.getElementById('modal').style.display")
        checks['body_scrolls'] = await page.evaluate("getComputedStyle(document.getElementById('modalBody')).overflowY")
        await page.click('[data-tab="class"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/phase6-after-class.png')
        await page.click('[data-tab="skill"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/phase6-after-skill.png')
        await page.click('#modalClose'); await page.wait_for_timeout(400)
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase6-after-bag.png')
        checks['bag_cards'] = await page.evaluate("document.querySelectorAll('.invCard').length")
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        await page.click('[data-nav="party"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase6-after-party.png')
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase6-after-quest.png')
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        # battle
        await page.evaluate('window.__game.teleport(720,1370)')
        await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}/phase6-after-battle.png')
        checks['overflow'] = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        # landscape
        page2 = await browser.new_page(viewport={'width':844,'height':390})
        page2.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page2.on('pageerror', lambda e: errors.append(str(e)))
        await page2.goto(URL)
        await page2.wait_for_function('window.__game !== undefined', timeout=20000)
        await page2.wait_for_timeout(1500)
        await page2.click('[data-nav="hero"]'); await page2.wait_for_timeout(600)
        await page2.screenshot(path=f'{OUT}/phase6-after-landscape.png')
        checks['landscape_overflow'] = await page2.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        print(json.dumps(checks, ensure_ascii=False, indent=1))
        print('CONSOLE ERRORS', errors)
        await browser.close()
asyncio.run(main())
