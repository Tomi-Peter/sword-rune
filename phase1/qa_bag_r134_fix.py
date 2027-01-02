#!/usr/bin/env python3
"""r134 bag bugs BAG-R134-01/02 fix QA: popup X visibility, bottom gap, HUD clip."""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home() / 'workspace/sword-rune/phase1'
QA = BASE / 'qa/bag-r134-fix'; QA.mkdir(parents=True, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(BASE / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails = []; results = {}
def check(n, ok, d=''):
    print(('PASS' if ok else 'FAIL'), n, str(d)[:400], flush=True)
    results[n] = {'ok': bool(ok), 'detail': str(d)[:1000]}
    if not ok: fails.append(n)

IDS = ['sword1','sword2','staff1','bow1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','citadelSword',
 'armor1','armor2','forestArmor','desertArmor','snowArmor','abyssArmor','canyonArmor','ruinsArmor','plateauArmor','citadelArmor','trenchArmor','forgeArmor',
 'helm1','helm2','forestHelm','desertHelm','snowHelm','abyssHelm','canyonHelm','ruinsHelm','plateauHelm','citadelHelm','trenchHelm','forgeHelm',
 'boots1','boots2','forestBoots','desertBoots','snowBoots','abyssBoots','canyonBoots','ruinsBoots','plateauBoots','citadelBoots','trenchBoots','forgeBoots',
 'ring1','ring2','abyssRing','canyonRing','ruinsRing','plateauRing','citadelRing','trenchRing',
 'neck1','neck2','abyssNeck','canyonNeck','ruinsNeck','plateauNeck','citadelNeck','trenchNeck']
FIX = """(ids)=>{const s=window.__game.scene;
 const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:i%5===0?0:(i*3)%11}));
 window.__game.grant({level:14,gold:6361474,essence:39366,quest:'done',autoHunt:true,autoBattle:true,
  consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},
  items,equipped:{weapon:'g11',helmet:'g35',armor:'g23',boots:'g47',ring:'g55',necklace:'g63'}});
 s.refreshHud();s.syncAutoHuntHud();
 return {items:s.save.items.length}}"""

def tap(pg, sel):
    el = pg.locator(sel).first
    box = el.bounding_box(); assert box, sel
    pg.touchscreen.tap(box['x'] + box['width']/2, box['y'] + box['height']/2)
    pg.wait_for_timeout(400)

MEASURE = """()=>{
 const R=e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};
 const wrap=document.getElementById('bagGridWrap'), wr=wrap.getBoundingClientRect();
 const cells=[...document.querySelectorAll('.bag2 .invCell')];
 const full=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1});
 const rows=new Set(full.map(c=>Math.round(c.getBoundingClientRect().top)));
 const modal=document.getElementById('modal'), lv=document.getElementById('lvBadge');
 const auto=document.querySelector('.bagAutoRow');
 const notice=document.querySelector('.battleNotice');
 return {modal:R(modal), lv:R(lv), profile:R(document.getElementById('profile')),
  hudGap:R(modal).top-R(lv).bottom, auto:R(auto), bottomGap:R(modal).bottom-R(auto).bottom,
  wrap:R(wrap), fullRows:rows.size, fullCells:full.length, cells:cells.length,
  notice:notice?{text:notice.textContent.trim(),...R(notice)}:null,
  modalBodyPad:getComputedStyle(document.getElementById('modalBody')).paddingBottom,
  bagBorder:getComputedStyle(document.querySelector('.bag2')).borderBottomWidth,
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  btns:['autoEquipBtn','autoDecomposeBtn','setToggle'].map(id=>({id,...R(document.getElementById(id))}))}}"""

POPUP = """()=>{
 const x=document.getElementById('itemSheetClose'), cs=getComputedStyle(x), bf=getComputedStyle(x,'::before');
 const r=x.getBoundingClientRect();
 const lum=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(n=>{n=+n/255;return n<=.03928?n/12.92:((n+.055)/1.055)**2.4});
   return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 // gold radial stops from header rule; measure worst stop #c9932b vs text color
 const stops=['rgb(255,233,168)','rgb(233,185,73)','rgb(217,168,62)'];
 const lt=lum(cs.color);
 const contrasts=stops.map(s=>{const lb=lum(s);return (Math.max(lt,lb)+.05)/(Math.min(lt,lb)+.05)});
 return {color:cs.color,bg:cs.backgroundImage,beforeBg:bf.backgroundImage,beforeBorder:bf.borderColor,
  pos:cs.position,w:r.width,h:r.height,font:cs.fontSize,contrasts,worst:Math.min(...contrasts),
  open:document.getElementById('itemSheet').classList.contains('open'),
  name:document.querySelector('.pname')?.textContent.trim()}}"""

VIEWPORTS = [(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w,h in VIEWPORTS:
        ctx = b.new_context(viewport={'width':w,'height':h}, has_touch=True, is_mobile=True,
            user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',
            record_video_dir=str(QA) if (w,h)==(390,844) else None,
            record_video_size={'width':w,'height':h} if (w,h)==(390,844) else None)
        pg = ctx.new_page(); errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL)
        try:
            pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=30000)
        except Exception:
            pg.reload(); pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=30000)
        pg.wait_for_timeout(1000)
        pg.evaluate("()=>document.body.classList.remove('title-on')")
        pg.evaluate(FIX, IDS); pg.wait_for_timeout(400)
        pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
        st = pg.evaluate(MEASURE)
        print('MEASURE', w, h, json.dumps(st)[:900], flush=True)
        check(f'{w}x{h} HUD lv not covered', st['hudGap'] >= 0, st['hudGap'])
        check(f'{w}x{h} bottom gap <=24', st['bottomGap'] <= 24, st['bottomGap'])
        check(f'{w}x{h} rows', st['fullRows'] >= (1 if h<=480 else 4 if h>=720 else 3), st['fullRows'])
        check(f'{w}x{h} buttons 44 + overflow0', all(x['width']>=44 and x['height']>=44 for x in st['btns']) and st['overflowX']<=0 and st['broken']==0, st['btns'])
        if (w,h) in [(390,844),(320,568),(844,390)]:
            pg.screenshot(path=str(QA/f'bag-r134-list-{w}x{h}.png'))
        # equipment popup X
        tap(pg, '.bag2 .invCell[data-item]:not(.isEquipped)')
        pop = pg.evaluate(POPUP); print('POPUP', w, h, pop, flush=True)
        check(f'{w}x{h} popup X gold/dark/44/contrast', pop['open'] and pop['color']=='rgb(90, 61, 8)' and pop['w']>=44 and pop['h']>=44 and pop['worst']>=4.5 and 'radial-gradient' in pop['beforeBg'], pop)
        if (w,h)==(390,844):
            pg.screenshot(path=str(QA/'bag-r134-popup-390x844.png'))
            # decompose confirm above popup, cancel no-change
            before = pg.evaluate("()=>({n:window.__game.scene.save.items.length,gold:window.__game.scene.save.gold})")
            tap(pg, '#detailDecompose')
            conf = pg.evaluate("()=>!!document.querySelector('.bagConfirm')")
            tap(pg, '.bagConfirm .btns button:not(.gold)')
            after = pg.evaluate("()=>({n:window.__game.scene.save.items.length,gold:window.__game.scene.save.gold,pop:document.getElementById('itemSheet').classList.contains('open')})")
            check('decompose confirm cancel no-change', conf and before['n']==after['n'] and before['gold']==after['gold'] and after['pop'], (before,after))
        # close via X tap
        tap(pg, '#itemSheetClose')
        closed = pg.evaluate("()=>!document.getElementById('itemSheet').classList.contains('open')")
        check(f'{w}x{h} popup X tap closes', closed)
        if (w,h)==(390,844):
            pg.evaluate("()=>{window.__game.scene.inBattle=true;window.__game.scene.showBagPanel()}")
            pg.wait_for_timeout(500)
            bst = pg.evaluate(MEASURE)
            check('390x844 battle notice rows>=4 + hud/bottom', bst['fullRows']>=4 and bst['hudGap']>=0 and bst['bottomGap']<=24, bst)
            pg.screenshot(path=str(QA/'bag-r134-battle-390x844.png'))
            pg.evaluate("()=>{window.__game.scene.inBattle=false}")
        check(f'{w}x{h} console errors 0', not errs, errs[:3])
        ctx.close()
    b.close()

(QA/'r134-fix-qa-result.json').write_text(json.dumps({'fails':fails,'results':results},ensure_ascii=False,indent=1))
print('FAILS', fails)
sys.exit(1 if fails else 0)
