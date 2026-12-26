import asyncio, json, os, time
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa')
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
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        # QA-022 reset from dungeon
        ctx=await b.new_context(viewport={'width':390,'height':844})
        page=await ctx.new_page(); allerrs+=await boot(page)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1000)
        await page.evaluate("""window.__game.grant({level:14,gold:9999,quest:'done',lighthouseLit:true,
          clearedBosses:{forest:true,desert:true,snow:true},x:780,y:6520})""")
        await page.evaluate("window.__game.travel('dungeon')"); await page.wait_for_timeout(800)
        checks['pre_reset']=await page.evaluate('({level:window.__game.state().level,x:window.__game.state().x,y:window.__game.state().y,epoch:window.__game.state().epoch})')
        await page.click('[data-nav="settings"]'); await page.wait_for_timeout(600)
        # find reset button
        btns=await page.evaluate("Array.from(document.querySelectorAll('#modalBody button')).map(e=>e.id+':'+e.textContent)")
        checks['settings_btns']=btns
        await page.evaluate("document.querySelectorAll('#modalBody button').forEach(e=>{if(e.textContent.includes('처음부터'))e.click()})")
        await page.wait_for_timeout(600)
        await page.click('#resetConfirmBtn')
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(2000)
        checks['post_reset']=await page.evaluate('({level:window.__game.state().level,gold:window.__game.state().gold,x:window.__game.state().x,y:window.__game.state().y,quest:window.__game.state().quest,epoch:window.__game.state().epoch})')
        await page.reload(); await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1500)
        checks['post_reset_reload']=await page.evaluate('({level:window.__game.state().level,x:window.__game.state().x,y:window.__game.state().y})')
        await page.screenshot(path=f'{OUT}/phase7-after-reset.png')
        # QA-030 idle claim
        await page.evaluate('window.__game.setIdleHours(2)'); await page.wait_for_timeout(800)
        gold0=await page.evaluate('window.__game.state().gold')
        if await page.locator('#idleClaim').count():
            await page.wait_for_timeout(5000)  # periodic persist changes revision meanwhile
            await page.click('#idleClaim'); await page.wait_for_timeout(800)
            checks['idle_claim']={'gold_delta':(await page.evaluate('window.__game.state().gold'))-gold0,
              'modal':await page.evaluate("document.getElementById('modalTitle').textContent")}
        # QA-028 map via minimap
        await page.click('#minimap'); await page.wait_for_timeout(600)
        checks['map_title']=await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.screenshot(path=f'{OUT}/phase7-map.png')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(600)
        checks['quest_title']=await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.keyboard.press('Escape')
        # battle screenshot after overlap fix
        await page.evaluate("""window.__game.grant({level:14,gold:20000,quest:'done',lighthouseLit:true,
          clearedBosses:{forest:true,desert:true,snow:true},
          companions:{ria:{recruited:true,deployed:true,plus:3,hp:9999},kai:{recruited:true,deployed:true,plus:3,hp:9999},somi:{recruited:true,deployed:true,plus:3,hp:9999}}})""")
        await page.evaluate("window.__game.travel('dungeon')"); await page.wait_for_timeout(600)
        await page.evaluate('window.__game.startDungeon()')
        await page.wait_for_function('window.__game.state().inBattle===true',timeout=60000)
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f'{OUT}/phase7-battle-after.png')
        checks['battle']=await page.evaluate('window.__game.state().inBattle')
        # online 2-client
        online={}
        try:
            suffix=str(int(time.time()))[-6:]; pages=[]
            for idx,name in enumerate([f'QA7A{suffix}',f'QA7B{suffix}']):
                c=await b.new_context(viewport={'width':390,'height':844})
                p=await c.new_page(); allerrs+=await boot(p)
                await p.evaluate('localStorage.clear()'); await p.reload()
                await p.wait_for_function('window.__game!==undefined',timeout=60000); await p.wait_for_timeout(800)
                await p.evaluate(f"window.__game.grant({{level:{10+idx},gold:5000,quest:'done',lighthouseLit:true,serverUrl:'https://dmapbchobhcakdxnilod.supabase.co'}})")
                await p.reload(); await p.wait_for_function('window.__game!==undefined',timeout=60000); await p.wait_for_timeout(1200)
                await p.evaluate('window.__game.showOnline()'); await p.wait_for_timeout(600)
                online[f'mode{idx}']=await p.evaluate('window.__game.online().mode')
                await p.fill('#onlineName',name); await p.click('#onlineGuest'); await p.wait_for_timeout(6000)
                online[f'account{idx}']=await p.evaluate('window.__game.online().account')
                pages.append(p)
            p1,p2=pages
            await p1.evaluate('window.__game.showOnline()'); await p1.wait_for_timeout(600)
            if await p1.locator('#onlineSave').count(): await p1.click('#onlineSave'); await p1.wait_for_timeout(4000)
            if await p1.locator('#createPartyBtn').count(): await p1.click('#createPartyBtn'); await p1.wait_for_timeout(4000)
            snap1=await p1.evaluate('window.__game.online().snapshot')
            online['party1']=(snap1 or {}).get('party')
            code=(online['party1'] or {}).get('code')
            if code:
                await p2.evaluate('window.__game.showOnline()'); await p2.wait_for_timeout(600)
                if await p2.locator('#onlineSave').count(): await p2.click('#onlineSave'); await p2.wait_for_timeout(4000)
                await p2.fill('#partyCode',code); await p2.click('#joinPartyBtn'); await p2.wait_for_timeout(5000)
                snap2=await p2.evaluate('window.__game.online().snapshot')
                online['party2_members']=len(((snap2 or {}).get('party') or {}).get('members',[]))
                await p1.evaluate('window.__game.showOnline()'); await p1.wait_for_timeout(1500)
                await p1.screenshot(path=f'{OUT}/phase7-online-party.png')
                gold_before=await p1.evaluate('window.__game.state().gold')
                if await p1.locator('#coopBtn').count():
                    online['coop_disabled']=await p1.evaluate("document.getElementById('coopBtn').disabled")
                    if not online['coop_disabled']:
                        await p1.click('#coopBtn'); await p1.wait_for_timeout(8000)
                        online['coop_modal']=await p1.evaluate("document.getElementById('modalTitle').textContent")
                        online['coop_gold_delta']=(await p1.evaluate('window.__game.state().gold'))-gold_before
                        await p1.screenshot(path=f'{OUT}/phase7-online-coop.png')
                await p2.reload(); await p2.wait_for_function('window.__game!==undefined',timeout=60000); await p2.wait_for_timeout(1200)
                await p2.evaluate('window.__game.showOnline()'); await p2.wait_for_timeout(600)
                await p2.fill('#onlineName',f'QA7B{suffix}'); await p2.click('#onlineGuest'); await p2.wait_for_timeout(6000)
                snap2b=await p2.evaluate('window.__game.online().snapshot')
                online['reconnect_party_members']=len(((snap2b or {}).get('party') or {}).get('members',[]))
        except Exception as ex:
            online['error']=repr(ex)
        checks['online']=online
        print(json.dumps(checks,ensure_ascii=False,indent=1,default=str))
        print('CONSOLE ERRORS',allerrs)
        await b.close()
asyncio.run(main())
