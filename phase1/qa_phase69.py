import asyncio, json, os
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); os.makedirs(OUT,exist_ok=True)
URL='http://127.0.0.1:8793/?qa=1'
async def main():
    errors=[]; checks={}
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        page=await b.new_page(viewport={'width':390,'height':844})
        page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e: errors.append(str(e)))
        await page.goto(URL); await page.wait_for_function('window.__game!==undefined',timeout=20000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=20000); await page.wait_for_timeout(1200)
        await page.evaluate("""window.__game.grant({level:12,gold:9000,essence:500,hp:999,mp:999,quest:'done',lighthouseLit:true,
          clearedBosses:{forest:true,desert:true,snow:true},dungeonUnlockedDiff:1,dungeonClears:1,dungeonBestFloor:5,
          companions:{ria:{recruited:true,deployed:true,plus:2,hp:9999},kai:{recruited:true,deployed:true,plus:2,hp:9999},somi:{recruited:true,deployed:true,plus:2,hp:9999}}})""")
        await page.click('[data-nav="quest"]'); await page.wait_for_timeout(500)
        await page.click('[data-tab="travel"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase69-dungeon-panel.png')
        checks['diff_buttons']=await page.evaluate("document.querySelectorAll('[data-dungeon-diff]').length")
        checks['endless_enabled']=await page.evaluate("!document.getElementById('endlessBtn').disabled")
        checks['panel_text']=await page.evaluate("document.getElementById('modalBody').innerText.includes('5층')")
        await page.click('[data-dungeon-diff="0"]')
        await page.wait_for_function('window.__game.state().inBattle===true',timeout=20000)
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{OUT}/phase69-dungeon-floor1.png')
        checks['atb_label']=await page.evaluate("document.getElementById('atbLabel').textContent")
        # preset confirm + party mode via panels after flee/exit battle by grant hp? use scene end
        await page.evaluate('window.__game.scene.endBattleCleanup(); window.__game.scene.dungeonWave=-1')
        await page.wait_for_timeout(400)
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(600); await page.click('[data-tab="class"]'); await page.wait_for_timeout(500); await page.evaluate("document.querySelector('[data-preset]').scrollIntoView()")
        # preset buttons are in stats tab
        if await page.evaluate("document.querySelectorAll('[data-preset]').length"):
            await page.click('[data-preset="single"]'); await page.wait_for_timeout(500)
            await page.screenshot(path=f'{OUT}/phase69-preset-confirm.png')
            checks['preset_confirm']=await page.evaluate("document.body.innerText.includes('프리셋 적용 확인')")
            await page.click('#presetNo'); await page.wait_for_timeout(400)
        await page.click('#modalClose'); await page.wait_for_timeout(300)
        await page.click('[data-nav="party"]'); await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/phase69-party-mode.png')
        checks['ai_modes']=await page.evaluate("document.querySelectorAll('[data-aimode]').length")
        await page.click('[data-aimode="support"]'); await page.wait_for_timeout(400)
        checks['ai_mode_saved']=await page.evaluate("window.__game.state().companionMode")
        await page.click('#modalClose')
        checks['overflow']=await page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        page2=page
        await page2.set_viewport_size({'width':844,'height':390}); await page2.wait_for_timeout(800)
        await page2.click('[data-nav="quest"]'); await page2.wait_for_timeout(500)
        await page2.screenshot(path=f'{OUT}/phase69-landscape.png')
        checks['landscape_overflow']=await page2.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
        print(json.dumps(checks,ensure_ascii=False,indent=1)); print('CONSOLE ERRORS',errors)
        await b.close()
asyncio.run(main())
