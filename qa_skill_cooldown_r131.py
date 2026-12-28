#!/usr/bin/env python3
"""r131 candidate QA: skill-button cooldown disable fix.

1) 4 classes x 8 active skills = 32 skills, each checked in 6 states
   (MP ok/short x cooldown ready/running, MP boundary exact/-1).
   Disabled iff MP short OR cooldown running; .noMp / .onCooldown classes
   and .cd remaining-seconds overlay must match; queueSkill guard intact.
2) 30 repeated battles (auto, speed 3) + auto-hunt at 1x and 3x segments:
   battles complete, no stuck inBattle, console/request errors 0.
No deploy: serves local dist only.
"""
import functools, http.server, json, pathlib, sys, threading, time
from datetime import datetime
from zoneinfo import ZoneInfo

_user_site = pathlib.Path.home() / '.local/lib/python3.12/site-packages'
if _user_site.is_dir() and str(_user_site) not in sys.path:
    sys.path.insert(0, str(_user_site))
from playwright.sync_api import sync_playwright, TimeoutError as PwTimeout

BASE = pathlib.Path.home() / 'workspace/sword-rune/phase1'
DIST = BASE / 'dist'
QA = BASE / 'qa/field-battle-r130'
QA.mkdir(parents=True, exist_ok=True)
OUT = QA / 'skill-cooldown-r131.json'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(Quiet, directory=str(DIST)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&skillcd=r131'

CLASSES = {
 'swordsman': ['whirl','heavy','heal','dawnblade','chargeblade','swordwave','bloodoath','heavensword'],
 'mage': ['firering','frostbolt','manashield','meteor','chainlightning','icespear','manaspring','meteorshower'],
 'guardian': ['shieldbash','tauntwall','holylight','judgement','earthslam','wallcharge','dawnprayer','lighthousejudge'],
 'archer': ['multishot','pierce','windstep','arrowrain','rapidshot','poisonarrow','snaretrap','starsnipe'],
}

FIXTURE = '''() => { const s = window.__game.scene;
  const regions = ['meadow','forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench','forge','storm','temple'];
  const cleared = {}; regions.forEach(r => cleared[r] = true);
  window.__game.grant({ level:124, exp:0, gold:9876543, essence:123456, hp:999999, mp:100,
    quest:'done', autoHunt:false, clearedBosses:cleared, visitedRegions:regions,
    companions:{ ria:{recruited:true,deployed:true,plus:0,hp:99999},
                 kai:{recruited:true,deployed:true,plus:0,hp:99999},
                 somi:{recruited:true,deployed:true,plus:0,hp:99999} },
    consumables:{hpPotion:7,mpPotion:6,hpPotionL:5,cleansePotion:4} });
  s.autoBattle = false; s.battleSpeed = 1;
  s.hero.setPosition(780, 12250); s.save.x = 780; s.save.y = 12250;
  s.cameras.main.setBounds(0,11700,1560,1170); s.cameras.main.centerOn(780,12250);
  s.loadRegionEnemies('trench'); s.refreshHud(); s.refreshFollowers();
  const poi = s.pois.find(p => p.monsterId === 'trenchCrab') || s.pois.find(p => p.kind === 'monster');
  poi.count = 2; poi.alive = true; poi.cooldownUntil = 0;
  s.startBattle(poi); s.acting = true;
  return { inBattle: s.inBattle, region: s.currentRegion().id };
}'''

SET_CLASS = '''([classId, ids]) => { const s = window.__game.scene;
  s.save.classId = classId;
  ids.forEach(id => s.save.skillLevels[id] = Math.max(1, s.save.skillLevels[id] ?? 0));
  s.save.equippedActive = ids.slice();
  s.rebuildSkillButtons();
  return s.equippedSkills().map(k => ({id:k.id, name:k.name, mp:k.mp, cooldown:k.cooldown}));
}'''

SET_READ = '''([mp, cd]) => { const s = window.__game.scene;
  s.save.mp = mp; s.queuedSkill = null;
  for (const sk of s.equippedSkills()) s.cooldowns[sk.id] = cd;
  s.refreshBattleUi();
  return s.equippedSkills().map(sk => { const b = document.getElementById('skill-' + sk.id);
    const cdEl = b.querySelector('.cd');
    return { id: sk.id, mpCost: sk.mp, disabled: b.disabled,
      noMp: b.classList.contains('noMp'), onCooldown: b.classList.contains('onCooldown'),
      cdDisplay: cdEl.style.display, cdText: cdEl.textContent,
      aria: b.getAttribute('aria-disabled') }; });
}'''

rows, fails = [], []
def check(cid, ok, detail=''):
    rows.append({'id': cid, 'verdict': 'PASS' if ok else 'FAIL', 'detail': detail})
    if not ok: fails.append(cid)
    print(('PASS' if ok else 'FAIL'), cid, detail, flush=True)

errors, failed = [], []
repeat = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-dev-shm-usage', '--disable-gpu'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: failed.append(r.url))
    page.goto(URL, wait_until='domcontentloaded')
    page.wait_for_function('window.__game !== undefined', timeout=90000)
    page.wait_for_timeout(1200)
    if page.locator('#titleStart').is_visible():
        page.locator('#titleStart').click(); page.wait_for_timeout(400)
    meta = page.evaluate(FIXTURE); page.wait_for_timeout(900)
    assert meta['inBattle'], meta

    total_skills = 0
    for class_id, ids in CLASSES.items():
        skills = page.evaluate(SET_CLASS, [class_id, ids])
        check(f'{class_id}-equipped-8', len(skills) == 8, f'{len(skills)} skills')
        total_skills += len(skills)
        # A MP ok cd0 enabled; B mp0 disabled noMp; C cd disabled onCooldown+overlay; D both
        for tag, mp, cd, exp_dis, exp_no, exp_cd in [
                ('A', 100, 0, False, False, False), ('B', 0, 0, True, True, False),
                ('C', 100, 3.2, True, False, True), ('D', 0, 3.2, True, True, True)]:
            got = page.evaluate(SET_READ, [mp, cd])
            for r in got:
                ok = (r['disabled'] == exp_dis and r['noMp'] == exp_no
                      and r['onCooldown'] == exp_cd
                      and (r['cdDisplay'] == 'flex') == exp_cd
                      and (r['cdText'] == ('4' if exp_cd else ''))
                      and r['aria'] == str(exp_dis).lower())
                check(f'{tag}-{r["id"]}', ok, json.dumps(r))
        # boundary per skill
        for sk in skills:
            got = page.evaluate(SET_READ, [sk['mp'], 0])
            r = next(x for x in got if x['id'] == sk['id'])
            check(f'E-exact-{sk["id"]}', r['disabled'] is False, f"mp={sk['mp']}")
            got = page.evaluate(SET_READ, [sk['mp'] - 1, 0])
            r = next(x for x in got if x['id'] == sk['id'])
            check(f'E-minus1-{sk["id"]}', r['disabled'] is True and r['noMp'], f"mp={sk['mp']-1}")
        if class_id == 'swordsman':
            page.evaluate(SET_READ, [100, 3.2])
            page.screenshot(path=str(QA / 'skill-button-cooldown-disabled-r131-390x844.png'))
            page.evaluate(SET_READ, [0, 0])
            page.screenshot(path=str(QA / 'skill-button-nomp-disabled-r131-390x844.png'))
            page.evaluate(SET_READ, [0, 3.2])
            page.screenshot(path=str(QA / 'skill-button-both-disabled-r131-390x844.png'))
    check('total-32-skills', total_skills == 32, str(total_skills))

    # queueSkill guard intact (direct call bypassing disabled button)
    page.evaluate(SET_CLASS, ['swordsman', CLASSES['swordsman']])
    for cid, mp, cd, part in [('GUARD-cd', 100, 3.2, '재사용 대기'),
                              ('GUARD-nomp', 0, 0, '마나가 부족')]:
        page.evaluate(SET_READ, [mp, cd])
        page.evaluate("() => { const s = window.__game.scene; const el = document.getElementById('toast');"
                      " el.style.display='none'; el.textContent=''; s.toastQueue=[]; s.lastToast=''; }")
        page.evaluate("window.__game.scene.queueSkill('whirl')")
        st = page.evaluate("() => ({q: window.__game.scene.queuedSkill, t: document.getElementById('toast').textContent})")
        check(cid, st['q'] is None and part in st['t'], json.dumps(st, ensure_ascii=False))

    # cooldown expiry re-enables immediately (real time)
    page.evaluate(SET_READ, [100, 0.25])
    page.wait_for_function("() => (window.__game.scene.cooldowns['whirl'] ?? 0) <= 0", timeout=5000)
    page.wait_for_timeout(250)
    st = page.evaluate("() => { const b = document.getElementById('skill-whirl');"
                       " return {disabled: b.disabled, onCooldown: b.classList.contains('onCooldown')}; }")
    check('expiry-reenable', st['disabled'] is False and st['onCooldown'] is False, json.dumps(st))

    # --- 30 repeated battles, auto battle speed 3, weak foes ---
    page.evaluate('''() => { const s = window.__game.scene;
      s.save.mp = 100; s.autoBattle = true; s.battleSpeed = 3; s.acting = false; }''')
    wins, t0 = 0, time.time()
    for i in range(30):
        page.evaluate('''() => { const s = window.__game.scene;
          if (!s.inBattle) { const poi = s.pois.find(p => p.kind === 'monster');
            poi.count = 1; poi.alive = true; poi.cooldownUntil = 0; s.startBattle(poi); }
          s.foes.forEach(f => { f.hp = 1; }); s.heroGauge = 100; s.save.hp = s.stats().maxHp; }''')
        try:
            page.wait_for_function("() => !window.__game.scene.inBattle", timeout=20000)
            wins += 1
        except PwTimeout:
            check(f'repeat-{i+1}', False, 'battle did not end in 20s'); break
    repeat['battles30'] = {'completed': wins, 'seconds': round(time.time() - t0, 1)}
    check('repeat-30-battles', wins == 30, json.dumps(repeat['battles30']))

    # --- auto-hunt segments 1x and 3x (autoBattle + autoHunt on) ---
    for speed in (1, 3):
        page.evaluate('''(speed) => { const s = window.__game.scene;
          s.save.autoHunt = true; s.autoBattle = true; s.battleSpeed = speed;
          s.save.hp = s.stats().maxHp; s.save.mp = 100;
          const poi = s.pois.find(p => p.kind === 'monster');
          poi.count = 1; poi.alive = true; poi.cooldownUntil = 0;
          if (!s.inBattle) s.startBattle(poi);
          s.foes.forEach(f => f.hp = Math.min(f.hp, 50)); s.heroGauge = 100; }''', speed)
        try:
            page.wait_for_function("() => !window.__game.scene.inBattle", timeout=30000)
            ok = True
        except PwTimeout:
            ok = False
        repeat[f'autohunt-{speed}x'] = 'battle completed' if ok else 'timeout'
        check(f'autohunt-{speed}x', ok, repeat[f'autohunt-{speed}x'])
    ctx.close(); browser.close()
srv.shutdown()

summary = {'total': len(rows), 'pass': sum(1 for r in rows if r['verdict'] == 'PASS'),
           'fail': len(fails), 'fails': fails, 'repeat': repeat,
           'consoleErrors': errors, 'requestFailures': failed}
overall = 'PASS' if not fails and not errors and not failed else 'FAIL'
OUT.write_text(json.dumps({'generatedAt': datetime.now(ZoneInfo('Asia/Seoul')).isoformat(),
    'overall': overall, 'summary': summary, 'rows': rows}, ensure_ascii=False, indent=1),
    encoding='utf-8')
print('OVERALL', overall, json.dumps(summary, ensure_ascii=False))
sys.exit(0 if overall == 'PASS' else 1)
