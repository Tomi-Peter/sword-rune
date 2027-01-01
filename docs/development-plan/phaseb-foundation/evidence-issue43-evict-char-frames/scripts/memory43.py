import os, sys, json, time
sys.path.insert(0, '/workspace/.local/sr-issue43-work')
import repro43
from playwright.sync_api import sync_playwright

ROOT = sys.argv[1]; OUT = sys.argv[2]; LABEL = sys.argv[3]

STATE_END = repro43.STATE_END
INV = repro43.INVARIANTS

def snap(pg):
    inv = pg.evaluate(INV)
    return {k: inv[k] for k in ['currentRegion','textureCount','animCount','enemyBBaseCount','legacyCharBaseCount','nullTexture','missingTexture','nullFrame','badAnim','currentRegionMonsterPois','currentRegionRenderablePois','save']} | {'enemyBBase': inv['enemyBBase'], 'legacyCharBase': inv['legacyCharBase']}

def main():
    res = {'label': LABEL, 'root': ROOT}
    regions = repro43.REGIONS
    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True, executable_path=repro43.CHROME, args=['--no-sandbox'])
        srv, port = repro43.serve(ROOT)
        ctx, pg, errs = repro43.newpage(b, port)
        pg.evaluate(STATE_END); pg.wait_for_timeout(200)
        res['initial'] = snap(pg)
        hops = []
        # forward then reverse, with 400ms gaps so packs can land
        for leg, seq in [('fwd', regions), ('rev', list(reversed(regions)))]:
            for r in seq:
                rv = repro43.travel(pg, r); pg.wait_for_timeout(400)
                s = snap(pg)
                hops.append({'leg': leg, 'to': r, 'ok': rv['ok'], 'err': rv.get('err'), 'errs': len(errs), **s})
        res['hops'] = [{k: h[k] for k in ['leg','to','ok','err','errs','currentRegion','textureCount','enemyBBaseCount','legacyCharBaseCount','nullTexture','missingTexture','badAnim']} for h in hops]
        res['after_rev'] = snap(pg); res['after_rev_enemyB'] = res['after_rev']['enemyBBase']
        # cycles of 3-hop forest->desert->snow->meadow repeated 4 times
        cyc = []
        for c in range(4):
            for r in ['forest','desert','snow','dungeon','meadow']:
                rv = repro43.travel(pg, r); pg.wait_for_timeout(150)
            pg.wait_for_timeout(1200)
            cyc.append({'cycle': c+1, **snap(pg)})
        res['cycles'] = [{k: c[k] for k in ['cycle','currentRegion','textureCount','enemyBBaseCount','legacyCharBaseCount','nullTexture','missingTexture','badAnim']} for c in cyc]
        # wait for 8s delayed prefetch timers to finish, then snapshot
        pg.wait_for_timeout(10000)
        res['after_settle_10s'] = snap(pg)
        res['pageerrors'] = len(errs)
        res['samples'] = errs[:5]
        # save persistence: localStorage save matches current region and reload resumes there
        res['ls_save'] = pg.evaluate("() => { const raw=localStorage.getItem('sword-rune-save-v1') || Object.keys(localStorage).map(k=>localStorage.getItem(k)).find(v=>v&&v.includes('\"y\"')); return raw ? JSON.parse(raw) : null; }")
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("document.getElementById('titleStart') && document.getElementById('titleStart').textContent.trim()==='모험 시작'", timeout=60000)
        pg.click('#titleStart'); pg.wait_for_function("() => window.__srEntered === true", timeout=30000); pg.wait_for_timeout(1200)
        res['reload_state'] = pg.evaluate("() => { const sc=window.__game.scene; return {region: sc.currentRegion().id, y: Math.round(sc.save.y), level: sc.save.level, gold: sc.save.gold}; }")
        res['reload_invariants'] = {k: pg.evaluate(INV)[k] for k in ['nullTexture','missingTexture','nullFrame','badAnim','textureCount','enemyBBaseCount','legacyCharBaseCount']}
        res['reload_pageerrors_total'] = len(errs)
        res['reload_errors'] = errs[:8]
        ctx.close(); srv.shutdown(); b.close()
    json.dump(res, open(OUT, 'w'), ensure_ascii=False, indent=1)
    print('==', LABEL)
    for h in res['hops']:
        print(' ', h['leg'], h['to'], h['ok'], h['errs'], 'tex', h['textureCount'], 'enemyB', h['enemyBBaseCount'], 'legacy', h['legacyCharBaseCount'], 'bad', h['nullTexture'], h['missingTexture'], h['badAnim'])
    for c in res['cycles']:
        print('  cycle', c['cycle'], 'tex', c['textureCount'], 'enemyB', c['enemyBBaseCount'], 'legacy', c['legacyCharBaseCount'], 'bad', c['nullTexture'], c['missingTexture'], c['badAnim'])
    s = res['after_settle_10s']
    print('  settle10s tex', s['textureCount'], 'enemyB', s['enemyBBaseCount'], s['enemyBBase'], 'legacy', s['legacyCharBaseCount'], 'bad', s['nullTexture'], s['missingTexture'], s['badAnim'])
    print('  pageerrors', res['pageerrors'], res['samples'])
    print('  ls_save', {k: res['ls_save'].get(k) for k in ['y','level','gold']} if res['ls_save'] else None)
    print('  reload', res['reload_state'], res['reload_invariants'], 'total_errors', res['reload_pageerrors_total'], [e['msg'][:140] for e in res['reload_errors']])

main()
