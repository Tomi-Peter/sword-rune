import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'

async def wait_modal(page, timeout=120000):
    await page.wait_for_function("document.getElementById('modal').style.display==='flex'", timeout=timeout)

async def close_modal(page):
    await page.click('#modalClose'); await page.wait_for_timeout(350)

async def battle(page, x, y, shot=None):
    await page.evaluate(f'window.__game.teleport({x},{y})')
    await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
    for _ in range(3):
        if '×2' in await page.evaluate("document.getElementById('battleSpeedBtn').textContent"): break
        await page.click('#battleSpeedBtn')
    await page.wait_for_timeout(650)
    if shot: await page.screenshot(path=f'{OUT}/{shot}')
    await wait_modal(page)
    title = await page.evaluate("document.getElementById('modalTitle').textContent")
    return title

async def interact(page, x, y):
    await page.evaluate(f'window.__game.teleport({x},{y})')
    await page.wait_for_function("document.getElementById('interactBtn').style.display==='block'", timeout=10000)
    label = await page.evaluate("document.getElementById('interactLabel').textContent")
    await page.click('#interactLabel'); await page.wait_for_timeout(600)
    return label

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
        await page.screenshot(path=f'{OUT}/p3-01-meadow.png')
        # geared endgame-ish save to exercise all regions in one QA run
        await page.evaluate("""window.__game.grant({quest:'done', lighthouseLit:true, level:14, exp:0,
          gold:12000, essence:600, hp:9999, mp:9999, advanced:{swordsman:true},
          skillLevels:{whirl:3,heavy:3,heal:3,dawnblade:2,p_blade:2,p_vital:1},
          equippedActive:['whirl','heavy','dawnblade'], equippedPassive:['p_blade','p_vital'],
          items:[
            {uid:'p3w',defId:'abyssSword',plus:3,optAtk:4,optDef:0,optHp:10},
            {uid:'p3a',defId:'abyssArmor',plus:3,optAtk:0,optDef:3,optHp:20},
            {uid:'p3h',defId:'abyssHelm',plus:3,optAtk:2,optDef:2,optHp:10},
            {uid:'p3b',defId:'abyssBoots',plus:3,optAtk:1,optDef:2,optHp:10}],
          equipped:{weapon:'p3w',armor:'p3a',helmet:'p3h',boots:'p3b',ring:null,necklace:null},
          companions:{ria:{recruited:true,deployed:true,plus:2,hp:9999},
                      kai:{recruited:true,deployed:true,plus:2,hp:9999},
                      somi:{recruited:true,deployed:true,plus:2,hp:9999}}})""")
        await page.wait_for_timeout(500)
        # quest panel + travel to forest via real button
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/p3-02-quest-panel.png')
        checks['quest_panel'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.click('[data-tab="travel"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('[data-travel=\"forest\"]').click()")
        await page.wait_for_timeout(1000)
        checks['region_forest'] = await page.evaluate('window.__game.region()')
        await page.screenshot(path=f'{OUT}/p3-03-forest.png')
        # gather + event + chest
        checks['gather_label'] = await interact(page, 330, 3130)
        checks['gathered'] = await page.evaluate('window.__game.state().counters.gathered')
        checks['event_label'] = await interact(page, 1220, 3250)
        await page.screenshot(path=f'{OUT}/p3-04-event.png')
        await close_modal(page)
        checks['chest_label'] = await interact(page, 250, 3490)
        checks['chests'] = await page.evaluate('window.__game.state().openedChests')
        await close_modal(page)
        # forest monster battle
        checks['forest_battle'] = await battle(page, 420, 2890, 'p3-05-forest-battle.png')
        await page.screenshot(path=f'{OUT}/p3-06-forest-victory.png')
        await close_modal(page)
        # forest boss -> desert unlock
        checks['forest_boss'] = await battle(page, 780, 3370, 'p3-07-forest-boss.png')
        st = await page.evaluate('window.__game.state()')
        checks['cleared_after_forest'] = st['clearedBosses']
        await close_modal(page)
        # claim main quest
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(500)
        await page.click('[data-tab="main"]'); await page.wait_for_timeout(400)
        gold_before = await page.evaluate('window.__game.state().gold')
        await page.evaluate("document.querySelector('[data-claim=\"main_forest\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-claim=\"main_forest\"]').click()")
        await page.wait_for_timeout(500)
        checks['main_claim_gold_delta'] = await page.evaluate('window.__game.state().gold') - gold_before
        await page.click('[data-tab="travel"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('[data-travel=\"desert\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-travel=\"desert\"]').click()")
        await page.wait_for_timeout(1000)
        checks['region_desert'] = await page.evaluate('window.__game.region()')
        await page.screenshot(path=f'{OUT}/p3-08-desert.png')
        checks['desert_boss'] = await battle(page, 780, 4540, 'p3-09-desert-boss.png')
        await close_modal(page)
        await page.evaluate("window.__game.travel('snow')"); await page.wait_for_timeout(1000)
        checks['region_snow'] = await page.evaluate('window.__game.region()')
        await page.screenshot(path=f'{OUT}/p3-10-snow.png')
        checks['snow_boss'] = await battle(page, 780, 5710, 'p3-11-snow-boss.png')
        await close_modal(page)
        await page.evaluate("window.__game.travel('dungeon')"); await page.wait_for_timeout(1000)
        checks['region_dungeon'] = await page.evaluate('window.__game.region()')
        await page.screenshot(path=f'{OUT}/p3-12-dungeon.png')
        # dungeon run: 3 waves
        await page.evaluate('window.__game.startDungeon()')
        await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
        for _ in range(3):
            if '×2' in await page.evaluate("document.getElementById('battleSpeedBtn').textContent"): break
            await page.click('#battleSpeedBtn')
        await page.wait_for_timeout(650)
        await page.screenshot(path=f'{OUT}/p3-13-dungeon-wave1.png')
        for wave in (1, 2):
            await wait_modal(page)
            checks[f'dungeon_wave{wave}_modal'] = await page.evaluate("document.getElementById('modalTitle').textContent")
            await page.click('#nextWaveBtn')
            await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
            # speed persists across waves in scene state; ensure ×2 label
            label = await page.evaluate("document.getElementById('battleSpeedBtn').textContent")
            for _ in range(3):
                if '×2' in await page.evaluate("document.getElementById('battleSpeedBtn').textContent"): break
                await page.click('#battleSpeedBtn')
            await page.wait_for_timeout(1200)
            if wave == 2:
                await page.screenshot(path=f'{OUT}/p3-14-dungeon-final.png')
        await wait_modal(page)
        checks['dungeon_clear_modal'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        st = await page.evaluate('window.__game.state()')
        checks['dungeon_clears'] = st['dungeonClears']
        checks['counters'] = st['counters']
        checks['visited'] = st['visitedRegions']
        await page.screenshot(path=f'{OUT}/p3-15-dungeon-clear.png')
        await close_modal(page)
        # hero build preset / specialization / second advancement
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(600)
        await page.click('[data-tab="class"]'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('[data-preset=\"aoe\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-preset=\"aoe\"]').click()"); await page.wait_for_timeout(500)
        checks['build_preset'] = await page.evaluate('window.__game.state().buildPreset')
        await page.evaluate("document.querySelector('[data-spec=\"assault\"]').scrollIntoView()")
        await page.evaluate("document.querySelector('[data-spec=\"assault\"]').click()"); await page.wait_for_timeout(500)
        checks['specialization'] = await page.evaluate('window.__game.state().specialization')
        await page.evaluate("document.getElementById('secondAdvanceBtn').scrollIntoView()")
        await page.evaluate("document.getElementById('secondAdvanceBtn').click()"); await page.wait_for_timeout(600)
        checks['advanced2'] = await page.evaluate('window.__game.state().advanced2')
        await page.screenshot(path=f'{OUT}/p3-16-build.png')
        await close_modal(page)
        # bag set view
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/p3-17-bag-set.png')
        await close_modal(page)
        # claim daily dungeon + explore regions
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(500)
        for qid, tab in (('daily_dungeon', 'daily'), ('explore_regions', 'explore')):
            await page.click(f'[data-tab="{tab}"]'); await page.wait_for_timeout(400)
            await page.evaluate(f"document.querySelector('[data-claim=\"{qid}\"]').scrollIntoView()")
            await page.evaluate(f"document.querySelector('[data-claim=\"{qid}\"]').click()")
            await page.wait_for_timeout(500)
        checks['claimed'] = await page.evaluate('window.__game.state().claimedQuests')
        await page.screenshot(path=f'{OUT}/p3-18-quests-claimed.png')
        await close_modal(page)
        # persistence
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=20000)
        await page.wait_for_timeout(1500)
        st = await page.evaluate('window.__game.state()')
        checks['persist'] = {'region': await page.evaluate('window.__game.region()'),
          'cleared': st['clearedBosses'], 'dungeonClears': st['dungeonClears'],
          'preset': st['buildPreset'], 'spec': st['specialization'], 'advanced2': st['advanced2']}
        await page.screenshot(path=f'{OUT}/p3-19-reloaded.png')
        checks['overflow'] = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        print(json.dumps(checks, ensure_ascii=False, indent=1))
        print('CONSOLE ERRORS', errors)
        await browser.close()
asyncio.run(main())
