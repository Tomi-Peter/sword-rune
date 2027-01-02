import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright

# QA_FIELD_BATTLE_RENDERING_20261228 reproduction / regression harness.
# Usage: qa_field_battle_r130.py <root> <label>   label = before | after
root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path.home()/'workspace/sword-rune/phase1/dist'
label = sys.argv[2] if len(sys.argv) > 2 else 'after'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa/field-battle-r130'
qa.mkdir(parents=True, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&fb={label}'

fails, results = [], {}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail)
    results[name] = {'ok': bool(ok), 'detail': str(detail)}
    if not ok: fails.append(name)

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
  return { region: s.currentRegion().id, power: document.getElementById('power').textContent };
}'''

HUD = '''() => { const r = id => { const e = document.getElementById(id); if (!e) return null;
    const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,display:cs.display,opacity:cs.opacity,filter:cs.filter,color:cs.color,text:e.innerText}; };
  return { profile:r('profile'), profileInfo:r('profileInfo'), heroName:r('heroName'),
    goldPill:r('goldPill'), minimap:r('minimap'), regionLabel:r('regionLabel'),
    toast:r('toast'), questChip:r('questChip'), atbWrap:r('atbWrap'),
    overflow: document.documentElement.scrollWidth - innerWidth, iw: innerWidth, ih: innerHeight }; }'''

BATTLE = '''() => { const s = window.__game.scene; const view = s.cameras.main.worldView;
  const bb = t => { if (!t || !t.active) return null; const b = t.getBounds();
    return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,text:t.text,alpha:t.alpha,visible:t.visible}; };
  return { inBattle:s.inBattle, view:{x:view.x,y:view.y,w:view.width,h:view.height,right:view.right,bottom:view.bottom},
    hero:{x:s.hero.x,y:s.hero.y},
    foes:s.foes.map(f => ({ name:f.def.name, dead:f.dead, homeX:f.homeX, homeY:f.homeY,
      spriteX:f.sprite.x, spriteY:f.sprite.y, spriteAlpha:f.sprite.alpha, spriteVisible:f.sprite.visible,
      nameBox:bb(f.name), shadowAlpha:f.shadow ? f.shadow.alpha : null,
      shadowX:f.shadow ? f.shadow.x : null, shadowY:f.shadow ? f.shadow.y : null,
      barAlpha:f.bar ? f.bar.alpha : null })),
    allies:s.allies.map(a => ({ name:a.name, dead:a.dead, homeX:a.homeX, homeY:a.homeY,
      spriteX:a.sprite.x, spriteY:a.sprite.y, nameBox:bb(a.nameText) })),
    poiShadowsVisible: s.pois.filter(p => p.shadow && p.shadow.visible).length,
    foeShadows: s.children.list.filter(o => o.getData && o.getData('foeShadow')).length,
    bg: [...s.bgImages.entries()].map(([id,img]) => ({ id, key:img.texture.key,
      texW:img.texture.getSourceImage().width, texH:img.texture.getSourceImage().height,
      dispW:img.displayWidth, dispH:img.displayHeight, x:img.x, y:img.y })),
    skills:[...document.querySelectorAll('.skillBtn')].map(b => { const cs=getComputedStyle(b);
      const nm=b.querySelector('.nm'), mp=b.querySelector('.mp');
      return { id:b.id, disabled:b.disabled, opacity:cs.opacity, filter:cs.filter,
        nmColor:nm?getComputedStyle(nm).color:null, mpColor:mp?getComputedStyle(mp).color:null,
        text:b.innerText }; }),
  }; }'''

def overlap(a, b):
    if not a or not b: return 0
    x = min(a['right'], b['right']) - max(a['x'], b['x'])
    y = min(a['bottom'], b['bottom']) - max(a['y'], b['y'])
    return max(0, x) * max(0, y) if x > 0 and y > 0 else 0

def start_battle(page, monster, count, hx=780, hy=12250):
    page.evaluate('''([monster,count,hx,hy]) => { const s=window.__game.scene;
      if (s.inBattle) s.endBattleCleanup();
      s.hero.setPosition(hx,hy); s.save.x=hx; s.save.y=hy; s.autoBattle=false;
      s.cameras.main.setBounds(0,11700,1560,1170); s.cameras.main.centerOn(hx,hy);
      s.save.mp=0; s.save.hp=999999;
      const poi=s.pois.find(p=>p.monsterId===monster) || s.pois.find(p=>p.kind==='monster');
      poi.count=count; poi.alive=true; poi.cooldownUntil=0;
      s.startBattle(poi); }''', [monster, count, hx, hy])

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-dev-shm-usage','--disable-gpu'])
    only = sys.argv[3] if len(sys.argv) > 3 else ''
    for w, h in [(320,568),(360,740),(390,720),(390,844),(430,932),(844,390)]:
        if only and only != f'{w}x{h}': continue
        ctx = browser.new_context(viewport={'width':w,'height':h})
        page = ctx.new_page()
        errors, failed = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('requestfailed', lambda r: failed.append(r.url))
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('window.__game !== undefined', timeout=90000)
        page.wait_for_timeout(1200)
        if page.locator('#titleStart').is_visible():
            page.locator('#titleStart').click(); page.wait_for_timeout(400)
        fx = page.evaluate(FIXTURE)
        page.wait_for_timeout(2500)  # trench packs
        tag = f'{w}x{h}'
        page.evaluate("window.__game.scene.toast('승리! 골드 +12,340 · 경험치 +15,750')")
        page.wait_for_timeout(250)
        hud = page.evaluate(HUD)
        print(tag, 'fixture', fx, 'hud', json.dumps(hud, ensure_ascii=False))
        check(f'{tag} R01 profile/currency overlap 0', overlap(hud['profile'], hud['goldPill']) == 0,
              f"profile={hud['profile']} gold={hud['goldPill']}")
        check(f'{tag} R09 toast/questChip overlap 0', overlap(hud['toast'], hud['questChip']) == 0,
              f"toast={hud['toast']} chip={hud['questChip']}")
        check(f'{tag} overflow 0', hud['overflow'] <= 1, hud['overflow'])
        if (w, h) == (390, 844):
            page.screenshot(path=str(qa/f'{label}-field-trench-390x844.png'))
        # battle: 2x trench crab (R02-R06, R10)
        start_battle(page, 'trenchCrab', 2)
        page.wait_for_timeout(60)
        spawn = page.evaluate(BATTLE)
        print(tag, 'spawn', json.dumps(spawn['foes'], ensure_ascii=False))
        for i, f in enumerate(spawn['foes']):
            # body must be near its anchor (not 160px above, invisible) OR
            # name/bar/shadow must be equally invisible while it drops in.
            near = abs(f['spriteY'] - f['homeY']) <= 60
            synced = (f['nameBox'] is None or f['nameBox']['alpha'] <= f['spriteAlpha'] + 0.05) \
                and (f['shadowAlpha'] is None or f['shadowAlpha'] <= f['spriteAlpha'] + 0.05)
            check(f'{tag} R02/R04 foe{i} spawn sync', near and synced,
                  f"dy={f['spriteY']-f['homeY']:.0f} spriteA={f['spriteAlpha']:.2f} nameA={f['nameBox']['alpha'] if f['nameBox'] else None} shadowA={f['shadowAlpha']}")
        if (w, h) == (390, 844):
            page.screenshot(path=str(qa/f'{label}-battle-spawn-390x844.png'))
        page.wait_for_timeout(900)
        bat = page.evaluate(BATTLE)
        print(tag, 'battle', json.dumps(bat, ensure_ascii=False)[:1800])
        boxes = [f['nameBox'] for f in bat['foes'] if f['nameBox']] + \
                [a['nameBox'] for a in bat['allies'] if a['nameBox']]
        worst = 0
        for i in range(len(boxes)):
            for j in range(i+1, len(boxes)):
                worst = max(worst, overlap(boxes[i], boxes[j]))
        check(f'{tag} R03 nameplate overlap 0', worst == 0, f'worst={worst:.0f} boxes={boxes}')
        view = bat['view']
        clipped = [b for b in boxes if b['x'] < view['x'] - 1 or b['right'] > view['right'] + 1]
        check(f'{tag} R08 battle nameplates inside view', not clipped, f'view={view} clipped={clipped}')
        check(f'{tag} R06 poi shadows hidden in battle', bat['poiShadowsVisible'] == 0, bat['poiShadowsVisible'])
        dis = [s for s in bat['skills'] if s['disabled']]
        check(f'{tag} R10 disabled skills exist (mp=0)', len(dis) >= 1, bat['skills'])
        if dis:
            check(f'{tag} R10 disabled opacity>=0.85', all(float(s['opacity']) >= 0.85 for s in dis), dis)
        if (w, h) == (390, 844):
            page.screenshot(path=str(qa/f'{label}-battle-crab2-390x844.png'))
            # R05 damage numbers: 6 simultaneous at same anchor
            page.evaluate('''() => { const s=window.__game.scene;
              const f=s.foes[0];
              s.damageNumber(f.homeX, f.homeY-105, '12345', '#ffffff', true);
              s.damageNumber(f.homeX, f.homeY-105, '가시 -321', '#ffb3a3');
              s.damageNumber(f.homeX, f.homeY-105, '9876', '#cfe8ff');
              s.damageNumber(s.hero.x, s.hero.y-115, '5432', '#ff8a7a', true);
              s.damageNumber(s.hero.x, s.hero.y-115, '보호막 -777', '#7ac7ff');
              s.damageNumber(s.hero.x, s.hero.y-115, '독 -111 (2중첩)', '#b8ff7a'); }''')
            page.wait_for_timeout(160)
            dmg = page.evaluate('''() => window.__game.scene.children.list
              .filter(o => o.type==='Text' && o.depth===6000 && o.active)
              .map(o => { const b=o.getBounds(); return {text:o.text,x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}; })''')
            print('damage boxes', dmg)
            worst = 0
            for i in range(len(dmg)):
                for j in range(i+1, len(dmg)):
                    worst = max(worst, overlap(dmg[i], dmg[j]))
            check('390x844 R05 damage overlap 0', worst == 0, f'worst={worst:.0f} {dmg}')
            page.screenshot(path=str(qa/f'{label}-battle-damage-390x844.png'))
            # summon + kill lifecycle (R06)
            page.evaluate("window.__game.scene.summonFoe('trenchJelly', window.__game.scene.foes[0])")
            page.wait_for_timeout(700)
            page.evaluate('''() => { const s=window.__game.scene;
              const f=s.foes.find(x=>x.summoned) || s.foes[1]; if (f) s.killFoe(f); }''')
            page.wait_for_timeout(900)
            life = page.evaluate(BATTLE)
            print('lifecycle', json.dumps(life['foes'], ensure_ascii=False))
            page.screenshot(path=str(qa/f'{label}-battle-summon-kill-390x844.png'))
            # edge battle (R08): hero at region NW corner
            start_battle(page, 'trenchGuide', 3, hx=70, hy=11860)
            page.wait_for_timeout(900)
            edge = page.evaluate(BATTLE)
            eboxes = [f['nameBox'] for f in edge['foes'] if f['nameBox']] + \
                     [a['nameBox'] for a in edge['allies'] if a['nameBox']]
            ev = edge['view']
            eclipped = [b for b in eboxes if b['x'] < ev['x'] - 1 or b['right'] > ev['right'] + 1]
            check('390x844 R08 edge battle nameplates inside view', not eclipped,
                  f'view={ev} clipped={eclipped} foes={edge["foes"]}')
            eworst = 0
            for i in range(len(eboxes)):
                for j in range(i+1, len(eboxes)):
                    eworst = max(eworst, overlap(eboxes[i], eboxes[j]))
            check('390x844 R03 edge 3-foe nameplate overlap 0', eworst == 0, f'worst={eworst:.0f} {eboxes}')
            check('390x844 R08 edge foes inside region y', all(f['homeY'] >= 11700 for f in edge['foes']),
                  [f['homeY'] for f in edge['foes']])
            page.screenshot(path=str(qa/f'{label}-battle-edge-390x844.png'))
            # boss nahar
            start_battle(page, 'trenchBoss', 1)
            page.wait_for_timeout(1000)
            boss = page.evaluate(BATTLE)
            print('boss', json.dumps(boss['foes'], ensure_ascii=False))
            page.screenshot(path=str(qa/f'{label}-battle-nahar-390x844.png'))
            # repeat battles: object leak check
            leak = page.evaluate('''async () => { const s=window.__game.scene;
              const counts=[];
              for (let i=0;i<10;i++){ if (s.inBattle) s.endBattleCleanup();
                const poi=s.pois.find(p=>p.monsterId==='trenchCrab'); poi.count=2; poi.alive=true;
                s.hero.setPosition(780,12250); s.startBattle(poi);
                await new Promise(r=>setTimeout(r,120));
                s.endBattleCleanup();
                counts.push(s.children.list.filter(o=>o.getData&&o.getData('foeShadow')).length); }
              return {counts, foes:s.foes.length, allies:s.allies.length,
                poiShadowsVisible:s.pois.filter(p=>p.shadow&&p.shadow.visible).length}; }''')
            print('leak', leak)
            check('390x844 R06 repeat battle no residual foe shadows',
                  all(c == 0 for c in leak['counts']) and leak['foes'] == 0, leak)
            # 13 regions render + bg aspect (R07); separate process via
            # FB_REGIONS_ONLY=1 because loading every pack OOMs headless.
            if os.environ.get('FB_SKIP_REGIONS') == '1':
                regions = []
            else:
                regions = None
            if regions is None:
                regions = page.evaluate('''async () => { const s=window.__game.scene; const out=[];
                  const regs=[['meadow',780,1100],['forest',780,2900],['desert',780,4100],['snow',780,5300],
                    ['dungeon',780,6400],['canyon',780,7600],['ruins',780,8800],['plateau',780,9900],
                    ['citadel',780,11100],['trench',780,12250],['forge',780,13400],['storm',780,14600],['temple',780,15800]];
                  for (const [id,x,y] of regs){ s.hero.setPosition(x,y); s.save.x=x; s.save.y=y;
                    const rg=s.bgImages.get(id); s.cameras.main.setBounds(0, rg.y, 1560, id==='meadow'?2340:1170); s.cameras.main.centerOn(x,y);
                    s.loadWorldRegion(id);
                    await new Promise(r=>setTimeout(r,650));
                    const img=s.bgImages.get(id); const src=img.texture.getSourceImage();
                    const cropW=img._crop?img._crop.width:src.width;
                    const cropH=img._crop?img._crop.height:src.height;
                    out.push({id, region:s.currentRegion().id, key:img.texture.key,
                      tex:[src.width,src.height], crop:[Math.round(cropW),Math.round(cropH)],
                      disp:[Math.round(img.displayWidth),Math.round(img.displayHeight)],
                      texRatio:+(src.width/src.height).toFixed(3),
                      dispRatio:+(img.displayWidth/img.displayHeight).toFixed(3),
                      scaleX:+(img.displayWidth/cropW).toFixed(3),
                      scaleY:+(img.displayHeight/cropH).toFixed(3)}); }
                  return out; }''')
                print('regions', json.dumps(regions, ensure_ascii=False))
            results['regions'] = regions
            for r in regions:
                check(f"R07 bg {r['id']} uniform scale", abs(r['scaleX'] - r['scaleY']) < 0.02, r)
                check(f"R07 bg {r['id']} B texture", r['key'] == f"world-b-bg-{r['id']}", r)
            try:
                page.evaluate("window.__game.scene.hero.setPosition(780,12250)")
                page.wait_for_timeout(600)
                page.screenshot(path=str(qa/f'{label}-field-trench-return-390x844.png'))
            except Exception as e:
                print('return screenshot skipped', e)
        check(f'{tag} console errors 0', not errors, '; '.join(errors[:3]))
        check(f'{tag} request failures 0', not failed, '; '.join(failed[:3]))
        ctx.close()
    browser.close()

(qa/f"{label}-results{('-'+only) if only else ''}.json").write_text(json.dumps({'label':label,'fails':fails,'results':results},
    ensure_ascii=False, indent=1), encoding='utf-8')
print('FAILS', len(fails), fails)
sys.exit(1 if fails else 0)
