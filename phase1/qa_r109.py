import threading, http.server, functools, pathlib, json
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails = []
def check(name, cond, detail=''):
    print(('PASS' if cond else 'FAIL'), name, detail)
    if not cond: fails.append(f'{name} {detail}')
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width':390,'height':844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(url); pg.wait_for_function('window.__game!==undefined', timeout=60000)
    pg.wait_for_timeout(1200)
    # Seed exact QA-042 conditions: Lv60, meadow village, autoHunt ON,
    # lastSeen/idleSince 2h ago, gold 50000, essence 500, hpPotion 3.
    pg.evaluate("""async () => { const s = window.__game.scene;
      Object.assign(s.save, {level:60, exp:0, gold:50000, essence:500, autoHunt:true,
        quest:'done', lighthouseLit:true, x:430, y:1010, items:[],
        consumables:{hpPotion:3}, pendingOfflineHunt:null});
      const st = s.stats(); s.save.hp = st.maxHp; s.save.mp = st.maxMp;
      const t = Date.now() - 2*3600_000;
      s.save.lastSeen = t; s.save.idleSince = t; s.save.revision += 100;
      s.offlinePendingMs = 2*3600_000; s.offlineToken = t; // pagehide persist must not erase it (QA-042 guard)
      localStorage.setItem('sword-rune-save-v1', JSON.stringify(s.save));
      await new Promise(r => { const q = indexedDB.deleteDatabase('sword-rune');
        q.onsuccess = q.onerror = q.onblocked = () => r(); });
    }""")
    pg.reload(); pg.wait_for_function('window.__game!==undefined', timeout=60000)
    pg.wait_for_timeout(1500)
    before = pg.evaluate("""() => { const s = window.__game.scene;
      return {title: document.getElementById('modalTitle').textContent,
        body: document.getElementById('modalBody').textContent.replace(/\\s+/g,' '),
        gold: s.save.gold, pending: s.save.pendingOfflineHunt}; }""")
    print('before X:', before['title'], '| gold', before['gold'],
          '| pending gold', before['pending'] and before['pending']['reward']['gold'])
    print('debug state', pg.evaluate("""() => { const s=window.__game.scene; return {autoHunt:s.save.autoHunt,lastSeen:s.save.lastSeen,now:Date.now(),pendingMs:s.offlinePendingMs,token:s.offlineToken,level:s.save.level,rev:s.save.revision}; }"""))
    check('settlement shown', '오프라인 자동사냥' in before['title'])
    check('snapshot stored', bool(before['pending']))
    reward_gold = before['pending']['reward']['gold']
    pg.screenshot(path=str(qa/'qa-042-before-x.png'))
    # Close with X, wait past the autosave interval (>4s).
    pg.click('#modalClose'); pg.wait_for_timeout(6500)
    after_x = pg.evaluate("""() => { const s = window.__game.scene;
      const stored = JSON.parse(localStorage.getItem('sword-rune-save-v1'));
      return {gold: s.save.gold, modal: document.getElementById('modal').style.display,
        pending: s.save.pendingOfflineHunt, storedPending: stored.pendingOfflineHunt,
        lastSeen: stored.lastSeen}; }""")
    print('after X + autosave:', after_x['gold'], after_x['modal'],
          'pending kept', bool(after_x['pending']), 'stored kept', bool(after_x['storedPending']))
    check('gold unchanged after X', after_x['gold'] == 50000)
    check('pending kept after X+autosave', bool(after_x['pending']) and bool(after_x['storedPending']))
    pg.screenshot(path=str(qa/'qa-042-after-x.png'))
    # Reconnect: same settlement must be re-presented, not idle reward.
    pg.reload(); pg.wait_for_function('window.__game!==undefined', timeout=60000)
    pg.wait_for_timeout(1500)
    again = pg.evaluate("""() => { const s = window.__game.scene;
      return {title: document.getElementById('modalTitle').textContent,
        body: document.getElementById('modalBody').textContent.replace(/\\s+/g,' '),
        gold: s.save.gold, pending: s.save.pendingOfflineHunt}; }""")
    print('after reload:', again['title'], '| gold', again['gold'],
          '| pending gold', again['pending'] and again['pending']['reward']['gold'])
    check('settlement re-presented', '오프라인 자동사냥' in again['title'])
    check('same reward re-presented', again['pending'] and again['pending']['reward']['gold'] == reward_gold)
    pg.screenshot(path=str(qa/'qa-042-after-reload.png'))
    pg.click('#offlineClaim'); pg.wait_for_timeout(600)
    claimed = pg.evaluate("""() => { const s = window.__game.scene;
      s.save.autoHunt = false; s.persist();
      return {gold: s.save.gold, essence: s.save.essence, items: s.save.items.length,
        potions: s.potionCount('hpPotion'), pending: s.save.pendingOfflineHunt}; }""")
    print('claimed:', claimed)
    check('claim pays once', claimed['gold'] == 50000 + reward_gold, str(claimed))
    check('pending cleared', claimed['pending'] is None)
    # Reload again: no re-presentation, no double pay.
    pg.reload(); pg.wait_for_function('window.__game!==undefined', timeout=60000)
    pg.wait_for_timeout(1500)
    final = pg.evaluate("""() => { const s = window.__game.scene;
      return {title: document.getElementById('modalTitle').textContent,
        modal: document.getElementById('modal').style.display, gold: s.save.gold}; }""")
    print('final reload:', final)
    check('no double pay', final['gold'] == claimed['gold'])
    check('no settlement again', '오프라인' not in final['title'] or final['modal'] == 'none')
    # ISS-03: 55 items, potion cells on first screen.
    pg.evaluate("""() => { const s = window.__game.scene; s.save.level = 60;
      const ids = ['snowSword','snowBoots','desertArmor','desertHelm','neck1','ring1'];
      s.save.items = Array.from({length:55}, (_,i) => ({uid:'q'+i, defId:ids[i%ids.length],
        plus:0, optAtk:0, optDef:0, optHp:0}));
      s.save.consumables = {hpPotion:14, mpPotion:5, hpPotionL:2};
      s.showBagPanel(); }""")
    pg.wait_for_timeout(400)
    bag = pg.evaluate("""() => { const cells = [...document.querySelectorAll('.invGrid .invCell')];
      const body = document.getElementById('modalBody'); const br = body.getBoundingClientRect();
      const potions = cells.filter(c => c.dataset.potionCell);
      return {total: cells.length, firstThree: cells.slice(0,3).map(c => c.dataset.potionCell || 'item'),
        potionVisible: potions.every(c => { const r = c.getBoundingClientRect();
          return r.top >= br.top && r.bottom <= br.bottom; }),
        scroll: body.scrollHeight - body.clientHeight}; }""")
    print('bag55:', bag)
    check('ISS-03 potions first+visible', bag['firstThree'] == ['hpPotion','mpPotion','hpPotionL'] and bag['potionVisible'])
    pg.screenshot(path=str(qa/'qa-042-bag55.png'))
    # ISS-05: reset confirm is danger-red.
    pg.evaluate("() => window.__game.scene.confirmReset()"); pg.wait_for_timeout(300)
    reset = pg.evaluate("""() => { const b = document.getElementById('resetConfirmBtn');
      return {cls: b.className, bg: getComputedStyle(b).backgroundImage}; }""")
    print('reset btn:', reset)
    check('ISS-05 danger class', 'dangerBtn' in reset['cls'])
    pg.screenshot(path=str(qa/'qa-042-reset.png'))
    pg.close()
    # ISS-04: 390x720 residual scroll.
    pg = b.new_page(viewport={'width':390,'height':720})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_function('window.__game!==undefined', timeout=60000)
    pg.wait_for_timeout(1200)
    for name, code in [('stats',"s.heroTab='stats'; s.showHeroPanel()"),
                       ('class',"s.heroTab='class'; s.classDetail=null; s.showHeroPanel()"),
                       ('skill',"s.heroTab='skill'; s.showHeroPanel()"),
                       ('map-region',"s.mapTab='region'; s.showFullMap()")]:
        pg.evaluate(f"() => {{ const s = window.__game.scene; {code}; }}")
        pg.wait_for_timeout(300)
        m = pg.evaluate("""() => { const b = document.getElementById('modalBody');
          return b.scrollHeight - b.clientHeight; }""")
        print(f'390x720 {name} scroll={m}')
        check(f'ISS-04 {name} scroll<=5', m <= 5, str(m))
        pg.screenshot(path=str(qa/f'qa-042-720-{name}.png'))
    # Map bottom simplification: no duplicate world button on region tab;
    # world-tab dungeon detail + buttons fully visible (not clipped).
    pg.evaluate("""() => { const s = window.__game.scene;
      s.save.level = 60; s.save.lighthouseLit = true; s.save.clearedBosses = {forest:true, desert:true, snow:true};
      s.mapTab = 'region'; s.showFullMap(); }""")
    pg.wait_for_timeout(300)
    reg = pg.evaluate("""() => { const d = document.querySelector('.mapDetail');
      const mo = document.getElementById('modal'); const dr = d.getBoundingClientRect();
      const mr = mo.getBoundingClientRect();
      return {toWorld: !!document.getElementById('mapToWorldBtn'),
        detailVisible: dr.bottom <= mr.bottom + 1 && dr.top >= mr.top,
        text: d.textContent.replace(/\\s+/g,' ').slice(0,80)}; }""")
    print('map region bottom:', reg)
    check('map region no duplicate button', not reg['toWorld'])
    check('map region detail visible', reg['detailVisible'])
    pg.screenshot(path=str(qa/'qa-042-720-map-region2.png'))
    pg.evaluate("""() => { const s = window.__game.scene;
      s.mapTab = 'world'; s.mapSelRegion = 'dungeon'; s.showFullMap(); }""")
    pg.wait_for_timeout(300)
    world = pg.evaluate("""() => { const d = document.querySelector('.mapDetail');
      const mo = document.getElementById('modal'); const dr = d.getBoundingClientRect();
      const mr = mo.getBoundingClientRect();
      const btns = [...d.querySelectorAll('button')].map(b => b.textContent.trim());
      return {btns, detailVisible: dr.bottom <= mr.bottom + 1,
        scroll: document.getElementById('modalBody').scrollHeight
              - document.getElementById('modalBody').clientHeight}; }""")
    print('map world dungeon bottom:', world)
    check('map world dungeon buttons visible', world['detailVisible'] and '던전 메뉴' in world['btns'])
    pg.screenshot(path=str(qa/'qa-042-720-map-world-dungeon.png'))
    pg.close(); b.close()
check('console errors 0', not errs, str(errs))
print('FAILS', len(fails), fails)
raise SystemExit(1 if fails else 0)
