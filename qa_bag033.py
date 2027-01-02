import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa'); os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8793/?qa=1'
DEFS = ['sword1','sword2','staff1','bow1','armor1','armor2','helm1','helm2','boots1','boots2',
 'ring1','ring2','neck1','neck2','forestSword','forestArmor','forestHelm','forestBoots',
 'desertSword','desertArmor','desertHelm','desertBoots','snowSword','snowArmor','snowHelm',
 'snowBoots','abyssSword','abyssArmor','abyssHelm','abyssBoots','abyssRing','abyssNeck']

async def boot(page):
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.evaluate('localStorage.clear()'); await page.reload()
    await page.wait_for_function('window.__game!==undefined', timeout=60000)
    await page.wait_for_timeout(1000)
    return errs

async def grant(page, n):
    items = [{'uid': f'qa{i}', 'defId': DEFS[i % len(DEFS)], 'plus': (i * 7) % 11,
              'optAtk': i % 5, 'optDef': 0, 'optHp': 0} for i in range(n)]
    await page.evaluate("""(items)=>window.__game.grant({level:14,gold:123456,essence:470,
      hp:9999,mp:9999,items,equipped:{weapon:'qa26',helmet:'qa27',armor:'qa28',
      boots:'qa29',ring:'qa30',necklace:'qa31'}})""", items)

MEASURE = """()=>{
  const cells=[...document.querySelectorAll('.invCell')];
  const body=document.getElementById('modalBody'); const br=body.getBoundingClientRect();
  const nav=document.getElementById('nav').getBoundingClientRect();
  const vis=cells.filter(c=>{const r=c.getBoundingClientRect();
    return r.top>=br.top&&r.bottom<=Math.min(br.bottom,nav.top)&&r.left>=0&&r.right<=innerWidth});
  const els={doc:document.documentElement,body:document.body,modalBody:body,
    grid:document.querySelector('.invGrid'),equip:document.querySelector('.equipSummary'),
    controls:document.querySelector('.bagControls'),sheet:document.getElementById('itemSheet')};
  const ox={}; for(const k in els){const e=els[k]; ox[k]=e?e.scrollWidth-e.clientWidth:null}
  const clipped=cells.filter(c=>{const r=c.getBoundingClientRect();return r.left<0||r.right>innerWidth}).length;
  return {cells:cells.length,visible:vis.length,scrollPx:body.scrollHeight-body.clientHeight,
    overflowX:ox,clippedCells:clipped,vw:innerWidth,vh:innerHeight,
    cellW:cells[0]?Math.round(cells[0].getBoundingClientRect().width):0,
    cellH:cells[0]?Math.round(cells[0].getBoundingClientRect().height):0,
    upBadges:document.querySelectorAll('.upBadge').length,
    eqBadges:document.querySelectorAll('.eqBadge').length,
    deltaText:document.querySelectorAll('.invCell .delta').length};
}"""

async def main():
    checks = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b = await pw.chromium.launch(**kw)
        # counts x viewports
        for n, w, h in [(22,390,844),(22,390,720),(22,360,640),(22,320,568),(22,412,915),
                        (55,390,844),(55,390,720),(100,390,844),(300,390,844),(55,844,390)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=True,
                                      has_touch=True, device_scale_factor=2)
            page = await ctx.new_page(); errs = await boot(page)
            await grant(page, n)
            await page.click('[data-nav="bag"]'); await page.wait_for_timeout(600)
            key = f'n{n}_{w}x{h}'
            checks[key] = await page.evaluate(MEASURE)
            checks[key]['errs'] = errs[:2]
            if (n, w, h) in [(55,390,844),(55,390,720),(22,390,720),(300,390,844)]:
                await page.screenshot(path=f'{OUT}/bag033-after-{key}.png')
            # last item reachable by scrolling the list only
            await page.evaluate("document.getElementById('modalBody').scrollTop=999999")
            await page.wait_for_timeout(350)
            checks[key]['lastVisible'] = await page.evaluate("""()=>{
              const cells=[...document.querySelectorAll('.invCell')];
              const r=cells[cells.length-1].getBoundingClientRect();
              const nav=document.getElementById('nav').getBoundingClientRect();
              return r.bottom<=nav.top+1 && r.top>=0 && r.left>=0 && r.right<=innerWidth}""")
            if (n, w, h) == (55,390,844):
                await page.screenshot(path=f'{OUT}/bag033-after-{key}-bottom.png')
            await ctx.close()
        # interactions at 55 items
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True,
                                  has_touch=True, device_scale_factor=2)
        page = await ctx.new_page(); errs = await boot(page)
        await grant(page, 55)
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(600)
        # filter + count label
        await page.select_option('#bagFilterSel', 'weapon'); await page.wait_for_timeout(400)
        checks['filter_weapon'] = await page.evaluate("""()=>({cells:document.querySelectorAll('.invCell').length,
          top:document.querySelector('.bagTop').innerText})""")
        await page.select_option('#bagFilterSel', 'all'); await page.wait_for_timeout(300)
        for sort in ['grade', 'plus', 'name', 'score']:
            await page.select_option('#bagSortSel', sort); await page.wait_for_timeout(250)
            checks[f'sort_{sort}_first'] = await page.evaluate(
                "document.querySelector('.invCell .nm').textContent")
        # scroll preservation + detail sheet with art
        await page.evaluate("document.getElementById('modalBody').scrollTop=300")
        await page.wait_for_timeout(200)
        await page.click('.invCell >> nth=20'); await page.wait_for_timeout(400)
        checks['detail'] = await page.evaluate("""()=>{const sh=document.getElementById('itemSheet');
          return {open:sh.classList.contains('open'),hasArt:!!sh.querySelector('.detailArt svg'),
            text:sh.innerText.slice(0,200),scrollTop:document.getElementById('modalBody').scrollTop}}""")
        await page.screenshot(path=f'{OUT}/bag033-after-detail.png')
        # enhance from detail keeps sheet + scroll
        before = await page.evaluate("window.__game.scene.save.gold")
        await page.click('#detailEnhance'); await page.wait_for_timeout(400)
        checks['enhance'] = await page.evaluate("""(g)=>({goldBefore:g,goldAfter:window.__game.scene.save.gold,
          sheetOpen:document.getElementById('itemSheet').classList.contains('open'),
          scrollTop:document.getElementById('modalBody').scrollTop})""", before)
        await page.click('#itemSheetClose'); await page.wait_for_timeout(250)
        # equip a non-equipped item via detail (2 taps)
        await page.evaluate("document.getElementById('modalBody').scrollTop=0")
        await page.wait_for_timeout(200)
        uid = await page.evaluate("""()=>{const s=window.__game.scene;
          const it=s.save.items.find(i=>!Object.values(s.save.equipped).includes(i.uid));
          return it.uid}""")
        await page.click(f'[data-item="{uid}"]'); await page.wait_for_timeout(350)
        await page.click('#detailEquip'); await page.wait_for_timeout(400)
        checks['equip'] = await page.evaluate(
            "(uid)=>Object.values(window.__game.scene.save.equipped).includes(uid)", uid)
        await page.click('#itemSheetClose'); await page.wait_for_timeout(250)
        # decompose a non-equipped item
        uid2 = await page.evaluate("""()=>{const s=window.__game.scene;
          return s.save.items.find(i=>!Object.values(s.save.equipped).includes(i.uid)).uid}""")
        n0 = await page.evaluate("window.__game.scene.save.items.length")
        await page.click(f'[data-item="{uid2}"]'); await page.wait_for_timeout(350)
        await page.click('#detailDecompose'); await page.wait_for_timeout(400)
        checks['decompose'] = await page.evaluate(
            "(n0)=>({before:n0,after:window.__game.scene.save.items.length})", n0)
        # set detail toggle + auto equip preview
        await page.click('#setToggle'); await page.wait_for_timeout(300)
        checks['set_detail'] = await page.evaluate(
            "document.querySelector('.setDetail')?.innerText.slice(0,120) ?? null")
        await page.click('#autoEquipBtn'); await page.wait_for_timeout(400)
        checks['autoequip'] = await page.evaluate(
            "document.getElementById('modalTitle').textContent")
        if await page.locator('#autoEquipNo').count():
            await page.click('#autoEquipNo'); await page.wait_for_timeout(300)
        checks['interaction_errs'] = errs[:3]
        await ctx.close(); await b.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1))
    with open(f'{OUT}/bag033-results.json', 'w') as f:
        json.dump(checks, f, ensure_ascii=False, indent=1)

asyncio.run(main())
