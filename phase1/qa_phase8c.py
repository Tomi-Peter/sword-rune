import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
ROOT = os.path.join(os.path.dirname(__file__), '..', 'deploy')
URL = 'http://127.0.0.1:8796/?qa=1'

async def boot(page):
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(URL)
    await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.evaluate('localStorage.clear()'); await page.reload()
    await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.wait_for_timeout(900)
    return errs

async def main():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8796), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    checks = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True,
                                  has_touch=True, device_scale_factor=2)
        page = await ctx.new_page(); errs = await boot(page)
        # locked before dungeon boss clear
        checks['locked_travel'] = await page.evaluate("""()=>{
          const g=window.__game; g.grant({level:72,quest:'done',lighthouseLit:true,
            clearedBosses:{forest:true,desert:true,snow:true,dungeon:true,canyon:true}});
          g.travel('plateau'); return {region:g.region(), unlocked:g.scene.unlocked()};}""")
        # unlock after dungeon boss clear (old high-level save migration path)
        checks['unlocked_travel'] = await page.evaluate("""()=>{
          const g=window.__game;
          const gear=['ruinsSword','ruinsArmor','ruinsHelm','ruinsBoots','ruinsRing','ruinsNeck'];
          const slots=['weapon','armor','helmet','boots','ring','necklace'];
          g.grant({clearedBosses:{forest:true,desert:true,snow:true,dungeon:true,canyon:true,ruins:true},
            hp:99999, mp:9999, gold:99999, advanced:{swordsman:true},
            skillLevels:{whirl:3,heavy:3,heal:3,dawnblade:3}, equippedActive:['dawnblade','heavy','heal'],
            items:gear.map((d,i)=>({uid:'qa'+i,defId:d,plus:5,optAtk:0,optDef:0,optHp:0})),
            equipped:Object.fromEntries(slots.map((sl,i)=>[sl,'qa'+i])),
            companions:{ria:{recruited:true,deployed:true,plus:3,hp:9999},kai:{recruited:true,deployed:true,plus:3,hp:9999},somi:{recruited:true,deployed:true,plus:3,hp:9999}}});
          g.travel('plateau');
          const s=g.scene;
          return {region:g.region(), x:Math.round(s.hero.x), y:Math.round(s.hero.y),
            pois:s.pois.filter(p=>p.regionId==='plateau').map(p=>p.kind+':'+(p.monsterId||p.id||'')),
            objective:s.mainObjectiveText()};}""")
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/phase8-plateau-390x844.png')
        # world map shows 6 nodes incl canyon, no horizontal overflow
        await page.click('#minimap'); await page.wait_for_timeout(600)
        await page.click('[data-map-tab="world"]'); await page.wait_for_timeout(600)
        checks['world_map'] = await page.evaluate("""()=>({
          nodes:[...document.querySelectorAll('.mapNode')].map(n=>n.dataset.mapRegion),
          overflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth})""")
        await page.screenshot(path=f'{OUT}/phase8-plateau-worldmap-390x844.png')
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        # battle a canyon normal monster via teleport + auto battle
        checks['battle'] = await page.evaluate("""()=>{
          const s=window.__game.scene;
          s.battleSpeed=2;
          const poi=s.pois.find(p=>p.monsterId==='plateauGoblin');
          s.hero.setPosition(poi.x, poi.y-60); s.moveTarget=null;
          return {poi:[poi.x,poi.y]};}""")
        await page.wait_for_timeout(2500)
        checks['in_battle'] = await page.evaluate('()=>window.__game.state().inBattle')
        await page.screenshot(path=f'{OUT}/phase8-plateau-battle-390x844.png')
        # wait for victory (Lv20 + huge hp, auto on)
        for _ in range(90):
            if not await page.evaluate('()=>window.__game.state().inBattle'):
                break
            await page.wait_for_timeout(1000)
        checks['after_battle'] = await page.evaluate("""()=>{
          const st=window.__game.state();
          return {inBattle:st.inBattle, level:st.level, gold:st.gold,
            items:st.items.length, region:window.__game.region()};}""")
        # save/reload keeps canyon position + unlock
        await page.evaluate('()=>window.__game.persistNow()')
        await page.wait_for_timeout(600); await page.reload()
        await page.wait_for_function('window.__game!==undefined', timeout=60000)
        await page.wait_for_timeout(900)
        checks['reloaded'] = await page.evaluate("""()=>({region:window.__game.region(),
          unlocked:window.__game.scene.unlocked()})""")
        checks['console_errors'] = errs[:3]
        await ctx.close(); await b.close()
    srv.shutdown()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    with open(f'{OUT}/phase8-ruins-results.json', 'w') as f:
        json.dump(checks, f, ensure_ascii=False, indent=1)

asyncio.run(main())
