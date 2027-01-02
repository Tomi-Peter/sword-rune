#!/usr/bin/env python3
"""QA-033 QA-B minimal bag CSS candidate: same fixture/viewports as QA-A.
Usage: qa_bag_qa033b.py before|after"""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
LABEL=sys.argv[1] if len(sys.argv)>1 else 'after'
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1'
QA=BASE/'qa/bag-qa033b'; QA.mkdir(parents=True,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
IDS=['sword1','sword2','staff1','bow1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','citadelSword','armor1','armor2','forestArmor','desertArmor','snowArmor','abyssArmor','canyonArmor','ruinsArmor','plateauArmor','citadelArmor','trenchArmor','forgeArmor','helm1','helm2','forestHelm','desertHelm','snowHelm','abyssHelm','canyonHelm','ruinsHelm','plateauHelm','citadelHelm','trenchHelm','forgeHelm','boots1','boots2','forestBoots','desertBoots','snowBoots','abyssBoots','canyonBoots','ruinsBoots','plateauBoots','citadelBoots','trenchBoots','forgeBoots','ring1','ring2','abyssRing','canyonRing','ruinsRing','plateauRing','citadelRing','trenchRing','neck1','neck2','abyssNeck','canyonNeck','ruinsNeck','plateauNeck','citadelNeck','trenchNeck']
FIX="""(ids)=>{const s=window.__game.scene;const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:i%5===0?0:(i*3)%11}));
window.__game.grant({level:14,gold:6361474,essence:39366,quest:'done',autoHunt:true,autoBattle:true,consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},items,equipped:{weapon:'g11',helmet:'g35',armor:'g23',boots:'g47',ring:'g55',necklace:'g63'}});
s.refreshHud();s.syncAutoHuntHud();return s.save.items.length}"""
MEASURE="""()=>{const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{top:+r.top.toFixed(2),bottom:+r.bottom.toFixed(2),left:+r.left.toFixed(2),right:+r.right.toFixed(2),w:+r.width.toFixed(2),h:+r.height.toFixed(2)}};
const modal=document.getElementById('modal'),bag=document.querySelector('.bag2'),head=document.querySelector('.bag2Head'),wrap=document.getElementById('bagGridWrap'),wr=wrap.getBoundingClientRect();
const cells=[...document.querySelectorAll('.bag2 .invCell')],full=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1});
const notice=document.querySelector('.bag2 .battleNotice'),auto=document.querySelector('.bagAutoRow'),lv=document.getElementById('lvBadge');
const names=cells.map(c=>c.querySelector('.nm')).filter(Boolean);
return{modal:R(modal),modalBodyPad:getComputedStyle(document.getElementById('modalBody')).padding,bag:R(bag),bagBorder:getComputedStyle(bag).borderTopWidth,head:R(head),close:R(document.querySelector('.bag2Head .bagX')),wrap:R(wrap),cell:R(cells[0]),cells:cells.length,fullCells:full.length,fullRows:new Set(full.map(c=>Math.round(c.getBoundingClientRect().top))).size,auto:R(auto),bottomGap:+(modal.getBoundingClientRect().bottom-auto.getBoundingClientRect().bottom).toFixed(2),lvGap:+(modal.getBoundingClientRect().top-lv.getBoundingClientRect().bottom).toFixed(2),notice:notice?{text:notice.textContent.trim(),display:getComputedStyle(notice).display,...R(notice)}:null,ctrls:[...document.querySelectorAll('#bagFilterBtn,#bagSortBtn')].map(e=>({t:e.textContent.trim(),...R(e)})),btns:['autoEquipBtn','autoDecomposeBtn','setToggle'].map(id=>({id,...R(document.getElementById(id))})),nameEllipsis:names.filter(n=>n.scrollWidth>n.clientWidth+1).length,overflowX:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length}}"""
def tap(pg,sel):
    b=pg.locator(sel).first.bounding_box(); assert b,sel
    pg.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2); pg.wait_for_timeout(400)
out={'label':LABEL,'base':'develop 3eaa4c270d6f9945ca659ca78210518fa1d05e56','fixture':'equipment64 potions28 level14','viewports':{},'fails':[]}
def check(n,ok,d=''):
    print(('PASS' if ok else 'FAIL'),n,str(d)[:300],flush=True)
    if not ok: out['fails'].append(n)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h in [(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]:
        key=f'{w}x{h}'; ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36',record_video_dir=str(QA) if LABEL=='after' and (w,h)==(390,844) else None,record_video_size={'width':w,'height':h} if LABEL=='after' and (w,h)==(390,844) else None)
        pg=ctx.new_page(); errs=[]; pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL)
        try: pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=30000)
        except Exception:
            pg.reload(); pg.wait_for_function("()=>window.__game&&window.__game.scene",timeout=30000)
        pg.wait_for_timeout(1000)
        pg.evaluate("()=>document.body.classList.remove('title-on')"); pg.evaluate(FIX,IDS); pg.wait_for_timeout(300)
        pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
        rec={'unselected':pg.evaluate(MEASURE)}
        pg.screenshot(path=str(QA/f'{LABEL}-{key}-unselected.png'))
        sorts=[]
        for _ in range(4):
            sorts.append(pg.evaluate(MEASURE)['ctrls']); tap(pg,'#bagSortBtn')
        rec['sortCtrls']=sorts
        tap(pg,'.bag2 .invCell[data-item]:not(.isEquipped)')
        rec['popup']=pg.evaluate("()=>{const x=document.getElementById('itemSheetClose'),r=x.getBoundingClientRect();return{open:document.getElementById('itemSheet').classList.contains('open'),x:{w:r.width,h:r.height,color:getComputedStyle(x).color},text:document.querySelector('.popcard')?.innerText.replace(/\\s+/g,' ').slice(0,240)}}")
        pg.screenshot(path=str(QA/f'{LABEL}-{key}-selected.png'))
        tap(pg,'#itemSheetClose'); rec['popupClosed']=pg.evaluate("()=>!document.getElementById('itemSheet').classList.contains('open')")
        pg.evaluate("()=>{window.__game.scene.inBattle=true;window.__game.scene.showBagPanel()}"); pg.wait_for_timeout(500)
        rec['battle']=pg.evaluate(MEASURE); pg.screenshot(path=str(QA/f'{LABEL}-{key}-battle.png'))
        rec['errors']=errs; out['viewports'][key]=rec
        m=rec['unselected']; print(key,json.dumps(m)[:700],flush=True)
        if LABEL=='after':
            check(f'{key} header44',abs(m['head']['h']-44)<=0.6,m['head'])
            check(f'{key} bottomGap<=12.6',m['bottomGap']<=12.6,m['bottomGap'])
            check(f'{key} battleNoticeHidden',rec['battle']['notice'] is None or rec['battle']['notice']['display']=='none',rec['battle']['notice'])
            check(f'{key} battleRowsSame',rec['battle']['fullCells']==m['fullCells'],(m['fullCells'],rec['battle']['fullCells']))
            geom=lambda ss:[[{k:v for k,v in c.items() if k!='t'} for c in s] for s in ss]
            check(f'{key} PASS sortStable',all(s==geom(sorts)[0] for s in geom(sorts)),sorts)
            check(f'{key} PASS popup',rec['popup']['open'] and rec['popupClosed'] and rec['popup']['x']['w']>=44,rec['popup'])
            check(f'{key} PASS buttonsOverflowNames',all(x['w']>=44 and x['h']>=44 for x in m['btns']) and m['overflowX']<=0 and m['broken']==0 and m['nameEllipsis']==0,m)
            check(f'{key} hudGap>=0',m['lvGap']>=0,m['lvGap'])
            check(f'{key} errors0',not errs,errs[:2])
        ctx.close()
    b.close()
(QA/f'qa033b-{LABEL}.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print('FAILS',out['fails']); sys.exit(1 if out['fails'] else 0)
