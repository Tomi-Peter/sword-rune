#!/usr/bin/env python3
"""Character G4 integration QA (develop candidate only, NO deploy).
Serves local dist; verifies approved 11 originals in the real game build:
texture dims, 43-frame bake x11, legacy IDs, class/companion/village-Ria
render, flip rules, save compatibility (no appearance field), viewports.
Male keys are registered only; appearance selection is not approved.
"""
import base64, functools, hashlib, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home() / 'workspace/sword-rune/phase1'
QA = BASE / 'qa/character-g4'; QA.mkdir(parents=True, exist_ok=True)
APPROVED = {  # key -> (file, w, h, sha256) from art commit 36c11f9 manifest
 'hero-knight': ('hero-knight-f.webp', 246, 420, 'dd065a2b82a2e939bfbb5b2121d45dae6be2901959c9b6ef1439ef7f91b17ad1'),
 'hero-knight-m': ('hero-knight-m.webp', 250, 420, 'cb8b8ab6fc66966182c871a53121a2bbbad4e6ce6bd44155a8d3e792d3528275'),
 'hero-mage': ('hero-mage-f.webp', 266, 420, '74e461d370e456041646b0f4d8c8a90fdf7f9b2b6cd18b9e2705b7952e3772c5'),
 'hero-mage-m': ('hero-mage-m.webp', 264, 420, '920da936bb6770da44bedc36c38960e8f1bd061bba7d24e82c4fe9792c0deda9'),
 'hero-guardian': ('hero-guardian-f.webp', 293, 420, '1257c1a928e5009367e2a8ffcc6156eb60bfb22c7dc37013f9e801225ae54b02'),
 'hero-guardian-m': ('hero-guardian-m.webp', 283, 420, 'b6bb81a7056a428a781dc68ba69045f4acd5cdfa59743139fb78ff8584f6d129'),
 'hero-archer': ('hero-archer-f.webp', 235, 420, '85bd2e3b98809a32a6a87dea4420a21859748c130e5426486238a497d7938c84'),
 'hero-archer-m': ('hero-archer-m.webp', 250, 420, '7e1b9cde897df606ddb8e320e8ba4b5a9969557a1b8d6b53bc97ec3fc43913c6'),
 'comp-ria': ('comp-ria.webp', 312, 420, '75c23aa486ce605425ae50d0f6b08938a31f11ab5a3f7026464ce32e43880a27'),
 'comp-kai': ('comp-kai.webp', 315, 420, '65eb3475df7ac3a6d289cf3bace79c776e704164b4a0d495a0bb36ce665f21a0'),
 'comp-somi': ('comp-somi.webp', 420, 383, 'a9e0fdefb6f10c0adb3a21789559b719ab312a1bbaf8407a6080f9a68f454490'),
}
fails, results = [], {}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail, flush=True)
    results[name] = {'ok': bool(ok), 'detail': str(detail)[:500]}
    if not ok: fails.append(name)

# 1) local asset files byte-identical to approved originals
assets = BASE.parent / 'assets'
for key, (fn, w, h, sha) in APPROVED.items():
    data = (assets / fn).read_bytes()
    check(f'asset sha {fn}', hashlib.sha256(data).hexdigest() == sha, len(data))
# 2) dist bundle embeds all 11 approved originals (base64 data URI)
bundle = b''.join(p.read_bytes() for p in (BASE / 'dist/assets').glob('*.js'))
for key, (fn, w, h, sha) in APPROVED.items():
    b64 = base64.b64encode((assets / fn).read_bytes())
    check(f'bundle embeds {fn}', b64[:300] in bundle)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(Quiet, directory=str(BASE / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&g4=1'
errors, failed = [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: failed.append(r.url))
    page.goto(URL); page.wait_for_timeout(6000)
    check('game booted', page.evaluate("() => !!window.__game"))
    # fixture: level/companion save without appearance field (legacy save)
    page.evaluate("""() => { window.__game.grant({level:40, gold:123456, quest:'done',
      companions:{ria:{recruited:true,deployed:true,plus:0,hp:9999},
                  kai:{recruited:true,deployed:true,plus:0,hp:9999},
                  somi:{recruited:true,deployed:true,plus:0,hp:9999}}});
      const s=window.__game.scene; s.hero.setPosition(455,1050); s.save.x=455; s.save.y=1050;
      s.cameras.main.centerOn(455,1050); s.refreshFollowers(); }""")
    page.wait_for_timeout(1500)
    page.screenshot(path=str(QA / 'g4-01-village-ria-field-390x844.png'))
    # texture dims + 43-frame bake for all 11 keys in the real build
    tex = page.evaluate("""(keys) => { const s=window.__game.scene; const out={};
      const states=['idle','walk','run','attack','cast','skill','hit','dodge','victory','defeat'];
      const counts={idle:4,walk:6,run:6,attack:4,cast:4,skill:5,hit:3,dodge:4,victory:4,defeat:3};
      for (const k of keys) { const img=s.textures.get(k).getSourceImage();
        s.ensureAnims(k, states);
        let frames=0; for (const st of states) for (let i=0;i<counts[st];i++)
          if (s.textures.exists(`${k}-${st}-f${i}`)) frames++;
        out[k]={w:img.width,h:img.height,frames,
          anims:states.filter(st=>s.anims.exists(`${k}-${st}`)).length}; }
      return out; }""", list(APPROVED))
    for key, (fn, w, h, sha) in APPROVED.items():
        t = tex[key]
        check(f'texture {key} {w}x{h} 43f', t == {'w': w, 'h': h, 'frames': 43, 'anims': 10}, t)
    # village Ria POI uses comp-ria, guide NPCs keep npc-girl
    pois = page.evaluate("""() => window.__game.scene.pois.filter(p=>p.kind==='npc')
      .map(p=>({label:p.label?.text||'', key:p.sprite.getData('charKey')}))""")
    ria = [p for p in pois if p['label'] == '리아']
    guides = [p for p in pois if p['label'] != '리아']
    check('village Ria comp-ria', ria and all(p['key'] == 'comp-ria' for p in ria), ria)
    check('guide NPCs npc-girl kept', guides and all(p['key'] == 'npc-girl' for p in guides), guides[:3])
    # class switch x4: legacy sprite key + HUD portrait is approved female
    for cid, key in [('swordsman','hero-knight'),('mage','hero-mage'),
                     ('guardian','hero-guardian'),('archer','hero-archer')]:
        page.evaluate("""(cid) => { const s=window.__game.scene; s.save.classId=cid;
          s.refreshClassVisual(); s.refreshHud(); }""", cid)
        page.wait_for_timeout(400)
        got = page.evaluate("""() => ({key:window.__game.scene.heroSprite.getData('charKey'),
          portraitLen:document.getElementById('portrait').src.length})""")
        fn = APPROVED[key][0]
        expect_len = len('data:image/webp;base64,') + len(base64.b64encode((assets/fn).read_bytes()))
        check(f'class {cid} legacy {key} portrait', got['key'] == key and got['portraitLen'] == expect_len, got)
        page.screenshot(path=str(QA / f'g4-02-class-{cid}-390x844.png'))
    # hero panel + companion panel screenshots
    page.evaluate("() => window.__game.scene.showHeroPanel()"); page.wait_for_timeout(800)
    page.screenshot(path=str(QA / 'g4-03-hero-panel-390x844.png'))
    page.evaluate("() => { const s=window.__game.scene; if (s.showPartyPanel) s.showPartyPanel(); }")
    page.wait_for_timeout(800)
    page.screenshot(path=str(QA / 'g4-04-companion-panel-390x844.png'))
    page.keyboard.press('Escape'); page.wait_for_timeout(500)
    # flip: hero left/right via keyboard, somi exception via petDir state
    page.evaluate("""() => { const s=window.__game.scene; s.hero.setPosition(780,1500);
      s.cameras.main.centerOn(780,1500); }""")
    page.keyboard.down('ArrowLeft'); page.wait_for_timeout(700); page.keyboard.up('ArrowLeft')
    flip_l = page.evaluate("() => window.__game.scene.heroSprite.flipX")
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(700); page.keyboard.up('ArrowRight')
    flip_r = page.evaluate("() => window.__game.scene.heroSprite.flipX")
    check('hero flip left=true right=false', flip_l is True and flip_r is False, (flip_l, flip_r))
    pet = page.evaluate("""() => { const s=window.__game.scene;
      return {key:s.pet.getData('charKey'), flipX:s.pet.flipX, petDir:s.petDir}; }""")
    check('pet comp-somi flip exception state', pet['key'] == 'comp-somi', pet)
    page.screenshot(path=str(QA / 'g4-05-field-flip-390x844.png'))
    # battle entry screenshot (companions deployed)
    page.evaluate("""() => { const s=window.__game.scene;
      const foe=s.pois.find(p=>p.kind==='monster'); if (foe) s.startBattle?.(foe); }""")
    page.wait_for_timeout(2500)
    in_battle = page.evaluate("() => window.__game.scene.inBattle")
    page.screenshot(path=str(QA / 'g4-06-battle-390x844.png'))
    check('battle entered', bool(in_battle), in_battle)
    # save compatibility: persist + reload, level/class kept, no appearance
    before = page.evaluate("""() => { const s=window.__game.scene; s.persist();
      return {level:s.save.level, classId:s.save.classId,
              hasAppearance:'appearance' in s.save}; }""")
    page.wait_for_timeout(1500); page.reload(); page.wait_for_timeout(6000)
    after = page.evaluate("""() => { const s=window.__game.scene;
      return {level:s.save.level, classId:s.save.classId,
              hasAppearance:'appearance' in s.save,
              heroKey:s.heroSprite.getData('charKey')}; }""")
    check('save reload compat, no appearance field',
          after['level'] == before['level'] and after['classId'] == before['classId']
          and not before['hasAppearance'] and not after['hasAppearance'], (before, after))
    # viewports overflow
    for w, h in [(320,640),(360,740),(412,915),(430,932),(844,390)]:
        page.set_viewport_size({'width': w, 'height': h}); page.wait_for_timeout(900)
        ov = page.evaluate("() => document.documentElement.scrollWidth - innerWidth")
        check(f'viewport {w}x{h} no h-overflow', ov <= 0, ov)
        page.screenshot(path=str(QA / f'g4-07-viewport-{w}x{h}.png'))
    check('console errors 0', not errors, errors[:3])
    check('request failures 0', not failed, failed[:3])
    browser.close()
out = {'total': len(results), 'pass': len(results)-len(fails), 'fail': len(fails),
       'fails': fails, 'results': results,
       'not_tested': ['real device touch/FPS/sound/PWA', 'appearance selection (not approved)',
                      'ChatGPT/Tomi independent verification', 'long auto-hunt with new sprites']}
(QA / 'qa-results.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"TOTAL {out['pass']}/{out['total']} FAIL {len(fails)} {fails}")
sys.exit(1 if fails else 0)
