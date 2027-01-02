#!/usr/bin/env python3
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE = pathlib.Path.home()/'workspace/sword-rune/phase1'
QA = BASE/'qa/balance-20261228'; QA.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Quiet, directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]; results={}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail, flush=True)
    results[name]={'ok':bool(ok),'detail':str(detail)[:1000]}
    if not ok: fails.append(name)
FIXTURE='''() => { const s=window.__game.scene;
  const regions=['meadow','forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench','forge','storm','temple'];
  const cleared={}; regions.slice(0,9).forEach(r=>cleared[r]=true);
  window.__game.grant({level:124,exp:0,gold:21150933,essence:123456,hp:999999,mp:999,
    quest:'done',autoHunt:true,autoBattle:true,clearedBosses:cleared,visitedRegions:regions.slice(0,10),
    lastHuntRegion:'trench',bossFails:{},milestonesClaimed:[90,110],
    companions:{ria:{recruited:true,deployed:true,plus:0,hp:99999},kai:{recruited:true,deployed:true,plus:0,hp:99999},somi:{recruited:true,deployed:true,plus:0,hp:99999}},
    consumables:{hpPotion:656,mpPotion:265,hpPotionL:15,cleansePotion:3},
    advanced:{swordsman:true},advanced2:{swordsman:true},
    skillLevels:{whirl:3,heavy:3,heal:3,dawnblade:3},
    items:[...['citadelSword','citadelHelm','citadelArmor','citadelBoots','citadelRing','citadelNeck'].map((d,i)=>({uid:'old'+i,defId:d,plus:10})),
           ...['trenchSword','trenchHelm','trenchArmor','trenchBoots','trenchRing','trenchNeck'].map((d,i)=>({uid:'new'+i,defId:d,plus:0}))],
    equipped:{weapon:'old0',helmet:'old1',armor:'old2',boots:'old3',ring:'old4',necklace:'old5'}});
  s.hero.setPosition(780,12250); s.save.x=780; s.save.y=12250;
  s.cameras.main.setBounds(0,11700,1560,1170); s.cameras.main.centerOn(780,12250);
  s.loadRegionEnemies('trench'); s.refreshHud(); s.refreshFollowers(); s.syncAutoHuntHud();
  return {region:s.currentRegion().id, objective:s.mainObjectiveText(), autoBattle:s.autoBattle};
}'''
with sync_playwright() as pw:
    b=pw.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':844})
    errors=[]; pg.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(3500)
    # title guard: state must not progress behind title
    before=pg.evaluate("() => ({x:window.__game.scene.hero.x,y:window.__game.scene.hero.y,level:window.__game.scene.save.level})")
    pg.evaluate("() => { window.__game.scene.save.autoHunt=true; }")
    pg.wait_for_timeout(2500)
    after=pg.evaluate("() => ({x:window.__game.scene.hero.x,y:window.__game.scene.hero.y,level:window.__game.scene.save.level,inBattle:window.__game.scene.inBattle})")
    check('B-05 title guard', before=={k:after[k] for k in before} and not after['inBattle'], f'{before} -> {after}')
    pg.screenshot(path=str(QA/'01-title-390x844.png'))
    pg.evaluate("() => document.body.classList.remove('title-on')")
    info=pg.evaluate(FIXTURE); pg.wait_for_timeout(1200)
    check('fixture trench objective particle', '이(가)' not in info['objective'], info)
    pg.screenshot(path=str(QA/'02-field-trench-390x844.png'))
    # auto-equip potential: new tier +0 should be chosen
    pg.evaluate("() => window.__game.scene.showBagPanel()"); pg.wait_for_timeout(800)
    bag=pg.evaluate("""() => ({names:[...document.querySelectorAll('.bag2 .invCell .nm')].filter(e=>getComputedStyle(e).display!=='none').length,
      chipsScroll:document.querySelector('.bag2Chips').scrollWidth, chipsClient:document.querySelector('.bag2Chips').clientWidth,
      overflow:document.documentElement.scrollWidth-innerWidth})""")
    check('B-03 bag names visible, chips fit', bag['names']>0 and bag['chipsScroll']<=bag['chipsClient']+1 and bag['overflow']<=0, bag)
    pg.screenshot(path=str(QA/'03-bag-390x844.png'))
    pg.evaluate("() => window.__game.scene.autoEquipBest()"); pg.wait_for_timeout(600)
    pg.screenshot(path=str(QA/'04-autoequip-potential-390x844.png'))
    eq=pg.evaluate("() => { document.getElementById('autoEquipYes').click(); return window.__game.scene.save.equipped; }")
    check('P1 auto-equip swaps to new tier', all(str(v).startswith('new') for v in eq.values()), eq)
    # death return to trench, capped loss
    death=pg.evaluate("""() => { const s=window.__game.scene; s.hideModal();
      const poi=s.pois.find(p=>p.kind==='boss'&&p.regionId==='trench')||s.pois.find(p=>p.kind==='monster');
      s.inBattle=true; s.battlePoi=poi; const goldBefore=s.save.gold; s.loseBattle();
      return {region:s.currentRegion().id, lost:goldBefore-s.save.gold, fails:s.save.bossFails}; }""")
    pg.wait_for_timeout(1200)
    check('P1 death returns to hunt region, capped loss', death['region']=='trench' and death['lost']<=750000, death)
    pg.screenshot(path=str(QA/'05-death-return-390x844.png'))
    # hero SP exchange visible
    pg.evaluate("() => { const s=window.__game.scene; s.hideModal(); s.heroTab='stats'; s.showHeroPanel(); }")
    pg.wait_for_timeout(700)
    sp=pg.evaluate("() => !!document.getElementById('spExchangeBtn')")
    check('P2 SP exchange sink', sp)
    pg.screenshot(path=str(QA/'06-hero-sp-390x844.png'))
    # landscape region map ISS-01
    pg.set_viewport_size({'width':844,'height':390}); pg.wait_for_timeout(500)
    pg.evaluate("() => { const s=window.__game.scene; s.mapTab='region'; s.mapSelRegion='trench'; s.showFullMap(); }")
    pg.wait_for_timeout(900)
    mp=pg.evaluate("""() => { const w=document.querySelector('.mapWrap.region'); const r=w.getBoundingClientRect();
      const body=document.getElementById('modalBody');
      return {w:r.width,h:r.height,overflowX:body.scrollWidth-body.clientWidth, docOverflow:document.documentElement.scrollWidth-innerWidth}; }""")
    check('ISS-01 landscape region map', mp['w']>150 and mp['overflowX']<=1 and mp['docOverflow']<=0, mp)
    pg.screenshot(path=str(QA/'07-regionmap-844x390.png'))
    check('console errors 0', not errors, errors[:5])
    b.close()
(QA/'SUMMARY.json').write_text(json.dumps({'fails':fails,'results':results},ensure_ascii=False,indent=2))
print('FAIL',len(fails),fails)
sys.exit(1 if fails else 0)
