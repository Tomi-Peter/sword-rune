#!/usr/bin/env python3
import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1'
QA=BASE/'qa/mobile-text-ui'; QA.mkdir(parents=True,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[];results={}
def check(n,ok,d=''):
 print(('PASS' if ok else 'FAIL'),n,d,flush=True);results[n]={'ok':bool(ok),'detail':str(d)[:800]}
 if not ok:fails.append(n)
FIX="""()=>{const s=window.__game.scene;const regions=['meadow','forest','desert','snow','dungeon','canyon','ruins','plateau','citadel','trench'];
 const cleared={};regions.slice(0,9).forEach(r=>cleared[r]=true);
 window.__game.grant({level:127,exp:1224374,gold:6361474,essence:39366,hp:16991,mp:1072,quest:'done',autoHunt:true,autoBattle:true,
 clearedBosses:cleared,visitedRegions:regions,lastHuntRegion:'trench',advanced:{swordsman:true},advanced2:{swordsman:true},
 companions:{ria:{recruited:true,deployed:true,plus:0,hp:99999},kai:{recruited:true,deployed:true,plus:0,hp:99999},somi:{recruited:true,deployed:true,plus:0,hp:99999}},
 consumables:{hpPotion:8,mpPotion:5,hpPotionL:2,cleansePotion:1},
 items:[...['staff1','bow1','sword2'].map((d,i)=>({uid:'w'+i,defId:d,plus:10})),
  ...['citadelHelm','citadelArmor','citadelBoots','citadelRing','citadelNeck'].map((d,i)=>({uid:'e'+i,defId:d,plus:10}))],
 equipped:{weapon:'w0',helmet:'e0',armor:'e1',boots:'e2',ring:'e3',necklace:'e4'}});
 s.hero.setPosition(780,12250);s.save.x=780;s.save.y=12250;s.cameras.main.setBounds(0,11700,1560,1170);s.cameras.main.centerOn(780,12250);
 s.loadRegionEnemies('trench');s.refreshClassVisual();s.refreshHud();s.refreshFollowers();s.syncAutoHuntHud();
 return {cls:s.className(),obj:s.mainObjectiveText()}}"""
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(390,844),(360,780)]:
  pg=b.new_page(viewport={'width':w,'height':h});errs=[]
  pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(3200)
  pg.evaluate("()=>document.body.classList.remove('title-on')")
  info=pg.evaluate(FIX);pg.wait_for_timeout(900)
  check(f'F02 josa {w}', '이(가)' not in info['obj'] and '(가)' not in info['obj'],info)
  hud=pg.evaluate("""()=>{const e=document.getElementById('heroName');return{text:e.textContent,sw:e.scrollWidth,cw:e.clientWidth,fs:getComputedStyle(e).fontSize}}""")
  check(f'B04/F04/F10 HUD name fits {w}',hud['sw']<=hud['cw']+1,hud)
  # character stats
  pg.evaluate("()=>window.__game.scene.showHeroPanel()");pg.wait_for_timeout(700)
  st=pg.evaluate("""()=>{const cards=[...document.querySelectorAll('.statGrid .statCard')];
   return{n:cards.length,overflow:cards.filter(c=>c.scrollWidth>c.clientWidth+1).length,
   texts:cards.map(c=>c.innerText.replace(/\\n/g,' ')),
   stage:document.querySelector('.stageName').innerText,
   slotOverflow:[...document.querySelectorAll('.split .slot')].filter(c=>c.scrollHeight>c.clientHeight+14).length}}""")
  check(f'C01-C05 stats {w}',st['n']==10 and st['overflow']==0 and '룬 블레이드마스터' in st['stage'],st)
  check(f'C03 commas {w}',any('16,991' in t for t in st['texts']) and any('39,366' in t for t in st['texts']),st['texts'])
  pg.screenshot(path=str(QA/f'character-{w}x{h}.png'))
  # bag
  pg.evaluate("()=>window.__game.scene.showBagPanel()");pg.wait_for_timeout(700)
  bag=pg.evaluate("""()=>{const sel=document.getElementById('bagSortSel');const auto=document.getElementById('autoEquipBtn');
   const mb=document.getElementById('modalBody');const r=auto.getBoundingClientRect(),mr=document.getElementById('modal').getBoundingClientRect();
   return{selW:sel.clientWidth,selText:sel.options[sel.selectedIndex].text,padR:getComputedStyle(sel).paddingRight,
   chipsOverflow:document.querySelector('.bag2Chips').scrollWidth-document.querySelector('.bag2Chips').clientWidth,
   autoBottom:r.bottom,modalBottom:mr.bottom,docOverflow:document.documentElement.scrollWidth-innerWidth}}""")
  check(f'B01 sort select {w}',bag['selW']>=76 and bag['chipsOverflow']<=1,bag)
  check(f'B02 auto button in modal {w}',bag['autoBottom']<=bag['modalBottom']+400 and bag['docOverflow']<=0,bag)
  pg.evaluate("()=>window.__game.scene.toast('목표에 도착했다. 자동사냥을 이어간다')");pg.wait_for_timeout(400)
  toast=pg.evaluate("""()=>{const t=document.getElementById('toast').getBoundingClientRect();const a=document.getElementById('autoEquipBtn').getBoundingClientRect();
   return{toastTop:t.top,toastBottom:t.bottom,autoTop:a.top,overlap:!(t.bottom<a.top||t.top>a.bottom)}}""")
  check(f'B03 toast not covering auto {w}',not toast['overlap'],toast)
  pg.screenshot(path=str(QA/f'bag-{w}x{h}.png'))
  # battle: boss poi trench
  pg.evaluate("""()=>{document.getElementById('modalClose').click();const s=window.__game.scene;
   s.toast('목표에 도착했다. 버튼을 눌러 진행하자');
   const poi=s.pois.find(p=>p.kind==='boss'&&p.regionId==='trench')||s.pois.find(p=>p.monsterId);
   s.startBattle(poi)}""");pg.wait_for_timeout(1600)
  bt=pg.evaluate("""()=>{const s=window.__game.scene;const t=document.getElementById('toast');
   return{inBattle:s.inBattle,toastVisible:t.style.display!=='none'&&t.textContent.includes('버튼을 눌러'),
   heroDepth:s.hero.depth,foeDepths:s.foes.map(f=>f.sprite.depth),foeX:s.foes.map(f=>Math.round(f.sprite.x)),
   view:{x:Math.round(s.cameras.main.worldView.x),right:Math.round(s.cameras.main.worldView.right)}}}""")
  check(f'F08 arrival toast cleared {w}',bt['inBattle'] and not bt['toastVisible'],bt)
  check(f'F01 hero depth in battle space {w}',bt['heroDepth']>5000,bt)
  check(f'F05 foes inside view {w}',all(bt['view']['x']+30<=x<=bt['view']['right']-30 for x in bt['foeX']),bt)
  # cooldown visual + potion
  pg.evaluate("""()=>{const s=window.__game.scene;const sk=s.equippedSkills()[0];s.cooldowns[sk.id]=7;s.potionCooldownUntil=Date.now()+8000;s.refreshBattleUi();s.refreshPotionBtn()}""")
  pg.wait_for_timeout(400)
  cd=pg.evaluate("""()=>{const btn=document.querySelector('.skillBtn.onCooldown');const pb=document.querySelector('.potionBtn');
   return{hasCd:!!btn,nmVis:btn?getComputedStyle(btn.querySelector('.nm')).visibility:null,
   cdText:btn?btn.querySelector('.cd').textContent:null,
   potionText:pb?pb.innerText.replace(/\\n/g,' '):null,
   potionOverflow:pb?pb.scrollHeight-pb.clientHeight:null}}""")
  check(f'F06 cooldown hides name {w}',cd['hasCd'] and cd['nmVis']=='hidden' and cd['cdText'],cd)
  # damage comma + float
  pg.evaluate("()=>{const s=window.__game.scene;s.damageNumber(s.hero.x,s.hero.y-120,'26023','#fff',true);s.damageNumber(s.hero.x+40,s.hero.y-80,'+4769','#8dff9a',true)}")
  pg.wait_for_timeout(250)
  pg.screenshot(path=str(QA/f'battle-{w}x{h}.png'))
  check(f'console {w}',not errs,errs[:3])
  pg.close()
 b.close()
(QA/'SUMMARY.json').write_text(json.dumps({'fails':fails,'results':results},ensure_ascii=False,indent=1))
print('FAIL',len(fails),fails)
