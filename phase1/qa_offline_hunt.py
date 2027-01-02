import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8811),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e:errs.append(str(e)))
        await page.goto('http://127.0.0.1:8811/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(400)
        checks['before']=await page.evaluate("""()=>{const g=window.__game,s=g.scene;
          g.grant({level:10,exp:0,gold:100,autoHunt:true,quest:'done',lighthouseLit:true});
          const st=s.stats(); s.save.hp=st.maxHp; s.save.mp=st.maxMp;
          return {gold:s.save.gold,kills:s.save.counters.kills||0,level:s.save.level}}""")
        await page.evaluate("window.__game.setOfflineHuntHours(2)")
        await page.wait_for_timeout(400)
        checks['modal']=await page.evaluate("""()=>({title:document.getElementById('modalTitle').textContent,
          body:document.getElementById('modalBody').textContent.slice(0,200),
          claim:!!document.getElementById('offlineClaim')})""")
        await page.screenshot(path=f'{OUT}/offline-hunt-r101.png')
        await page.locator('#offlineClaim').click(); await page.wait_for_timeout(400)
        checks['after']=await page.evaluate("""()=>{const s=window.__game.scene;
          return {gold:s.save.gold,kills:s.save.counters.kills||0,level:s.save.level,
            pending:s.offlinePendingMs,items:s.save.items.length,
            modalOpen:document.getElementById('modal').style.display}}""")
        # double claim guard: re-trigger with no pending does not pay again
        await page.evaluate("window.__game.scene.checkIdleSettlement()"); await page.wait_for_timeout(300)
        checks['after2']=await page.evaluate("()=>window.__game.scene.save.gold")
        # skill tree bottom-up: tier1 (capstone/passive) above tier0, branch label below root
        await page.evaluate("()=>{const s=window.__game.scene;s.heroTab='skill';s.showHeroPanel()}")
        await page.wait_for_timeout(400)
        checks['tree']=await page.evaluate("""()=>{
          const branch=document.querySelector('.treeBranch.branch0');
          const nodes=[...branch.querySelectorAll('.treeNode')].map(n=>({tier:n.dataset.tier,y:n.getBoundingClientRect().top,name:n.textContent.trim().slice(0,12)}));
          const label=branch.querySelector('.treeBranchName').getBoundingClientRect().top;
          const header=document.querySelector('.skillTop').textContent;
          return {nodes,labelY:label,header}}""")
        await page.screenshot(path=f'{OUT}/skilltree-bottomup-r101.png')
        checks['errors']=errs; await b.close()
    print(json.dumps(checks,ensure_ascii=False))
    assert checks['modal']['claim'] and '오프라인 자동사냥' in checks['modal']['title'], checks['modal']
    assert checks['after']['gold']>checks['before']['gold'], checks
    assert checks['after']['kills']>0 and checks['after']['pending']==0, checks['after']
    assert checks['after2']==checks['after']['gold'], checks
    nodes=checks['tree']['nodes']
    assert nodes[0]['tier']=='1' and nodes[-1]['tier']=='0' and nodes[0]['y']<nodes[-1]['y'], nodes
    assert checks['tree']['labelY']>nodes[-1]['y'], checks['tree']
    assert '아래에서 위로' in checks['tree']['header']
    assert not checks['errors'], checks['errors']
    print('PASS')
asyncio.run(main())
