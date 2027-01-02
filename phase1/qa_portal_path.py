import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8802),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8802/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        checks['paths']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.grant({level:99,quest:'done',lighthouseLit:true,autoHunt:false,
            clearedBosses:{forest:true,desert:true,snow:true,dungeon:true,canyon:true,ruins:true}});
          s.save.autoHunt=false;
          const portals=s.pois.filter(p=>p.kind==='portal');
          const out=[];
          for(const portal of portals){
            // start at region entrance (north-center), walk straight to portal
            const y0=portal.y-980;
            s.hero.setPosition(780,Math.max(120,y0));
            s.cameras.main.centerOn(s.hero.x,s.hero.y);
            for(const p of s.pois) p.cooldownUntil=s.time.now+600000;
            s.moveTarget={x:portal.x,y:portal.y+70}; s.questMove=true;
            const t0=Date.now(); let arrived=false;
            while(Date.now()-t0<40000){
              await sleep(250);
              if(s.inBattle){s.inBattle=false;}
              if(Math.hypot(s.hero.x-portal.x,s.hero.y-(portal.y+70))<26){arrived=true;break;}
              if(!s.moveTarget){arrived=Math.hypot(s.hero.x-portal.x,s.hero.y-portal.y)<170;break;}
            }
            out.push({region:portal.regionId,arrived,
              hero:{x:Math.round(s.hero.x),y:Math.round(s.hero.y)},
              portal:{x:portal.x,y:portal.y},ms:Date.now()-t0});
            s.moveTarget=null; s.questMove=false;
          }
          const pondObstacle=s.obstacles.some(o=>Math.hypot(o.x-1060,o.y-2070)<5);
          return {out,pondObstacle}}""")
        await page.evaluate("""()=>{const s=window.__game.scene;s.hero.setPosition(1050,2050);s.cameras.main.centerOn(1050,2050)}""")
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{OUT}/portal-path-meadow.png')
        checks['extra']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          const monsters=s.pois.filter(p=>p.kind==='monster').length;
          // quest layout jump: claim a ready quest, compare panel height
          g.grant({level:99,counters:{kills:9999,dailyKills:9999,eliteKills:999,clears:99,gathers:999,events:999},claimedQuests:[]});
          s.questTab='sub'; s.showQuestPanel(); await sleep(400);
          const modal=document.getElementById('modal');
          const h1=modal?modal.getBoundingClientRect().height:0;
          const btn=document.querySelector('[data-claim]:not([disabled])');
          let claimed=null;
          if(btn){claimed=btn.dataset.claim; btn.click(); await sleep(500);}
          const modal2=document.getElementById('modal');
          const h2=modal2?modal2.getBoundingClientRect().height:0;
          return {monsters,h1:Math.round(h1),h2:Math.round(h2),claimed}}""")
        checks['errors']=errs
        await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    assert not checks['paths']['pondObstacle']
    assert all(p['arrived'] for p in checks['paths']['out']), checks['paths']
    assert checks['extra']['monsters']>=40, checks['extra']
    assert abs(checks['extra']['h1']-checks['extra']['h2'])<=2, checks['extra']
    assert not checks['errors']
    print('PASS')
asyncio.run(main())
