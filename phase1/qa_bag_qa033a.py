#!/usr/bin/env python3
"""QA-033 QA-A: r134 운영 가방(deploy 스냅샷) vs 검토 목업 81dc1ef 동일 해상도 비교 측정.
코드 수정 없음. 측정·캡처·영상·JSON만 생성."""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path.home()/'workspace/sword-rune'
QA = ROOT/'phase1/qa/bag-qa033a'; QA.mkdir(parents=True, exist_ok=True)
MOCK = pathlib.Path('/tmp/mockup.html')  # 81dc1ef 원본 (GitHub get_file_contents)
assert MOCK.exists(), 'mockup missing'

def serve(directory):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(directory)))
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return f'http://127.0.0.1:{s.server_address[1]}'

LIVE = serve(ROOT/'deploy') + '/index.html?r=134&qa=1'
MOCKURL = serve('/tmp') + '/mockup.html'
VPS=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
UA='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'
IDS=['sword1','sword2','staff1','bow1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','citadelSword',
 'armor1','armor2','forestArmor','desertArmor','snowArmor','abyssArmor','canyonArmor','ruinsArmor','plateauArmor','citadelArmor','trenchArmor','forgeArmor',
 'helm1','helm2','forestHelm','desertHelm','snowHelm','abyssHelm','canyonHelm','ruinsHelm','plateauHelm','citadelHelm','trenchHelm','forgeHelm',
 'boots1','boots2','forestBoots','desertBoots','snowBoots','abyssBoots','canyonBoots','ruinsBoots','plateauBoots','citadelBoots','trenchBoots','forgeBoots',
 'ring1','ring2','abyssRing','canyonRing','ruinsRing','plateauRing','citadelRing','trenchRing',
 'neck1','neck2','abyssNeck','canyonNeck','ruinsNeck','plateauNeck','citadelNeck','trenchNeck']
FIX="""(ids)=>{const s=window.__game.scene;
 const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:i%5===0?0:(i*3)%11}));
 window.__game.grant({level:14,gold:6361474,essence:39366,quest:'done',autoHunt:true,autoBattle:true,
  consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},
  items,equipped:{weapon:'g11',helmet:'g35',armor:'g23',boots:'g47',ring:'g55',necklace:'g63'}});
 s.refreshHud();s.syncAutoHuntHud();return s.save.items.length}"""

MEASURE_R134="""()=>{
 const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),left:+r.left.toFixed(1),right:+r.right.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}};
 const cs=(e,p)=>e?getComputedStyle(e)[p]:null;
 const modal=document.getElementById('modal'),bag=document.querySelector('.bag2'),
  head=document.querySelector('.bag2Head'),close=document.querySelector('.bag2Head .bagX'),
  wrap=document.getElementById('bagGridWrap'),grid=document.querySelector('.bag2 .invGrid'),
  cells=[...document.querySelectorAll('.bag2 .invCell')],auto=document.querySelector('.bagAutoRow'),
  lv=document.getElementById('lvBadge'),notice=document.querySelector('.battleNotice'),
  toast=document.querySelector('#toast,.toast');
 const wr=wrap?wrap.getBoundingClientRect():null;
 const full=wr?cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1}):[];
 const rows=new Set(full.map(c=>Math.round(c.getBoundingClientRect().top)));
 const names=cells.map(c=>c.querySelector('.nm,.invName,span:last-child')).filter(Boolean);
 const ell=names.filter(n=>n.scrollWidth>n.clientWidth+1).length;
 const c0=cells[0],c1=cells[1],c5=cells[5];
 const gapX=(c0&&c1)?+(c1.getBoundingClientRect().left-c0.getBoundingClientRect().right).toFixed(1):null;
 const gapY=(c0&&c5)?+(c5.getBoundingClientRect().top-c0.getBoundingClientRect().bottom).toFixed(1):null;
 const ctrls=[...document.querySelectorAll('.bag2 .bagFilterBtn,.bag2 .bagSortBtn,.bag2 [class*=ilter],.bag2 [class*=ort]')]
   .filter(e=>e.offsetParent).map(e=>({t:e.textContent.trim().slice(0,20),...R(e)}));
 return {modal:R(modal),modalPad:cs(document.getElementById('modalBody'),'padding'),
  bag:R(bag),bagBorder:cs(bag,'borderTopWidth'),bagPad:cs(bag,'padding'),
  head:R(head),headText:head?head.textContent.trim().replace(/\\s+/g,' ').slice(0,60):null,
  close:R(close),closeFont:cs(close,'fontSize'),
  wrap:R(wrap),wrapScroll:wrap?{sh:wrap.scrollHeight,ch:wrap.clientHeight,st:wrap.scrollTop}:null,
  gridGap:grid?cs(grid,'gap'):null,cell:R(c0),gapX,gapY,cells:cells.length,
  fullCells:full.length,fullRows:rows.size,nameEllipsis:ell,
  auto:R(auto),bottomGap:(modal&&auto)?+(modal.getBoundingClientRect().bottom-auto.getBoundingClientRect().bottom).toFixed(1):null,
  btns:['autoEquipBtn','autoDecomposeBtn','setToggle'].map(id=>({id,...R(document.getElementById(id))})),
  ctrls,lvGap:(modal&&lv)?+(modal.getBoundingClientRect().top-lv.getBoundingClientRect().bottom).toFixed(2):null,
  notice:notice&&notice.offsetParent?{text:notice.textContent.trim().slice(0,60),...R(notice)}:null,
  toast:toast&&toast.offsetParent?{text:toast.textContent.trim().slice(0,60),...R(toast)}:null,
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length}}"""

MEASURE_MOCK="""()=>{
 const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),left:+r.left.toFixed(1),right:+r.right.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}};
 const cs=(e,p)=>e?getComputedStyle(e)[p]:null;
 const modal=document.getElementById('modal'),head=document.querySelector('.mhead'),
  close=document.getElementById('closeBag'),wrap=document.getElementById('gridwrap'),
  grid=document.getElementById('grid'),cells=[...document.querySelectorAll('.cell')],
  common=document.querySelector('.common'),detail=document.getElementById('detail');
 const wr=wrap.getBoundingClientRect();
 const full=cells.filter(c=>{const r=c.getBoundingClientRect();return r.top>=wr.top-1&&r.bottom<=wr.bottom+1});
 const rows=new Set(full.map(c=>Math.round(c.getBoundingClientRect().top)));
 const c0=cells[0],c1=cells[1],c5=cells[5];
 return {modal:R(modal),modalBorder:cs(modal,'borderTopWidth'),modalPad:cs(modal,'padding'),
  head:R(head),close:R(close),closeVisual:R(close.querySelector('span')),
  filter:R(document.getElementById('filter')),sort:R(document.getElementById('sort')),
  wrap:R(wrap),wrapScroll:{sh:wrap.scrollHeight,ch:wrap.clientHeight,st:wrap.scrollTop},
  gridGap:cs(grid,'gap'),cell:R(c0),
  gapX:c1?+(c1.getBoundingClientRect().left-c0.getBoundingClientRect().right).toFixed(1):null,
  gapY:c5?+(c5.getBoundingClientRect().top-c0.getBoundingClientRect().bottom).toFixed(1):null,
  cells:cells.length,fullCells:full.length,fullRows:rows.size,
  common:R(common),commonBtns:[...document.querySelectorAll('.common .action')].map(e=>({t:e.textContent.trim(),...R(e)})),
  detailHidden:detail.hidden,detail:R(detail),
  bottomGap:+(modal.getBoundingClientRect().bottom-common.getBoundingClientRect().bottom).toFixed(1),
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length}}"""

def tap(pg,sel):
    el=pg.locator(sel).first; box=el.bounding_box(); assert box,sel
    pg.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2); pg.wait_for_timeout(450)

out={'baseline':'r134 deploy snapshot index sha256 337a5b9645440ed5372e949b7b61e0332615a30fadc5f50025841085e50859d4, gh-pages c88cf0b, develop 8e4aab1',
 'reference':'mockup 81dc1ef69d9777731605fc2b26a8bff68c712f5c docs/development-plan/qa/bag-design-preview/prototype.html',
 'viewports':{},'errors':[]}
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h in VPS:
        key=f'{w}x{h}'; rec={}
        # --- r134 ---
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,user_agent=UA,
                          record_video_dir=str(QA) if (w,h)==(390,844) else None)
        pg=ctx.new_page(); pg.on('console',lambda m: out['errors'].append(m.text[:200]) if m.type=='error' else None)
        pg.goto(LIVE,wait_until='load',timeout=60000); pg.wait_for_timeout(3500)
        rec['grant']=pg.evaluate(FIX,IDS)
        tap(pg,"[data-menu='bag'],.navBag,#navBag") if pg.locator("[data-menu='bag']").count() else None
        if not pg.locator('.bag2').count():
            pg.evaluate("()=>window.__game.scene.showBagPanel&&window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
        rec['r134_unselected']=pg.evaluate(MEASURE_R134)
        pg.screenshot(path=str(QA/f'r134-{key}-unselected.png'))
        # filter/sort stability: cycle sort 4x, open filter menu
        sorts=[]
        for _ in range(4):
            m=pg.evaluate(MEASURE_R134); sorts.append(m['ctrls'])
            el=pg.locator('.bag2 [class*=ort]').first
            if el.count(): tap(pg,'.bag2 [class*=ort]')
        rec['r134_sort_cycle_ctrls']=sorts
        # select first cell -> popup detail
        tap(pg,'.bag2 .invCell')
        rec['r134_popup']=pg.evaluate("""()=>{const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{top:+r.top.toFixed(1),left:+r.left.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}};
         const pop=document.querySelector('.popcard'),x=document.getElementById('itemSheetClose');
         return {pop:R(pop),x:R(x),xColor:x?getComputedStyle(x).color:null,
          text:pop?pop.innerText.replace(/\\s+/g,' ').slice(0,300):null}}""")
        pg.screenshot(path=str(QA/f'r134-{key}-selected.png'))
        # close popup via dim tap (top-left corner)
        pg.touchscreen.tap(8,120); pg.wait_for_timeout(400)
        rec['r134_popup_closed']=pg.evaluate("()=>!document.querySelector('.popcard')||getComputedStyle(document.querySelector('.popcard')).display==='none'||!document.querySelector('.popdim')")
        # scroll grid to bottom
        pg.evaluate("()=>{const w=document.getElementById('bagGridWrap');if(w)w.scrollTop=w.scrollHeight}"); pg.wait_for_timeout(400)
        rec['r134_bottom']=pg.evaluate(MEASURE_R134)
        pg.screenshot(path=str(QA/f'r134-{key}-bottom.png'))
        ctx.close()
        # --- mockup ---
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,user_agent=UA)
        pg=ctx.new_page()
        pg.goto(MOCKURL,wait_until='load',timeout=60000); pg.wait_for_timeout(1200)
        rec['mock_unselected']=pg.evaluate(MEASURE_MOCK)
        pg.screenshot(path=str(QA/f'mock-{key}-unselected.png'))
        tap(pg,'.cell')
        rec['mock_selected']=pg.evaluate(MEASURE_MOCK)
        pg.screenshot(path=str(QA/f'mock-{key}-selected.png'))
        pg.evaluate("()=>{const w=document.getElementById('gridwrap');w.scrollTop=w.scrollHeight}"); pg.wait_for_timeout(300)
        rec['mock_bottom']=pg.evaluate(MEASURE_MOCK)
        pg.screenshot(path=str(QA/f'mock-{key}-bottom.png'))
        ctx.close()
        out['viewports'][key]=rec
        print(key,'r134 full',rec['r134_unselected']['fullCells'],'rows',rec['r134_unselected']['fullRows'],
              '| mock full',rec['mock_unselected']['fullCells'],'rows',rec['mock_unselected']['fullRows'],flush=True)
    b.close()
(QA/'qa033a-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print('errors',len(out['errors']),out['errors'][:3])
print('done')
