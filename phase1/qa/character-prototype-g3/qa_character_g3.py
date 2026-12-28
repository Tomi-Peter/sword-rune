#!/usr/bin/env python3
"""G3 character independent-prototype QA. Serves this folder, drives index.html.
Evidence PNG/WebM are binary: kept local in evidence/ (connector UTF-8 limit)."""
import threading, http.server, functools, pathlib, json, hashlib, sys
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).parent
ev = root / 'evidence'; ev.mkdir(exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
results = []
def check(name, cond, detail=''):
    results.append({'name': name, 'result': 'PASS' if cond else 'FAIL', 'detail': str(detail)})
    print('PASS' if cond else 'FAIL', name, detail)

# local sprite hash vs manifest values embedded in index (also verified in-browser)
manifest_sha = {}
import re
html = (root / 'index.html').read_text()
for m in re.finditer(r"key:'([^']+)'.*?sha:'([0-9a-f]{64})'", html):
    manifest_sha[m.group(1)] = m.group(2)
ok = 0
for k, sha in manifest_sha.items():
    p = root / 'sprites' / f'{k}.webp'
    if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest() == sha:
        ok += 1
check('local sprite SHA-256 11/11', ok == 11, f'{ok}/11')

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    pg = ctx.new_page()
    errs, failed = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('requestfailed', lambda r: failed.append(r.url))
    pg.goto(url)
    pg.wait_for_function('window.__g3 && window.__g3.S.ready', timeout=60000)
    pg.wait_for_timeout(600)
    snap = lambda: pg.evaluate('window.__g3.snapshot()')
    # hash + frames in browser
    info = pg.evaluate("""() => ({hashOk: window.__g3.ASSETS.map(a=>[a.key, window.__g3.chars[a.key].hashOk, window.__g3.chars[a.key].bytes]),
      total: window.__g3.TOTAL_FRAMES,
      perChar: window.__g3.ASSETS.map(a=>Object.values(window.__g3.chars[a.key].frames).reduce((s,f)=>s+f.length,0)),
      states: Object.keys(window.__g3.ANIM_FRAMES)})""")
    check('browser SHA-256 11/11', all(h[1] for h in info['hashOk']), info['hashOk'])
    check('43 frames per character', info['total'] == 43 and all(n == 43 for n in info['perChar']), info['perChar'])
    check('10 states', len(info['states']) == 10, info['states'])
    pg.screenshot(path=str(ev / 'g3-01-field-390x844.png'))
    # 11 comparison + profile (scroll)
    pg.evaluate("document.getElementById('compare').scrollIntoView()"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(ev / 'g3-02-compare-11.png'))
    pg.evaluate("document.getElementById('profile').scrollIntoView()"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(ev / 'g3-03-menu-profile.png'))
    pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300)
    # each hero fixture renders
    heroes = pg.evaluate("window.__g3.ASSETS.slice(0,8).map(a=>a.key)")
    for k in heroes:
        pg.evaluate(f"window.__g3.setHero('{k}')"); pg.wait_for_timeout(250)
        s = snap(); check(f'hero fixture {k}', s['heroKey'] == k and s['party']['hero']['screen'] is not None)
    pg.evaluate("window.__g3.setHero('hero-knight-f')")
    # 4-direction movement + flip
    pg.evaluate("window.__g3.teleport(780,600)")
    x0 = snap()['x']; pg.evaluate('window.__g3.move(1,0,800)'); pg.wait_for_timeout(1000)
    s = snap(); check('move right + no flip', s['x'] > x0 and s['heroFlip'] is False, s)
    check('somi flip exception (right)', s['party'].get('comp-somi', {}).get('flip') is True, s['party'].get('comp-somi'))
    x1 = s['x']; pg.evaluate('window.__g3.move(-1,0,800)'); pg.wait_for_timeout(1000)
    s = snap(); check('move left + flip', s['x'] < x1 and s['heroFlip'] is True, s)
    check('somi unflip (left)', s['party'].get('comp-somi', {}).get('flip') is False, s['party'].get('comp-somi'))
    y0 = s['y']; pg.evaluate('window.__g3.move(0,-1,700)'); pg.wait_for_timeout(900)
    s = snap(); check('move up', s['y'] < y0, s)
    y1 = s['y']; pg.evaluate('window.__g3.move(0,1,700)'); pg.wait_for_timeout(900)
    s = snap(); check('move down', s['y'] > y1, s)
    pg.evaluate('window.__g3.move(1,1,700)'); pg.wait_for_timeout(900)
    s = snap(); check('diagonal move', s['x'] > 0 and s['heroState'] in ('walk', 'idle'), s['heroState'])
    pg.screenshot(path=str(ev / 'g3-04-movement.png'))
    # bounds clamp + camera clamp
    pg.evaluate("window.__g3.teleport(100,150); window.__g3.move(-1,-1,2500)"); pg.wait_for_timeout(2700)
    s = snap(); check('world bounds clamp', s['x'] >= 40 and s['y'] >= 90, (s['x'], s['y']))
    check('camera clamped >=0', s['camX'] >= 0 and s['camY'] >= 0, (s['camX'], s['camY']))
    pg.evaluate("window.__g3.teleport(1500,1150); window.__g3.move(1,1,2000)"); pg.wait_for_timeout(2200)
    s = snap(); check('world bounds clamp SE', s['x'] <= 1520 and s['y'] <= 1170, (s['x'], s['y']))
    check('camera follows', s['camX'] > 500 and s['camY'] > 200, (s['camX'], s['camY']))
    # companions 0..3
    for n in range(4):
        pg.evaluate(f'window.__g3.setCompanions({n})'); pg.wait_for_timeout(350)
        s = snap(); check(f'companions {n}', len(s['party']) == 1 + n, list(s['party']))
    pg.evaluate('window.__g3.setCompanions(3); window.__g3.teleport(780,600)')
    pg.wait_for_timeout(600)
    # battle enter / actions / exit, sizes 70/62/40
    pg.evaluate('window.__g3.enterBattle()'); pg.wait_for_timeout(700)
    s = snap(); check('battle enter', s['inBattle'] is True)
    check('battle sizes hero70/comp62/somi40',
          s['party']['hero']['h'] == 70 and s['party']['comp-ria']['h'] == 62 and s['party']['comp-somi']['h'] == 40,
          {k: v['h'] for k, v in s['party'].items()})
    pg.screenshot(path=str(ev / 'g3-05-battle-enter.png'))
    for st in ['attack', 'cast', 'skill', 'hit', 'dodge', 'victory', 'defeat']:
        pg.evaluate(f"window.__g3.act('{st}')"); pg.wait_for_timeout(220)
        s = snap(); check(f'action {st}', s['heroState'] == st, s['heroState'])
        pg.locator('#stage').screenshot(path=str(ev / f'g3-06-action-{st}.png'), timeout=15000)
        pg.wait_for_timeout(900)
    pg.evaluate('window.__g3.exitBattle()'); pg.wait_for_timeout(500)
    s = snap(); check('battle exit to idle/explore', s['inBattle'] is False and s['heroState'] == 'idle', s['heroState'])
    pg.screenshot(path=str(ev / 'g3-07-battle-exit.png'))
    # 3x speed sequence (movement+battle video evidence continues recording)
    pg.evaluate("document.getElementById('speedBtn').click()")
    pg.evaluate('window.__g3.sequence()'); pg.wait_for_timeout(3500)
    s = snap(); check('3x sequence ends out of battle', s['speed'] == 3 and s['inBattle'] is False, s)
    pg.evaluate("document.getElementById('speedBtn').click()")
    # 13 regions render
    for i in range(13):
        pg.evaluate(f'window.__g3.setRegion({i})'); pg.wait_for_timeout(120)
    check('13 regions cycled', snap()['ready'])
    pg.evaluate('window.__g3.setRegion(0)')
    # anchor/shadow: screen feet y == world y - camY (origin .5,1), shadow drawn there
    s = snap(); hero = s['party']['hero']
    check('feet anchor origin(0.5,1)', abs(hero['screen']['y'] - (hero['y'] - s['camY'])) <= 2, hero['screen'])
    check('fps measured (headless)', s['fps'] > 0, s['fps'])
    check('console/page errors 0', not errs, errs[:3])
    check('failed requests 0', not failed, failed[:3])
    overflow = pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    check('no horizontal overflow 390', overflow <= 0, overflow)
    ctx.close()
    # movement + battle video evidence (separate short recording)
    vctx = b.new_context(viewport={'width': 390, 'height': 844},
                         record_video_dir=str(ev), record_video_size={'width': 390, 'height': 844})
    vp = vctx.new_page(); vp.goto(url)
    vp.wait_for_function('window.__g3 && window.__g3.S.ready', timeout=60000)
    vp.evaluate("window.__g3.teleport(600,600); window.__g3.move(1,0,1200)")
    vp.wait_for_timeout(1500)
    vp.evaluate("window.__g3.move(-1,0,1000)"); vp.wait_for_timeout(1300)
    vp.evaluate('window.__g3.sequence()'); vp.wait_for_timeout(6000)
    vctx.close()
    vids = sorted(ev.glob('*.webm'), key=lambda x: x.stat().st_mtime)
    if vids:
        vids[-1].replace(ev / 'g3-video-movement-battle.webm')
    check('movement/battle video recorded', (ev / 'g3-video-movement-battle.webm').exists()
          and (ev / 'g3-video-movement-battle.webm').stat().st_size > 10000,
          (ev / 'g3-video-movement-battle.webm').stat().st_size if (ev / 'g3-video-movement-battle.webm').exists() else 0)
    # viewports
    for w, h in [(320, 640), (360, 740), (390, 844), (412, 915), (430, 932), (844, 390)]:
        p2 = b.new_page(viewport={'width': w, 'height': h})
        e2 = []; p2.on('pageerror', lambda e: e2.append(str(e)))
        p2.goto(url); p2.wait_for_function('window.__g3 && window.__g3.S.ready', timeout=60000)
        p2.wait_for_timeout(500)
        ov = p2.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(f'viewport {w}x{h} no overflow/errors', ov <= 0 and not e2, f'overflow={ov} errs={e2[:2]}')
        p2.screenshot(path=str(ev / f'g3-08-viewport-{w}x{h}.png'))
        p2.close()
    b.close()

fails = [r for r in results if r['result'] == 'FAIL']
out = {'total': len(results), 'pass': len(results) - len(fails), 'fail': len(fails),
       'not_tested': ['real device touch/FPS/sound', '13-region real backgrounds (theme colors only in prototype)',
                      'general/elite/boss foes, potion/flee, 30x repeat, long auto-hunt (combat QA scope, excluded)',
                      'save compatibility (no save touched)', 'visual approval by Tomi (G3 gate)'],
       'results': results}
(root / 'qa-results.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"TOTAL {out['pass']}/{out['total']} PASS, FAIL {len(fails)}")
raise SystemExit(1 if fails else 0)
