import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
MEASURE="""()=>{const ids=['profile','power','heroName','atbWrap','atbLabel','topRight','goldPill','minimap',
 'regionLabel','autoHuntHud','battleLeft','battleSpeedBtn','fleeBtn','battleBtns','questChip','nav','toast','fpsMeter','interactBtn'];
 const out={};
 for(const id of ids){const e=document.getElementById(id);if(!e){out[id]=null;continue}
  const b=e.getBoundingClientRect(),cs=getComputedStyle(e);
  out[id]={x:Math.round(b.x),y:Math.round(b.y),r:Math.round(b.right),b:Math.round(b.bottom),
   w:Math.round(b.width),h:Math.round(b.height),
   vis:cs.display!=='none'&&cs.visibility!=='hidden'&&b.width>0&&b.height>0}}
 out._skills=[...document.querySelectorAll('.skillBtn')].map(btn=>{const b=btn.getBoundingClientRect();
  return {id:btn.id,x:Math.round(b.x),y:Math.round(b.y),r:Math.round(b.right),b:Math.round(b.bottom),
          w:Math.round(b.width),h:Math.round(b.height)}});
 out._vw=innerWidth; out._vh=innerHeight;
 return out}"""
def overlaps(m):
    # pairs that must not overlap (parent/child excluded)
    pairs=[('profile','atbWrap'),('power','atbWrap'),('profile','topRight'),('atbWrap','autoHuntHud'),
           ('atbWrap','battleLeft'),('autoHuntHud','battleLeft'),('autoHuntHud','questChip'),
           ('battleLeft','questChip'),('battleLeft','nav'),('battleBtns','nav'),('battleLeft','battleBtns'),
           ('topRight','battleBtns'),('regionLabel','battleBtns'),('questChip','nav'),('questChip','battleBtns'),
           ('atbWrap','topRight'),('profile','autoHuntHud'),('toast','battleLeft'),('toast','battleBtns'),
           ('toast','nav'),('interactBtn','nav'),('interactBtn','questChip'),('fpsMeter','battleLeft'),
           ('fpsMeter','autoHuntHud'),('fpsMeter','nav')]
    bad=[]
    for a,b in pairs:
        A,B=m.get(a),m.get(b)
        if not A or not B or not A['vis'] or not B['vis']: continue
        if A['x']<B['r']-1 and B['x']<A['r']-1 and A['y']<B['b']-1 and B['y']<A['b']-1:
            bad.append(f'{a} {A} overlaps {b} {B}')
    for s in m['_skills']:
        if s['r']>m['_vw']+1 or s['b']>m['nav']['y']+1 or s['x']<0:
            bad.append(f"skill {s} out of bounds/nav")
    for k,v in m.items():
        if k.startswith('_') or not v or not v['vis']: continue
        if v['x']<-1 or v['r']>m['_vw']+1 or v['y']<-1 or v['b']>m['_vh']+1:
            bad.append(f'{k} {v} outside viewport')
    return bad
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8811),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for w,h in [(844,390),(915,412),(740,360),(390,844)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8811/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(500)
            tag=f'{w}x{h}'
            explore=await page.evaluate(MEASURE)
            await page.screenshot(path=f'{OUT}/landscape-explore-{tag}.png')
            started=await page.evaluate("""()=>{const g=window.__game,s=g.scene;
              const poi=s.pois.find(p=>p.kind==='boss');
              if(!poi)return false; s.hero.setPosition(poi.x,poi.y+40);
              s.startBattle(poi); s.battleSpeed=1; s.autoBattle=false;
              s.foes.forEach(f=>{f.hp=999999;f.maxHp=999999}); return s.inBattle}""")
            await page.wait_for_timeout(900)
            await page.evaluate("""()=>{const t=document.getElementById('toast');
              t.textContent='보스전 — 등대 수호자 엔트';t.style.display='block';
              document.getElementById('fpsMeter').style.display='block'}""")
            battle=await page.evaluate(MEASURE)
            await page.screenshot(path=f'{OUT}/landscape-battle-{tag}.png')
            # close buttons all top-right: modal + item detail sheet
            close=await page.evaluate("""()=>{const s=window.__game.scene;
              if(!s.save.items.length)s.save.items.push({uid:'qa-item',defId:'sword1',plus:0,optAtk:0,optDef:0,optHp:0});
              s.showBagPanel();
              const uid=s.save.items[0]?.uid; if(uid)s.showItemDetail(uid);
              const r=id=>{const e=document.getElementById(id);if(!e)return null;
                const b=e.getBoundingClientRect();return{x:Math.round(b.x),y:Math.round(b.y),
                r:Math.round(b.right),b:Math.round(b.bottom),w:Math.round(b.width)}};
              const modal=r('modal'),mc=r('modalClose'),sheet=r('itemSheet'),sc=r('itemSheetClose');
              return {modal,mc,sheet,sc,
                mcGap:modal&&mc?modal.r-mc.r:null, scGap:sheet&&sc?sheet.r-sc.r:null,
                mcTop:modal&&mc?mc.y-modal.y:null, scTop:sheet&&sc?sc.y-sheet.y:null}}""")
            await page.screenshot(path=f'{OUT}/landscape-close-{tag}.png')
            adv=None
            if tag=='844x390':
                adv=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
                  const s=window.__game.scene;
                  s.save.level=50;s.save.gold=1000;s.save.advanced={};s.heroTab='class';s.classPreview=null;
                  const inBattle=s.inBattle; s.showHeroPanel(); await sleep(200);
                  const cta=document.getElementById('classCta');
                  const ctaText=cta?.textContent, ctaDisabled=cta?.disabled;
                  cta?.click(); await sleep(200);
                  document.getElementById('confirmYes')?.click(); await sleep(300);
                  const stillBattle=s.inBattle;
                  s.showPartyPanel(); await sleep(200);
                  const partyDisabled=[...document.querySelectorAll('[data-deploy],[data-cenhance],[data-aimode]')]
                    .filter(b=>b.disabled).length
                    +[...document.querySelectorAll('[data-recruit]')]
                    .filter(b=>b.disabled&&!b.textContent.includes('해금')).length;
                  s.heroTab='class'; s.classPreview='mage'; s.showHeroPanel(); await sleep(200);
                  const switchDisabled=document.getElementById('classCta')?.disabled;
                  return {inBattle,ctaText,ctaDisabled,advanced:!!s.save.advanced[s.save.classId],
                          gold:s.save.gold,className:s.className(),stillBattle,partyDisabled,switchDisabled,
                          locked:s.battleLocked('파티')}}""")
            heights=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const s=window.__game.scene,out={};
              const h=()=>Math.round(document.getElementById('modal').getBoundingClientRect().height);
              for(const [k,fn] of [['hero','showHeroPanel'],['bag','showBagPanel'],['party','showPartyPanel'],
                                   ['quest','showQuestPanel'],['settings','showSettingsPanel']]){
                s[fn](); await sleep(150); out[k]=h();}
              for(const t of ['main','sub','explore','daily','travel']){
                s.questTab=t; s.showQuestPanel(); await sleep(120); out['quest_'+t]=h();}
              for(const t of ['stats','class','skill']){
                s.heroTab=t; s.showHeroPanel(); await sleep(120); out['hero_'+t]=h();}
              return out}""")
            navbtns=await page.evaluate("[...document.querySelectorAll('.navBtn')].map(b=>b.dataset.nav)")
            checks[tag]={'started':started,'explore':explore,'battle':battle,'close':close,'navbtns':navbtns,'adv':adv,'heights':heights,
                         'exploreBad':overlaps(explore),'battleBad':overlaps(battle),'errors':errs}
            await ctx.close()
        await b.close()
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    json.dump(checks,open(f'{OUT}/landscape-results.json','w'),ensure_ascii=False,indent=1)
    bad=[f'{t} {x}' for t,c in checks.items() for x in c['exploreBad']+c['battleBad']]
    bad+=[f'{t} not in battle' for t,c in checks.items() if not c['started']]
    bad+=[f'{t} errors {c["errors"][:2]}' for t,c in checks.items() if c['errors']]
    for t,c in checks.items():
        cl=c['close']
        if cl['mcGap'] is None or not (0<=cl['mcGap']<=16) or not (0<=cl['mcTop']<=16):
            bad.append(f"{t} modalClose not top-right {cl}")
        if cl['scGap'] is None or not (0<=cl['scGap']<=16) or not (0<=cl['scTop']<=16):
            bad.append(f"{t} itemSheetClose not top-right {cl}")
        if 'online' in c['navbtns'] or len(c['navbtns'])!=6:
            bad.append(f"{t} nav buttons {c['navbtns']}")
        if c.get('adv') and not (c['adv']['inBattle'] and not c['adv']['ctaDisabled']
                                 and c['adv']['advanced'] and c['adv']['gold']==700
                                 and c['adv']['stillBattle'] and c['adv']['partyDisabled']==0
                                 and not c['adv']['switchDisabled'] and not c['adv']['locked']):
            bad.append(f"{t} advance in battle failed {c['adv']}")
        hs=set(c['heights'].values())
        if len(hs)!=1:
            bad.append(f"{t} menu heights not fixed {c['heights']}")
        if False:
            bad.append(f"{t} advance in battle failed {c['adv']}")
    print('BAD:',json.dumps(bad,ensure_ascii=False,indent=1) if bad else 'none')
    assert not bad
    print('PASS')
asyncio.run(main())
