#!/usr/bin/env python3
"""Battle QA r131 candidate: R07 13-region bg, R01 long class names,
skill cooldown vs no-MP colour, 32 normal-HP repeat battles,
long auto-hunt at 1x and 3x. No deploy; serves local dist only.
Usage: qa_battle_qa_r131.py [label] [sections]  sections subset of regions,hud,skill,repeat,auto
Env: AUTO_SECONDS (per speed, default 120), REPEAT_N (default 32)
"""
import functools, http.server, json, os, pathlib, sys, threading, time
sys.path.insert(0, str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright

BASE = pathlib.Path.home()/'workspace/sword-rune/phase1'
QA = BASE/'qa/battle-qa-r131'; QA.mkdir(parents=True, exist_ok=True)
label = sys.argv[1] if len(sys.argv) > 1 else 'before'
sections = (sys.argv[2].split(',') if len(sys.argv) > 2 else
            ['regions','hud','skill','repeat','auto'])
AUTO_S = int(os.environ.get('AUTO_SECONDS','120'))
REPEAT_N = int(os.environ.get('REPEAT_N','32'))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1',0),
    functools.partial(Quiet, directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&bqa={label}'

fails, results = [], {}
def check(name, ok, detail=''):
    print(('PASS' if ok else 'FAIL'), name, detail, flush=True)
    results[name] = {'ok': bool(ok), 'detail': str(detail)[:2000]}
    if not ok: fails.append(name)

FIXTURE = '''() => { const s = window.__game.scene;
  const regions=['meadow','forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench','forge','storm','temple'];
  const cleared={}; regions.forEach(r=>cleared[r]=true);
  window.__game.grant({level:124,exp:0,gold:9876543,essence:123456,hp:999999,mp:999,
    quest:'done',autoHunt:false,clearedBosses:cleared,visitedRegions:regions,
    companions:{ria:{recruited:true,deployed:true,plus:0,hp:99999},
                kai:{recruited:true,deployed:true,plus:0,hp:99999},
                somi:{recruited:true,deployed:true,plus:0,hp:99999}},
    consumables:{hpPotion:99,mpPotion:99,hpPotionL:99,cleansePotion:99},
    advanced:{swordsman:true},advanced2:{swordsman:true},
    skillLevels:{whirl:10,heavy:10,heal:10,dawnblade:10},
    items:['trenchSword','trenchHelm','trenchArmor','trenchBoots','trenchRing','trenchNeck']
      .map((d,i)=>({uid:'qa'+i,defId:d,plus:10})),
    equipped:{weapon:'qa0',helmet:'qa1',armor:'qa2',boots:'qa3',ring:'qa4',necklace:'qa5'}});
  s.autoBattle=false; s.battleSpeed=1; s.save.autoHunt=false;
  s.hero.setPosition(780,12250); s.save.x=780; s.save.y=12250;
  s.cameras.main.setBounds(0,11700,1560,1170); s.cameras.main.centerOn(780,12250);
  s.loadRegionEnemies('trench'); s.refreshHud(); s.refreshFollowers();
  return {region:s.currentRegion().id, level:s.save.level,
          stats:{atk:s.stats().atk,maxHp:s.stats().maxHp,maxMp:s.stats().maxMp}};
}'''

REGION_ONE = """([id,x,y]) => { const s=window.__game.scene;
  s.hero.setPosition(x,y); s.save.x=x; s.save.y=y;
  const rg=s.bgImages.get(id);
  s.cameras.main.setBounds(0,rg.y,1560,id==='meadow'?2340:1170); s.cameras.main.centerOn(x,y);
  s.loadWorldRegion(id); return id; }"""
REGION_READ = """(id) => { const s=window.__game.scene;
  const img=s.bgImages.get(id), src=img.texture.getSourceImage();
  const cropW=img._crop?img._crop.width:src.width, cropH=img._crop?img._crop.height:src.height;
  return {id, region:s.currentRegion().id, key:img.texture.key,
    expectedKey:'world-b-bg-'+id, tex:[src.width,src.height],
    crop:[Math.round(cropW),Math.round(cropH)],
    disp:[Math.round(img.displayWidth),Math.round(img.displayHeight)],
    scaleX:+(img.displayWidth/cropW).toFixed(3), scaleY:+(img.displayHeight/cropH).toFixed(3),
    applied:s.worldApplied.has(id), loading:s.worldLoading.has(id),
    texExists:s.textures.exists('world-b-bg-'+id)}; }"""
REGION_LIST=[('meadow',780,1100),('forest',780,2900),('desert',780,4100),('snow',780,5300),
  ('dungeon',780,6400),('canyon',780,7600),('ruins',780,8800),('plateau',780,9900),
  ('citadel',780,11100),('trench',780,12250),('forge',780,13400),('storm',780,14600),('temple',780,15800)]

HUD_JS = '''([classId,stage]) => { const s=window.__game.scene;
  s.save.classId=classId;
  s.save.advanced[classId]=stage>=1; s.save.advanced2[classId]=stage>=2;
  s.refreshClassVisual(); s.refreshHud();
  const r=id=>{const e=document.getElementById(id),b=e.getBoundingClientRect();
    return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,
            text:e.innerText, scrollW:e.scrollWidth, clientW:e.clientWidth,
            scrollH:e.scrollHeight, clientH:e.clientHeight};};
  const hn=document.getElementById('heroName'), cs=getComputedStyle(hn);
  return {classId,stage,className:s.className(),heroName:r('heroName'),
    profile:r('profile'),profileInfo:r('profileInfo'),goldPill:r('goldPill'),
    fontSize:cs.fontSize,overflow:document.documentElement.scrollWidth-innerWidth,
    iw:innerWidth,ih:innerHeight}; }'''

def overlap(a,b):
    x=min(a['right'],b['right'])-max(a['x'],b['x'])
    y=min(a['bottom'],b['bottom'])-max(a['y'],b['y'])
    return max(0,x)*max(0,y) if x>0 and y>0 else 0

errors, failed = [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-dev-shm-usage','--disable-gpu'])
    ctx = browser.new_context(viewport={'width':390,'height':844})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed', lambda r: failed.append(r.url))
    page.on('crash', lambda: print('PAGE CRASH event', flush=True))
    page.on('framenavigated', lambda f: print('NAVIGATED', f.url, flush=True) if f==page.main_frame else None)
    page.goto(URL, wait_until='domcontentloaded')
    page.wait_for_function('window.__game !== undefined', timeout=90000)
    page.wait_for_timeout(1200)
    if page.locator('#titleStart').is_visible():
        page.locator('#titleStart').click(); page.wait_for_timeout(400)
    fx = page.evaluate(FIXTURE); page.wait_for_timeout(2500)
    print('fixture', fx, flush=True)

    if 'regions' in sections:
        # regression condition: 650ms per region, sequential (as r130 harness)
        regs=[]
        for rid,x,y in REGION_LIST:
            page.evaluate(REGION_ONE,[rid,x,y]); page.wait_for_timeout(650)
            regs.append(page.evaluate(REGION_READ,rid)); print('region650',regs[-1],flush=True)
        results['regions650'] = regs
        for r in regs:
            check(f"R07 bg {r['id']} B texture applied@650ms",
                  r['key']==r['expectedKey'], r)
            check(f"R07 bg {r['id']} uniform crop scale",
                  abs(r['scaleX']-r['scaleY'])<0.02, r)
        probe = page.evaluate("""() => { const s=window.__game.scene;
          return {textures:Object.keys(s.textures.list).length,
            worldApplied:[...s.worldApplied], worldLoading:[...s.worldLoading],
            heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null,
            groups: (()=>{ const g={}; for (const [k,t] of Object.entries(s.textures.list)) {
              const pre=k.split('-').slice(0,2).join('-'); const src=t.getSourceImage();
              const px=(src.width||0)*(src.height||0);
              g[pre]=g[pre]||{n:0,mp:0}; g[pre].n++; g[pre].mp+=px/1048576; }
              for (const v of Object.values(g)) v.mp=Math.round(v.mp);
              return Object.entries(g).sort((a,b)=>b[1].mp-a[1].mp).slice(0,14); })()}; }""")
        print('probe after 13 regions', probe, flush=True); results['probe']=probe
        # poll temple decor completion (bg already swapped above)
        for _ in range(40):
            temple = page.evaluate(REGION_READ,'temple')
            if temple['applied']: break
            page.wait_for_timeout(500)
        regs2=[page.evaluate(REGION_READ,rid) for rid,x,y in REGION_LIST]
        results['regionsEventual'] = regs2
        for r in regs2: print('regionEventual', r, flush=True)
        temple = regs2[-1]
        check("R07 bg temple eventual B texture+applied",
              temple['key']==temple['expectedKey'] and temple['applied'], temple)
        if os.environ.get('REGION_SCREENSHOTS')=='1':
            for rid,y in [('storm',14600),('temple',15800)]:
                page.evaluate(f"window.__game.scene.hero.setPosition(780,{y});"
                              f"window.__game.scene.cameras.main.centerOn(780,{y})")
                page.wait_for_timeout(2500)
                page.screenshot(timeout=30000,path=str(QA/f'{label}-region-{rid}-390x844.png'))
        page.wait_for_timeout(1000)
        for rid,x,y in [('storm',780,14600),('forge',780,13400),('trench',780,12250)]:
            page.evaluate(REGION_ONE,[rid,x,y]); page.wait_for_timeout(1500)
            print('return step',rid,page.evaluate(REGION_READ,rid),flush=True)
        print('post-return ok', flush=True)

    if 'hud' in sections:
        classes = [('swordsman','검사','듀얼리스트','룬 블레이드마스터'),
                   ('mage','마법사','아크메이지','새벽의 대현자'),
                   ('guardian','수호자','팔라딘','등대 성기사단장'),
                   ('archer','궁수','레인저','바람의 명사수')]
        hud_rows=[]
        for w,h in [(320,568),(360,740),(390,844),(430,932),(844,390)]:
            page.set_viewport_size({'width':w,'height':h}); page.wait_for_timeout(350)
            for cid,*names in classes:
                for stage in range(3):
                    row = page.evaluate(HUD_JS,[cid,stage]); row['vp']=f'{w}x{h}'
                    row['expected']=f'토미 · {names[stage]}'; hud_rows.append(row)
                    hn=row['heroName']
                    ok = (hn['text']==row['expected'] and hn['scrollW']<=hn['clientW']+1
                          and overlap(row['profile'],row['goldPill'])==0
                          and overlap(hn,row['goldPill'])==0 and row['overflow']<=1)
                    check(f"R01 HUD {w}x{h} {cid} stage{stage} {names[stage]}", ok,
                          f"text={hn['text']!r} scrollW={hn['scrollW']} clientW={hn['clientW']} "
                          f"font={row['fontSize']} profileRight={row['profile']['right']:.0f} "
                          f"goldX={row['goldPill']['x']:.0f} overflow={row['overflow']}")
            # longest name screenshot per viewport
            page.evaluate(HUD_JS,['swordsman',2]); page.wait_for_timeout(200)
            page.screenshot(timeout=30000,path=str(QA/f'{label}-hud-longest-{w}x{h}.png'),
                            clip={'x':0,'y':0,'width':w,'height':110})
        results['hudRows']=hud_rows
        page.set_viewport_size({'width':390,'height':844}); page.wait_for_timeout(300)
        page.evaluate(HUD_JS,['swordsman',2])

    if 'skill' in sections or 'repeat' in sections or 'auto' in sections:
        page.evaluate('''() => { const s=window.__game.scene;
          s.hero.setPosition(780,12250); s.save.x=780; s.save.y=12250;
          s.cameras.main.setBounds(0,11700,1560,1170); s.cameras.main.centerOn(780,12250);
          s.loadRegionEnemies('trench'); }''')
        page.wait_for_timeout(1500)

    if 'skill' in sections:
        page.evaluate('''() => { const s=window.__game.scene;
          const poi=s.pois.find(p=>p.monsterId==='trenchCrab');
          poi.count=2; poi.alive=true; poi.cooldownUntil=0;
          s.autoBattle=false; s.battleSpeed=1; s.save.mp=999; s.startBattle(poi);
          s.acting=true; }''')
        page.wait_for_timeout(900)
        READ = '''([mp,cd]) => { const s=window.__game.scene; s.save.mp=mp;
          for (const sk of s.equippedSkills()) s.cooldowns[sk.id]=cd;
          s.refreshBattleUi();
          return s.equippedSkills().map(sk=>{ const b=document.getElementById('skill-'+sk.id);
            const cs=getComputedStyle(b), nm=b.querySelector('.nm'), mpEl=b.querySelector('.mp'),
                  cdEl=b.querySelector('.cd');
            const st=e=>e?{color:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor,
                           opacity:getComputedStyle(e).opacity}:null;
            return {id:sk.id,name:sk.name,mpCost:sk.mp,disabled:b.disabled,
              classes:b.className,noMp:b.classList.contains('noMp'),
              opacity:cs.opacity,filter:cs.filter,color:cs.color,bg:cs.backgroundColor,
              nm:st(nm),mpEl:st(mpEl),
              cd:{display:cdEl.style.display,text:cdEl.textContent,...st(cdEl)}}; }); }'''
        cd_only = page.evaluate(READ,[999,3.2])
        page.screenshot(timeout=30000,path=str(QA/f'{label}-skill-cooldown-only-390x844.png'))
        mp_only = page.evaluate(READ,[0,0])
        page.screenshot(timeout=30000,path=str(QA/f'{label}-skill-nomp-only-390x844.png'))
        both = page.evaluate(READ,[0,3.2]); ready = page.evaluate(READ,[999,0])
        results['skill']={'cooldownOnly':cd_only,'noMpOnly':mp_only,'both':both,'ready':ready}
        for c,m in zip(cd_only,mp_only):
            print('skill cd',c,'\nskill mp',m,flush=True)
            distinct = (c['noMp'] is False and m['noMp'] is True
                        and c['cd']['display']=='flex' and m['cd']['display']!='flex'
                        and (c['filter']!=m['filter'] or c['opacity']!=m['opacity']
                             or (c['nm'] or {})!=(m['nm'] or {})
                             or (c['mpEl'] or {})!=(m['mpEl'] or {})))
            check(f"skill {c['id']} cooldown-only vs noMp-only colour distinct",
                  bool(distinct and c['disabled'] and m['disabled']),
                  f"cd: filter={c['filter']} op={c['opacity']} nm={c['nm']} mp={c['mpEl']} | "
                  f"noMp: filter={m['filter']} op={m['opacity']} nm={m['nm']} mp={m['mpEl']}")
        page.evaluate('''() => { const s=window.__game.scene; s.acting=false;
          if (s.inBattle) s.endBattleCleanup(); }''')
        page.wait_for_timeout(500)

    if 'repeat' in sections:
        rows=[]
        for i in range(REPEAT_N):
            # victory result modal appears 650ms after battle end and
            # pauses battle while open; close it like a player would
            page.wait_for_timeout(900)
            page.evaluate('''() => { const s=window.__game.scene;
              document.querySelectorAll('#modal button').forEach(b=>{if(/확인|닫기|받기/.test(b.textContent))b.click();});
              if (s.modalOpen()) s.hideModal(); }''')
            page.wait_for_timeout(200)
            info = page.evaluate('''() => { const s=window.__game.scene;
              if (s.inBattle) s.endBattleCleanup();
              s.hero.setPosition(780,12250); s.save.x=780; s.save.y=12250;
              s.save.hp=s.stats().maxHp; s.save.mp=s.stats().maxMp;
              s.autoBattle=true; s.battleSpeed=3; s.save.autoHunt=false;
              const poi=s.pois.find(p=>p.monsterId==='trenchCrab');
              poi.count=2; poi.alive=true; poi.cooldownUntil=0;
              const gold0=s.save.gold, exp0=s.save.exp, lv0=s.save.level;
              s.startBattle(poi);
              return {foes:s.foes.map(f=>({name:f.def.name,hp:f.hp,maxHp:f.maxHp,defHp:f.def.hp})),
                      gold0,exp0,lv0,heroHp:s.save.hp}; }''')
            t0=time.time(); outcome='timeout'
            while time.time()-t0 < 60:
                st = page.evaluate('''() => { const s=window.__game.scene;
                  return {inBattle:s.inBattle, heroHp:s.save.hp,
                          foesAlive:s.foes.filter(f=>!f.dead).length,
                          foeHp:s.foes.map(f=>Math.round(f.hp)),
                          acting:s.acting, modal:s.modalOpen(),
                          gold:s.save.gold, level:s.save.level}; }''')
                if not st['inBattle']:
                    outcome='victory' if st['heroHp']>0 else 'defeat'; break
                page.wait_for_timeout(400)
            dur=round(time.time()-t0,1)
            leak = page.evaluate('''() => { const s=window.__game.scene;
              return {foes:s.foes.length,allies:s.allies.length,
                foeShadows:s.children.list.filter(o=>o.getData&&o.getData('foeShadow')).length}; }''')
            row={'i':i+1,'outcome':outcome,'durS':dur,'start':info,'end':st,'leak':leak}
            rows.append(row); print('repeat',json.dumps(row,ensure_ascii=False),flush=True)
            # close any result modal for next round
            page.evaluate('''() => { const s=window.__game.scene;
              document.querySelectorAll('#modal button').forEach(b=>{if(/확인|닫기|받기/.test(b.textContent))b.click();});
              if (s.modalOpen && s.modalOpen()) s.closeModal && s.closeModal(); }''')
            page.wait_for_timeout(350)
        results['repeat']=rows
        normal = all(f['hp']==f['defHp'] for r in rows for f in r['start']['foes'])
        check(f'repeat {REPEAT_N} normal-HP battles all victory',
              len(rows)>=30 and all(r['outcome']=='victory' for r in rows), 
              [r['outcome'] for r in rows])
        check('repeat foes at normal def HP (not inflated)', normal,
              rows[0]['start']['foes'] if rows else None)
        check('repeat no residual foes/shadows',
              all(r['leak']['foes']==0 and r['leak']['foeShadows']==0 for r in rows),
              [r['leak'] for r in rows][-3:])
        page.screenshot(timeout=30000,path=str(QA/f'{label}-repeat-end-390x844.png'))

    if 'auto' in sections:
        for speed in (1,3):
            page.evaluate('''([speed]) => { const s=window.__game.scene;
              if (s.inBattle) s.endBattleCleanup();
              document.querySelectorAll('#modal button').forEach(b=>{if(/확인|닫기|받기/.test(b.textContent))b.click();});
              s.hero.setPosition(780,12250); s.save.x=780; s.save.y=12250;
              s.save.hp=s.stats().maxHp; s.save.mp=s.stats().maxMp;
              s.battleSpeed=speed; s.save.autoHunt=true; s.autoBattle=true;
              s.syncAutoHuntHud && s.syncAutoHuntHud(); }''',[speed])
            samples=[]; t0=time.time(); battles_seen=0; was=False
            while time.time()-t0 < AUTO_S:
                st = page.evaluate('''() => { const s=window.__game.scene;
                  return {t:Date.now(),inBattle:s.inBattle,autoHunt:s.save.autoHunt,
                    autoBattle:s.autoBattle,speed:s.battleSpeed,heroHp:Math.round(s.save.hp),
                    maxHp:s.stats().maxHp,gold:s.save.gold,exp:s.save.exp,level:s.save.level,
                    region:s.currentRegion().id,x:Math.round(s.hero.x),y:Math.round(s.hero.y),
                    foes:s.foes.map(f=>({name:f.def.name,hp:Math.round(f.hp),dead:f.dead}))}; }''')
                st['elapsed']=round(time.time()-t0,1); samples.append(st)
                if st['inBattle'] and not was: battles_seen+=1
                was=st['inBattle']
                if len(samples)%10==1: print(f'auto{speed}x',st,flush=True)
                page.wait_for_timeout(2000)
            page.screenshot(timeout=30000,path=str(QA/f'{label}-autohunt-{speed}x-390x844.png'))
            gold_gain=samples[-1]['gold']-samples[0]['gold']
            stuck = False
            # stuck = inBattle continuously >45s with identical foe HP sum
            run=[]
            for st in samples:
                if st['inBattle']:
                    run.append((st['elapsed'],sum(f['hp'] for f in st['foes'] if not f['dead'])))
                    if run[-1][0]-run[0][0]>45 and len({h for _,h in run})==1: stuck=True
                else: run=[]
            results[f'auto{speed}x']={'seconds':AUTO_S,'battlesSeen':battles_seen,
                'goldGain':gold_gain,'samples':samples,'stuck':stuck}
            check(f'auto-hunt {speed}x {AUTO_S}s battles>=3 goldGain>0 not stuck',
                  battles_seen>=3 and gold_gain>0 and not stuck
                  and samples[-1]['autoHunt'] and samples[-1]['heroHp']>0,
                  f'battles={battles_seen} goldGain={gold_gain} stuck={stuck} '
                  f"endHp={samples[-1]['heroHp']}/{samples[-1]['maxHp']} region={samples[-1]['region']}")
            page.evaluate("window.__game.scene.save.autoHunt=false; window.__game.scene.autoBattle=false")

    check('console errors 0', not errors, '; '.join(errors[:5]))
    check('request failures 0', not failed, '; '.join(failed[:5]))
    ctx.close(); browser.close()

out = QA/f"{label}-results-{'-'.join(sections)}.json"
out.write_text(json.dumps({'label':label,'sections':sections,'fails':fails,
    'results':results,'errors':errors,'failed':failed},ensure_ascii=False,indent=1),
    encoding='utf-8')
print('FAILS',len(fails),fails); print('OUT',out)
sys.exit(1 if fails else 0)
