import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'
async def main():
    errors=[]; checks={}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        page = await browser.new_page(viewport={'width':390,'height':844})
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(URL)
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{OUT}/p2-01-explore.png')
        # regression: quest talk
        await page.click('#questChip'); await page.wait_for_timeout(2600)
        if await page.evaluate("document.getElementById('interactBtn').style.display")=='block':
            await page.click('#interactLabel'); await page.wait_for_timeout(400)
            for _ in range(3):
                await page.click('#dlgNext'); await page.wait_for_timeout(300)
        checks['quest_after_talk'] = await page.evaluate('window.__game.state().quest')
        # regression battle slime
        await page.evaluate('window.__game.teleport(720,1370)'); await page.wait_for_timeout(1000)
        checks['battle'] = await page.evaluate('window.__game.state().inBattle')
        await page.screenshot(path=f'{OUT}/p2-02-battle.png')
        await page.wait_for_function("document.getElementById('modal').style.display==='flex'", timeout=60000)
        await page.screenshot(path=f'{OUT}/p2-03-victory.png')
        st = await page.evaluate('window.__game.state()')
        checks['after_battle'] = {k:st[k] for k in ('level','gold','essence','hunt')}
        checks['items'] = len(st['items'])
        await page.click('#modalClose')
        # hero panel + class switch to mage
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p2-04-hero.png')
        await page.click('[data-tab="class"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('[data-class=\"mage\"]').click()"); await page.wait_for_timeout(600)
        checks['class'] = await page.evaluate('window.__game.state().classId')
        await page.screenshot(path=f'{OUT}/p2-05-mage.png')
        # invest skill (frostbolt chain: firering auto-learned on switch)
        await page.click('[data-tab="skill"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('[data-invest=\"frostbolt\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-invest=\"frostbolt\"]').click()"); await page.wait_for_timeout(400)
        checks['frostbolt_lv'] = await page.evaluate('window.__game.state().skillLevels.frostbolt || 0')
        # grant level/gold then advance
        await page.evaluate('window.__game.grant({level:6, gold:2000, essence:100, hp:999, mp:999})')
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(400)
        await page.click('[data-tab="class"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.getElementById('advanceBtn').scrollIntoView()")
        await page.evaluate("document.getElementById('advanceBtn').click()"); await page.wait_for_timeout(500)
        checks['advanced'] = await page.evaluate('window.__game.state().advanced')
        await page.screenshot(path=f'{OUT}/p2-06-advanced.png')
        await page.click('#modalClose')
        # chest -> bag, auto equip, enhance, decompose
        await page.evaluate('window.__game.teleport(240,2075)'); await page.wait_for_timeout(900)
        if await page.evaluate("document.getElementById('interactBtn').style.display")=='block':
            await page.click('#interactLabel'); await page.wait_for_timeout(500)
            await page.click('#modalClose')
        await page.evaluate('window.__game.teleport(430,1010)'); await page.wait_for_timeout(600)
        await page.evaluate("""window.__game.grant({items:[...window.__game.state().items,
          {uid:'qa1',defId:'sword2',plus:0,optAtk:2,optDef:0,optHp:0},
          {uid:'qa2',defId:'helm2',plus:0,optAtk:0,optDef:1,optHp:5},
          {uid:'qa3',defId:'ring1',plus:0,optAtk:0,optDef:0,optHp:0}]})""")
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p2-07-bag.png')
        await page.evaluate("document.getElementById('autoEquipBtn').click()"); await page.wait_for_timeout(400)
        checks['equipped'] = await page.evaluate('window.__game.state().equipped')
        print('DEBUG modal', await page.evaluate("document.getElementById('modal').style.display"),
              await page.evaluate("document.getElementById('modalTitle').textContent"),
              await page.evaluate("Array.from(document.querySelectorAll('[data-enhance]')).map(e=>e.dataset.enhance)"),
              await page.evaluate('window.__game.state().inBattle'))
        await page.evaluate("document.querySelector('[data-enhance=\"qa1\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-enhance=\"qa1\"]').click()"); await page.wait_for_timeout(400)
        checks['enhanced_plus'] = await page.evaluate("window.__game.state().items.find(i=>i.uid==='qa1').plus")
        await page.evaluate("window.__game.grant({items:[...window.__game.state().items,{uid:'qa4',defId:'ring1',plus:0,optAtk:0,optDef:0,optHp:0}]})")
        await page.evaluate("document.querySelector('[data-nav=\"bag\"]').click()"); await page.wait_for_timeout(400)
        ess_before = await page.evaluate('window.__game.state().essence')
        await page.evaluate("document.querySelector('[data-decompose=\"qa4\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-decompose=\"qa4\"]').click()"); await page.wait_for_timeout(400)
        checks['decompose_essence_delta'] = await page.evaluate('window.__game.state().essence') - ess_before
        await page.screenshot(path=f'{OUT}/p2-08-bag-after.png')
        await page.click('#modalClose')
        # party recruit all
        await page.click('[data-nav="party"]'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{OUT}/p2-09-party.png')
        for cid in ('ria','kai','somi'):
            await page.evaluate(f"document.querySelector('[data-recruit=\"{cid}\"]').click()"); await page.wait_for_timeout(400)
        checks['companions'] = await page.evaluate('window.__game.state().companions')
        await page.screenshot(path=f'{OUT}/p2-10-party-full.png')
        await page.click('#modalClose')
        await page.evaluate('window.__game.teleport(430,1010)'); await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}/p2-11-followers.png')
        # party battle vs wolf
        await page.evaluate('window.__game.teleport(980,1710)'); await page.wait_for_timeout(1500)
        checks['party_battle'] = await page.evaluate('window.__game.state().inBattle')
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f'{OUT}/p2-12-party-battle.png')
        await page.wait_for_function("document.getElementById('modal').style.display==='flex'", timeout=90000)
        await page.screenshot(path=f'{OUT}/p2-13-party-victory.png')
        await page.click('#modalClose')
        # idle settlement 3h
        gold_before = await page.evaluate('window.__game.state().gold')
        await page.evaluate('window.__game.setIdleHours(3)'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/p2-14-idle.png')
        checks['idle_modal'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.click('#idleClaim'); await page.wait_for_timeout(500)
        checks['idle_gold_delta'] = await page.evaluate('window.__game.state().gold') - gold_before
        # auto hunt toggle via settings
        await page.click('[data-nav="settings"]'); await page.wait_for_timeout(400)
        await page.click('#autoHuntToggle'); await page.wait_for_timeout(300)
        checks['auto_hunt'] = await page.evaluate('window.__game.state().autoHunt')
        await page.click('#modalClose')
        await page.evaluate('window.__game.grant({autoHunt:false})')
        # persistence reload
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.wait_for_timeout(1200)
        st = await page.evaluate('window.__game.state()')
        checks['persist'] = {'classId':st['classId'],'level':st['level'],
          'ria':st['companions']['ria']['recruited'],'items':len(st['items'])}
        await page.screenshot(path=f'{OUT}/p2-15-reloaded.png')
        checks['overflow'] = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        print(json.dumps(checks, ensure_ascii=False, indent=1))
        print('CONSOLE ERRORS', errors)
        await browser.close()
asyncio.run(main())
