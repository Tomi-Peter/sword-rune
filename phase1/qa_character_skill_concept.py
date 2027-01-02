#!/usr/bin/env python3
"""Character G3 integration QA: approved G2 965ab95 + bag c1333ee, real save."""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home() / '.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home() / 'workspace/sword-rune-skill-concept/phase1'
QA = BASE / 'qa/character-skill-concept'; QA.mkdir(parents=True, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(BASE / 'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails = []; results = {}
def check(n, ok, d=''):
    print(('PASS' if ok else 'FAIL'), n, str(d)[:500], flush=True)
    results[n] = {'ok': bool(ok), 'detail': str(d)[:1500]}
    if not ok: fails.append(n)

IDS = ['sword1','armor1','helm1','boots1','ring1','neck1','sword2','armor2']
FIX = """(ids)=>{const s=window.__game.scene;
 const items=ids.map((d,i)=>({uid:'g'+i,defId:d,plus:5}));
 window.__game.grant({level:127,exp:8817,gold:6361474,essence:39366,quest:'done',
  autoHunt:false,autoBattle:false,classId:'swordsman',
  advanced:{swordsman:true},advanced2:{swordsman:true},
  skillLevels:{whirl:3,heavy:3,heal:2,dawnblade:1,chargeblade:1,p_blade:3,p_vital:2,awn_hp:2},
  equippedActive:['whirl','heavy','heal'],equippedPassive:['p_blade','p_vital'],
  consumables:{hpPotion:12,mpPotion:8,hpPotionL:5,cleansePotion:3},
  items,equipped:{weapon:'g0',helmet:'g2',armor:'g1',boots:'g3',ring:'g4',necklace:'g5'}});
 s.refreshHud();s.syncAutoHuntHud();s.rebuildSkillButtons();
 return {sp:s.skillPoints(),stats:s.stats()}}"""

MEASURE = """()=>{
 const R=e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};
 const body=document.getElementById('modalBody'), g3=document.querySelector('.g3Body');
 const modal=document.getElementById('modal'), lv=document.getElementById('lvBadge');
 const tree=document.getElementById('treeWrap');
 const nodes=[...document.querySelectorAll('.snode')];
 const imgs=nodes.map(n=>n.querySelector('img'));
 return {modal:R(modal),lv:R(lv),hudGap:R(modal).top-R(lv).bottom,
  bodyScroll:body.scrollHeight-body.clientHeight,
  g3Scroll:g3?g3.scrollHeight-g3.clientHeight:null,
  tree:tree?{...R(tree),scroll:tree.scrollHeight-tree.clientHeight}:null,
  nodes:nodes.length,
  nodeMin:nodes.length?Math.min(...nodes.map(n=>n.getBoundingClientRect().height)):null,
  iconMin:imgs.length?Math.min(...imgs.map(i=>i.getBoundingClientRect().width)):null,
  iconsOk:imgs.filter(i=>i.complete&&i.naturalWidth>0).length,
  iconNatural:imgs.map(i=>i.naturalWidth),
  overflowX:document.documentElement.scrollWidth-innerWidth,
  broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
  text:document.querySelector('.heroG3')?.innerText.slice(0,300)}}"""

def tap(pg, sel):
    el = pg.locator(sel).first
    box = el.bounding_box(); assert box, sel
    pg.touchscreen.tap(box['x'] + box['width']/2, box['y'] + box['height']/2)
    pg.wait_for_timeout(450)

VIEWPORTS = [(390,844),(844,390)]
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
            pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=90000)
        except Exception:
            pg.reload(); pg.wait_for_function("()=>window.__game&&window.__game.scene", timeout=90000)
        pg.wait_for_timeout(1000)
        pg.evaluate("()=>document.body.classList.remove('title-on')")
        fix = pg.evaluate(FIX, IDS); pg.wait_for_timeout(400)
        pg.evaluate("()=>{const s=window.__game.scene;s.heroTab='stats';s.showHeroPanel()}")
        pg.wait_for_timeout(700)
        st = pg.evaluate(MEASURE)
        print('STATS', w, h, json.dumps(st)[:700], flush=True)
        check(f'{w}x{h} stats hudGap>=0 overflowX0 broken0',
              st['hudGap'] >= 0 and st['overflowX'] <= 0 and st['broken'] == 0, st['hudGap'])
        if (w,h) == (390,844):
            check('390 stats no-scroll', st['bodyScroll'] <= 0 and st['g3Scroll'] <= 0, st)
            check('390 hudGap >=0.75 no-overlap', st['hudGap'] >= 0.75, st['hudGap'])
            ui = pg.evaluate("""()=>{const gear=[...document.querySelectorAll('.g3-gear')];
              const growth=[...document.querySelectorAll('.growthGrid .g3Btn')];
              const cs=e=>getComputedStyle(e);
              return {gear:gear.map(e=>({bg:cs(e).backgroundColor,img:cs(e).backgroundImage,
                border:cs(e).borderTopWidth,pad:cs(e).paddingTop,shadow:cs(e).boxShadow,
                h:e.getBoundingClientRect().height})),
                growth:growth.map(e=>({w:e.getBoundingClientRect().width,
                h:e.getBoundingClientRect().height,img:cs(e).backgroundImage!=='none'})),
                hud:document.getElementById('heroName').textContent,
                title:document.getElementById('modalTitle').textContent,
                nav:document.querySelector('.navBtn.active')?.dataset.nav}}""")
            check('390 gear no button chrome', len(ui['gear'])==6 and all(
                g['img']=='none' and g['border']=='0px' and g['pad']=='0px'
                and g['shadow']=='none' for g in ui['gear']), ui['gear'])
            check('390 growth capsule buttons', len(ui['growth'])==4 and all(
                g['img'] and g['w']>=g['h']*1.5 for g in ui['growth']), ui['growth'])
            check('390 hud job == modal job', ui['hud']==ui['title'], ui)
            check('390 nav active hero', ui['nav']=='hero', ui['nav'])
            pg.screenshot(path=str(QA/'concept-stats-390x844.png'))
            # gear popup from stats (real item detail)
            tap(pg, '[data-gear-uid="g0"]')
            pop = pg.evaluate("()=>({open:document.getElementById('itemSheet').classList.contains('open'),name:document.querySelector('.pname')?.textContent})")
            check('stats gear popup opens', pop['open'], pop)
            pg.screenshot(path=str(QA/'concept-gear-popup-390x844.png'))
            tap(pg, '#itemSheetClose')
            # SP exchange state transition
            before = pg.evaluate("()=>{const s=window.__game.scene;return{sp:s.skillPoints().available,ess:s.save.essence}}")
            tap(pg, '#spExchangeBtn')
            after = pg.evaluate("()=>{const s=window.__game.scene;return{sp:s.skillPoints().available,ess:s.save.essence}}")
            check('SP exchange -1SP +300ess', after['sp'] == before['sp']-1 and after['ess'] == before['ess']+300, (before,after))
            # auto-hunt toggle
            tap(pg, '#autoHuntBtn')
            ah = pg.evaluate("()=>window.__game.scene.save.autoHunt")
            check('autoHunt toggled on', ah is True, ah)
            tap(pg, '#autoHuntBtn')
        # class tab
        tap(pg, '[data-tab="class"]')
        st = pg.evaluate(MEASURE)
        print('CLASS', w, h, json.dumps(st)[:500], flush=True)
        if (w,h) == (390,844):
            check('390 class no-scroll', st['bodyScroll'] <= 0 and st['g3Scroll'] <= 0, st)
            pg.screenshot(path=str(QA/'concept-class-390x844.png'))
            # specialization select (real save field + badge move)
            tap(pg, '[data-spec-pick="guard"]')
            spec = pg.evaluate("()=>({spec:window.__game.scene.save.specialization,badge:document.querySelector('[data-spec-pick=guard] .badge')?.textContent})")
            check('spec guard + badge', spec['spec'] == 'guard' and spec['badge'] == '장착 중', spec)
            # class preview switch cancel (no mutation)
            tap(pg, '[data-pick-class="mage"]')
            tap(pg, '#classCta')
            tap(pg, '#confirmNo')
            cls = pg.evaluate("()=>window.__game.scene.save.classId")
            check('class switch cancel no-change', cls == 'swordsman', cls)
            tap(pg, '[data-pick-class="swordsman"]')
        # skill tab + subtabs
        tap(pg, '[data-tab="skill"]')
        pg.wait_for_timeout(800)
        for kind, expect in [('active',8),('passive',17),('awaken',5)]:
            if kind != 'active':
                tap(pg, f'[data-skill-kind="{kind}"]'); pg.wait_for_timeout(800)
            st = pg.evaluate(MEASURE)
            print('SKILL', kind, w, h, json.dumps(st)[:600], flush=True)
            check(f'{w}x{h} skill {kind} nodes/icons', st['nodes'] == expect and st['iconsOk'] == expect, st)
            if (w,h) == (390,844):
                if kind == 'passive':
                    check('390 passive roomy internal-scroll icon>=50 nodes17',
                          st['tree']['height'] >= 330 and st['tree']['scroll'] >= 150
                          and st['bodyScroll'] <= 0 and st['iconMin'] >= 50
                          and st['nodes'] == 17, st)
                    pg.evaluate("()=>{document.getElementById('treeWrap').scrollTop=1e6}")
                    pg.wait_for_timeout(400)
                    pg.screenshot(path=str(QA/'concept-skill-passive-390x844.png'))
                    pg.evaluate("()=>{document.getElementById('treeWrap').scrollTop=0}")
                    pg.wait_for_timeout(400)
                    pg.screenshot(path=str(QA/'concept-skill-passive-top-390x844.png'))
                    # passive invest transition (p_vital 2->3)
                    tap(pg, '[data-skill-node="p_vital"]')
                    before = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.p_vital,sp:s.skillPoints().available}}")
                    tap(pg, '[data-invest="p_vital"]'); tap(pg, '[data-invest="p_vital"]')
                    after = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.p_vital,sp:s.skillPoints().available}}")
                    check('passive invest p_vital +1 -1SP',
                          after['lv'] == before['lv']+1 and after['sp'] == before['sp']-1,
                          (before,after))
                else:
                    check(f'390 skill {kind} concept tree no-scroll icon>=44',
                          st['tree']['height'] >= 330 and st['tree']['scroll'] <= 0
                          and st['bodyScroll'] <= 0 and st['iconMin'] >= 44, st)
                    pg.screenshot(path=str(QA/f'concept-skill-{kind}-390x844.png'))
        if (w,h) == (390,844):
            tap(pg, '#skillDetailBtn')
            detail = pg.evaluate("()=>document.getElementById('modalTitle').textContent")
            check('skill detail modal opens', bool(detail), detail)
            tap(pg, '#skillDetailBack')
            # invest active skill (armed confirm), SP/level transition
            tap(pg, '[data-skill-kind="active"]')
            tap(pg, '[data-skill-node="heal"]')
            before = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.heal,sp:s.skillPoints().available}}")
            tap(pg, '[data-invest="heal"]'); tap(pg, '[data-invest="heal"]')
            after = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.heal,sp:s.skillPoints().available}}")
            check('skill invest heal +1 -1SP', after['lv'] == before['lv']+1 and after['sp'] == before['sp']-1, (before,after))
            # awaken invest
            tap(pg, '[data-skill-kind="awaken"]'); pg.wait_for_timeout(600)
            tap(pg, '[data-skill-node="awn_atk"]')
            before = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.awn_atk||0,sp:s.skillPoints().available}}")
            tap(pg, '[data-invest="awn_atk"]'); tap(pg, '[data-invest="awn_atk"]')
            after = pg.evaluate("()=>{const s=window.__game.scene;return{lv:s.save.skillLevels.awn_atk||0,sp:s.skillPoints().available}}")
            check('awaken invest +1 -2SP', after['lv'] == before['lv']+1 and after['sp'] == before['sp']-2, (before,after))
            # reset cancel then confirm: SP refund, awaken kept
            tap(pg, '#skillReset'); tap(pg, '#confirmNo')
            kept = pg.evaluate("()=>window.__game.scene.save.skillLevels.heal")
            check('reset cancel keeps levels', kept == 3, kept)
            before = pg.evaluate("()=>window.__game.scene.skillPoints().available")
            tap(pg, '#skillReset'); tap(pg, '#confirmYes')
            after = pg.evaluate("()=>{const s=window.__game.scene;return{sp:s.skillPoints().available,heal:s.save.skillLevels.heal||0,awn:s.save.skillLevels.awn_hp,eq:s.save.equippedActive.length}}")
            check('reset refunds SP, awaken kept, equip cleared',
                  after['sp'] > before and after['heal'] == 0 and after['awn'] == 2 and after['eq'] == 0, (before,after))
            # bag regression (c1333ee): open bag, popup X
            pg.evaluate(FIX, IDS); pg.wait_for_timeout(300)
            pg.evaluate("()=>window.__game.scene.showBagPanel()"); pg.wait_for_timeout(600)
            bag = pg.evaluate(MEASURE)
            check('bag hudGap>=0', bag['hudGap'] >= 0, bag['hudGap'])
            pg.screenshot(path=str(QA/'concept-bag-390x844.png'))
            # battle capture (separate candidate; capture only)
            pg.evaluate("""()=>{const s=window.__game.scene;s.hideModal();
              const poi=s.pois.find(p=>p.kind==='monster');poi.alive=true;poi.cooldownUntil=0;
              s.save.hp=s.stats().maxHp;s.save.mp=999;s.startBattle(poi);s.acting=true;s.refreshBattleUi()}""")
            pg.wait_for_timeout(2500)
            pg.screenshot(path=str(QA/'concept-battle-390x844.png'))
            bat = pg.evaluate("""()=>{const btns=[...document.querySelectorAll('.skillBtn')].map(b=>{
              const nm=b.querySelector('.nm');return{id:b.id,name:nm?.textContent,
              btnW:b.getBoundingClientRect().width,nmScroll:nm?.scrollWidth,nmClient:nm?.clientWidth,
              truncated:nm?nm.scrollWidth>nm.clientWidth+0.5:null}});
              return{inBattle:window.__game.scene.inBattle,btns}}""")
            check('battle capture state', bat['inBattle'] is True, bat)
            dawn=[b for b in bat['btns'] if b['name']=='새벽의 빛']
            check('battle 새벽의 빛 46px no truncation',
                  bool(dawn) and dawn[0]['btnW']<=46.5 and not dawn[0]['truncated'], dawn)
        check(f'{w}x{h} console errors 0', not errs, errs[:3])
        ctx.close()
    b.close()

(QA/'concept-qa-result.json').write_text(json.dumps(
    {'fails': fails, 'results': results}, ensure_ascii=False, indent=1))
print('FAILS', fails)
sys.exit(1 if fails else 0)
