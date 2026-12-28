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

FAIL_INIT = """
(() => {
  const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  let n = 0;
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true, enumerable: desc.enumerable,
    get() { return desc.get.call(this); },
    set(v) {
      n++;
      if (n === 30 && typeof v === 'string' && v.startsWith('data:image/')) {
        desc.set.call(this, '/__qa_injected_missing_asset__.webp');
      } else desc.set.call(this, v);
    }
  });
})();
"""

async def measure(page):
    return await page.evaluate("""() => {
      const btn=document.getElementById('titleStart');
      const err=document.getElementById('titleError');
      const ver=document.getElementById('titleVersion');
      const vr=ver.getBoundingClientRect(); const cs=getComputedStyle(ver);
      const anim=id=>getComputedStyle(document.getElementById(id)).animationName;
      return {
        buttonText:btn.textContent, buttonDisabled:btn.disabled,
        errorHidden:err.hidden, errorText:err.textContent,
        version:ver.textContent, versionRightGap:innerWidth-vr.right,
        versionBottomGap:innerHeight-vr.bottom, versionFontSize:cs.fontSize,
        overflowX:document.documentElement.scrollWidth-innerWidth,
        animations:{hero:anim('titleHero'),somi:anim('titleSomi'),
          lighthouse:anim('titleLighthouse'),bg:anim('titleBg')}
      };
    }""")

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    results = {}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        browser = await pw.chromium.launch(**kw)
        for name, vp in [('360x674', {'width':360,'height':674}),
                         ('360x730', {'width':360,'height':730}),
                         ('390x844', {'width':390,'height':844})]:
            ctx = await browser.new_context(viewport=vp, is_mobile=True, has_touch=True)
            page = await ctx.new_page(); errors=[]
            page.on('pageerror', lambda e: errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{port}/')
            await page.wait_for_function("document.getElementById('titleStart').textContent==='모험 시작' && !document.getElementById('titleStart').disabled", timeout=90000)
            results[name] = await measure(page); results[name]['pageErrors']=errors
            await page.screenshot(path=os.path.join(OUT, f'title-ready-{name}.png'))
            await ctx.close()
        # Failure injection: corrupt exactly one Phaser preload image src.
        ctx = await browser.new_context(viewport={'width':360,'height':674}, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.add_init_script(FAIL_INIT)
        await page.goto(f'http://127.0.0.1:{port}/')
        await page.wait_for_function("document.getElementById('titleStart').textContent==='다시 시도' && !document.getElementById('titleError').hidden", timeout=90000)
        results['failureInjection'] = await measure(page)
        results['failureInjection']['pageErrors']=errors
        await page.screenshot(path=os.path.join(OUT, 'title-error-360x674.png'))
        async with page.expect_navigation(timeout=30000):
            await page.locator('#titleStart').click(force=True)  # pulse animation = never "stable"
        await page.wait_for_function("document.getElementById('titleStart').textContent==='다시 시도'", timeout=90000)
        results['failureInjection']['retryReloadedAndFailedAgain']=True
        await ctx.close(); await browser.close()
    srv.shutdown()
    with open(os.path.join(OUT,'title-qa.json'),'w') as f: json.dump(results,f,ensure_ascii=False,indent=2)
    print(json.dumps(results,ensure_ascii=False,indent=2))

asyncio.run(main())
