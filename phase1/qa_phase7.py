import asyncio, json, os, time
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); os.makedirs(OUT,exist_ok=True)
URL='http://127.0.0.1:8793/?qa=1'
async def boot(page):
    errs=[]
    page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_function('window.__game!==undefined',timeout=60000)
    return errs
async def main():
    checks={}; allerrs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(proxy={'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}) if os.environ.get('https_proxy') else await pw.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844})
        page=await ctx.new_page(); errs=await boot(page)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{OUT}/phase7-title.png')
        checks['title_visible']=await page.evaluate("document.body.innerText.includes('새벽의 등대')")
        # start game if title button
        for sel in ['#titleStart','#startBtn','button:has-text("모험 시작")','button:has-text("계속")']:
            try:
                if await page.locator(sel).count() and await page.locator(sel).first.is_visible():
                    await page.locator(sel).first.click(); break
            except Exception: pass
        await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{OUT}/phase7-world.png')
        st=await page.evaluate('window.__game.state()')
        checks['fresh']={'level':st['level'],'hp':st['hp'],'gold':st['gold']}
        checks['overflow']=await page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        # menus
        for nav in ['hero','bag','party','quest','online','settings']:
            await page.click(f'[data-nav="{nav}"]'); await page.wait_for_timeout(600)
            checks[f'menu_{nav}']=await page.evaluate("document.getElementById('modalTitle').textContent")
            checks[f'close_visible_{nav}']=await page.evaluate("(()=>{const e=document.getElementById('modalClose');const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()")
            await page.screenshot(path=f'{OUT}/phase7-menu-{nav}.png')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(400)
        checks['escape_closes']=await page.evaluate("getComputedStyle(document.getElementById('modal')).display==='none'||document.getElementById('modal').hidden||!document.getElementById('modal').offsetParent")
        # grant endgame, visit regions, classes
        await page.evaluate("""window.__game.grant({level:14,gold:20000,essence:1000,hp:9999,mp:9999,quest:'done',lighthouseLit:true,
          clearedBosses:{forest:true,desert:true,snow:true},
          companions:{ria:{recruited:true,deployed:true,plus:3,hp:9999},kai:{recruited:true,deployed:true,plus:3,hp:9999},somi:{recruited:true,deployed:true,plus:3,hp:9999}}})""")
        for region in ['meadow','forest','desert','snow','dungeon']:
            await page.evaluate(f"window.__game.travel('{region}')"); await page.wait_for_timeout(900)
            checks[f'region_{region}']=await page.evaluate('window.__game.region()')
            await page.screenshot(path=f'{OUT}/phase7-region-{region}.png')
        for cls in ['swordsman','mage','guardian','archer']:
            await page.evaluate(f"window.__game.grant({{classId:'{cls}'}})"); await page.wait_for_timeout(500)
            checks[f'class_{cls}']=await page.evaluate('window.__game.state().classId')
        await page.evaluate("window.__game.grant({classId:'swordsman',advanced:{swordsman:true,mage:true,guardian:true,archer:true},advanced2:{swordsman:true}})")
        # dungeon 5 floors: start, speed up via scene if available
        await page.evaluate("window.__game.travel('dungeon')"); await page.wait_for_timeout(800)
        gold0=await page.evaluate('window.__game.state().gold')
        await page.evaluate('window.__game.startDungeon()')
        floors=[]
        for i in range(5):
            try:
                await page.wait_for_function('window.__game.state().inBattle===true',timeout=20000)
            except Exception:
                floors.append(f'floor{i+1}:no-battle'); break
            await page.evaluate("(()=>{const s=window.__game.scene; if('battleSpeed' in s) s.battleSpeed=2; if('speed' in s) s.speed=2; s.autoBattle=true;})()")
            if i==0:
                await page.wait_for_timeout(1200); await page.screenshot(path=f'{OUT}/phase7-dungeon-battle.png')
            # wait battle end or next-wave modal
            for _ in range(120):
                await page.wait_for_timeout(1000)
                s=await page.evaluate("({inBattle:window.__game.state().inBattle,modal:document.getElementById('modalTitle').textContent,vis:(()=>{const e=document.getElementById('nextWaveBtn');return !!e&&e.offsetParent!==null})(),clears:window.__game.state().dungeonClears,best:window.__game.state().dungeonBestFloor})")
                if s['vis']:
                    floors.append(f"floor{i+1}:modal best={s['best']}")
                    await page.click('#nextWaveBtn'); break
                if not s['inBattle'] and (s['clears']>0 or i==4):
                    floors.append(f"floor{i+1}:ended clears={s['clears']} best={s['best']} modal={s['modal']}")
                    break
            else:
                floors.append(f'floor{i+1}:timeout')
        checks['dungeon_floors']=floors
        await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{OUT}/phase7-dungeon-result.png')
        st=await page.evaluate('window.__game.state()')
        checks['dungeon']={'clears':st['dungeonClears'],'best':st['dungeonBestFloor'],'unlockedDiff':st['dungeonUnlockedDiff'],'gold_delta':st['gold']-gold0}
        # save reload
        await page.evaluate('window.__game.persistNow()'); await page.wait_for_timeout(800)
        checks['idb_settled']=await page.evaluate('window.__game.idbSettled()')
        before=await page.evaluate('({level:window.__game.state().level,gold:window.__game.state().gold,rev:window.__game.state().revision})')
        await page.reload(); await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1200)
        after=await page.evaluate('({level:window.__game.state().level,gold:window.__game.state().gold,rev:window.__game.state().revision})')
        checks['reload']={'before':before,'after':after}
        # multi-tab stale overwrite
        page2=await ctx.new_page(); await boot(page2); await page2.wait_for_timeout(1000)
        await page.evaluate("window.__game.grant({gold:31337})"); await page.wait_for_timeout(1000)
        checks['tab2_sync_gold']=await page2.evaluate('window.__game.state().gold')
        # landscape battle/menu
        await page.set_viewport_size({'width':844,'height':390}); await page.wait_for_timeout(1000)
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase7-landscape-menu.png')
        checks['landscape_overflow']=await page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        await page.keyboard.press('Escape')
        # PWA
        checks['pwa']=await page.evaluate("""async()=>{const m=await fetch('manifest.webmanifest').then(r=>r.status).catch(()=>0);
          const sw='serviceWorker' in navigator; let reg=false;
          if(sw){const r=await navigator.serviceWorker.getRegistration(); reg=!!r;}
          return {manifest:m,sw_supported:sw,sw_registered:reg}}""")
        # perf sample
        await page.set_viewport_size({'width':390,'height':844}); await page.wait_for_timeout(500)
        checks['fps']=await page.evaluate('window.__game.fps()')
        checks['memory']=await page.evaluate("performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null")
        allerrs+=errs
        # --- two-client Supabase online ---
        online={}
        try:
            suffix=str(int(time.time()))[-6:]
            pages=[]
            for idx,name in enumerate([f'QA7A{suffix}',f'QA7B{suffix}']):
                c=await b.new_context(viewport={'width':390,'height':844})
                p=await c.new_page(); e=await boot(p)
                await p.evaluate('localStorage.clear()'); await p.reload()
                await p.wait_for_function('window.__game!==undefined',timeout=60000); await p.wait_for_timeout(1000)
                await p.evaluate(f"window.__game.grant({{level:{10+idx},gold:5000,quest:'done',lighthouseLit:true,serverUrl:'https://dmapbchobhcakdxnilod.supabase.co'}})")
                await p.reload(); await p.wait_for_function('window.__game!==undefined',timeout=60000); await p.wait_for_timeout(1500)
                await p.evaluate('window.__game.showOnline()'); await p.wait_for_timeout(800)
                online[f'mode{idx}']=await p.evaluate('window.__game.online().mode')
                await p.fill('#onlineName',name); await p.click('#onlineGuest')
                await p.wait_for_timeout(4000)
                online[f'account{idx}']=await p.evaluate('window.__game.online().account')
                pages.append(p); allerrs+=e
            p1,p2=pages
            await p1.evaluate('window.__game.showOnline()'); await p1.wait_for_timeout(800)
            if await p1.locator('#onlineSave').count(): await p1.click('#onlineSave'); await p1.wait_for_timeout(3000)
            if await p1.locator('#createPartyBtn').count(): await p1.click('#createPartyBtn'); await p1.wait_for_timeout(3000)
            snap1=await p1.evaluate('window.__game.online().snapshot')
            online['party1']=snap1.get('party') if snap1 else None
            code=(online['party1'] or {}).get('code')
            if code:
                await p2.evaluate('window.__game.showOnline()'); await p2.wait_for_timeout(800)
                if await p2.locator('#onlineSave').count(): await p2.click('#onlineSave'); await p2.wait_for_timeout(3000)
                await p2.fill('#partyCode',code); await p2.click('#joinPartyBtn'); await p2.wait_for_timeout(4000)
                snap2=await p2.evaluate('window.__game.online().snapshot')
                online['party2_members']=len((snap2.get('party') or {}).get('members',[])) if snap2 else None
                await p1.screenshot(path=f'{OUT}/phase7-online-party.png')
                # coop from p1
                await p1.evaluate('window.__game.showOnline()'); await p1.wait_for_timeout(1000)
                gold_before=await p1.evaluate('window.__game.state().gold')
                if await p1.locator('#coopBtn').count():
                    online['coop_disabled']=await p1.evaluate("document.getElementById('coopBtn').disabled")
                    if not online['coop_disabled']:
                        await p1.click('#coopBtn'); await p1.wait_for_timeout(6000)
                        online['coop_modal']=await p1.evaluate("document.getElementById('modalTitle').textContent")
                        online['coop_gold_delta']=(await p1.evaluate('window.__game.state().gold'))-gold_before
                        await p1.screenshot(path=f'{OUT}/phase7-online-coop.png')
                # disconnect/reconnect: reload p2, re-guest same name, party persists?
                await p2.reload(); await p2.wait_for_function('window.__game!==undefined',timeout=60000); await p2.wait_for_timeout(1500)
                await p2.evaluate('window.__game.showOnline()'); await p2.wait_for_timeout(800)
                await p2.fill('#onlineName',f'QA7B{suffix}'); await p2.click('#onlineGuest'); await p2.wait_for_timeout(4000)
                snap2b=await p2.evaluate('window.__game.online().snapshot')
                online['reconnect_party_members']=len((snap2b.get('party') or {}).get('members',[])) if snap2b and snap2b.get('party') else 0
        except Exception as ex:
            online['error']=repr(ex)
        checks['online']=online
        print(json.dumps(checks,ensure_ascii=False,indent=1,default=str))
        print('CONSOLE ERRORS',allerrs)
        await b.close()
asyncio.run(main())
