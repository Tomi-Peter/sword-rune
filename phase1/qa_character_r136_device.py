#!/usr/bin/env python3
"""r136 real-device character QA.

Reproduces the user's 2026-12-28 screenshots: Android Chrome address bar
(short visual viewport), battle banner on, Lv.24 swordsman.
Primary viewport 412x740; also checks 390x720, 390x844, 360x640,
320x568 and landscape 844x390.
"""
import argparse, functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(); ap.add_argument('--mode', default='after')
args = ap.parse_args()
BASE = pathlib.Path(__file__).resolve().parent
QA = BASE / 'qa/character-r136-device'; QA.mkdir(parents=True, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(Q, directory=str(BASE / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails, results = [], {}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, str(detail)[:700], flush=True)
    results[name] = {'ok': bool(ok), 'detail': str(detail)[:2000]}
    if not ok: fails.append(name)

FIX = """()=>{const s=window.__game.scene;
 const defs=[['desertSword',10],['forestHelm',8],['forestArmor',10],
  ['forestBoots',0],['ring2',2],['neck2',0]];
 const items=defs.map(([d,p],i)=>({uid:'d'+i,defId:d,plus:p}));
 window.__game.grant({level:24,exp:24753,gold:32920,essence:2125,quest:'done',
  autoHunt:true,autoBattle:true,classId:'swordsman',advanced:{},advanced2:{},
  specialization:null,buildPreset:null,
  skillLevels:{whirl:3,heal:3,p_blade:3,p_vital:2},
  equippedActive:['whirl','heal'],equippedPassive:['p_blade','p_vital'],
  consumables:{hpPotion:12,mpPotion:8},items,
  equipped:{weapon:'d0',helmet:'d1',armor:'d2',boots:'d3',ring:'d4',necklace:'d5'}});
 s.inBattle=true; s.refreshHud(); s.syncAutoHuntHud(); s.rebuildSkillButtons();
 return {sp:s.skillPoints(),level:s.save.level}}"""

MEASURE = """()=>{
 const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();
  return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};
 const modal=document.getElementById('modal'), body=document.getElementById('modalBody');
 const g3=document.querySelector('.g3Body'), tree=document.getElementById('treeWrap');
 const cta=document.querySelector('.conceptBottom');
 const trunc=[...document.querySelectorAll(
   '.heroG3 .gear .nm,.heroG3 .advCard .nm,.heroG3 .conceptNode .nodeName,.heroG3 .detailTitle b,.heroG3 .wideRow .t')]
  .filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)
  .map(e=>({text:e.textContent,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight}));
 const nodes=[...document.querySelectorAll('.conceptNode')];
 const boxes=nodes.map(n=>R(n.querySelector('.iconBox')));
 const names=nodes.map(n=>({text:n.querySelector('.nodeName')?.textContent,...R(n.querySelector('.nodeName'))}));
 return {inner:[innerWidth,innerHeight],modal:R(modal),nav:R(document.getElementById('nav')),
  banner:R(document.querySelector('.battleNotice')),tabs:R(document.querySelector('.heroG3 .tabs')),
  body:{scroll:body.scrollHeight-body.clientHeight,client:body.clientHeight,top:body.scrollTop},
  g3:g3?{scroll:g3.scrollHeight-g3.clientHeight,client:g3.clientHeight,top:g3.scrollTop,
    overflowY:getComputedStyle(g3).overflowY}:null,
  tree:tree?{...R(tree),scroll:tree.scrollHeight-tree.clientHeight,top:tree.scrollTop,
    overflowY:getComputedStyle(tree).overflowY}:null,
  cta:R(cta),ctaButtons:[...document.querySelectorAll('.conceptBottom .g3Btn')]
    .map(e=>({text:e.textContent,...R(e),disabled:e.disabled})),
  nodes:nodes.length,boxes,names,trunc,
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  text:document.querySelector('.heroG3')?.innerText.slice(0,240)}}"""

def tap(pg, sel):
    el = pg.locator(sel).first; box = el.bounding_box(); assert box, sel
    pg.touchscreen.tap(box['x'] + box['width']/2, box['y'] + box['height']/2)
    pg.wait_for_timeout(500)

def visible(rect, modal):
    return bool(rect and modal and rect['top'] >= modal['top'] - 1
                and rect['bottom'] <= modal['bottom'] + 1)

def open_page(browser, w, h):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True,
        is_mobile=True,
        user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36')
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL)
    try: pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=90000)
    except Exception:
        pg.reload(); pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=90000)
    pg.wait_for_timeout(900)
    pg.evaluate("()=>document.body.classList.remove('title-on')")
    print('FIX', pg.evaluate(FIX), flush=True); pg.wait_for_timeout(350)
    return ctx, pg, errs

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    # ---- primary: address-bar height, battle banner on ----
    ctx, pg, errs = open_page(browser, 412, 740)
    pg.evaluate("()=>{const s=window.__game.scene;s.heroTab='stats';s.showHeroPanel()}")
    pg.wait_for_timeout(700)
    st = pg.evaluate(MEASURE); print('STATS', json.dumps(st)[:1200], flush=True)
    pg.screenshot(path=str(QA/f'{args.mode}-stats-412x740.png'))
    growth = pg.evaluate("""()=>{const e=document.querySelector('.growthGrid');
      const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom}}""")
    check('412x740 battle stats text truncation 0', not st['trunc'], st['trunc'])
    check('412x740 battle stats growth reachable (visible or internal scroll)',
          visible(growth, st['modal']) or (st['g3'] and st['g3']['scroll'] > 0
          and st['g3']['overflowY'] in ('auto', 'scroll')), {'growth': growth, 'g3': st['g3']})
    if st['g3'] and st['g3']['scroll'] > 0:
        pg.evaluate("()=>{document.querySelector('.g3Body').scrollTop=1e6}")
        pg.wait_for_timeout(350)
        growth2 = pg.evaluate("""()=>{const r=document.querySelector('.growthGrid').getBoundingClientRect();
          const m=document.getElementById('modal').getBoundingClientRect();
          return{top:r.top,bottom:r.bottom,modalBottom:m.bottom}}""")
        check('412x740 stats scroll reaches growth bottom',
              growth2['bottom'] <= growth2['modalBottom'] + 1, growth2)
        pg.screenshot(path=str(QA/f'{args.mode}-stats-bottom-412x740.png'))
        pg.evaluate("()=>{document.querySelector('.g3Body').scrollTop=0}")

    tap(pg, '[data-tab="class"]')
    st = pg.evaluate(MEASURE); print('CLASS', json.dumps(st)[:1200], flush=True)
    pg.screenshot(path=str(QA/f'{args.mode}-class-412x740.png'))
    adv = pg.evaluate("""()=>[...document.querySelectorAll('.advCard')].map(c=>{
      const n=c.querySelector('.nm'),cr=c.getBoundingClientRect(),nr=n.getBoundingClientRect();
      return{name:n.textContent,sw:n.scrollWidth,cw:n.clientWidth,
        nameTop:nr.top,nameBottom:nr.bottom,cardTop:cr.top,cardBottom:cr.bottom}})""")
    check('412x740 battle class adv names unclipped',
          all(a['sw'] <= a['cw'] + 1 and a['nameTop'] >= a['cardTop']
              and a['nameBottom'] <= a['cardBottom'] for a in adv), adv)
    cta = pg.evaluate("""()=>{const e=document.querySelector('.advBtnRow');
      const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom}}""")
    check('412x740 battle class CTA reachable',
          visible(cta, st['modal']) or (st['g3'] and st['g3']['scroll'] > 0
          and st['g3']['overflowY'] in ('auto', 'scroll')), {'cta': cta, 'g3': st['g3']})
    if st['g3'] and st['g3']['scroll'] > 0:
        pg.evaluate("()=>{document.querySelector('.g3Body').scrollTop=1e6}")
        pg.wait_for_timeout(350)
        pg.screenshot(path=str(QA/f'{args.mode}-class-bottom-412x740.png'))
        pg.evaluate("()=>{document.querySelector('.g3Body').scrollTop=0}")

    tap(pg, '[data-tab="skill"]'); pg.wait_for_timeout(700)
    for kind, expect in [('active', 8), ('passive', 17), ('awaken', 5)]:
        if kind != 'active':
            tap(pg, f'[data-skill-kind="{kind}"]'); pg.wait_for_timeout(700)
        st = pg.evaluate(MEASURE)
        print('SKILL', kind, json.dumps(st)[:1400], flush=True)
        pg.screenshot(path=str(QA/f'{args.mode}-skill-{kind}-412x740.png'))
        check(f'412x740 battle skill {kind} nodes={expect} truncation0',
              st['nodes'] == expect and not st['trunc'], {'nodes': st['nodes'], 'trunc': st['trunc']})
        check(f'412x740 battle skill {kind} fixed CTA visible',
              visible(st['cta'], st['modal']) and len(st['ctaButtons']) == 2,
              {'cta': st['cta'], 'modal': st['modal']})
        square = all(abs(b['width'] - b['height']) <= 2 for b in st['boxes'])
        check(f'412x740 battle skill {kind} icon boxes square', square, st['boxes'][:3])
        # bottom-most node name must be inside tree, or reachable by tree scroll
        tree, names = st['tree'], st['names']
        bottom_name = max(names, key=lambda n: n['bottom']) if names else None
        inside = bool(bottom_name and tree and bottom_name['bottom'] <= tree['bottom'] + 1
                      and bottom_name['top'] >= tree['top'] - 1)
        scrollable = bool(tree and tree['scroll'] > 0 and tree['overflowY'] in ('auto', 'scroll'))
        check(f'412x740 battle skill {kind} bottom node accessible',
              inside or scrollable, {'bottom': bottom_name, 'tree': tree})
        if scrollable and not inside:
            pg.evaluate("()=>{document.getElementById('treeWrap').scrollTop=1e6}")
            pg.wait_for_timeout(400)
            st2 = pg.evaluate(MEASURE)
            bn2 = max(st2['names'], key=lambda n: n['bottom'])
            check(f'412x740 battle skill {kind} scroll reaches bottom node + CTA stays',
                  bn2['bottom'] <= st2['tree']['bottom'] + 1 and visible(st2['cta'], st2['modal']),
                  {'bottom': bn2, 'tree': st2['tree'], 'cta': st2['cta']})
            pg.screenshot(path=str(QA/f'{args.mode}-skill-{kind}-bottom-412x740.png'))
            pg.evaluate("()=>{document.getElementById('treeWrap').scrollTop=0}")
            pg.wait_for_timeout(300)

    if args.mode == 'after':
        # state transitions at device height: invest active, detail, reset cancel
        tap(pg, '[data-skill-kind="active"]')
        tap(pg, '[data-skill-node="heal"]')
        before = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.heal,sp:s.skillPoints().available}}")
        # heal is MAX in fixture; use chargeblade if investable, else heavy
        tap(pg, '[data-skill-node="heavy"]')
        before = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.heavy||0,sp:s.skillPoints().available}}")
        tap(pg, '[data-invest="heavy"]'); tap(pg, '[data-invest="heavy"]')
        after = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.heavy||0,sp:s.skillPoints().available}}")
        check('412x740 invest heavy +1 -1SP', after['lv'] == before['lv'] + 1
              and after['sp'] == before['sp'] - 1, (before, after))
        tap(pg, '#skillDetailBtn')
        detail = pg.evaluate("()=>document.getElementById('modalTitle').textContent")
        check('412x740 skill detail opens', bool(detail), detail)
        tap(pg, '#skillDetailBack')
        tap(pg, '#skillReset'); tap(pg, '#confirmNo')
        kept = pg.evaluate("()=>window.__game.scene.save.skillLevels.heavy")
        check('412x740 reset cancel keeps level', kept == after['lv'], kept)
        # stats gear popup + class spec guard at device height
        tap(pg, '[data-tab="stats"]')
        tap(pg, '[data-gear-uid="d0"]')
        pop = pg.evaluate("()=>document.getElementById('itemSheet').classList.contains('open')")
        check('412x740 stats gear popup opens', pop, pop)
        tap(pg, '#itemSheetClose')
    check('412x740 console errors 0', not errs, errs[:3])
    ctx.close()

    # ---- other viewports: summary only ----
    for w, h in [(360, 674), (360, 730), (390, 720), (390, 844), (360, 640), (320, 568), (844, 390)]:
        ctx, pg, errs = open_page(browser, w, h)
        pg.evaluate("()=>{const s=window.__game.scene;s.heroTab='skill';s.skillKind='active';s.showHeroPanel()}")
        pg.wait_for_timeout(700)
        st = pg.evaluate(MEASURE)
        pg.screenshot(path=str(QA/f'{args.mode}-skill-active-{w}x{h}.png'))
        tree, names = st['tree'], st['names']
        bn = max(names, key=lambda n: n['bottom']) if names else None
        inside = bool(bn and tree and bn['bottom'] <= tree['bottom'] + 1)
        scrollable = bool(tree and tree['scroll'] > 0 and tree['overflowY'] in ('auto', 'scroll'))
        check(f'{w}x{h} skill active CTA visible + bottom accessible + trunc0',
              visible(st['cta'], st['modal']) and (inside or scrollable) and not st['trunc']
              and st['overflowX'] <= 0 and st['broken'] == 0,
              {'cta': st['cta'], 'tree': tree, 'bottom': bn, 'trunc': st['trunc']})
        check(f'{w}x{h} console errors 0', not errs, errs[:3])
        ctx.close()
    browser.close()

(QA/f'{args.mode}-qa-result.json').write_text(json.dumps(
    {'fails': fails, 'results': results}, ensure_ascii=False, indent=1))
print('FAILS', fails)
sys.exit(1 if fails else 0)
