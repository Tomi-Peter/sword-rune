import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'dist'))
PACKS = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'sword-rune', 'phase1', 'dist', 'assets-b'))
OUT = os.path.dirname(__file__)

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        clean = path.split('?', 1)[0]
        if clean.startswith('/assets-b/'):
            return os.path.join(PACKS, os.path.basename(clean))
        return super().translate_path(path)
    def log_message(self, *args):
        pass

SNAP = """() => {
  const s = window.__game.scene;
  return {
    region: window.__game.region(),
    heroTex: s.heroSprite.texture.key, heroAlpha: s.heroSprite.alpha,
    heroAnim: window.__game.heroAnim(),
    poiTotal: s.pois.length,
    poiAlpha0: s.pois.filter(p => p.sprite.alpha === 0).length,
    poiAlpha0Kinds: s.pois.filter(p => p.sprite.alpha === 0).map(p => p.kind + ':' + p.sprite.texture.key),
    poiMissingTex: s.pois.filter(p => ['__MISSING','__DEFAULT'].includes(p.sprite.texture.key)).length,
    decorTotal: s.decor.length,
    decorAlpha0: s.decor.filter(d => d.alpha === 0).length,
    decorMissingTex: s.decor.filter(d => ['__MISSING','__DEFAULT'].includes(d.texture.key)).length,
    deferredLeft: s.deferredTextures.length,
    bAssets: window.__game.bAssets(),
    hudImgs: [...document.querySelectorAll('.hud img, #bottomNav img')].map(i => i.naturalWidth),
    skillIconsLoaded: document.querySelectorAll('.skillNode img, .treeNode img').length,
  };
}"""

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    results = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        browser = await pw.chromium.launch(**kw)
        ctx = await browser.new_context(viewport={'width': 360, 'height': 674}, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(f'http://127.0.0.1:{port}/?qa=1')
        await page.wait_for_function("document.getElementById('titleStart')?.textContent==='모험 시작'", timeout=90000)
        results['atReady'] = await page.evaluate(SNAP)
        await page.wait_for_timeout(12000)  # packs + deferred + skill chunk
        results['after12s'] = await page.evaluate(SNAP)
        await page.screenshot(path=os.path.join(OUT, 'gameplay-field-360x674.png'))
        # far region travel: deferred/B swaps must show art, not alpha0
        await page.evaluate("window.__game.grant({level:200}); window.__game.teleport(780,15500); window.__game.scene.loadRegionEnemies('temple')")
        await page.wait_for_timeout(6000)
        results['temple'] = await page.evaluate(SNAP)
        await page.screenshot(path=os.path.join(OUT, 'gameplay-temple-360x674.png'))
        # skill panel icons (lazy chunk)
        await page.evaluate("window.__game.scene.heroTab='skill'; window.__game.scene.openNav='hero'; window.__game.scene.showHeroPanel()")
        await page.wait_for_timeout(2500)
        results['skillPanel'] = await page.evaluate("""() => ({
          imgs: [...document.querySelectorAll('#modalBody img')].length,
          loadedImgs: [...document.querySelectorAll('#modalBody img')].filter(i => i.naturalWidth > 0).length,
          text: document.getElementById('modalBody').textContent.slice(0, 80),
        })""")
        await page.screenshot(path=os.path.join(OUT, 'gameplay-skill-360x674.png'))
        results['pageErrors'] = errors
        await ctx.close(); await browser.close()
    srv.shutdown()
    with open(os.path.join(OUT, 'gameplay-after-perf.json'), 'w') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(json.dumps(results, ensure_ascii=False, indent=2))

asyncio.run(main())
