import asyncio, functools, gzip, http.server, io, json, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.environ.get('DIST_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'dist'))
PACKS = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'sword-rune', 'phase1', 'dist', 'assets-b'))
OUT = os.path.dirname(__file__)
LABEL = sys.argv[1] if len(sys.argv) > 1 else 'run'
SERVED = {'bytes': 0, 'count': 0, 'byExt': {}}

class Handler(http.server.SimpleHTTPRequestHandler):
    # Approximate GitHub Pages: gzip text assets, cache headers for hashed assets.
    def translate_path(self, path):
        clean = path.split('?', 1)[0]
        if clean.startswith('/assets-b/'):
            return os.path.join(PACKS, os.path.basename(clean))
        return super().translate_path(path)
    def log_message(self, *args):
        pass
    def send_response_only(self, code, message=None):
        super().send_response_only(code, message)
    def end_headers(self):
        if '/assets/' in self.path and self.path.rsplit('.', 1)[-1].split('?')[0] in ('js', 'css', 'webp', 'png'):
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        super().end_headers()
    def copyfile(self, source, outputfile):
        data = source.read()
        if 'gzip' in self.headers.get('Accept-Encoding', '') and len(data) > 1024 and \
           self.path.rsplit('.', 1)[-1].split('?')[0] in ('js', 'css', 'html', 'json', 'webmanifest', 'svg', 'txt'):
            buf = io.BytesIO()
            with gzip.GzipFile(fileobj=buf, mode='wb', compresslevel=6) as gz:
                gz.write(data)
            data = buf.getvalue()
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Content-Length', str(len(data)))
            # headers were already sent by send_head via end_headers; use raw write path below
        outputfile.write(data)

# SimpleHTTPRequestHandler sends Content-Length in send_head before copyfile;
# overriding copyfile alone breaks length. Implement do_GET fully instead.
class GzipHandler(Handler):
    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            path = os.path.join(path, 'index.html')
        if not os.path.isfile(path):
            self.send_error(404); return
        with open(path, 'rb') as f:
            data = f.read()
        ext = path.rsplit('.', 1)[-1]
        ctype = {'html': 'text/html', 'js': 'text/javascript', 'css': 'text/css',
                 'webp': 'image/webp', 'png': 'image/png', 'svg': 'image/svg+xml',
                 'json': 'application/json', 'webmanifest': 'application/manifest+json'}.get(ext, 'application/octet-stream')
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Timing-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Origin', '*')
        if '/assets/' in self.path or '/assets-b/' in self.path:
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        if 'gzip' in self.headers.get('Accept-Encoding', '') and len(data) > 1024 and ext in ('js', 'css', 'html', 'json', 'webmanifest', 'svg'):
            buf = io.BytesIO()
            with gzip.GzipFile(fileobj=buf, mode='wb', compresslevel=6) as gz:
                gz.write(data)
            data = buf.getvalue()
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        SERVED['bytes'] += len(data); SERVED['count'] += 1
        SERVED['byExt'][ext] = SERVED['byExt'].get(ext, 0) + len(data)
        self.wfile.write(data)

INIT = """
window.__perfMarks = [];
(() => {
  const obs = new MutationObserver(() => {
    const b = document.getElementById('titleStart');
    if (b) window.__perfMarks.push([performance.now(), b.textContent]);
  });
  const start = () => { const b = document.getElementById('titleStart'); if (b) obs.observe(b, {childList:true, characterData:true, subtree:true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
"""

async def run_once(pw, kw, port, throttle=None):
    browser = await pw.chromium.launch(**kw)  # fresh profile = true first visit
    ctx = await browser.new_context(viewport={'width': 360, 'height': 674}, is_mobile=True, has_touch=True)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.add_init_script(INIT)
    cdp = await ctx.new_cdp_session(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.clearBrowserCache')  # true first visit
    if throttle:
        await cdp.send('Network.emulateNetworkConditions', throttle)
    out = {}
    for label in ('first', 'revisit'):
        served0 = (SERVED['bytes'], SERVED['count'], dict(SERVED['byExt']))
        await page.goto(f'http://127.0.0.1:{port}/', wait_until='commit')
        await page.wait_for_function(
            "document.getElementById('titleStart')?.textContent==='모험 시작' && !document.getElementById('titleStart')?.disabled",
            timeout=180000)
        served1 = (SERVED['bytes'], SERVED['count'], dict(SERVED['byExt']))
        out[label] = await page.evaluate("""() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const res = performance.getEntriesByType('resource');
          const byType = {};
          let transfer = 0, decoded = 0;
          for (const r of res) {
            const ext = (r.name.split('?')[0].rsplit ? '' : '') ;
            const m = r.name.match(/\\.(js|css|webp|png|html|svg|webmanifest)(\\?|$)/);
            const k = m ? m[1] : 'other';
            byType[k] = byType[k] || {count:0, transfer:0, decoded:0};
            byType[k].count++; byType[k].transfer += r.transferSize; byType[k].decoded += r.decodedBodySize;
            transfer += r.transferSize; decoded += r.decodedBodySize;
          }
          const marks = window.__perfMarks || [];
          const readyMark = [...marks].reverse().find(m => m[1] === '모험 시작');
          const firstPct = marks.find(m => /로딩 중/.test(m[1]) && !/0%/.test(m[1]));
          const p87 = marks.find(m => /8[0-9]%|9[0-9]%|100%/.test(m[1]));
          return {
            marks: Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('sr:')).map(m=>[m.name, Math.round(m.startTime)])),
            readyMs: readyMark ? Math.round(readyMark[0]) : null,
            domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
            responseEndMs: Math.round(nav.responseEnd),
            firstProgressMs: firstPct ? Math.round(firstPct[0]) : null,
            progress87Ms: p87 ? Math.round(p87[0]) : null,
            resourceCount: res.length, transferBytes: transfer, decodedBytes: decoded,
            byType,
            slowest: res.map(r => ({name: r.name.split('/').pop().slice(0,60), ms: Math.round(r.duration), transfer: r.transferSize}))
                        .sort((a,b) => b.ms - a.ms).slice(0, 8),
            largest: res.map(r => ({name: r.name.split('/').pop().slice(0,60), transfer: r.transferSize, decoded: r.decodedBodySize}))
                        .sort((a,b) => b.transfer - a.transfer).slice(0, 8),
          };
        }""")
        out[label]['pageErrors'] = list(errors)
        out[label]['serverBytes'] = served1[0] - served0[0]
        out[label]['serverRequests'] = served1[1] - served0[1]
        out[label]['serverByExt'] = {k: served1[2].get(k,0)-served0[2].get(k,0) for k in served1[2]}
    await ctx.close(); await browser.close()
    return out

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(GzipHandler, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    results = {'label': LABEL}
    async with async_playwright() as pw:
        kw = {'proxy': {'server': os.environ['https_proxy'], 'bypass': '127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        results['unthrottled'] = await run_once(pw, kw, port)
        print(json.dumps(results, ensure_ascii=False, indent=2), flush=True)
        # Regular 4G-ish: 4 Mbps down, 3 Mbps up, 20ms RTT (Lighthouse "Regular 4G" is ~1.6/0.75 slow; report both labels honestly)
        if os.environ.get('SKIP_THROTTLE'): srv.shutdown(); open(os.path.join(OUT, f'loading-perf-{LABEL}.json'),'w').write(json.dumps(results,ensure_ascii=False,indent=2)); print(json.dumps(results,ensure_ascii=False,indent=2)); return
        results['regular4g_4mbps'] = await run_once(pw, kw, port, {
            'offline': False, 'latency': 20,
            'downloadThroughput': 4 * 1024 * 1024 / 8, 'uploadThroughput': 3 * 1024 * 1024 / 8})
    srv.shutdown()
    with open(os.path.join(OUT, f'loading-perf-{LABEL}.json'), 'w') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(json.dumps(results, ensure_ascii=False, indent=2))

asyncio.run(main())
