"""Headless QA for the integrated execution candidate (360x674).

Serves execution.html locally; raw.githubusercontent pinned-SHA paths are
routed to the exact local files, B-asset packs to the local dist copy.
Checks: title ready + art, game entry, skill panel 30 nodes, bag/party/
settings nav active, page errors 0, CDN/placeholder network requests 0.
"""
import asyncio
import functools
import http.server
import json
import os
import threading

from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
B_ASSETS = os.path.expanduser('~/workspace/sword-rune/phase1/dist/assets-b')
RAW_PREFIX = ('https://raw.githubusercontent.com/Tomi-Peter/sword-rune/'
              '1261439d13ad72953a2f5f85465356ce0886db81/phase1/qa/integrated/')
GH_PREFIX = 'https://tomi-peter.github.io/sword-rune/'


async def main():
    srv = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 0), functools.partial(
            http.server.SimpleHTTPRequestHandler, directory=HERE))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    result = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'],
                        'bypass': '127.0.0.1,localhost'}} \
            if os.environ.get('https_proxy') else {}
        browser = await pw.chromium.launch(**kw)
        ctx = await browser.new_context(
            viewport={'width': 360, 'height': 674},
            is_mobile=True, has_touch=True, service_workers='block')
        page = await ctx.new_page()
        errors, console_errors, cdn, placeholder = [], [], [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: console_errors.append(m.text)
                if m.type == 'error' else None)
        page.on('request', lambda r: (
            cdn.append(r.url) if 'cdn.jsdelivr' in r.url else
            placeholder.append(r.url) if 'sr-asset.invalid' in r.url else None))

        async def route(rt):
            url = rt.request.url
            if url.startswith(RAW_PREFIX):
                path = os.path.join(HERE, url[len(RAW_PREFIX):].split('?')[0])
                await rt.fulfill(path=path, content_type='text/plain')
            elif url.startswith(GH_PREFIX + 'assets-b/'):
                path = os.path.join(B_ASSETS, os.path.basename(url.split('?')[0]))
                if os.path.isfile(path):
                    await rt.fulfill(path=path, content_type='text/javascript')
                else:
                    await rt.fulfill(status=404, body='')
            elif url.startswith(GH_PREFIX):
                await rt.fulfill(status=404, body='')
            else:
                await rt.continue_()
        await page.route('**/*', route)

        await page.goto(f'http://127.0.0.1:{port}/execution.html')
        await page.wait_for_function(
            "document.getElementById('titleStart').textContent==='모험 시작'"
            " && !document.getElementById('titleStart').disabled",
            timeout=90000)
        result['title'] = await page.evaluate("""() => ({
          version: document.getElementById('titleVersion').textContent,
          art: ['titleBg','titleHero','titleSomi','titleLighthouse']
            .map(id => document.getElementById(id).naturalWidth),
          overflowX: document.documentElement.scrollWidth - innerWidth,
        })""")
        await page.screenshot(path=os.path.join(HERE, 'integ-exec-title-360x674.png'))
        await page.wait_for_function('window.__srAssetsReady===true', timeout=90000)
        result['assetCount'] = await page.evaluate('window.__srAssetCount')

        await page.click('#titleStart', force=True)
        await page.wait_for_function(
            "getComputedStyle(document.getElementById('titleScreen')).display==='none'"
            " || document.getElementById('titleScreen').hidden"
            " || !document.getElementById('titleScreen').offsetParent",
            timeout=30000)
        await page.wait_for_selector('#game canvas', timeout=30000)
        await page.wait_for_timeout(2000)
        result['gameEntry'] = await page.evaluate("""() => ({
          canvas: !!document.querySelector('#game canvas'),
          navVisible: !!document.querySelector('.navBtn[data-nav="hero"]'),
        })""")

        await page.click('.navBtn[data-nav="hero"]')
        await page.wait_for_selector('[data-tab="skill"]', timeout=15000)
        await page.click('[data-tab="skill"]')
        await page.wait_for_selector('[data-skill-node]', timeout=30000)
        await page.wait_for_timeout(1500)
        result['skill'] = await page.evaluate("""() => ({
          nodes: document.querySelectorAll('[data-skill-node]').length,
          heroNavActive: document.querySelector('.navBtn[data-nav="hero"]')
            .classList.contains('active'),
          overflowX: document.documentElement.scrollWidth - innerWidth,
        })""")
        await page.screenshot(path=os.path.join(HERE, 'integ-exec-skill-360x674.png'))

        result['nav'] = {}
        for nav in ('bag', 'party', 'settings'):
            await page.click(f'.navBtn[data-nav="{nav}"]')
            await page.wait_for_timeout(1200)
            result['nav'][nav] = await page.evaluate("""(nav) => ({
              active: document.querySelector(`.navBtn[data-nav="${nav}"]`)
                .classList.contains('active'),
              modalOpen: document.getElementById('modal').classList.contains('open')
                || getComputedStyle(document.getElementById('modal')).display !== 'none',
              modalTitle: document.getElementById('modalTitle').textContent,
            })""", nav)
            await page.screenshot(
                path=os.path.join(HERE, f'integ-exec-{nav}-360x674.png'))

        result['pageErrors'] = errors
        result['consoleErrors'] = console_errors[:10]
        result['cdnRequests'] = cdn
        result['placeholderRequests'] = placeholder
        await browser.close()
    print(json.dumps(result, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    asyncio.run(main())
