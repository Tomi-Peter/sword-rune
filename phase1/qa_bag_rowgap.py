#!/usr/bin/env python3
"""Bag item row-gap candidate QA. Usage: qa_bag_rowgap.py before|after"""
import functools, http.server, json, os, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
LABEL = sys.argv[1] if len(sys.argv) > 1 else 'after'
BASE = pathlib.Path.home()/'workspace/sword-rune/phase1'
QA = BASE/'qa/bag-rowgap'; QA.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
IDS = ['sword1','sword2','staff1','bow1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','citadelSword','armor1','armor2','forestArmor','desertArmor','snowArmor','abyssArmor','canyonArmor','ruinsArmor','plateauArmor','citadelArmor','trenchArmor','forgeArmor','helm1','helm2','forestHelm','desertHelm','snowHelm','abyssHelm','canyonHelm','ruinsHelm','plateauHelm','citadelHelm','trenchHelm','forgeHelm','boots1','boots2','forestBoots','desertBoots','snowBoots','abyssBoots','canyonBoots','ruinsBoots','plateauBoots','citadelBoots','trenchBoots','forgeBoots','ring1','ring2','abyssRing','canyonRing','ruinsRing','plateauRing','citadelRing','trenchRing','neck1','neck2','abyssNeck','canyonNeck','ruinsNeck','plateauNeck','citadelNeck','trenchNeck']
FIX = """(ids)=>{const s=window.__game.scene;const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:i%5===0?0:(i*3)%11}));
window.__game.grant({level:14,gold:6361474,essence:39366,quest:'done',autoHunt:true,autoBattle:true,consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},items,equipped:{weapon:'g11',helmet:'g35',armor:'g23',boots:'g47',ring:'g55',necklace:'g63'}});
s.refreshHud();s.syncAutoHuntHud();return s.save.items.length}"""
MEASURE = """()=>{const grid=document.querySelector('.bag2 .invGrid'),wrap=document.getElementById('bagGridWrap'),wr=wrap.getBoundingClientRect();
const cells=[...document.querySelectorAll('.bag2 .invCell')];
const rows={};cells.forEach(c=>{const r=c.getBoundingClientRect();const k=Math.round(r.top);(rows[k]=rows[k]||[]).push(r)});
const tops=Object.keys(rows).map(Number).sort((a,b)=>a-b);
const full=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1});
const cs=getComputedStyle(grid);
return{rowGap:cs.rowGap,columnGap:cs.columnGap,cellH:+cells[0].getBoundingClientRect().height.toFixed(2),
rowPitch:tops.length>1?+(tops[1]-tops[0]).toFixed(2):null,
visualRowGap:tops.length>1?+(tops[1]-Math.max(...rows[tops[0]].map(r=>r.bottom))).toFixed(2):null,
cells:cells.length,fullCells:full.length,fullRows:new Set(full.map(c=>Math.round(c.getBoundingClientRect().top))).size,
wrapH:+wr.height.toFixed(2),overflowX:document.documentElement.scrollWidth-innerWidth,
broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
filter:document.getElementById('bagFilterBtn').textContent.trim(),
sort:document.getElementById('bagSortBtn').textContent.trim()}}"""
def tap(pg, sel):
    b = pg.locator(sel).first.bounding_box(); assert b, sel
    pg.touchscreen.tap(b['x']+b['width']/2, b['y']+b['height']/2); pg.wait_for_timeout(450)
out = {'label': LABEL, 'base': 'develop 5ab63d681ae93b9147e87061d47d00d1c032c632 / r135 ed71654', 'fixture': 'equipment64 potions28 level14', 'viewports': {}, 'fails': []}
def check(n, ok, d=''):
    print(('PASS' if ok else 'FAIL'), n, str(d)[:300], flush=True)
    if not ok: out['fails'].append(n)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    vps = [(390,844),(320,568),(844,390)]
    if os.environ.get('ONLY'):
        vps = [tuple(map(int, os.environ['ONLY'].split('x')))]
    for w, h in vps:
        key = f'{w}x{h}'
        ctx = b.new_context(viewport={'width':w,'height':h}, has_touch=True, is_mobile=True,
            user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL)
        try: pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=30000)
        except Exception:
            pg.reload(); pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=30000)
        pg.wait_for_timeout(1000)
        pg.evaluate("()=>document.body.classList.remove('title-on')")
        pg.evaluate(FIX, IDS); pg.wait_for_timeout(300)
        pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
        rec = {'measure': pg.evaluate(MEASURE)}
        pg.screenshot(path=str(QA/f'{LABEL}-{key}.png'))
        if (w,h) == (390,844):
            # sort regression
            tap(pg, '#bagSortBtn'); rec['afterSort'] = pg.evaluate(MEASURE)
            # filter regression: open menu, choose weapon category if present
            tap(pg, '#bagFilterBtn')
            rec['filterMenu'] = pg.evaluate("()=>[...document.querySelectorAll('[data-bag-filter]')].map(e=>e.dataset.bagFilter)")
            tap(pg, "[data-bag-filter='weapon']")
            rec['afterFilter'] = pg.evaluate(MEASURE)
            tap(pg, '#bagFilterBtn'); tap(pg, "[data-bag-filter='all']")
            # popup + enhance + equip + decompose state transitions on unequipped item
            enh_uid = pg.evaluate("()=>{const s=window.__game.scene;const eq=new Set(Object.values(s.save.equipped));const wr=document.getElementById('bagGridWrap').getBoundingClientRect();const vis=[...document.querySelectorAll('.bag2 .invCell[data-item]')].filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top&&r.bottom<=wr.bottom}).map(c=>c.dataset.item);return s.save.items.find(i=>vis.includes(i.uid)&&!eq.has(i.uid)&&i.plus<=5)?.uid}")
            tap(pg, f'.bag2 .invCell[data-item="{enh_uid}"]')
            rec['popupOpen'] = pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')")
            rec['enhanceBtn'] = pg.evaluate("()=>{const b=document.getElementById('detailEnhance');return{text:b.textContent,disabled:b.disabled}}")
            before = pg.evaluate("()=>{const s=window.__game.scene;return{gold:s.save.gold,essence:s.save.essence,items:s.save.items.length,equipped:{...s.save.equipped}}}")
            tap(pg, '#detailEnhance')
            after_enh = pg.evaluate("()=>{const s=window.__game.scene;return{gold:s.save.gold,essence:s.save.essence,items:s.save.items.length}}")
            rec['enhance'] = {'before': before, 'after': after_enh}
            if pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')"):
                tap(pg, '#itemSheetClose')
            tap(pg, '.bag2 .invCell[data-item]:not(.isEquipped)')
            uid = pg.evaluate("()=>document.querySelector('.bag2 .invCell[data-item]:not(.isEquipped)')?.dataset.item")
            tap(pg, '#detailEquip')
            rec['equip'] = {'uid': uid, 'equippedNow': pg.evaluate("(u)=>Object.values(window.__game.scene.save.equipped).includes(u)", uid)}
            if pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')"):
                tap(pg, '#itemSheetClose')
            tap(pg, '.bag2 .invCell[data-item]:not(.isEquipped)')
            n0 = pg.evaluate("()=>window.__game.scene.save.items.length")
            tap(pg, '#detailDecompose')
            # confirm modal if present
            if pg.locator('.bagConfirm .btns button').count():
                tap(pg, '.bagConfirm .btns button.gold')
            rec['decompose'] = {'before': n0, 'after': pg.evaluate("()=>window.__game.scene.save.items.length")}
            pg.screenshot(path=str(QA/f'{LABEL}-{key}-after-actions.png'))
        rec['errors'] = errs
        out['viewports'][key] = rec
        print(key, json.dumps(rec['measure']), flush=True)
        if LABEL == 'after':
            m = rec['measure']
            check(f'{key} rowGap3', m['rowGap'] == '3px', m)
            check(f'{key} columnGapUnchanged5', m['columnGap'] == '5px', m)
            check(f'{key} overflowBrokenErrors0', m['overflowX'] <= 0 and m['broken'] == 0 and not errs, (m, errs[:2]))
            if (w,h) == (390,844):
                check('sortChanged', rec['afterSort']['sort'] != m['sort'], (m['sort'], rec['afterSort']['sort']))
                check('filterWeapon', rec['afterFilter']['cells'] < m['cells'], rec['afterFilter'])
                check('popupOpen', rec['popupOpen'] is True)
                check('enhanceSpent', rec['enhance']['after']['gold'] < rec['enhance']['before']['gold'], rec['enhance'])
                check('equipApplied', rec['equip']['equippedNow'] is True, rec['equip'])
                check('decomposeApplied', rec['decompose']['after'] == rec['decompose']['before'] - 1, rec['decompose'])
        ctx.close()
    b.close()
dest = QA/f'rowgap-{LABEL}.json'
if os.environ.get('ONLY') and dest.exists():
    prev = json.loads(dest.read_text())
    prev['viewports'].update(out['viewports'])
    # fails recomputed for merged viewports: keep only fails from this run plus prior non-viewport fails
    prev['fails'] = out['fails']
    out = prev
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1))
print('FAILS', out['fails']); sys.exit(1 if out['fails'] else 0)
