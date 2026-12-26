import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.path.dirname(__file__), 'qa')
URL = 'http://127.0.0.1:8793/?qa=1'

async def boot(page, url=URL):
    await page.goto(url)
    await page.wait_for_function('window.__game !== undefined', timeout=30000)
    await page.wait_for_timeout(1500)

async def main():
    errors = []; checks = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844})
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        await boot(page)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1500)
        # QA-001 multi-tab: stale tab must adopt newer, not roll back
        await page.evaluate('window.__game.grant({gold:5000})'); await page.wait_for_timeout(600)
        page_b = await ctx.new_page(); await boot(page_b)
        await page.bring_to_front()
        await page.evaluate('window.__game.grant({gold:9000})'); await page.wait_for_timeout(600)
        checks['qa001_idb_tx'] = await page.evaluate('window.__game.idbSettled()')
        await page_b.bring_to_front(); await page_b.wait_for_timeout(2500)
        checks['qa001_stale_tab_gold'] = await page_b.evaluate('window.__game.state().gold')
        await page_b.evaluate('window.__game.persistNow()'); await page_b.wait_for_timeout(600)
        await page.reload()
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1200)
        checks['qa001_gold_after_reload'] = await page.evaluate('window.__game.state().gold')
        checks['qa001_revision'] = await page.evaluate('window.__game.state().revision')
        # QA-004 idle: <5min cannot claim, no forced inflation
        await page.evaluate('window.__game.grant({idleSince: Date.now() - 60000, gold: 1000})')
        await page.click('[data-nav="hero"]'); await page.wait_for_timeout(600)
        await page.evaluate("document.getElementById('idleClaim2').scrollIntoView()")
        await page.click('#idleClaim2'); await page.wait_for_timeout(600)
        checks['qa004_modal_title'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        checks['qa004_gold_unchanged'] = await page.evaluate('window.__game.state().gold')
        checks['qa004_idle_not_inflated'] = await page.evaluate('Math.round((Date.now()-window.__game.state().idleSince)/60000)')
        await page.click('#modalClose'); await page.wait_for_timeout(400)
        # QA-003 auto hunt: victory auto-settles, no blocking modal, keeps hunting
        await page.evaluate("window.__game.grant({level:8, hp:9999, mp:9999, autoHunt:true, quest:'done', lighthouseLit:true})")
        await page.evaluate('window.__game.teleport(720,1240)')
        await page.wait_for_function('window.__game.state().inBattle===true', timeout=20000)
        # wait for battle to end without touching modal
        await page.wait_for_function('window.__game.state().inBattle===false', timeout=60000)
        await page.wait_for_timeout(1500)
        checks['qa003_modal_after_victory'] = await page.evaluate("document.getElementById('modal').style.display")
        checks['qa003_gold'] = await page.evaluate('window.__game.state().gold')
        await page.screenshot(path=f'{OUT}/qa003-autohunt.png')
        # QA-006 reset: confirm + backup + verified clear
        await page.evaluate('window.__game.grant({autoHunt:false, gold:4321, level:9})')
        await page.click('[data-nav="settings"]'); await page.wait_for_timeout(600)
        await page.click('#saveReset'); await page.wait_for_timeout(600)
        checks['qa006_confirm_title'] = await page.evaluate("document.getElementById('modalTitle').textContent")
        await page.screenshot(path=f'{OUT}/qa006-reset-confirm.png')
        async with page.expect_download(timeout=10000) as dl:
            await page.click('#resetBackupBtn')
        download = await dl.value
        checks['qa006_backup_file'] = download.suggested_filename
        async with page.expect_navigation(timeout=30000):
            await page.click('#resetConfirmBtn')
        await page.wait_for_function('window.__game !== undefined', timeout=30000)
        await page.wait_for_timeout(1800)
        checks['qa006_after_reset'] = await page.evaluate('({level: window.__game.state().level, gold: window.__game.state().gold})')
        await ctx.close()
        # QA-005: no dev interface without ?qa=1 on production build
        ctx2 = await browser.new_context(viewport={'width': 390, 'height': 844})
        p2 = await ctx2.new_page()
        await p2.goto('http://127.0.0.1:8793/')
        await p2.wait_for_timeout(4000)
        checks['qa005_dev_interface_absent'] = await p2.evaluate('window.__game === undefined')
        await p2.screenshot(path=f'{OUT}/qa005-production.png')
        await browser.close()
    print(json.dumps(checks, ensure_ascii=False, indent=1, default=str))
    print('CONSOLE ERRORS:', errors if errors else 'none')
asyncio.run(main())
