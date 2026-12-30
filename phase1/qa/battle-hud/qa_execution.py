import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else None
ROOT = os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/integrated')
BROOT = os.path.expanduser('~/workspace/sword-rune/phase1/public/assets-b')
OUT = os.path.expanduser('~/workspace/sword-rune-battle-hud/phase1/qa/battle-hud')

server = None
if not URL:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    URL = f'http://127.0.0.1:{server.server_address[1]}/execution.html'

results = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for name, (w, h) in {'360x674': (360, 674), '360x730': (360, 730), '390x844': (390, 844)}.items():
        page = browser.new_page(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def route_b(route):
            fn = route.request.url.split('/assets-b/')[-1].split('?')[0]
            path = os.path.join(BROOT, fn)
            if os.path.isfile(path):
                route.fulfill(path=path, content_type='text/javascript')
            else:
                route.fulfill(status=404, body='')
        page.route('**/assets-b/**', route_b)
        page.goto(URL, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_function("document.getElementById('titleStart') && !document.getElementById('titleStart').disabled", timeout=60000)
        title_version = page.inner_text('#titleVersion')
        box = page.locator('#titleStart').bounding_box()
        page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        page.wait_for_timeout(4000)
        data = page.evaluate("""() => {
          const r = (el) => el ? {x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height} : null;
          const power = document.getElementById('power');
          const profile = document.getElementById('profileInfo');
          const pot = document.getElementById('potionBtn');
          const potImg = pot ? pot.querySelector('img') : null;
          const potSvg = pot ? pot.querySelector('svg') : null;
          const btns = [...document.querySelectorAll('#battleBtns .skillBtn')].map(b => ({id:b.id, ...r(b)}));
          const atb = document.getElementById('atbWrap');
          return {
            titleVersion: document.getElementById('titleVersion')?.textContent,
            regionLabel: document.getElementById('regionLabel')?.textContent,
            powerText: power?.textContent, powerRect: r(power), profileRect: r(profile),
            powerInsideProfile: !!(power && profile && profile.contains(power)),
            powerPosition: power ? getComputedStyle(power).position : null,
            potionHtml: pot ? pot.innerHTML.slice(0, 300) : null,
            potionImgSrcLen: potImg ? potImg.src.length : 0,
            potionImgNatural: potImg ? [potImg.naturalWidth, potImg.naturalHeight] : null,
            potionSvg: !!potSvg,
            atbRect: r(atb), battleBtns: btns,
            overflowX: document.documentElement.scrollWidth - innerWidth,
            navCount: document.querySelectorAll('.navBtn').length,
          };
        }""")
        battle = page.evaluate("""() => {
          document.body.classList.add('battle');
          const bu = document.getElementById('battleUi');
          if (bu) bu.style.display = 'block';
          const r = (el) => el ? {x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height} : null;
          return {
            atbRect: r(document.getElementById('atbWrap')),
            battleBtns: [...document.querySelectorAll('#battleBtns .skillBtn')].map(b => ({id:b.id, ...r(b)})),
            leftBtns: [...document.querySelectorAll('#battleLeft .smallBtn')].map(b => ({id:b.id, ...r(b)})),
            skillPngs: [...document.querySelectorAll('#battleBtns .skillPng')].map(i => [i.naturalWidth, i.naturalHeight]),
          };
        }""")
        data['battleForced'] = battle
        page.screenshot(path=os.path.join(OUT, f'exec-battle-{name}.png'))
        data['titleVersionBeforeStart'] = title_version
        data['pageErrors'] = errors
        page.screenshot(path=os.path.join(OUT, f'exec-{name}.png'))
        results[name] = data
        page.close()
    browser.close()
if server: server.shutdown()
print(json.dumps(results, ensure_ascii=False, indent=1))
with open(os.path.join(OUT, 'execution-qa.json'), 'w') as f:
    json.dump(results, f, ensure_ascii=False, indent=1)
