import asyncio, json, os
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); os.makedirs(OUT,exist_ok=True)
URL='http://127.0.0.1:8793/?qa=1'
ITEMS=['sword1','sword2','staff1','bow1','armor1','armor2','helm1','helm2','boots1','boots2','ring1','ring2','neck1','neck2',
 'forestSword','forestArmor','forestHelm','forestBoots','desertSword','desertArmor','desertHelm','desertBoots']
async def boot(page):
    errs=[]
    page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_function('window.__game!==undefined',timeout=60000)
    await page.evaluate('localStorage.clear()'); await page.reload()
    await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1200)
    return errs
async def grant22(page):
    items=[{'uid':f'qa{i}','defId':d,'plus':i%4,'optAtk':0,'optDef':0,'optHp':0} for i,d in enumerate(ITEMS)]
    await page.evaluate("""(items)=>window.__game.grant({level:9,gold:7583,essence:470,hp:9999,mp:9999,items,
      equipped:{weapon:'qa1',helmet:'qa7',armor:'qa5',boots:'qa9',ring:'qa11',necklace:'qa13'},
      companions:{ria:{recruited:true,deployed:true,plus:1,hp:9999},kai:{recruited:true,deployed:true,plus:1,hp:9999},somi:{recruited:true,deployed:true,plus:1,hp:9999}}})""",items)
async def bag_measure(page):
    return await page.evaluate("""()=>{
      const cells=[...document.querySelectorAll('.invCell')];
      const body=document.getElementById('modalBody'); const br=body.getBoundingClientRect();
      const nav=document.getElementById('nav').getBoundingClientRect();
      const vis=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=br.top&&r.bottom<=Math.min(br.bottom,nav.top)&&r.left>=0&&r.right<=innerWidth});
      const modal=document.getElementById('modal').getBoundingClientRect();
      return {cells:cells.length,visibleFirstScreen:vis.length,bodyScrollH:body.scrollHeight,bodyClientH:body.clientHeight,
        scrollPx:body.scrollHeight-body.clientHeight,modalH:Math.round(modal.height),
        cellW:cells[0]?Math.round(cells[0].getBoundingClientRect().width):0,
        cellH:cells[0]?Math.round(cells[0].getBoundingClientRect().height):0,
        overflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    }""")
async def overlap(page):
    return await page.evaluate("""()=>{
      const els=[...document.querySelectorAll('#modal button,#modal select,#modal .itemRow,#modal .invCell,#modal .equipMini')]
        .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight});
      let bad=[];
      for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
        const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
        if(els[i].contains(els[j])||els[j].contains(els[i]))continue;
        const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left), oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
        if(ox>4&&oy>4)bad.push([els[i].className+'/'+els[i].textContent.trim().slice(0,14),els[j].className+'/'+els[j].textContent.trim().slice(0,14),Math.round(ox),Math.round(oy)]);
      }
      return bad.slice(0,8);
    }""")
async def canvas_aspect(page):
    return await page.evaluate("""()=>{
      const c=document.querySelector('#game canvas'); const r=c.getBoundingClientRect();
      return {internal:[c.width,c.height],rect:[Math.round(r.width),Math.round(r.height)],
        internalAspect:+(c.width/c.height).toFixed(3),rectAspect:+(r.width/r.height).toFixed(3),
        vp:[innerWidth,innerHeight],fillH:+(r.height/innerHeight).toFixed(3),fillW:+(r.width/innerWidth).toFixed(3)};
    }""")
async def main():
    checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
        page=await ctx.new_page(); errs=await boot(page)
        await grant22(page)
        # --- bag one screen 390x844 ---
        await page.click('[data-nav="bag"]'); await page.wait_for_timeout(600)
        checks['bag390']=await bag_measure(page)
        checks['bag390_overlap']=await overlap(page)
        await page.screenshot(path=f'{OUT}/phase71-bag-390.png')
        # detail sheet: tap first cell, equip/enhance visible, close preserves
        await page.click('.invCell >> nth=0'); await page.wait_for_timeout(400)
        checks['detail_open']=await page.evaluate("document.getElementById('itemSheet').classList.contains('open')")
        checks['detail_text']=await page.evaluate("document.getElementById('itemSheet').innerText.slice(0,160)")
        await page.screenshot(path=f'{OUT}/phase71-bag-detail.png')
        await page.click('#itemSheetClose'); await page.wait_for_timeout(300)
        # filter via select + slot summary
        await page.select_option('#bagFilterSel','weapon'); await page.wait_for_timeout(400)
        checks['filter_weapon_cells']=await page.evaluate("document.querySelectorAll('.invCell').length")
        await page.select_option('#bagFilterSel','all'); await page.wait_for_timeout(300)
        await page.select_option('#bagSortSel','name'); await page.wait_for_timeout(300)
        checks['sort_name_first']=await page.evaluate("document.querySelector('.invCell .nm').textContent")
        await page.select_option('#bagSortSel','score'); await page.wait_for_timeout(300)
        # auto equip preview dialog is short
        await page.click('#autoEquipBtn'); await page.wait_for_timeout(400)
        checks['autoequip_dialog']=await page.evaluate("""()=>{const m=document.getElementById('modal');const r=m.getBoundingClientRect();
          return {title:document.getElementById('modalTitle').textContent,h:Math.round(r.height),dialog:m.classList.contains('modal-dialog')}}""")
        await page.screenshot(path=f'{OUT}/phase71-autoequip.png')
        if await page.locator('#autoEquipNo').count(): await page.click('#autoEquipNo'); await page.wait_for_timeout(300)
        # --- menus first screen ---
        for nav in ['hero','party','quest','online','settings']:
            await page.click(f'[data-nav="{nav}"]'); await page.wait_for_timeout(500)
            checks[f'menu_{nav}']=await page.evaluate("""()=>{const body=document.getElementById('modalBody');
              return {title:document.getElementById('modalTitle').textContent,scrollPx:body.scrollHeight-body.clientHeight,
              closeVisible:(()=>{const r=document.getElementById('modalClose').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()}}""")
            checks[f'menu_{nav}_overlap']=await overlap(page)
            await page.screenshot(path=f'{OUT}/phase71-menu-{nav}.png')
        # hero tabs
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(400)
        for tab in ['class','skill','stats']:
            await page.click(f'[data-tab="{tab}"]'); await page.wait_for_timeout(400)
            await page.screenshot(path=f'{OUT}/phase71-hero-{tab}.png')
            checks[f'hero_{tab}_overlap']=await overlap(page)
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        # --- victory dialog short (QA-032) via idle dialog + real battle ---
        await page.evaluate('window.__game.setIdleHours(3)'); await page.wait_for_timeout(500)
        checks['idle_dialog']=await page.evaluate("""()=>{const m=document.getElementById('modal');const r=m.getBoundingClientRect();
          return {title:document.getElementById('modalTitle').textContent,h:Math.round(r.height),dialog:m.classList.contains('modal-dialog')}}""")
        await page.screenshot(path=f'{OUT}/phase71-idle-dialog.png')
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        # --- battle: QA-034 guards + QA-035 pending result ---
        await page.evaluate("window.__game.grant({level:20,hp:99999,mp:9999,autoHunt:false})")
        # teleport near a meadow monster poi and start battle directly via scene
        started=await page.evaluate("""()=>{const s=window.__game.scene;const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);
          if(!poi)return false; s.hero.setPosition(poi.x,poi.y+40); s.startBattle(poi); s.battleSpeed=1; s.autoBattle=true; s.foes.forEach(f=>{f.hp=999999;f.maxHp=999999}); return s.inBattle}""")
        checks['battle_started']=started
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/phase71-battle.png')
        if started:
            # open party during battle: deploy buttons disabled, notice shown, followers hidden
            await page.click('[data-nav="party"]'); await page.wait_for_timeout(500)
            checks['battle_party']=await page.evaluate("""()=>{const s=window.__game.scene;
              return {notice:document.body.innerText.includes('전투 중 —'),
                deployDisabled:[...document.querySelectorAll('[data-deploy]')].every(b=>b.disabled),
                deployedBefore:Object.values(s.save.companions).map(c=>c.deployed),
                followersVisible:s.followers.filter(f=>f.img.visible).length,
                allies:s.allies.length}}""")
            # try forcing handler path: battleLocked blocks
            checks['battle_lock_party']=await page.evaluate("""()=>{const s=window.__game.scene;
              const before=s.save.companions.somi.deployed; s.battleLocked('파티 배치');
              return {blocked:s.inBattle,unchanged:s.save.companions.somi.deployed===before}}""")
            await page.screenshot(path=f'{OUT}/phase71-battle-party-locked.png')
            # bag during battle: auto equip disabled
            await page.click('[data-nav="bag"]'); await page.wait_for_timeout(500)
            checks['battle_bag']=await page.evaluate("""()=>({autoDisabled:document.getElementById('autoEquipBtn').disabled,
              notice:document.body.innerText.includes('전투 중 —')})""")
            await page.click('#modalClose'); await page.wait_for_timeout(300)
            # QA-035: open menu right at battle end -> result waits, then shows on close
            gold0=await page.evaluate('window.__game.state().gold')
            await page.evaluate("""()=>{const s=window.__game.scene; s.foes.forEach(f=>{f.hp=1}); s.showPartyPanel(); s.winBattle();}""")
            await page.wait_for_timeout(1000)
            checks['result_pending']=await page.evaluate("""()=>{const s=window.__game.scene;
              return {modalTitle:document.getElementById('modalTitle').textContent,pending:!!s.pendingResult,inBattle:s.inBattle}}""")
            await page.click('#modalClose'); await page.wait_for_timeout(500)
            checks['result_after_close']=await page.evaluate("""()=>{const m=document.getElementById('modal');const r=m.getBoundingClientRect();
              return {title:document.getElementById('modalTitle').textContent,h:Math.round(r.height),dialog:m.classList.contains('modal-dialog'),
              visible:m.style.display}}""")
            await page.screenshot(path=f'{OUT}/phase71-victory-dialog.png')
            gold1=await page.evaluate('window.__game.state().gold')
            checks['victory_gold_delta']=gold1-gold0
            # double winBattle does not re-settle
            await page.evaluate('window.__game.scene.winBattle()'); await page.wait_for_timeout(300)
            checks['double_win_gold_delta']=await page.evaluate('window.__game.state().gold')-gold1
            if await page.locator('#victoryOk').count(): await page.click('#victoryOk')
            await page.wait_for_timeout(300)
            checks['followers_after_battle']=await page.evaluate("""()=>{const s=window.__game.scene;
              return {followers:s.followers.length,visible:s.followers.filter(f=>f.img.visible).length}}""")
        # --- canvas aspect / resize (QA-020) ---
        checks['canvas_390x844']=await canvas_aspect(page)
        for w,h,name in [(500,860,'500x860'),(360,740,'360'),(320,640,'320'),(844,390,'landscape'),(390,844,'back390')]:
            await page.set_viewport_size({'width':w,'height':h}); await page.wait_for_timeout(700)
            checks[f'canvas_{name}']=await canvas_aspect(page)
            if name in ('320','landscape'):
                await page.click('[data-nav="bag"]'); await page.wait_for_timeout(500)
                checks[f'bag_{name}']=await bag_measure(page)
                checks[f'bag_{name}_overlap']=await overlap(page)
                await page.screenshot(path=f'{OUT}/phase71-bag-{name}.png')
                await page.click('#modalClose'); await page.wait_for_timeout(300)
            if name=='landscape': await page.screenshot(path=f'{OUT}/phase71-landscape.png')
        checks['console_errors']=errs[:10]
        await b.close()
    open(os.path.join(OUT,'phase71-results.json'),'w').write(json.dumps(checks,ensure_ascii=False,indent=1))
    print(json.dumps(checks,ensure_ascii=False,indent=1))
asyncio.run(main())
