import os, sys, json, time
os.environ['LD_LIBRARY_PATH'] = '/workspace/.local/qa-libs/usr/lib/x86_64-linux-gnu:' + os.environ.get('LD_LIBRARY_PATH', '')
CHROME = '/workspace/.node/pw/chrome-headless-shell-linux64/chrome-headless-shell'
sys.path.insert(0, '/workspace/.local/sr-stage4-qa')
from qalib import serve
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1]
OUT = sys.argv[2]
LABEL = sys.argv[3] if len(sys.argv) > 3 else os.path.basename(ROOT)
SHOTS = sys.argv[4] if len(sys.argv) > 4 else None

STATE_END = "() => { const sc=window.__game.scene, s=sc.save; s.level=200; s.gold=58372; s.essence=1232; s.exp=2430; s.clearedBosses={forest:true,desert:true,snow:true,dungeon:true,canyon:true,ruins:true,plateau:true,citadel:true,trench:true,forge:true,storm:true,temple:true}; s.lighthouseLit=true; s.tower={highest:12,best:13,week:'',claimed:[]}; s.bossRush={cleared:false,bestMs:0,week:''}; s.bounty={dailyDone:false,weeklyDone:false,dailyDate:'',weeklyDate:'',dailyKey:'',weeklyKey:''}; s.raid={cleared:false,week:''}; sc.persist(); sc.refreshHud(); }"

INVARIANTS = r"""() => {
  const sc = window.__game.scene;
  const textures = sc.textures;
  const anims = sc.anims;
  const seen = new Set();
  const sprites = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (o.texture !== undefined && o.setTexture !== undefined && o.anims !== undefined) sprites.push(o);
    if (Array.isArray(o.list)) for (const c of o.list) walk(c);
  };
  for (const ch of sc.children.list) walk(ch);
  for (const p of sc.pois) walk(p.sprite);
  for (const f of sc.foes) walk(f.sprite);
  for (const a of sc.allies) walk(a.sprite);
  for (const f of sc.followers) walk(f.img);
  walk(sc.heroSprite); walk(sc.pet);
  let nullTexture = 0, missingTexture = 0, nullFrame = 0, badAnim = 0, animPlaying = 0, total = 0;
  const bad = [];
  for (const sp of sprites) {
    total++;
    if (!sp.texture) { nullTexture++; bad.push({why:'nullTexture', charKey: sp.getData && sp.getData('charKey')}); continue; }
    if (!sp.texture.key || !textures.list[sp.texture.key]) {
      missingTexture++;
      if (bad.length < 8) bad.push({why:'missingTexture', key: sp.texture && sp.texture.key, charKey: sp.getData && sp.getData('charKey')});
    }
    if (!sp.frame) { nullFrame++; if (bad.length < 8) bad.push({why:'nullFrame', charKey: sp.getData && sp.getData('charKey')}); }
    const ca = sp.anims.currentAnim;
    if (ca) {
      animPlaying++;
      if (!anims.exists(ca.key)) { badAnim++; if (bad.length < 8) bad.push({why:'missingAnim', anim: ca.key, charKey: sp.getData && sp.getData('charKey')}); }
    }
  }
  const texKeys = Object.keys(textures.list);
  const animKeys = Object.keys((anims.anims && anims.anims.entries) || anims.anims || {});
  const enemyBBase = texKeys.filter(k => /^enemy-b-[A-Za-z0-9_]+$/.test(k));
  const charBase = texKeys.filter(k => /^(foe|boss|hero|comp|npc)-/.test(k) && !/^enemy-b-/.test(k) && !/-f\d+$/.test(k) && !/-idle$|-attack$|-hit$|-defeat$/.test(k));
  const cur = sc.currentRegion();
  const curPois = sc.pois.filter(p => p.kind === 'monster' && p.regionId === cur.id);
  const validRender = curPois.filter(p => p.sprite.texture && p.sprite.texture.key && p.sprite.active && p.sprite.alpha > 0).length;
  // samples of current-region monster poi sprites
  const samples = curPois.slice(0, 5).map(p => ({monsterId: p.monsterId, charKey: p.sprite.getData('charKey'), tex: p.sprite.texture && p.sprite.texture.key, alpha: p.sprite.alpha, scale: +p.sprite.scale.toFixed(3), anim: p.sprite.anims.currentAnim && p.sprite.anims.currentAnim.key}));
  return {
    currentRegion: cur.id,
    spritesChecked: total,
    nullTexture, missingTexture, nullFrame, badAnim, animPlaying,
    bad: bad.slice(0, 10),
    textureCount: texKeys.length,
    animCount: animKeys.length,
    enemyBBaseCount: enemyBBase.length,
    enemyBBase,
    legacyCharBaseCount: charBase.length,
    legacyCharBase: charBase,
    currentRegionMonsterPois: curPois.length,
    currentRegionRenderablePois: validRender,
    samples,
    save: {y: Math.round(sc.save.y), level: sc.save.level, gold: sc.save.gold, visited: sc.save.visitedRegions.length, lastHuntRegion: sc.save.lastHuntRegion},
    heroY: Math.round(sc.hero.y),
  };
}"""

def newpage(b, port):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=1, service_workers='block')
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append({'msg': str(e), 'stack': (e.stack or '')[:1500]}))
    pg.on('console', lambda m: errs.append({'msg': 'console:' + m.text, 'stack': ''}) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{port}/qa/index.html', wait_until='domcontentloaded')
    pg.wait_for_function("document.getElementById('titleStart') && document.getElementById('titleStart').textContent.trim()==='모험 시작'", timeout=60000)
    pg.click('#titleStart'); pg.wait_for_function("() => window.__srEntered === true", timeout=30000); pg.wait_for_timeout(900)
    for _ in range(10):
        st = pg.evaluate("() => ({m:document.getElementById('modal').classList.contains('open'), d:(()=>{const d=document.getElementById('dialogue');return d&&getComputedStyle(d).display!=='none'&&d.getBoundingClientRect().height>0})()})")
        if st['d']: pg.evaluate("() => document.getElementById('dlgNext').click()"); pg.wait_for_timeout(120)
        elif st['m']: pg.evaluate("() => document.getElementById('modalClose').click()"); pg.wait_for_timeout(120)
        else: break
    return ctx, pg, errs

def travel(pg, rid):
    return pg.evaluate("(id) => { try { window.__game.scene.travelTo(id); return {ok:true, region: window.__game.scene.currentRegion().id}; } catch(e) { return {ok:false, err:String(e), region: window.__game.scene.currentRegion().id}; } }", rid)

REGIONS = ['forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench','forge','storm','temple','meadow']

def run(root):
    res = {'label': LABEL, 'root': root, 'startedAt': time.strftime('%Y-%m-%d %H:%M:%S')}
    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True, executable_path=CHROME, args=['--no-sandbox'])
        srv, port = serve(root)

        # S1: deterministic 3-hop forest -> desert -> snow at 4 intervals, fresh page each
        s1 = {}
        for delay in [120, 800, 1500, 4000]:
            try:
                ctx, pg, errs = newpage(b, port)
                pg.evaluate(STATE_END); pg.wait_for_timeout(150)
                hops = []
                for r in ['forest', 'desert', 'snow']:
                    rv = travel(pg, r); pg.wait_for_timeout(delay)
                    hops.append({'to': r, 'res': rv, 'errs': len(errs)})
                pg.wait_for_timeout(1200)
                inv = pg.evaluate(INVARIANTS)
                s1[str(delay)] = {'hops': hops, 'pageerrors': len(errs), 'samples': errs[:3], 'invariants': inv}
                if delay == 120 and SHOTS:
                    try: pg.screenshot(path=os.path.join(SHOTS, LABEL + '-s1-3hop.png'))
                    except Exception: pass
                ctx.close()
            except Exception as e:
                s1[str(delay)] = {'exception': str(e)}
        res['S1_3hop_intervals'] = s1

        # S2: full 13-region forward + reverse traversal, then repeated 3-hop cycles
        try:
            ctx, pg, errs = newpage(b, port)
            pg.evaluate(STATE_END); pg.wait_for_timeout(150)
            steps = []
            for r in REGIONS:
                rv = travel(pg, r); pg.wait_for_timeout(120)
                steps.append({'to': r, 'res': rv, 'errs': len(errs)})
            pg.wait_for_timeout(500)
            inv_fwd = pg.evaluate(INVARIANTS)
            for r in list(reversed(REGIONS)):
                rv = travel(pg, r); pg.wait_for_timeout(120)
                steps.append({'to': r, 'res': rv, 'errs': len(errs)})
            pg.wait_for_timeout(500)
            inv_rev = pg.evaluate(INVARIANTS)
            cycles = []
            for c in range(3):
                cyc = []
                for r in ['forest','desert','snow','dungeon','canyon','meadow']:
                    rv = travel(pg, r); pg.wait_for_timeout(120)
                    cyc.append({'to': r, 'res': rv, 'errs': len(errs)})
                cycles.append(cyc)
            pg.wait_for_timeout(1500)
            inv_end = pg.evaluate(INVARIANTS)
            if SHOTS:
                try: pg.screenshot(path=os.path.join(SHOTS, LABEL + '-s2-after-cycles.png'))
                except Exception: pass
            res['S2_full_traversal'] = {'forward': steps[:13], 'reverse': steps[13:], 'cycles': cycles,
                'pageerrors': len(errs), 'samples': errs[:3], 'invariants_forward': inv_fwd,
                'invariants_reverse': inv_rev, 'invariants_end': inv_end}
            ctx.close()
        except Exception as e:
            res['S2_full_traversal'] = {'exception': str(e)}

        # S3: prefetch race: wait for 8s neighbor prefetch, then travel, wait 12s
        try:
            ctx, pg, errs = newpage(b, port)
            pg.evaluate(STATE_END); pg.wait_for_timeout(150)
            pg.evaluate("(id) => window.__game.scene.travelTo(id)", 'forest'); pg.wait_for_timeout(8500)
            r1 = travel(pg, 'desert'); pg.wait_for_timeout(800)
            r2 = travel(pg, 'snow'); pg.wait_for_timeout(12000)
            inv = pg.evaluate(INVARIANTS)
            res['S3_prefetch_race'] = {'r1': r1, 'r2': r2, 'pageerrors': len(errs), 'samples': errs[:3], 'invariants': inv}
            ctx.close()
        except Exception as e:
            res['S3_prefetch_race'] = {'exception': str(e)}

        # S4: loadRegionEnemies rapid alternating 5x4
        try:
            ctx, pg, errs = newpage(b, port)
            pg.evaluate(STATE_END); pg.wait_for_timeout(150)
            for i in range(5):
                for rid in ['snow', 'meadow', 'temple', 'meadow']:
                    pg.evaluate("(id) => window.__game.scene.loadRegionEnemies(id)", rid); pg.wait_for_timeout(40)
                pg.wait_for_timeout(250)
            pg.wait_for_timeout(1500)
            inv = pg.evaluate(INVARIANTS)
            res['S4_loadRegionEnemies_rapid'] = {'pageerrors': len(errs), 'samples': errs[:3], 'invariants': inv}
            ctx.close()
        except Exception as e:
            res['S4_loadRegionEnemies_rapid'] = {'exception': str(e)}

        # S5: endgame battle via UI buttons -> travelTo while inBattle -> 0 errors
        try:
            ctx, pg, errs = newpage(b, port)
            pg.evaluate(STATE_END); pg.wait_for_timeout(150)
            out = []
            for btn in ['rushBtn', 'towerBtn', 'raidBtn', 'bountyWeeklyBtn', 'bountyDailyBtn']:
                pg.evaluate("() => document.querySelector('.navBtn[data-nav=\"challenge\"]').click()"); pg.wait_for_timeout(450)
                ok = pg.evaluate("(id) => { const el=document.getElementById(id); if(!el||el.disabled) return false; el.click(); return true; }", btn)
                pg.wait_for_timeout(1400)
                st = pg.evaluate("() => ({inBattle: window.__game.scene.inBattle, region: window.__game.scene.currentRegion().id})")
                rv = travel(pg, 'snow' if st['region'] != 'snow' else 'forest')
                pg.wait_for_timeout(600)
                st2 = pg.evaluate("() => ({inBattle: window.__game.scene.inBattle, region: window.__game.scene.currentRegion().id})")
                out.append({'btn': btn, 'clicked': ok, 'before': st, 'travel': rv, 'after': st2, 'errs': len(errs)})
                for _ in range(4):
                    st3 = pg.evaluate("() => ({m:document.getElementById('modal').classList.contains('open'), d:(()=>{const d=document.getElementById('dialogue');return d&&getComputedStyle(d).display!=='none'&&d.getBoundingClientRect().height>0})()})")
                    if st3['d']: pg.evaluate("() => document.getElementById('dlgNext').click()"); pg.wait_for_timeout(100)
                    elif st3['m']: pg.evaluate("() => document.getElementById('modalClose').click()"); pg.wait_for_timeout(100)
                    else: break
            pg.wait_for_timeout(800)
            inv = pg.evaluate(INVARIANTS)
            res['S5_battle_then_travel'] = {'steps': out, 'pageerrors': len(errs), 'samples': errs[:3], 'invariants': inv}
            ctx.close()
        except Exception as e:
            res['S5_battle_then_travel'] = {'exception': str(e)}

        srv.shutdown(); b.close()
    res['finishedAt'] = time.strftime('%Y-%m-%d %H:%M:%S')
    return res

if __name__ == '__main__':
    out = run(ROOT)
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)
    print('==', LABEL, flush=True)
    for k in ['S1_3hop_intervals','S2_full_traversal','S3_prefetch_race','S4_loadRegionEnemies_rapid','S5_battle_then_travel']:
        v = out.get(k, {})
        if k == 'S1_3hop_intervals':
            for d, x in v.items():
                if 'exception' in x: print('  S1', d, 'EXC', x['exception']); continue
                print('  S1 delay', d, 'pageerrors', x['pageerrors'], 'hops', [(h['to'], h['res'].get('ok'), h['res'].get('err','')) for h in x['hops']], 'invBad', {k2:x['invariants'][k2] for k2 in ['nullTexture','missingTexture','nullFrame','badAnim','textureCount','enemyBBaseCount','legacyCharBaseCount']})
        elif 'exception' in v:
            print(' ', k, 'EXC', v['exception'])
        else:
            print(' ', k, 'pageerrors', v.get('pageerrors'), 'samples', [s.get('msg','')[:100] for s in v.get('samples', [])], 'inv', {k2: v.get('invariants_end', v.get('invariants', {})).get(k2) for k2 in ['currentRegion','spritesChecked','nullTexture','missingTexture','nullFrame','badAnim','textureCount','enemyBBaseCount','legacyCharBaseCount','currentRegionRenderablePois']})
            if k == 'S2_full_traversal':
                print('    fwd errs', [(h['to'], h['res'].get('ok'), h['res'].get('err','')) for h in v['forward'] if not h['res'].get('ok')])
                print('    rev errs', [(h['to'], h['res'].get('ok'), h['res'].get('err','')) for h in v['reverse'] if not h['res'].get('ok')])
                print('    cycles errs', [[(h['to'], h['res'].get('ok')) for h in c if not h['res'].get('ok')] for c in v['cycles']])
            if k == 'S5_battle_then_travel':
                print('    steps', [(s['btn'], s['clicked'], s['before'], s['travel'].get('ok'), s['travel'].get('err',''), s['after'], s['errs']) for s in v['steps']])
