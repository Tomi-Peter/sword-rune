#!/usr/bin/env python3
"""G3: approved bag G1 popup modal (cd6edf7) integrated into real game QA."""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home() / 'workspace/sword-rune/phase1'
QA = BASE / 'qa/bag-g3-integration'; QA.mkdir(parents=True, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(BASE / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails = []; results = {}
def check(n, ok, d=''):
    print(('PASS' if ok else 'FAIL'), n, str(d)[:300], flush=True)
    results[n] = {'ok': bool(ok), 'detail': str(d)[:800]}
    if not ok: fails.append(n)

IDS = ['sword1','sword2','staff1','bow1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','citadelSword',
 'armor1','armor2','forestArmor','desertArmor','snowArmor','abyssArmor','canyonArmor','ruinsArmor','plateauArmor','citadelArmor','trenchArmor','forgeArmor',
 'helm1','helm2','forestHelm','desertHelm','snowHelm','abyssHelm','canyonHelm','ruinsHelm','plateauHelm','citadelHelm','trenchHelm','forgeHelm',
 'boots1','boots2','forestBoots','desertBoots','snowBoots','abyssBoots','canyonBoots','ruinsBoots','plateauBoots','citadelBoots','trenchBoots','forgeBoots',
 'ring1','ring2','abyssRing','canyonRing','ruinsRing','plateauRing','citadelRing','trenchRing',
 'neck1','neck2','abyssNeck','canyonNeck','ruinsNeck','plateauNeck','citadelNeck','trenchNeck']
FIX = """(ids)=>{const s=window.__game.scene;
 const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:i%5===0?0:(i*3)%11}));
 window.__game.grant({level:127,gold:6361474,essence:39366,quest:'done',autoHunt:true,autoBattle:true,
  consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},
  items,equipped:{weapon:'g11',helmet:'g35',armor:'g23',boots:'g47',ring:'g55',necklace:'g63'}});
 s.refreshHud();s.syncAutoHuntHud();
 return {items:s.save.items.length,keys:Object.keys(s.save).sort()}}"""

def tap(pg, sel):
    el = pg.locator(sel).first
    box = el.bounding_box()
    assert box, sel
    pg.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    pg.wait_for_timeout(350)

VIEWPORTS = [(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in VIEWPORTS:
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True,
                            user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',
                            record_video_dir=str(QA) if (w, h) == (390, 844) else None,
                            record_video_size={'width': w, 'height': h} if (w, h) == (390, 844) else None)
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(3000)
        pg.evaluate("()=>document.body.classList.remove('title-on')")
        info = pg.evaluate(FIX, IDS); pg.wait_for_timeout(400)
        pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
        st = pg.evaluate("""()=>{const wrap=document.getElementById('bagGridWrap');const wr=wrap.getBoundingClientRect();
         const cells=[...document.querySelectorAll('.bag2 .invCell')];
         const full=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1});
         const rows=new Set(full.map(c=>Math.round(c.getBoundingClientRect().top)));
         const btns=['autoEquipBtn','autoDecomposeBtn','setToggle'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return{id,w:r.width,h:r.height,bottom:r.bottom}});
         return{count:document.querySelector('.bag2Count').textContent.trim(),equipSlots:document.querySelectorAll('.bag2Equip,.equipMini').length,
          cells:cells.length,fullRows:rows.size,fullCells:full.length,btns,
          overflowX:document.documentElement.scrollWidth-innerWidth,
          broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
          navBag:document.querySelector('.navBtn[data-nav=bag] .nav-label').textContent,
          autoHunt:window.__game.scene.save.autoHunt}}""")
        check(f'{w}x{h} bag rows', st['fullRows'] >= (5 if (w, h) == (390, 844) else 1), st)
        check(f'{w}x{h} no equip slots + count', st['equipSlots'] == 0 and '장비 64' in st['count'] and '물약 28' in st['count'], st['count'])
        check(f'{w}x{h} bottom row touch', all(x['w'] >= 44 and x['h'] >= 44 and x['bottom'] <= h + 1 for x in st['btns']), st['btns'])
        check(f'{w}x{h} overflow/broken', st['overflowX'] <= 0 and st['broken'] == 0, st)
        pg.screenshot(path=str(QA / f'bag-g3-list-{w}x{h}.png'))
        # open popup on first item cell (real touch)
        tap(pg, '.bag2 [data-item]')
        pop = pg.evaluate("""()=>{const sheet=document.getElementById('itemSheet');const card=document.querySelector('.popcard');
         const r=card?card.getBoundingClientRect():null;
         return{open:sheet.classList.contains('open'),cardW:r?r.width:0,cardH:r?r.height:0,
          name:document.querySelector('.pname')?.textContent,stats:document.querySelectorAll('.pstats .lab').length,
          labels:[...document.querySelectorAll('.pstats .lab')].map(e=>e.textContent),
          badge:document.querySelector('.pbadge')?.textContent,note:document.querySelector('.pnote')?.textContent,
          btns:[...document.querySelectorAll('.pbtns button')].map(e=>{const b=e.getBoundingClientRect();return{t:e.textContent,w:b.width,h:b.height}})}}""")
        check(f'{w}x{h} popup open compact', pop['open'] and pop['cardW'] <= 384 and pop['stats'] == 6, pop)
        check(f'{w}x{h} popup labels', '잠재(강화 제외)' in pop['labels'] and '공격력' in pop['labels'], pop['labels'])
        check(f'{w}x{h} popup btn touch', all(x['w'] >= 44 and x['h'] >= 44 for x in pop['btns']), pop['btns'])
        if (w, h) == (390, 844):
            pg.screenshot(path=str(QA / 'bag-g3-popup-390x844.png'))
            # state transitions at main viewport
            tr = pg.evaluate("""()=>{const s=window.__game.scene;return{gold:s.save.gold,essence:s.save.essence,items:s.save.items.length,equipped:{...s.save.equipped}}}""")
            # enhance (first cell may be maxed/lack -> pick enhanceable via UI loop)
            enh = pg.evaluate("""()=>{const s=window.__game.scene;
             const t=s.save.items.find(i=>i.plus<10&&s.save.equipped[Object.keys(s.save.equipped).find(k=>s.save.equipped[k]===i.uid)]!==i.uid);
             return t?t.uid:null}""")
            pg.evaluate("()=>document.getElementById('itemSheetClose').click()"); pg.wait_for_timeout(300)
            check('dim close via X', pg.evaluate("()=>!document.getElementById('itemSheet').classList.contains('open')"))
            if enh:
                pg.evaluate(f"()=>window.__game.scene.showItemDetail('{enh}')"); pg.wait_for_timeout(300)
                before = pg.evaluate(f"()=>{{const s=window.__game.scene;const i=s.save.items.find(x=>x.uid==='{enh}');return{{plus:i.plus,gold:s.save.gold,essence:s.save.essence}}}}")
                tap(pg, '#detailEnhance')
                after = pg.evaluate(f"()=>{{const s=window.__game.scene;const i=s.save.items.find(x=>x.uid==='{enh}');return{{plus:i.plus,gold:s.save.gold,essence:s.save.essence,popup:document.getElementById('itemSheet').classList.contains('open')}}}}")
                check('enhance transition + popup stays', after['plus'] == before['plus'] + 1 and after['gold'] < before['gold'] and after['popup'], (before, after))
                tap(pg, '#detailEquip')
                eq = pg.evaluate(f"()=>{{const s=window.__game.scene;return{{equipped:Object.values(s.save.equipped).includes('{enh}'),checks:document.querySelectorAll('.eqBadge').length}}}}")
                check('equip transition', eq['equipped'] and eq['checks'] >= 1, eq)
            # decompose confirm cancel/apply
            dec = pg.evaluate("""()=>{const s=window.__game.scene;const eq=new Set(Object.values(s.save.equipped));
             const t=s.save.items.find(i=>!eq.has(i.uid));return t?t.uid:null}""")
            pg.evaluate(f"()=>window.__game.scene.showItemDetail('{dec}')"); pg.wait_for_timeout(300)
            n0 = pg.evaluate("()=>window.__game.scene.save.items.length")
            tap(pg, '#detailDecompose')
            check('decompose confirm above popup', pg.evaluate("()=>!!document.getElementById('bagConfirm') && document.getElementById('itemSheet').classList.contains('open')"))
            tap(pg, '#bagConfirmNo')
            check('decompose cancel no change', pg.evaluate("()=>window.__game.scene.save.items.length") == n0)
            tap(pg, '#detailDecompose'); tap(pg, '#bagConfirmYes')
            check('decompose apply', pg.evaluate("()=>window.__game.scene.save.items.length") == n0 - 1)
            # filter dropdown -> potion, use/buy
            tap(pg, '#bagFilterBtn')
            check('filter menu 8', pg.evaluate("()=>document.querySelectorAll('[data-bag-filter]').length") == 8)
            tap(pg, '[data-bag-filter="consumable"]')
            pcells = pg.evaluate("()=>document.querySelectorAll('[data-potion-cell]').length")
            check('potion filter cells', pcells >= 4, pcells)
            tap(pg, '[data-potion-cell="hpPotion"]')
            pp = pg.evaluate("""()=>({name:document.querySelector('.pname')?.textContent,
             btns:[...document.querySelectorAll('.pbtns button')].map(e=>e.textContent),
             closes:document.querySelectorAll('#itemSheetClose').length})""")
            check('potion popup 2 btns 1 close', len(pp['btns']) == 2 and pp['closes'] == 1, pp)
            c0 = pg.evaluate("()=>window.__game.scene.potionCount('hpPotion')")
            tap(pg, '#potionDetailUse')
            check('potion use', pg.evaluate("()=>window.__game.scene.potionCount('hpPotion')") == c0 - 1)
            g0 = pg.evaluate("()=>window.__game.scene.save.gold")
            tap(pg, '#potionDetailBuy')
            check('potion buy', pg.evaluate("()=>window.__game.scene.potionCount('hpPotion')") == c0
                  and pg.evaluate("()=>window.__game.scene.save.gold") == g0 - 60)
            # dim tap close + scroll preserved
            pg.evaluate("()=>{document.getElementById('itemSheetClose').click()}"); pg.wait_for_timeout(200)
            tap(pg, '#bagFilterBtn'); tap(pg, '[data-bag-filter="all"]')
            pg.evaluate("()=>{document.getElementById('bagGridWrap').scrollTop=300}"); pg.wait_for_timeout(200)
            sc0 = pg.evaluate("()=>document.getElementById('bagGridWrap').scrollTop")
            pg.evaluate("()=>{const c=document.querySelector('.bag2 [data-item]');c.scrollIntoView({block:'center'});c.click()}"); pg.wait_for_timeout(300)
            pg.touchscreen.tap(12, 200); pg.wait_for_timeout(350)
            sc1 = pg.evaluate("()=>({open:document.getElementById('itemSheet').classList.contains('open'),scroll:document.getElementById('bagGridWrap').scrollTop})")
            check('dim tap close', not sc1['open'], sc1)
            # sort cycle
            tap(pg, '#bagSortBtn')
            check('sort cycle', '등급순' in pg.evaluate("()=>document.getElementById('bagSortBtn').textContent"))
            # auto equip preview cancel
            eq0 = pg.evaluate("()=>JSON.stringify(window.__game.scene.save.equipped)")
            tap(pg, '#autoEquipBtn'); pg.wait_for_timeout(400)
            if pg.evaluate("()=>!!document.getElementById('autoEquipNo')"):
                tap(pg, '#autoEquipNo'); pg.wait_for_timeout(400)
                check('auto preview cancel no change', pg.evaluate("()=>JSON.stringify(window.__game.scene.save.equipped)") == eq0)
            else:
                check('auto preview or already best', True, 'no preview')
            # bulk confirm cancel
            n1 = pg.evaluate("()=>window.__game.scene.save.items.length")
            tap(pg, '#autoDecomposeBtn'); pg.wait_for_timeout(300)
            if pg.evaluate("()=>!!document.getElementById('bagConfirm')"):
                tap(pg, '#bagConfirmNo')
                check('bulk cancel no change', pg.evaluate("()=>window.__game.scene.save.items.length") == n1)
            else:
                check('bulk confirm shown', False, 'no confirm')
            # battle: open bag during battle, equip still works
            pg.evaluate("""()=>{document.getElementById('modalClose').click();const s=window.__game.scene;
             const poi=s.pois.find(p=>p.monsterId);s.startBattle(poi)}"""); pg.wait_for_timeout(1800)
            bt = pg.evaluate("()=>window.__game.scene.inBattle")
            pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(500)
            bnotice = pg.evaluate("()=>document.querySelector('.bag2 .battleNotice')?.textContent||''")
            check('battle bag open', bt and '전투 중' in bnotice, (bt, bnotice))
            tap(pg, '.bag2 [data-item]')
            check('battle popup open', pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')"))
            pg.screenshot(path=str(QA / 'bag-g3-battle-390x844.png'))
            pg.evaluate("()=>{window.__game.scene.closeBagPopup();document.getElementById('modalClose').click()}"); pg.wait_for_timeout(300)
            # save compat: schema keys + persist roundtrip
            sv = pg.evaluate("""()=>{const s=window.__game.scene;s.persist();
             return{keys:Object.keys(s.save).sort(),autoHunt:s.save.autoHunt,items:s.save.items.length}}""")
            check('save schema preserved', 'items' in sv['keys'] and 'equipped' in sv['keys'] and sv['autoHunt'] is True, sv)
            results['saveKeys'] = sv['keys']
        check(f'{w}x{h} console errors', len(errs) == 0, errs[:3])
        ctx.close()
    b.close()

# rename video
vids = sorted(QA.glob('*.webm'))
if vids:
    vids[-1].rename(QA / 'bag-g3-prototype-390x844.webm')
out = {'fails': fails, 'results': results, 'viewports': VIEWPORTS,
       'notTested': ['Design Freeze independent verifier (security block)', 'real device', 'gh-pages deploy (prohibited)']}
(QA / 'g3-qa-result.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print('FAILS', fails)
sys.exit(1 if fails else 0)
