#!/usr/bin/env python3
"""Verify battle skill-button disabled state vs MP + cooldown (r130 dist).

Criterion (task wording): a skill is usable iff mp >= mpCost AND
cooldownRemaining <= 0, so the button must be disabled iff NOT usable.
The cooldown overlay (.cd) and the noMp class are checked as sub-items, and
click/queue behaviour is checked separately so a logic guard in queueSkill()
is not confused with the button's own enabled/disabled state.

No game logic is changed: this only serves dist/ and drives it with
Playwright, reusing the qa_field_battle_r130.py fixture pattern (?qa=1,
window.__game.grant, trench battle). State rows set save.mp / cooldowns and
read the DOM synchronously after refreshBattleUi() in the same evaluate, so
the 0.1s UI timer / cooldown tick cannot drift between set and read. The
expiry row and the natural-cast row use real elapsed battle time.

Output: qa/field-battle-r130/skill-button-verify.json (+ .log, 2 screenshots)
Exit code: 0 only if every row passes; 1 if any row fails (expected while
cooldown does not disable the button).
"""
import functools, http.server, json, pathlib, sys, threading
from datetime import datetime
from zoneinfo import ZoneInfo

# Playwright lives in the user site-packages; root's python skips it.
_user_site = pathlib.Path.home() / '.local/lib/python3.12/site-packages'
if _user_site.is_dir() and str(_user_site) not in sys.path:
    sys.path.insert(0, str(_user_site))
from playwright.sync_api import sync_playwright, TimeoutError as PwTimeout

BASE = pathlib.Path.home() / 'workspace/sword-rune/phase1'
DIST = BASE / 'dist'
QA = BASE / 'qa/field-battle-r130'
QA.mkdir(parents=True, exist_ok=True)
OUT_JSON = QA / 'skill-button-verify.json'
OUT_LOG = QA / 'skill-button-verify.log'

log_lines = []
def log(*a):
    line = ' '.join(str(x) for x in a)
    print(line, flush=True)
    log_lines.append(line)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

srv = http.server.ThreadingHTTPServer(
    ('127.0.0.1', 0), functools.partial(Quiet, directory=str(DIST)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&skillbtn=verify'

# Same fixture shape as qa_field_battle_r130.py (level 124, trench, mp 0).
FIXTURE = '''() => { const s = window.__game.scene;
  const regions = ['meadow','forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench','forge','storm','temple'];
  const cleared = {}; regions.forEach(r => cleared[r] = true);
  window.__game.grant({ level:124, exp:0, gold:9876543, essence:123456, hp:999999, mp:0,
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
  s.startBattle(poi);
  s.acting = true;  // freeze ATB/heroAct; cooldown tick + UI refresh still run
  return { region: s.currentRegion().id, inBattle: s.inBattle,
           equipped: s.equippedSkills().map(k => ({id:k.id, name:k.name, mp:k.mp, cooldown:k.cooldown})),
           maxMp: s.stats().maxMp };
}'''

# Set mp + cooldowns for every equipped skill, refresh, and read all buttons
# synchronously. arg: [mp, cooldownSeconds] or [mp, {skillId: cd, ...}]
SET_AND_READ = '''([mp, cd]) => { const s = window.__game.scene;
  s.save.mp = mp; s.queuedSkill = null;
  for (const sk of s.equippedSkills())
    s.cooldowns[sk.id] = (typeof cd === 'object' && cd !== null) ? (cd[sk.id] ?? 0) : cd;
  s.refreshBattleUi();
  return readButtons();
  function readButtons() {
    return s.equippedSkills().map(sk => {
      const b = document.getElementById('skill-' + sk.id);
      const cdEl = b.querySelector('.cd'), cs = getComputedStyle(b);
      return { skillId: sk.id, skillName: sk.name, mp: s.save.mp, mpCost: sk.mp,
        cooldownDef: sk.cooldown, cooldownRemaining: s.cooldowns[sk.id] ?? 0,
        actualDisabled: b.disabled, noMp: b.classList.contains('noMp'),
        queuedClass: b.classList.contains('queued'), classes: b.className,
        cdDisplay: cdEl.style.display, cdText: cdEl.textContent,
        opacity: cs.opacity, filter: cs.filter, cursor: cs.cursor,
        text: b.innerText.replace(/\\n/g, ' / ') };
    });
  }
}'''

READ_ONE = '''(skillId) => { const s = window.__game.scene;
  const sk = s.equippedSkills().find(k => k.id === skillId);
  const b = document.getElementById('skill-' + skillId);
  const cdEl = b.querySelector('.cd'), cs = getComputedStyle(b);
  return { skillId: sk.id, skillName: sk.name, mp: s.save.mp, mpCost: sk.mp,
    cooldownDef: sk.cooldown, cooldownRemaining: s.cooldowns[sk.id] ?? 0,
    actualDisabled: b.disabled, noMp: b.classList.contains('noMp'),
    queuedClass: b.classList.contains('queued'), classes: b.className,
    cdDisplay: cdEl.style.display, cdText: cdEl.textContent,
    opacity: cs.opacity, filter: cs.filter, cursor: cs.cursor,
    text: b.innerText.replace(/\\n/g, ' / '),
    queuedSkill: s.queuedSkill, inBattle: s.inBattle,
    toast: document.getElementById('toast').textContent,
    toastDisplay: document.getElementById('toast').style.display };
}'''

CLEAR_TOAST = '''() => { const s = window.__game.scene;
  const el = document.getElementById('toast');
  el.style.display = 'none'; el.textContent = ''; s.toastQueue = []; s.lastToast = '';
  s.queuedSkill = null; }'''

cases, click_cases = [], []

def add_case(cid, condition, row):
    mp_ok = row['mp'] >= row['mpCost']
    cd_ok = row['cooldownRemaining'] <= 0
    expected_disabled = not (mp_ok and cd_ok)
    expected_cd_visible = row['cooldownRemaining'] > 0
    import math
    expected_cd_text = str(math.ceil(row['cooldownRemaining'])) if expected_cd_visible else ''
    sub = {
        'disabledMatchesMpAndCooldown': row['actualDisabled'] == expected_disabled,
        'cdOverlayMatches': (row['cdDisplay'] == 'flex') == expected_cd_visible
                            and row['cdText'] == expected_cd_text,
        'noMpMatches': row['noMp'] == (not mp_ok),
    }
    verdict = 'PASS' if all(sub.values()) else 'FAIL'
    case = {'id': cid, 'condition': condition, **row,
            'mpSufficient': mp_ok, 'cooldownReady': cd_ok,
            'expectedDisabled': expected_disabled,
            'expectedCdOverlay': {'visible': expected_cd_visible, 'text': expected_cd_text},
            'subchecks': sub, 'verdict': verdict}
    cases.append(case)
    log(f"{verdict} {cid} {condition} skill={row['skillId']} mp={row['mp']}/{row['mpCost']} "
        f"cd={row['cooldownRemaining']} expectedDisabled={expected_disabled} "
        f"actualDisabled={row['actualDisabled']} cdOverlay={row['cdDisplay']}:{row['cdText']!r} "
        f"noMp={row['noMp']} sub={sub}")
    return case

def add_click(cid, condition, detail, ok):
    click_cases.append({'id': cid, 'condition': condition, 'verdict': 'PASS' if ok else 'FAIL',
                        **detail})
    log(f"{'PASS' if ok else 'FAIL'} {cid} {condition} {json.dumps(detail, ensure_ascii=False)}")

errors, failed = [], []
meta = {}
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
    meta = page.evaluate(FIXTURE)
    page.wait_for_timeout(900)  # battle spawn settle, as in r130 harness
    log('fixture', json.dumps(meta, ensure_ascii=False))
    skills = meta['equipped']
    assert meta['inBattle'] and len(skills) >= 1, meta

    # --- 2x2 matrix over every equipped skill (synchronous set+read) ---
    matrix = [
        ('A', 'MP충분+쿨다운없음', 100, 0),
        ('B', 'MP부족(mp=0)+쿨다운없음', 0, 0),
        ('C', 'MP충분+쿨다운중(3.2s)', 100, 3.2),
        ('D', 'MP부족(mp=0)+쿨다운중(3.2s)', 0, 3.2),
    ]
    for tag, cond, mp, cd in matrix:
        rows = page.evaluate(SET_AND_READ, [mp, cd])
        for row in rows:
            add_case(f'{tag}-{row["skillId"]}', cond, row)
        if tag == 'B':
            page.screenshot(path=str(QA / 'skill-button-mp0-disabled-390x844.png'))
        if tag == 'C':
            page.screenshot(path=str(QA / 'skill-button-cooldown-mp-full-390x844.png'))

    # --- MP boundary per skill: exactly cost (usable) vs cost-1 (blocked) ---
    for sk in skills:
        rows = page.evaluate(SET_AND_READ, [sk['mp'], 0])
        add_case(f"E-exact-{sk['id']}", f"MP경계 정확히비용(mp={sk['mp']})+쿨다운없음",
                 next(r for r in rows if r['skillId'] == sk['id']))
        rows = page.evaluate(SET_AND_READ, [sk['mp'] - 1, 0])
        add_case(f"E-minus1-{sk['id']}", f"MP경계 비용-1(mp={sk['mp']-1})+쿨다운없음",
                 next(r for r in rows if r['skillId'] == sk['id']))

    # --- Real cooldown expiry: 0.25s remaining -> wait -> 0 (whirl) ---
    rows = page.evaluate(SET_AND_READ, [100, {'whirl': 0.25}])
    add_case('F-expiry-before-whirl', 'MP충분+쿨다운종료직전(0.25s)',
             next(r for r in rows if r['skillId'] == 'whirl'))
    page.wait_for_function(
        "() => (window.__game.scene.cooldowns['whirl'] ?? 0) <= 0", timeout=5000)
    page.wait_for_timeout(250)  # let the 0.1s refreshBattleUi repaint overlay
    add_case('F-expiry-after-whirl', 'MP충분+쿨다운실제종료후',
             page.evaluate(READ_ONE, 'whirl'))

    # --- Click behaviour (real Playwright clicks where the button allows) ---
    # 1) usable -> queues
    page.evaluate(SET_AND_READ, [100, 0]); page.evaluate(CLEAR_TOAST)
    page.locator('#skill-whirl').click(timeout=5000)
    st = page.evaluate(READ_ONE, 'whirl')
    add_click('CLICK-usable', 'MP충분+쿨다운없음 실제클릭→큐등록',
              {'actualDisabled': st['actualDisabled'], 'queuedSkill': st['queuedSkill'],
               'queuedClass': st['queuedClass']},
              st['queuedSkill'] == 'whirl' and st['queuedClass'])

    # 2) cooldown + MP sufficient -> button state decides clickability;
    #    queueSkill guard must refuse either way.
    page.evaluate(SET_AND_READ, [100, {'whirl': 3.2}]); page.evaluate(CLEAR_TOAST)
    before = page.evaluate(READ_ONE, 'whirl')
    clicked, click_error = False, None
    try:
        page.locator('#skill-whirl').click(timeout=1500)
        clicked = True
    except PwTimeout as e:
        click_error = 'playwright click timed out (button not enabled/actionable)'
    st = page.evaluate(READ_ONE, 'whirl')
    add_click('CLICK-cooldown', 'MP충분+쿨다운중 실제클릭시도→큐등록거부',
              {'actualDisabled': before['actualDisabled'], 'realClickDelivered': clicked,
               'clickError': click_error, 'queuedSkill': st['queuedSkill'],
               'toast': st['toast']},
              st['queuedSkill'] is None and (before['actualDisabled'] or '재사용 대기' in st['toast']))

    # 3) MP insufficient -> disabled, real click must not be deliverable
    page.evaluate(SET_AND_READ, [0, 0]); page.evaluate(CLEAR_TOAST)
    before = page.evaluate(READ_ONE, 'whirl')
    clicked, click_error = False, None
    try:
        page.locator('#skill-whirl').click(timeout=1500)
        clicked = True
    except PwTimeout:
        click_error = 'playwright click timed out (button not enabled/actionable)'
    page.evaluate("document.getElementById('skill-whirl').click()")  # DOM click() on disabled = no-op
    st = page.evaluate(READ_ONE, 'whirl')
    add_click('CLICK-noMp', 'MP부족+쿨다운없음 실제클릭시도→큐등록거부',
              {'actualDisabled': before['actualDisabled'], 'realClickDelivered': clicked,
               'clickError': click_error, 'queuedSkill': st['queuedSkill'], 'toast': st['toast']},
              before['actualDisabled'] and not clicked and st['queuedSkill'] is None)

    # 4) direct queueSkill() guard, bypassing the button (logic layer only)
    for cid, cond, mp, cd, toast_part in [
            ('GUARD-cooldown', 'queueSkill직접호출 MP충분+쿨다운중', 100, {'whirl': 3.2}, '재사용 대기'),
            ('GUARD-noMp', 'queueSkill직접호출 MP부족+쿨다운없음', 0, 0, '마나가 부족')]:
        page.evaluate(SET_AND_READ, [mp, cd]); page.evaluate(CLEAR_TOAST)
        page.evaluate("window.__game.scene.queueSkill('whirl')")
        st = page.evaluate(READ_ONE, 'whirl')
        add_click(cid, cond, {'queuedSkill': st['queuedSkill'], 'toast': st['toast']},
                  st['queuedSkill'] is None and toast_part in st['toast'])

    # 5) basic attack sanity: no MP/cooldown, always queueable
    page.evaluate(SET_AND_READ, [0, 0]); page.evaluate(CLEAR_TOAST)
    basic_disabled = page.evaluate("document.getElementById('skill-basic').disabled")
    page.locator('#skill-basic').click(timeout=5000)
    queued = page.evaluate("window.__game.scene.queuedSkill")
    add_click('CLICK-basic', '기본공격 MP0에서도 큐등록',
              {'actualDisabled': basic_disabled, 'queuedSkill': queued},
              basic_disabled is False and queued == 'basic')

    # --- Natural cast: actually use heal, then read its button mid-cooldown ---
    page.evaluate(SET_AND_READ, [100, 0]); page.evaluate(CLEAR_TOAST)
    page.evaluate('''() => { const s = window.__game.scene;
      s.save.hp = s.stats().maxHp; s.heroGauge = 0;
      s.allies.forEach(a => a.gauge = 0); s.foes.forEach(f => f.gauge = 0);
      s.acting = false; }''')
    mp_before = page.evaluate("window.__game.scene.save.mp")
    page.locator('#skill-heal').click(timeout=5000)
    queued = page.evaluate("window.__game.scene.queuedSkill")
    page.evaluate("window.__game.scene.heroGauge = 100")
    page.wait_for_function(
        "() => (window.__game.scene.cooldowns['heal'] ?? 0) > 9", timeout=10000)
    row = page.evaluate(READ_ONE, 'heal')
    case = add_case('G-natural-heal', '실제시전직후 MP충분+쿨다운중(자연발생)', row)
    case['naturalCast'] = {'mpBeforeCast': mp_before, 'queuedBeforeCast': queued,
                           'mpAfterCastRead': row['mp'],
                           'note': 'heal mpCost 12, cooldownDef 10; mp may include +1.5 post-act regen'}
    page.screenshot(path=str(QA / 'skill-button-natural-heal-cooldown-390x844.png'))
    ctx.close(); browser.close()

srv.shutdown()

def tally(rows):
    return {'total': len(rows),
            'pass': sum(1 for r in rows if r['verdict'] == 'PASS'),
            'fail': sum(1 for r in rows if r['verdict'] == 'FAIL')}

by_condition = {}
for c in cases:
    by_condition.setdefault(c['condition'], []).append(c)
summary = {
    'stateCases': tally(cases),
    'clickCases': tally(click_cases),
    'byCondition': {k: tally(v) for k, v in by_condition.items()},
    'subchecks': {k: {'pass': sum(1 for c in cases if c['subchecks'][k]),
                      'fail': sum(1 for c in cases if not c['subchecks'][k])}
                  for k in ('disabledMatchesMpAndCooldown', 'cdOverlayMatches', 'noMpMatches')},
    'consoleErrors': errors, 'requestFailures': failed,
}
overall = 'PASS' if summary['stateCases']['fail'] == 0 and summary['clickCases']['fail'] == 0 \
    and not errors and not failed else 'FAIL'
summary['overall'] = overall

result = {
    'task': '전투 스킬 버튼 활성/비활성 vs 실제 MP·쿨다운 조건 검증 (r130 dist)',
    'generatedAt': datetime.now(ZoneInfo('Asia/Seoul')).isoformat(),
    'dist': str(DIST), 'viewport': '390x844', 'url': URL,
    'criterion': {
        'usable': 'mp >= mpCost AND cooldownRemaining <= 0',
        'expectedDisabled': 'NOT usable (MP 부족 OR 쿨다운 중이면 disabled)',
        'subchecks': 'disabled 일치 / .cd 오버레이 표시·초 일치 / noMp 클래스 일치',
        'note': '쿨다운 중에도 버튼을 눌러 토스트를 보여주는 것이 의도된 설계라면 '
                'C/F-before/G 행은 설계 의도와 다르게 FAIL로 읽힌다. 그 경우에도 '
                'disabled 속성은 MP 조건만 반영한다는 사실 자체는 동일하다.',
    },
    'fixture': meta,
    'sourceEvidence': {
        'src/main.ts refreshBattleUi (~4831-4840)':
            "cd overlay shown when cd>0; btn.disabled = save.mp < sk.mp; "
            "noMp toggled by mp only — cooldown is not part of disabled",
        'src/main.ts queueSkill (~4865-4875)':
            'click guard rejects cd>0 (재사용 대기 중 toast) and mp<cost (마나가 부족하다 toast)',
        'dist bundle': 'same disabled expression confirmed in dist/assets/index-*.js '
                       '(h.disabled=this.save.mp<c.mp) before running',
        'skills (data.ts)': meta.get('equipped'),
    },
    'cases': cases, 'clickCases': click_cases, 'summary': summary,
    'screenshots': ['skill-button-mp0-disabled-390x844.png',
                    'skill-button-cooldown-mp-full-390x844.png',
                    'skill-button-natural-heal-cooldown-390x844.png'],
}
OUT_JSON.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding='utf-8')
log('SUMMARY', json.dumps(summary, ensure_ascii=False))
log('OVERALL', overall, 'json=', OUT_JSON)
OUT_LOG.write_text('\n'.join(log_lines) + '\n', encoding='utf-8')
sys.exit(0 if overall == 'PASS' else 1)
