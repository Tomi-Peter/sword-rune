import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; DIST = ROOT/'dist'; QA = pathlib.Path(__file__).parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(DIST)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
FIX = """()=>{const s=window.__game.scene;
 const defs=['staff1','bow1','sword1','sword2','armor1'];
 const items=defs.map((d,i)=>({uid:'bw'+i,defId:d,plus:0,optAtk:0,optDef:0,optHp:0}));
 window.__game.grant({level:32,exp:0,gold:32920,essence:2125,quest:'done',autoHunt:false,autoBattle:false,classId:'swordsman',items,consumables:{hpPotion:12}});
 s.refreshHud();s.rebuildSkillButtons()}"""
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in [(360, 674), (360, 730), (390, 844)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=90000)
        pg.wait_for_timeout(4000)
        pg.evaluate("()=>document.body.classList.remove('title-on')"); pg.evaluate(FIX)
        pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(800)
        info = pg.evaluate("""()=>{const reg=window.__SR_B_ASSETS__||{};
         const imgs=[...document.querySelectorAll('.bag2 .invCell[data-item] img.bAssetIcon')];
         return {registryStaff:!!reg['bag-icon:weapon_sprout_staff'],registryBow:!!reg['bag-icon:weapon_wind_bow'],
          cells:imgs.map(i=>({src:i.src.slice(0,30),natural:i.naturalWidth,complete:i.complete,
           w:Math.round(i.getBoundingClientRect().width),h:Math.round(i.getBoundingClientRect().height)})),
          overflowX:document.documentElement.scrollWidth-innerWidth}}""")
        pg.screenshot(path=str(QA/f'bag-weapons-{w}x{h}.png'))
        # detail popup for staff (first cell)
        pg.locator('.bag2 .invCell[data-item]').first.click(); pg.wait_for_timeout(600)
        info['popup'] = pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')")
        pg.screenshot(path=str(QA/f'bag-staff-detail-{w}x{h}.png'))
        info['errors'] = errs; out[f'{w}x{h}'] = info; ctx.close()
    b.close()
(QA/'capture.json').write_text(json.dumps(out, ensure_ascii=False, indent=2))
print(json.dumps(out, ensure_ascii=False, indent=2))
