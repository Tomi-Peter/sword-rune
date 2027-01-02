import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8798),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8798/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        # 1) fresh quest=talk: auto ON must head to Ria (npc), not a monster
        checks['talk']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const s=window.__game.scene;
          document.getElementById('autoHuntHud').click(); await sleep(600);
          const qt=s.questPriorityTarget();
          return {quest:s.save.quest,targetKind:qt?.kind,questMove:s.questMove,
                  moveTarget:s.moveTarget,hero:{x:Math.round(s.hero.x),y:Math.round(s.hero.y)},
                  target:qt?{x:qt.x,y:qt.y}:null,inBattle:s.inBattle,dialogueOpen:s.dialogueOpen,interactWait:s.interactWait}}""")
        await page.screenshot(path=f'{OUT}/quest-first-talk.png')
        # 2) done + forest uncleared, in meadow: target is portal, not nearby monster
        checks['portal']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.grant({level:20,quest:'done',lighthouseLit:true,clearedBosses:{}});
          s.moveTarget=null;s.questMove=false;s.interactWait=false;s.dialogueOpen=false;
          g.teleport(430,1010); await sleep(700);
          const qt=s.questPriorityTarget();
          return {targetKind:qt?.kind,questMove:s.questMove,moveTarget:s.moveTarget,inBattle:s.inBattle}}""")
        # 3) in forest, boss uncleared: target is boss; passing a monster must not start battle
        checks['boss']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.travel('forest'); await sleep(300);
          const mon=s.pois.find(p=>p.kind==='monster'&&p.regionId==='forest'&&p.alive);
          g.teleport(mon.x,mon.y+50); s.moveTarget=null;s.questMove=false;
          await sleep(900);
          const qt=s.questPriorityTarget();
          return {targetKind:qt?.kind,targetRegion:qt?.regionId,inBattle:s.inBattle,
                  moveTarget:s.moveTarget}}""")
        await page.screenshot(path=f'{OUT}/quest-first-boss.png')
        # 4) all cleared: no quest target, plain auto-hunt resumes
        checks['cleared']=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const g=window.__game,s=g.scene;
          g.grant({clearedBosses:{forest:true,desert:true,snow:true,dungeon:true,canyon:true,ruins:true}});
          s.moveTarget=null;s.questMove=false;s.interactWait=false;
          await sleep(700);
          return {target:s.questPriorityTarget(),moveTarget:s.moveTarget,inBattle:s.inBattle}}""")
        checks['errors']=errs
        await b.close()
    bad=[]
    t=checks['talk']
    if t['targetKind']!='npc' or not (t['questMove'] or t['dialogueOpen'] or t['interactWait']): bad.append('talk not npc-first')
    if checks['portal']['targetKind']!='portal': bad.append('portal target wrong')
    if checks['boss']['targetKind']!='boss' or checks['boss']['inBattle']: bad.append('boss target/battle wrong')
    if checks['cleared']['target'] is not None: bad.append('cleared should have no quest target')
    if errs: bad.append('errors '+str(errs[:3]))
    checks['summary']={'bad':bad}
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    json.dump(checks,open(f'{OUT}/quest-first-results.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
