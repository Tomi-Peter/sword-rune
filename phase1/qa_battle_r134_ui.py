#!/usr/bin/env python3
"""BTL-R134-01~06 battle UI candidate QA. Serves local dist only, no deploy.
Usage: qa_battle_r134_ui.py [before|after]
Fixture mirrors report: Lv.14 swordsman in forest, potion x21, cooldowns 3/5.
"""
import functools, http.server, json, pathlib, sys, threading
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home()/'workspace/sword-rune/phase1'
QA = BASE/'qa/battle-r134-ui'; QA.mkdir(parents=True, exist_ok=True)
label = sys.argv[1] if len(sys.argv) > 1 else 'after'
VPS = [(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1',0),
    functools.partial(Quiet, directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&btl={label}'

fails, results = [], {}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail, flush=True)
    results[name] = {'ok': bool(ok), 'detail': str(detail)[:1600]}
    if not ok: fails.append(name)

FIXTURE = '''() => { const s = window.__game.scene;
  window.__game.grant({level:14,exp:0,gold:123456,essence:789,hp:99999,mp:999,
    quest:'done',autoHunt:true,classId:'swordsman',
    companions:{ria:{recruited:true,deployed:true,plus:0,hp:99999},
                kai:{recruited:false,deployed:false,plus:0,hp:1},
                somi:{recruited:false,deployed:false,plus:0,hp:1}},
    consumables:{hpPotion:21,mpPotion:3,hpPotionL:0,cleansePotion:0},
    skillLevels:{whirl:1,heavy:1,heal:1},
    equippedActive:['whirl','heavy','heal']});
  s.refreshClassVisual(); s.rebuildSkillButtons(); s.syncAutoHuntHud();
  // forest (안개숲) field position
  s.hero.setPosition(780,2900); s.save.x=780; s.save.y=2900;
  s.cameras.main.setBounds(0,2340,1560,1170); s.cameras.main.centerOn(780,2900);
  s.loadWorldRegion('forest'); s.refreshHud(); s.refreshFollowers();
  return {region:s.currentRegion().id, level:s.save.level,
          skills:s.equippedSkills().map(k=>k.id+':'+k.name)};
}'''

START = '''() => { const s = window.__game.scene;
  if (s.inBattle) s.endBattleCleanup();
  const poi = s.pois.find(p=>p.kind==='monster' && p.regionId==='forest') || s.pois.find(p=>p.kind==='monster');
  poi.count=2; poi.alive=true; poi.cooldownUntil=0;
  s.autoBattle=false; s.battleSpeed=1; s.save.mp=999; s.save.hp=s.stats().maxHp;
  s.startBattle(poi); s.acting=true;
  const ids=s.equippedSkills().map(k=>k.id);
  if (ids[0]) s.cooldowns[ids[0]]=3.2;
  if (ids[1]) s.cooldowns[ids[1]]=5.2;
  s.refreshBattleUi(); s.refreshPotionBtn();
  return {foes:s.foes.map(f=>f.def.name), ids};
}'''

READ = '''() => { const s=window.__game.scene;
  const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();
    return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,
            text:(e.innerText||e.textContent||'').trim()};};
  const byId=id=>R(document.getElementById(id));
  const skills=[...document.querySelectorAll('#battleBtns .skillBtn')].map(b=>({
    id:b.id, rect:R(b), ic:R(b.querySelector('.ic')), nm:R(b.querySelector('.nm')),
    mp:R(b.querySelector('.mp')), cd:R(b.querySelector('.cd')),
    cdDisplay:b.querySelector('.cd')?getComputedStyle(b.querySelector('.cd')).display:null,
    nmVis:b.querySelector('.nm')?getComputedStyle(b.querySelector('.nm')).visibility:null,
    disabled:b.disabled, cls:b.className}));
  const atb=[...document.querySelectorAll('.atbUnit')].map(u=>({
    id:u.id, rect:R(u), badge:R(u.querySelector('.atbBadge')),
    badgeText:u.querySelector('.atbBadge')?.textContent}));
  const view=s.cameras.main.worldView;
  const foes=s.foes.map(f=>({name:f.def.name, homeX:f.homeX, homeY:f.homeY,
    labelX:f.name.x, labelW:f.name.width, labelDy:f.labelDy,
    viewRight:view.right, viewX:view.x, zoom:s.cameras.main.zoom,
    // screen-space label right edge
    labelRightScreen:(f.name.x+f.name.width/2-view.x)*s.cameras.main.zoom*(window.innerWidth/s.scale.width)}));
  return {iw:innerWidth, ih:innerHeight,
    heroName:byId('heroName'), lv:byId('lvBadge'), power:byId('power'),
    profileInfo:byId('profileInfo'),
    bars:[...document.querySelectorAll('#profileInfo .bar')].map(R),
    region:byId('regionLabel'), minimap:byId('minimap'),
    auto:byId('autoHuntHud'), speed:byId('battleSpeedBtn'), flee:byId('fleeBtn'),
    battleLeft:byId('battleLeft'), battleBtns:byId('battleBtns'),
    skills, atb, foes, atbNext:byId('atbNext'),
    overflow:document.documentElement.scrollWidth-innerWidth,
    battleSpeed:s.battleSpeed, inBattle:s.inBattle,
    potionCount:s.potionCount(s.bestHpPotionId())};
}'''

def ov(a,b):
    if not a or not b: return 0
    x=min(a['right'],b['right'])-max(a['x'],b['x'])
    y=min(a['bottom'],b['bottom'])-max(a['y'],b['y'])
    return max(0,x)*max(0,y) if x>0 and y>0 else 0

errors=[]
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-dev-shm-usage','--disable-gpu'])
    ctx = browser.new_context(viewport={'width':390,'height':844},
        is_mobile=True, has_touch=True, record_video_dir=str(QA),
        record_video_size={'width':390,'height':844})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(URL, wait_until='domcontentloaded')
    page.wait_for_function('window.__game !== undefined', timeout=90000)
    page.wait_for_timeout(1200)
    if page.locator('#titleStart').is_visible():
        page.locator('#titleStart').click(); page.wait_for_timeout(400)
    print('fixture', page.evaluate(FIXTURE), flush=True)
    page.wait_for_timeout(1800)
    print('start', page.evaluate(START), flush=True)
    page.wait_for_timeout(900)

    rows={}
    for w,h in VPS:
        page.set_viewport_size({'width':w,'height':h}); page.wait_for_timeout(450)
        page.evaluate(START)
        page.wait_for_timeout(700)
        page.evaluate('''() => { const s=window.__game.scene; s.acting=true;
          const ids=s.equippedSkills().map(k=>k.id);
          if(ids[0])s.cooldowns[ids[0]]=3.2; if(ids[1])s.cooldowns[ids[1]]=5.2;
          s.refreshBattleUi(); s.refreshPotionBtn(); }''')
        page.wait_for_timeout(250)
        r = page.evaluate(READ); rows[f'{w}x{h}']=r
        page.screenshot(timeout=30000, path=str(QA/f'{label}-battle-{w}x{h}.png'))
        pot = next((x for x in r['skills'] if x['id']=='potionBtn'), None)
        land = w>h
        # 01 potion icon vs label/count bbox separation
        check(f"01 potion no overlap {w}x{h}",
              pot and ov(pot['ic'],pot['nm'])==0 and ov(pot['ic'],pot['mp'])==0
              and '×21' in (pot['mp']['text'] if pot['mp'] else ''),
              f"ic={pot['ic'] if pot else None} nm={pot['nm'] if pot else None} mp={pot['mp'] if pot else None}")
        # 02 left gaps uniform 8-10 (portrait vertical / landscape row+auto above)
        if not land:
            g1=r['speed']['y']-r['auto']['bottom']; g2=r['flee']['y']-r['speed']['bottom']
            check(f"02 left gaps {w}x{h}", 8<=g1<=10 and 8<=g2<=10,
                  f"auto-speed={g1:.1f} speed-flee={g2:.1f} fleeBottomGap={h-r['flee']['bottom']:.1f} potionBottomGap={h-pot['rect']['bottom']:.1f}")
        else:
            g1=r['flee']['x']-r['speed']['right']; g2=r['battleLeft']['y']-r['auto']['bottom']
            check(f"02 left gaps {w}x{h}", 8<=g1<=10 and 8<=g2<=10,
                  f"speed-flee={g1:.1f} auto-row={g2:.1f}")
        # 03 cooldown: icon+name visible, cd overlay shown
        cds=[x for x in r['skills'] if 'onCooldown' in x['cls']]
        check(f"03 cooldown visible {w}x{h}",
              len(cds)>=2 and all(x['cdDisplay']=='flex' and x['nmVis']!='hidden'
                  and x['ic'] and x['nm'] and x['nm']['text'] for x in cds),
              [(x['id'],x['nm']['text'] if x['nm'] else None,x['cd']['text'] if x['cd'] else None,x['nmVis']) for x in cds])
        # 04 foe label right edge clear of right skill column (portrait)
        if not land:
            skillLeft=min(x['rect']['x'] for x in r['skills'])
            check(f"04 foe label clear {w}x{h}",
                  all(f['labelRightScreen']<=skillLeft-4 for f in r['foes']),
                  f"skillLeft={skillLeft:.0f} foes={[(f['name'],round(f['labelRightScreen'])) for f in r['foes']]}")
        # 05 atb badge/unit overlap 0, unique ranks
        bad=0
        for i in range(len(r['atb'])):
            for j in range(i+1,len(r['atb'])):
                bad=max(bad, ov(r['atb'][i]['rect'],r['atb'][j]['rect']),
                        ov(r['atb'][i]['badge'],r['atb'][j]['badge']))
        ranks=[a['badgeText'] for a in r['atb']]
        check(f"05 atb spacing {w}x{h}", bad==0 and len(set(ranks))==len(ranks),
              f"maxOverlap={bad:.1f} ranks={ranks} xs={[round(a['rect']['x']) for a in r['atb']]}")
        # 06-1 HUD alignment
        hn,lv,pw_ = r['heroName'],r['lv'],r['power']
        check(f"06-1 HUD align {w}x{h}",
              abs(hn['x']-lv['x'])<=1 and abs(pw_['x']-lv['x'])<=1
              and r['profileInfo']['bottom']-lv['bottom']>=4
              and len(r['bars'])==2 and r['bars'][1]['y']-r['bars'][0]['bottom']>=2,
              f"nameX={hn['x']:.0f} lvX={lv['x']:.0f} powerX={pw_['x']:.0f} "
              f"lvBottomGap={r['profileInfo']['bottom']-lv['bottom']:.1f} "
              f"barGap={r['bars'][1]['y']-r['bars'][0]['bottom']:.1f} name={hn['text']}")
        # 06 rest: 새벽의 빛 spacing, region safe padding, basic centred, overflow
        heal=next((x for x in r['skills'] if x['id']=='skill-heal'),None)
        basic=next((x for x in r['skills'] if x['id']=='skill-basic'),None)
        basicOff=abs((basic['ic']['y']+basic['nm']['bottom'])/2
                     -(basic['rect']['y']+basic['rect']['h']/2)) if basic else 99
        check(f"06 text {w}x{h}",
              heal and heal['nm']['text']=='새벽의 빛' and r['overflow']<=1
              and w-r['region']['right']>=12 and basicOff<=3,
              f"heal={heal['nm']['text'] if heal else None} regionRightGap={w-r['region']['right']:.0f} "
              f"basicCentreOff={basicOff:.1f} overflow={r['overflow']}")
    results['rows']=rows

    # actual touch operation 1x -> speed cycle to 3x, potion use count change
    page.set_viewport_size({'width':390,'height':844}); page.wait_for_timeout(400)
    page.evaluate('''() => { const s=window.__game.scene; s.acting=false;
      s.autoBattle=true; s.battleSpeed=1; s.acting=false; s.save.hp=Math.max(1,s.stats().maxHp*0.4);
      s.cooldowns={}; s.refreshBattleUi(); }''')
    before=page.evaluate(READ)
    page.tap('#battleSpeedBtn'); page.wait_for_timeout(300)
    page.tap('#battleSpeedBtn'); page.wait_for_timeout(300)
    mid=page.evaluate(READ)
    check('touch speed 1x->1.5x->2x', before['battleSpeed']==1 and mid['battleSpeed']==2,
          f"{before['battleSpeed']}->{mid['battleSpeed']}")
    page.evaluate(START); page.wait_for_timeout(700)
    page.evaluate('window.__game.scene.acting=true; window.__game.scene.foes.forEach(f=>f.atk=0); const s=window.__game.scene; s.save.hp=Math.max(1,s.stats().maxHp*0.4); s.refreshHud()')
    hp0=page.evaluate('window.__game.scene.save.hp')
    page.tap('#potionBtn'); page.wait_for_timeout(600)
    after=page.evaluate(READ)
    hp1=page.evaluate('window.__game.scene.save.hp')
    check('touch potion use count/hp', after['potionCount']==before['potionCount']-1 and hp1>hp0,
          f"count {before['potionCount']}->{after['potionCount']} hp {hp0}->{hp1}")
    page.wait_for_timeout(2500)
    page.screenshot(timeout=30000, path=str(QA/f'{label}-battle-3x-390x844.png'))
    check('console/page errors 0', not errors, errors[:5])
    ctx.close(); browser.close()

out={'label':label,'fails':fails,'results':results,'errors':errors}
(QA/f'{label}-qa-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print('FAILS', fails)
sys.exit(1 if fails else 0)
