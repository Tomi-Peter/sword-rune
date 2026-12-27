import asyncio, functools, http.server, json, os, threading
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); ROOT=os.path.join(os.path.dirname(__file__),'..','deploy')
MEASURE="""()=>{const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();
  return {x:Math.round(b.x),y:Math.round(b.y),r:Math.round(b.right),b:Math.round(b.bottom),
          w:Math.round(b.width),h:Math.round(b.height),vis:getComputedStyle(e).display!=='none'&&b.width>0}};
 const skills=[...document.querySelectorAll('.skillBtn')].map(btn=>{const bb=btn.getBoundingClientRect();
   const parts=[...btn.querySelectorAll('.nm,.mp')].map(e=>{const b=e.getBoundingClientRect();
     return {text:e.textContent,w:Math.round(b.width),inside:b.left>=bb.left-1&&b.right<=bb.right+1&&b.top>=bb.top-1&&b.bottom<=bb.bottom+1,
             clipped:e.scrollWidth>e.clientWidth+1}}); 
   return {id:btn.id,w:Math.round(bb.width),h:Math.round(bb.height),parts}});
 return {atb:r('atbWrap'),toast:r('toast'),nav:r('nav'),battleLeft:r('battleLeft'),battleBtns:r('battleBtns'),
   autoBtnExists:!!document.getElementById('autoBtn'),
   atbBg:getComputedStyle(document.getElementById('atbWrap')).backgroundColor,
   toastText:document.getElementById('toast').textContent,skills}}"""
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8796),functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start(); checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        for w,h in [(390,844),(390,720),(360,640),(320,568),(844,390)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
            page=await ctx.new_page(); errs=[]
            page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
            page.on('pageerror',lambda e:errs.append(str(e)))
            await page.goto('http://127.0.0.1:8796/?qa=1'); await page.wait_for_function('window.__game!==undefined',timeout=60000)
            await page.evaluate('localStorage.clear()'); await page.reload()
            await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(900)
            if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
            await page.wait_for_timeout(500)
            await page.evaluate("""()=>{const g=window.__game,s=g.scene;
              g.grant({level:32,hp:9999,mp:99,gold:9999,essence:99,quest:'done',lighthouseLit:true,
                clearedBosses:{forest:true},
                companions:{ria:{recruited:true,deployed:true,plus:0,hp:9999},
                            kai:{recruited:true,deployed:true,plus:0,hp:9999},
                            somi:{recruited:true,deployed:true,plus:0,hp:9999}}});
              g.travel('desert');
              const poi=s.pois.find(p=>p.kind==='monster'&&p.regionId==='desert');
              g.teleport(poi.x,poi.y+60); s.cameras.main.centerOn(poi.x,poi.y+60);}""")
            await page.wait_for_timeout(1200)
            # unified auto: one HUD button toggles hunt + battle auto together
            auto=await page.evaluate("""async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const s=window.__game.scene,btn=document.getElementById('autoHuntHud');
              const before={hunt:s.save.autoHunt,battle:s.autoBattle,text:btn.textContent};
              btn.click(); await sleep(200);
              const on={hunt:s.save.autoHunt,battle:s.autoBattle,saveAuto:s.save.autoBattle,text:btn.textContent};
              btn.click(); await sleep(200);
              const off={hunt:s.save.autoHunt,battle:s.autoBattle,saveAuto:s.save.autoBattle,text:btn.textContent};
              btn.click(); await sleep(200);
              return {before,on,off,final:{hunt:s.save.autoHunt,battle:s.autoBattle}}}""")
            await page.wait_for_timeout(600)
            tag=f'{w}x{h}'
            checks[tag]={'inBattle':await page.evaluate('window.__game.scene.inBattle'),
                         'auto':auto,'measure':await page.evaluate(MEASURE),'errors':errs}
            await page.screenshot(path=f'{OUT}/battle-popup-{tag}.png')
            await ctx.close()
        await b.close()
    bad=[]
    for tag,v in checks.items():
        m=v['measure']
        if not v['inBattle']: bad.append(tag+' not in battle')
        if m['autoBtnExists']: bad.append(tag+' separate autoBtn still exists')
        a=v['auto']
        if not (a['on']['hunt'] and a['on']['battle']): bad.append(tag+' auto ON not unified '+str(a))
        if a['off']['hunt'] or a['off']['battle']: bad.append(tag+' auto OFF not unified '+str(a))
        if m['atb']['x']>16 or m['atb']['y']>130: bad.append(tag+f" atb not top-left {m['atb']}")
        if m['toast']['vis'] and m['toast']['b']<m['nav']['y']-90: bad.append(tag+f" toast not near bottom {m['toast']}")
        for sk in m['skills']:
            for part in sk['parts']:
                if not part['inside'] or part['clipped']: bad.append(tag+f" skill text clipped {sk['id']} {part}")
        if v['errors']: bad.append(tag+' errors '+str(v['errors'][:3]))
    checks['summary']={'bad':bad}
    print(json.dumps(checks,ensure_ascii=False,indent=1))
    json.dump(checks,open(f'{OUT}/battle-popup-results.json','w'),ensure_ascii=False,indent=1)
asyncio.run(main())
