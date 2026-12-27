import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'

async def boot(page, grant=None):
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.evaluate('localStorage.clear()'); await page.reload()
    await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.wait_for_timeout(1000)
    if grant:
        await page.evaluate("(g)=>window.__game.grant(g)", grant)
    return errs

MEASURE = """()=>{
  const body=document.getElementById('modalBody');
  const wrap=document.querySelector('.mapWrap'); const wr=wrap?.getBoundingClientRect();
  const nav=document.getElementById('nav').getBoundingClientRect();
  const move=document.getElementById('mapMoveBtn')||document.getElementById('mapToWorldBtn');
  const mr=move?.getBoundingClientRect();
  const close=document.getElementById('modalClose').getBoundingClientRect();
  const nodes=[...document.querySelectorAll('.mapNode,.mapPoi')];
  return {title:document.getElementById('modalTitle').textContent,
    scrollPx:body.scrollHeight-body.clientHeight,
    overflowX:{doc:document.documentElement.scrollWidth-document.documentElement.clientWidth,
      modalBody:body.scrollWidth-body.clientWidth},
    mapRect:wr?{w:Math.round(wr.width),h:Math.round(wr.height),
      aspect:+(wr.width/wr.height).toFixed(3)}:null,
    canvas:(()=>{const c=wrap?.querySelector('canvas');return c?[c.width,c.height]:null})(),
    moveVisible:mr?mr.top>=0&&mr.bottom<=nav.top:false,
    moveDisabled:move?move.disabled:null,
    closeVisible:close.top>=0&&close.bottom<=innerHeight,
    nodes:nodes.length,
    nodeMinTouch:nodes.length?Math.min(...nodes.map(n=>{const r=n.getBoundingClientRect();
      return Math.min(r.width,r.height)})):null,
    detail:document.querySelector('.mapDetailText')?.innerText.slice(0,160)};
}"""

async def main():
    checks = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        # viewports: region + world tabs, fresh save (only meadow unlocked)
        for w, h in [(390,844),(390,720),(320,568),(360,640),(412,915),(844,390)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=True,
                                      has_touch=True, device_scale_factor=2)
            page = await ctx.new_page(); errs = await boot(page)
            await page.click('#minimap'); await page.wait_for_timeout(700)
            checks[f'region_{w}x{h}'] = await page.evaluate(MEASURE)
            if (w, h) in [(390,844),(390,720)]:
                await page.screenshot(path=f'{OUT}/map028-region-{w}x{h}.png')
            await page.click('[data-map-tab="world"]'); await page.wait_for_timeout(700)
            checks[f'world_{w}x{h}'] = await page.evaluate(MEASURE)
            if (w, h) in [(390,844),(390,720),(844,390)]:
                await page.screenshot(path=f'{OUT}/map028-world-{w}x{h}.png')
            checks[f'errs_{w}x{h}'] = errs[:2]
            await ctx.close()
        # interactions: locked select does not travel; explicit move travels
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True,
                                  has_touch=True, device_scale_factor=2)
        page = await ctx.new_page()
        errs = await boot(page, {'level': 14, 'gold': 9999, 'hp': 9999, 'mp': 9999,
                                 'lighthouseLit': True,
                                 'clearedBosses': {'forest': True, 'desert': True, 'snow': True}})
        await page.click('#minimap'); await page.wait_for_timeout(600)
        # POI marker coordinate check: boss marker % vs real coords
        checks['poi_coords'] = await page.evaluate("""()=>{
          const s=window.__game.scene; const region=s.currentRegion();
          const boss=s.pois.find(p=>p.kind==='boss'&&p.regionId===region.id);
          const el=[...document.querySelectorAll('.mapPoi')].find(e=>e.className.includes('poi-boss'));
          return {region:region.id,bossXY:[boss.x,boss.y],
            markerLeft:el?.style.left,markerTop:el?.style.top,
            expectLeft:(boss.x/1560*100).toFixed(2)+'%',
            expectTop:((boss.y-region.y0)/(region.y1-region.y0)*100).toFixed(2)+'%'}}""")
        # tap NPC marker -> detail name
        if await page.locator('.poi-npc').count():
            await page.click('.poi-npc'); await page.wait_for_timeout(300)
            checks['poi_detail'] = await page.evaluate(
                "document.getElementById('mapPoiDetail').innerText")
        await page.click('[data-map-tab="world"]'); await page.wait_for_timeout(600)
        pos0 = await page.evaluate("(()=>{const s=window.__game.scene;return [s.hero.x,s.hero.y,s.currentRegion().id]})()")
        await page.click('[data-map-region="dungeon"]'); await page.wait_for_timeout(500)
        checks['select_no_travel'] = await page.evaluate(
            "(p0)=>{const s=window.__game.scene;return {before:p0,after:[s.hero.x,s.hero.y,s.currentRegion().id]}}", pos0)
        checks['dungeon_detail'] = await page.evaluate(MEASURE)
        await page.screenshot(path=f'{OUT}/map028-world-dungeon-selected.png')
        await page.click('#mapMoveBtn'); await page.wait_for_timeout(800)
        checks['after_move'] = await page.evaluate(
            "(()=>{const s=window.__game.scene;return {region:s.currentRegion().id,pos:[Math.round(s.hero.x),Math.round(s.hero.y)],modal:s.modalOpen()}})()")
        await page.screenshot(path=f'{OUT}/map028-after-move.png')
        # region map in dungeon + minimap screenshot
        await page.click('#minimap'); await page.wait_for_timeout(600)
        checks['dungeon_region'] = await page.evaluate(MEASURE)
        await page.screenshot(path=f'{OUT}/map028-region-dungeon.png')
        await page.click('#modalClose'); await page.wait_for_timeout(400)
        checks['minimap'] = await page.evaluate("""()=>{
          const c=document.getElementById('minimap'); const r=c.getBoundingClientRect();
          return {css:[Math.round(r.width),Math.round(r.height)],internal:[c.width,c.height]}}""")
        await page.screenshot(path=f'{OUT}/map028-minimap-hud.png')
        # locked region: fresh-ish state via grant clearing progress is not
        # possible through grant; use scene save mutation through __game
        await page.evaluate("""()=>{const s=window.__game.scene;
          s.save.lighthouseLit=false; s.save.clearedBosses={}; s.hero.setPosition(430,1010);
          s.cameras.main.setBounds(0,0,1560,2340); s.refreshHud()}""")
        await page.click('#minimap'); await page.wait_for_timeout(500)
        await page.click('[data-map-tab="world"]'); await page.wait_for_timeout(500)
        await page.click('[data-map-region="snow"]'); await page.wait_for_timeout(500)
        checks['locked'] = await page.evaluate(MEASURE)
        await page.screenshot(path=f'{OUT}/map028-world-locked.png')
        checks['interaction_errs'] = errs[:3]
        await ctx.close(); await b.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    with open(f'{OUT}/map028-results.json', 'w') as f:
        json.dump(checks, f, ensure_ascii=False, indent=1)

asyncio.run(main())
