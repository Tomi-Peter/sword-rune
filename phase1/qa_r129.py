import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else \
    pathlib.Path.home() / 'workspace/sword-rune/phase1/dist'
qa = pathlib.Path.home() / 'workspace/sword-rune/phase1/qa'
qa.mkdir(exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

srv = http.server.ThreadingHTTPServer(
    ('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&r=129'
fails = []

def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail)
    if not ok:
        fails.append(name)

REGIONS = ['meadow', 'forest', 'desert', 'snow', 'dungeon', 'canyon',
           'ruins', 'plateau', 'citadel', 'trench', 'forge', 'storm', 'temple']

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: failed.append(r.url))
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('window.__game !== undefined', timeout=90000)
    page.wait_for_function(
        "window.__game.bAssets().worldApplied.includes('meadow')", timeout=90000)
    page.wait_for_timeout(1200)
    start = page.locator('#titleStart')
    if start.is_visible():
        start.click()
        page.wait_for_timeout(700)
    page.evaluate('''window.__game.grant({level: 200, autoHunt: false, lighthouseLit: true, quest: 'done',
      clearedBosses: Object.fromEntries(
        ['meadow','forest','desert','snow','dungeon','canyon','ruins',
         'plateau','citadel','trench','forge','storm','temple']
        .map(id => [id, true]))})''')
    for region in REGIONS:
        page.evaluate(f"window.__game.travel('{region}')")
        page.wait_for_function(
            f"window.__game.bAssets().worldApplied.includes('{region}')",
            timeout=90000)
        page.wait_for_timeout(900)
        info = page.evaluate('''() => {
          const b = window.__game.bAssets();
          return { region: window.__game.region(), b,
            overflow: document.documentElement.scrollWidth - innerWidth,
            state: window.__game.state() };
        }''')
        bg = [k for k in info['b']['worldBgKeys']
              if k == f"{region}:world-b-bg-{region}"]
        print(region, 'bg', bg, 'decorWorld', info['b']['worldDecor'],
              'poiWorld', info['b']['worldPoi'], 'overflow', info['overflow'])
        check(f'{region} current', info['region'] == region)
        check(f'{region} B bg applied', len(bg) == 1)
        check(f'{region} no h-overflow', info['overflow'] <= 1)
        page.screenshot(path=str(qa / f'r129-field-{region}-390x844.png'))
    info = page.evaluate('window.__game.bAssets()')
    print('final', info['worldApplied'], 'decor', info['worldDecor'],
          '/', info['decorTotal'], 'poi', info['worldPoi'],
          'enemyLoaded', info['enemyLoaded'], 'enemyFailed', info['enemyFailed'])
    check('all 13 regions applied', len(info['worldApplied']) == 13)
    check('world decor swapped > 80', info['worldDecor'] > 80, str(info['worldDecor']))
    check('world poi swapped > 50', info['worldPoi'] > 50, str(info['worldPoi']))
    check('enemy packs still load', info['enemyLoaded'] >= 5)
    # bag regression (r128 surface)
    page.evaluate('window.__game.showBag()')
    page.wait_for_timeout(900)
    bag = page.evaluate('''() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      cells: document.querySelectorAll('.bagCell, .itemCell, [class*=bag] img').length,
      navLabels: [...document.querySelectorAll('.nav-label')].map(e => e.textContent),
    })''')
    print('bag', bag)
    check('bag no h-overflow', bag['overflow'] <= 1)
    check('nav labels intact', bag['navLabels'] ==
          ['모험', '캐릭터', '가방', '동료', '퀘스트', '설정'])
    page.screenshot(path=str(qa / 'r129-bag-390x844.png'))
    check('console errors 0', not errors, '; '.join(errors[:3]))
    check('request failures 0', not failed, '; '.join(failed[:3]))
    browser.close()

print('FAILS', len(fails), fails)
sys.exit(1 if fails else 0)
