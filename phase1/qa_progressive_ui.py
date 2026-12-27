import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
MEASURE="""()=>{const mb=document.getElementById('modalBody');
 const btns=[...document.querySelectorAll('#modalBody button, #modalClose, .navBtn')].filter(b=>b.getBoundingClientRect().width>0);
 const hs=btns.map(b=>Math.round(b.getBoundingClientRect().height));
 return {scroll:mb?mb.scrollHeight-mb.clientHeight:0, hOverflow:mb?mb.scrollWidth-mb.clientWidth:0,
  btnMaxH:hs.length?Math.max(...hs):0, btnMinH:hs.length?Math.min(...hs):0,
  text:document.getElementById('modalBody')?.innerText.replace(/\\n+/g,' | ').slice(0,600)}}"""
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8795),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={'menus':{}}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for w,h in [(390,844),(390,720),(360,640)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8795/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            tag=f'{w}x{h}'
            # fresh save: quest main list must not show future regions
            checks[tag+'_quest_fresh']=await page.evaluate("""()=>{const s=window.__game.scene; s.questTab='main'; s.showQuestPanel();
              return document.getElementById('modalBody').innerText}""")
            if w==390 and h==844: await page.screenshot(path=f'{OUT}/progressive-quest-fresh.png')
            # forest unlocked only (screenshot scenario): one main quest
            checks[tag+'_quest_forest']=await page.evaluate("""()=>{const s=window.__game.scene;
              s.save.lighthouseLit=true; s.save.level=15; s.questTab='main'; s.showQuestPanel();
              return {cards:document.querySelectorAll('.questCard').length,
                text:document.getElementById('modalBody').innerText}}""")
            if w==390 and h==844: await page.screenshot(path=f'{OUT}/progressive-quest-forest.png')
            checks[tag+'_travel']=await page.evaluate("""()=>{const s=window.__game.scene; s.questTab='travel'; s.showQuestPanel();
              return document.getElementById('modalBody').innerText}""")
            checks[tag+'_party']=await page.evaluate("""()=>{const s=window.__game.scene; s.save.level=1; s.save.lighthouseLit=false; s.showPartyPanel();
              return [...document.querySelectorAll('.compCard')].map(c=>c.innerText.replace(/\\n/g,' | '))}""")
            checks[tag+'_worldmap_nodes']=await page.evaluate("""()=>{const s=window.__game.scene; s.mapTab='world'; s.showFullMap();
              return [...document.querySelectorAll('.mapNodeLabel')].map(e=>e.innerText.replace(/\\n/g,' '))}""")
            # all menus + tabs: scroll / overflow / button heights
            for nav in ['hero','bag','party','quest','online','settings']:
                await page.evaluate(f"()=>document.querySelector('[data-nav={nav}]').click()"); await page.wait_for_timeout(400)
                checks['menus'][f'{tag}-{nav}']=await page.evaluate(MEASURE)
                n=await page.evaluate("()=>document.querySelectorAll('#modalBody .tabBtn').length")
                for i in range(min(n,6)):
                    await page.evaluate(f"()=>{{const t=document.querySelectorAll('#modalBody .tabBtn');if(t[{i}])t[{i}].click()}}")
                    await page.wait_for_timeout(250)
                    checks['menus'][f'{tag}-{nav}-tab{i}']=await page.evaluate(MEASURE)
            # menu toggle: same nav button closes
            checks[tag+'_toggle']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              document.querySelector('[data-nav=bag]').click(); await sleep(350);
              const open1=document.getElementById('modal').style.display;
              document.querySelector('[data-nav=bag]').click(); await sleep(200);
              const closed=document.getElementById('modal').style.display;
              document.querySelector('[data-nav=quest]').click(); await sleep(350);
              const open2=document.getElementById('modalTitle').textContent;
              document.querySelector('[data-nav=quest]').click(); await sleep(200);
              return {open1,closed,open2,closed2:document.getElementById('modal').style.display}}""")
            # battle: equip + skill change allowed
            checks[tag+'_battle_change']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const g=window.__game,s=g.scene;
              g.grant({level:15,gold:9999,essence:99,items:[{uid:'bq1',defId:'sword2',plus:0,optAtk:0,optDef:0,optHp:0}]});
              s.inBattle=true; const atkBefore=s.stats().atk;
              s.equipItem('bq1'); const atkAfter=s.stats().atk;
              s.heroTab='skill'; s.showHeroPanel(); await sleep(300);
              const investBtn=document.querySelector('[data-invest]');
              const investDisabled=investBtn?investBtn.disabled:null;
              const spBefore=Object.values(s.save.skillLevels).reduce((a,b)=>a+b,0);
              if(investBtn&&!investBtn.disabled)investBtn.click(); await sleep(300);
              const spAfter=Object.values(s.save.skillLevels).reduce((a,b)=>a+b,0);
              s.inBattle=false; s.hideModal();
              return {atkBefore,atkAfter,investDisabled,spBefore,spAfter}}""")
            checks[tag+'_autohunt_hud']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const b=document.getElementById('autoHuntHud'); const r=b.getBoundingClientRect();
              const before={text:b.textContent,pressed:b.getAttribute('aria-pressed'),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};
              b.click(); await sleep(250);
              const on={text:b.textContent,save:window.__game.scene.save.autoHunt,autoBattle:window.__game.scene.autoBattle};
              b.click(); await sleep(250);
              return {before,on,off:{text:b.textContent,save:window.__game.scene.save.autoHunt}}}""")
            if w==390 and h==844:
                await page.evaluate("()=>document.getElementById('autoHuntHud').click()"); await page.wait_for_timeout(400)
                await page.screenshot(path=f'{OUT}/progressive-autohunt-hud.png')
                await page.evaluate("()=>document.getElementById('autoHuntHud').click()")
            checks[tag+'_errors']=errs
            await ctx.close()
        await b.close()
    # summary
    bad=[]
    for k,v in checks['menus'].items():
        if v['hOverflow']>2: bad.append(f"{k} hOverflow={v['hOverflow']}")
        if v['btnMaxH']>52: bad.append(f"{k} btnMaxH={v['btnMaxH']}")
    checks['summary']={'menu_screens':len(checks['menus']),'bad':bad,
      'scrolls':{k:v['scroll'] for k,v in checks['menus'].items() if v['scroll']>0}}
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    json.dump(checks,open(f'{OUT}/progressive-ui-results.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
