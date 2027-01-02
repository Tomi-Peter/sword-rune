import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path.home() / 'workspace/sword-rune/phase1/dist'
qa = pathlib.Path.home() / 'workspace/sword-rune/phase1/qa'
qa.mkdir(exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

srv = http.server.ThreadingHTTPServer(
    ('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&r=128'
fails = []

def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail)
    if not ok:
        fails.append(name)

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for w, h, tag in [(360, 740, '360x740'), (390, 844, '390x844'),
                      (430, 932, '430x932'), (390, 720, '390x720'),
                      (844, 390, '844x390')]:
        page = browser.new_page(viewport={'width': w, 'height': h})
        errors, failed = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('requestfailed', lambda r: failed.append(r.url))
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('window.__game !== undefined', timeout=90000)
        page.wait_for_function(
            'window.__game.bAssets().enemyLoaded >= 5', timeout=90000)
        page.wait_for_timeout(1800)
        start = page.locator('#titleStart')
        if start.is_visible():
            start.click()
            page.wait_for_timeout(700)
        info = page.evaluate('''() => {
          const imgs = [...document.images];
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            nav: document.querySelectorAll('.navBtn').length,
            navLabels: [...document.querySelectorAll('.nav-label')].map(e => e.textContent),
            rawImgs: imgs.filter(i => i.src.startsWith('data:image/png')).length,
            brokenRaw: imgs.filter(i => i.dataset.bAsset
              && i.complete && i.naturalWidth <= 1).map(i => i.dataset.bAsset),
            b: window.__game.bAssets(),
            hpClip: document.getElementById('hpFill').style.clipPath,
            mpClip: document.getElementById('mpFill').style.clipPath,
          };
        }''')
        print(tag, 'field', {k: v for k, v in info.items() if k != 'b'}, info['b']['enemyLoaded'], info['b']['enemyFailed'])
        check(f'{tag} no h-overflow', info['overflow'] <= 1)
        check(f'{tag} nav 6 labels', info['nav'] == 6 and info['navLabels'] ==
              ['모험', '캐릭터', '가방', '동료', '퀘스트', '설정'])
        check(f'{tag} B HUD loaded', info['rawImgs'] >= 20 and not info['brokenRaw'],
              str(info['brokenRaw'][:2]))
        check(f'{tag} meadow enemies loaded', 5 <= info['b']['enemyLoaded'] <= 20
              and not info['b']['enemyFailed'], str(info['b']['enemyLoaded']))
        page.screenshot(path=str(qa / f'r128-field-{tag}.png'))

        page.evaluate('''() => { const s = window.__game.scene;
          const defs = ['sword2','staff1','bow1','helm2','armor2','boots2','ring2','neck2',
            'plateauSword','transcendentArmor','templeRing','forgeBoots'];
          s.save.items = defs.map((defId, i) => ({uid: 'qa' + i, defId, plus: i % 4,
            optAtk: 0, optDef: 0, optHp: 0}));
          s.save.equipped = {weapon: 'qa0', helmet: 'qa3', armor: 'qa4',
            boots: 'qa5', ring: 'qa6', necklace: 'qa7'};
          s.save.gold = 50000; s.save.essence = 500; s.save.level = 42;
          s.refreshHud(); }''')
        page.locator('[data-nav="bag"]').click()
        page.wait_for_function(
            "document.querySelectorAll('.bag2 .invCell').length >= 25", timeout=30000)
        page.wait_for_timeout(2500)
        bag = page.evaluate('''() => {
          const imgs = [...document.querySelectorAll('#modal img')];
          const cell = document.querySelector('.bag2 .invCell');
          const chip = document.querySelector('.bag2Chips');
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            cells: document.querySelectorAll('.bag2 .invCell').length,
            equip: document.querySelectorAll('.bag2Equip .equipMini').length,
            chips: document.querySelectorAll('.bag2Chip').length,
            raw: imgs.filter(i => i.src.startsWith('data:image/png') && i.naturalWidth > 1).length,
            broken: imgs.filter(i => i.complete && i.naturalWidth <= 1).map(i => i.src.slice(0, 80)),
            cellRatio: cell ? cell.offsetWidth / cell.offsetHeight : 0,
            chipOverflow: chip ? chip.scrollWidth - chip.clientWidth : 999,
            selectedLabel: document.querySelector('[data-nav="bag"] .nav-label')?.textContent,
            selectedVisible: (() => { const e = document.querySelector('[data-nav="bag"] .nav-label');
              const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0
                && getComputedStyle(e).visibility === 'visible'; })(),
          };
        }''')
        print(tag, 'bag', bag)
        check(f'{tag} bag cells/equip/chips', bag['cells'] >= 25 and bag['equip'] == 6
              and bag['chips'] == 8)
        check(f'{tag} bag B images', bag['raw'] >= 35 and not bag['broken'],
              str(bag['broken'][:2]))
        check(f'{tag} bag square/no overflow', abs(bag['cellRatio'] - 1) < 0.03
              and bag['overflow'] <= 1 and bag['chipOverflow'] <= 1)
        check(f'{tag} bag label visible', bag['selectedLabel'] == '가방'
              and bag['selectedVisible'])
        page.screenshot(path=str(qa / f'r128-bag-{tag}.png'))

        if tag == '390x844':
            # Exercise filter, sort, selection, potion popup, then battle.
            page.locator('[data-bag-chip="weapon"]').click(); page.wait_for_timeout(500)
            weapon_cells = page.locator('.bag2 .invCell').count()
            page.locator('[data-bag-chip="consumable"]').click(); page.wait_for_timeout(500)
            potion_cells = page.locator('.bag2 .invCell').count()
            page.locator('[data-bag-chip="all"]').click(); page.wait_for_timeout(500)
            page.locator('#bagSortSel').select_option('grade'); page.wait_for_timeout(500)
            sort_value = page.locator('#bagSortSel').input_value()
            page.locator('.bag2 .invCell[data-item]').first.click(); page.wait_for_timeout(500)
            detail = page.locator('.bag2Detail').inner_text()
            print('bag interactions', weapon_cells, potion_cells, sort_value, detail[:120])
            check('bag filter/sort/select', weapon_cells >= 25 and potion_cells >= 25
                  and sort_value == 'grade' and len(detail) > 5)
            page.screenshot(path=str(qa / 'r128-bag-selected-390x844.png'))

            page.locator('[data-nav="explore"]').click(); page.wait_for_timeout(500)
            page.evaluate('''() => { const s = window.__game.scene;
              Object.assign(s.save, {level: 30, autoHunt: false, hp: 99999, mp: 99999});
              const poi = s.pois.find(p => p.kind === 'monster' && p.alive);
              poi.monsterId = 'forestBoss'; s.startBattle(poi); }''')
            page.wait_for_function(
                "window.__game.scene.foes.length > 0 && window.__game.scene.foes[0].sprite.getData('charKey') === 'enemy-b-forestBoss'",
                timeout=90000)
            page.wait_for_timeout(1600)
            battle = page.evaluate('''() => ({ foes: window.__game.scene.foes.map(f => ({
              id: f.def.id, key: f.sprite.getData('charKey'), tint: f.sprite.tintTopLeft })),
              atb: document.querySelector('#atb-foe-0 .atbIcon')?.src || '' })''')
            print('battle', battle)
            check('battle boss B sprite', battle['foes'][0]['key'] == 'enemy-b-forestBoss')
            check('battle ATB B sprite', battle['atb'].startswith('data:image/png') and len(battle['atb']) > 10000)
            page.screenshot(path=str(qa / 'r128-battle-boss-390x844.png'))

        raw_failed = [u for u in failed if 'assets-b/' in u]
        check(f'{tag} console 0', not errors, '; '.join(errors[:3]))
        check(f'{tag} pack request failures 0', not raw_failed, '; '.join(raw_failed[:2]))
        page.close()
    browser.close()

print('FAILS', fails)
raise SystemExit(1 if fails else 0)
