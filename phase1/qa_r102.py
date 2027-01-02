import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8812),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8812/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1500)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(2500)
        checks['bots']=await page.evaluate("""()=>{const s=window.__game.scene;
          return {remotes:s.remoteSprites.size,
            names:(s.online.snapshot?.worldPlayers||[]).map(p=>p.name)}}""")
        # menu height 70%
        await page.evaluate("()=>window.__game.scene.showQuestPanel()"); await page.wait_for_timeout(400)
        checks['menu']=await page.evaluate("""()=>{const m=document.getElementById('modal');
          return {h:m.getBoundingClientRect().height, vh:innerHeight,
            ratio:m.getBoundingClientRect().height/innerHeight}}""")
        # maps hi-res
        await page.evaluate("()=>{const s=window.__game.scene;s.mapTab='world';s.showFullMap()}")
        await page.wait_for_timeout(500)
        checks['world']=await page.evaluate("""()=>{const c=document.getElementById('worldMap');
          return c?{w:c.width,h:c.height}:null}""")
        await page.screenshot(path=f'{OUT}/worldmap-r102.png')
        await page.evaluate("()=>{const s=window.__game.scene;s.mapTab='region';s.showFullMap()}")
        await page.wait_for_timeout(500)
        checks['region']=await page.evaluate("""()=>{const c=document.getElementById('regionMap');
          const mm=document.getElementById('minimap');
          return {region:c?c.width:0,minimap:mm.width}}""")
        await page.screenshot(path=f'{OUT}/regionmap-r102.png')
        # somi single in battle
        checks['somi']=await page.evaluate("""async()=>{const g=window.__game,s=g.scene;
          s.hideModal();
          g.grant({level:25,quest:'done',lighthouseLit:true});
          s.save.companions.ria={recruited:true,deployed:true,plus:0,hp:9999};
          s.save.companions.somi={recruited:true,deployed:true,plus:0,hp:9999};
          s.refreshFollowers();
          const fieldPet=s.pet.visible;
          const poi=s.pois.find(p=>p.kind==='monster'&&p.alive);
          s.startBattle(poi);
          await new Promise(r=>setTimeout(r,600));
          return {fieldPet,petInBattle:s.pet.visible,
            somiAllies:s.allies.filter(a=>a.id==='somi').length,
            allies:s.allies.map(a=>a.id)}}""")
        await page.screenshot(path=f'{OUT}/battle-somi-r102.png')
        checks['errors']=errs; await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    assert checks['bots']['remotes']==0, checks['bots']
    assert abs(checks['menu']['ratio']-0.70)<0.02, checks['menu']
    assert checks['world']=={'w':2160,'h':2880}, checks['world']
    assert checks['region']=={'region':1560,'minimap':376}, checks['region']
    assert checks['somi']['fieldPet'] and not checks['somi']['petInBattle'] and checks['somi']['somiAllies']==1, checks['somi']
    assert not checks['errors'], checks['errors']
    print('PASS')
asyncio.run(main())
