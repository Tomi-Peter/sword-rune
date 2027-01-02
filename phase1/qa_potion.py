import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8802),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8802/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        checks['r']=await page.evaluate("""async()=>{const g=window.__game,s=g.scene;const out={};
          out.startPotions=s.potionCount('hpPotion');
          const st=s.stats(); s.save.hp=Math.round(st.maxHp*0.2);
          out.used=s.usePotion('hpPotion'); out.hpAfter=s.save.hp; out.maxHp=st.maxHp; out.countAfter=s.potionCount('hpPotion');
          out.cooldownBlocked=!s.usePotion('hpPotion',true);
          s.potionCooldownUntil=0; s.save.gold=500; s.buyPotion('hpPotion');
          out.afterBuy={gold:s.save.gold,count:s.potionCount('hpPotion')};
          out.bagHasPotion=document.getElementById('modalBody').textContent.includes('소모품');
          // revive full
          s.save.hp=1; s.save.mp=0; const poi=s.pois.find(p=>p.kind==='monster'); s.battlePoi=poi; s.inBattle=true; s.loseBattle();
          out.revive={hp:s.save.hp,mp:s.save.mp,maxHp:s.stats().maxHp,maxMp:s.stats().maxMp};
          // boss not ready -> nearest monster
          g.grant({level:10,quest:'done',lighthouseLit:true,clearedBosses:{}});
          s.travelTo('forest');
          const qt=s.questPriorityTarget();
          out.bossFarm={kind:qt&&qt.kind,objective:s.mainObjectiveText()};
          return out}""")
        await page.evaluate("window.__game.scene.showBagPanel()"); await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/potion-bag.png')
        checks['errors']=errs; await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    r=checks['r']
    assert r['startPotions']==3 and r['used'] and r['countAfter']==2 and r['cooldownBlocked']
    assert r['hpAfter']>r['maxHp']*0.5
    assert r['afterBuy']['count']==3 and r['bagHasPotion']
    assert r['revive']['hp']==r['revive']['maxHp'] and r['revive']['mp']==r['revive']['maxMp']
    assert r['bossFarm']['kind']=='monster', r['bossFarm']
    assert not checks['errors']
    print('PASS')
asyncio.run(main())
