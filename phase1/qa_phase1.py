import asyncio, json, os, sys
from playwright.async_api import async_playwright

OUT = os.path.join(os.path.dirname(__file__), 'qa')
os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'

async def main():
    errors = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        page = await browser.new_page(viewport={'width': 390, 'height': 844})
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(URL)
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.evaluate('localStorage.clear()')
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.wait_for_timeout(1500)
        state = await page.evaluate('window.__game.state()')
        print('initial', json.dumps(state, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/p1-01-explore.png')

        # quest chip auto-move to NPC, then dialogue
        await page.click('#questChip')
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f'{OUT}/p1-02-near-npc.png')
        btn_visible = await page.evaluate("document.getElementById('interactBtn').style.display")
        print('interact display', btn_visible)
        if btn_visible == 'block':
            await page.click('#interactLabel')
            await page.wait_for_timeout(500)
            await page.screenshot(path=f'{OUT}/p1-03-dialogue.png')
            for _ in range(3):
                await page.click('#dlgNext')
                await page.wait_for_timeout(350)
        state = await page.evaluate('window.__game.state()')
        print('after talk', state['quest'], state['x'], state['y'])

        # teleport near slime -> battle
        await page.evaluate('window.__game.teleport(720, 1370)')
        await page.wait_for_timeout(1200)
        state = await page.evaluate('window.__game.state()')
        print('battle?', state['inBattle'])
        await page.screenshot(path=f'{OUT}/p1-04-battle.png')
        # queue a skill
        await page.click('#skill-whirl')
        # wait for victory modal (auto battle)
        try:
            await page.wait_for_function(
                "document.getElementById('modal').style.display === 'flex'", timeout=60000)
        except Exception as e:
            print('victory modal timeout', e)
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/p1-05-victory.png')
        state = await page.evaluate('window.__game.state()')
        print('after battle', json.dumps({k: state[k] for k in ('level','exp','gold','quest','hunt','items','inBattle')}, ensure_ascii=False))
        await page.click('#modalClose')

        # panels
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p1-06-hero.png')
        await page.click('#modalClose')
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p1-07-bag.png')
        # equip if possible
        equip = await page.query_selector('[data-equip]:not([disabled])')
        if equip:
            await equip.click(); await page.wait_for_timeout(400)
            print('equipped', await page.evaluate('window.__game.state().equipped.weapon'), await page.evaluate('window.__game.state().equipped.armor'))
        await page.click('#modalClose')

        # save persistence: reload
        before = await page.evaluate('window.__game.state()')
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.evaluate('window.__game.teleport(430, 1010)')
        await page.wait_for_timeout(1200)
        after = await page.evaluate('window.__game.state()')
        print('persist before', before['level'], before['gold'], before['quest'],
              'after', after['level'], after['gold'], after['quest'])
        await page.screenshot(path=f'{OUT}/p1-08-reloaded.png')

        if await page.evaluate('window.__game.state().inBattle'):
            await page.wait_for_function("document.getElementById('modal').style.display === 'flex'", timeout=60000)
            await page.click('#modalClose')
        await page.evaluate('window.__game.teleport(430,1010)')
        # boss path: set quest to boss, level up via save manipulation for QA reachability
        await page.evaluate("""() => { const s = window.__game.scene.save;
            s.quest='boss'; s.level=4; s.hp=186; s.mp=58;
            s.items.push({uid:'bossqa-w',defId:'sword2',plus:2,optAtk:0,optDef:0,optHp:0});
            s.items.push({uid:'bossqa-a',defId:'armor1',plus:1,optAtk:0,optDef:0,optHp:0});
            s.equipped.weapon='bossqa-w'; s.equipped.armor='bossqa-a';
            window.__game.scene.pois.forEach(pp=>{ if(pp.kind==='monster') pp.cooldownUntil=Date.now()+999999; });
            window.__game.scene.persist(); window.__game.scene.refreshHud();
            window.__game.teleport(430, 1010); }""")
        await page.wait_for_timeout(800)
        await page.evaluate('window.__game.teleport(1075, 905)')
        await page.wait_for_timeout(2500)
        state = await page.evaluate('window.__game.state()')
        print('boss battle?', state['inBattle'])
        await page.screenshot(path=f'{OUT}/p1-09-boss.png')
        await page.click('#battleSpeedBtn'); await page.click('#battleSpeedBtn')  # ×3
        try:
            await page.wait_for_function(
                "document.getElementById('modal').style.display === 'flex'", timeout=90000)
        except Exception as e:
            print('boss modal timeout', e)
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/p1-10-boss-result.png')
        state = await page.evaluate('window.__game.state()')
        print('after boss', state['quest'], state['level'], state['hp'])
        await page.click('#modalClose')

        # light lighthouse
        await page.evaluate('window.__game.teleport(845, 760)')
        await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/p1-11-lighthouse.png')
        btn_visible = await page.evaluate("document.getElementById('interactBtn').style.display")
        print('lighthouse interact', btn_visible)
        if btn_visible == 'block':
            await page.click('#interactLabel')
            await page.wait_for_timeout(900)
            await page.screenshot(path=f'{OUT}/p1-12-lit.png')
        state = await page.evaluate('window.__game.state()')
        print('final', state['quest'], state['lighthouseLit'])

        # horizontal overflow check
        overflow = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        print('overflowX', overflow)
        print('console errors', errors)
        await browser.close()

asyncio.run(main())
