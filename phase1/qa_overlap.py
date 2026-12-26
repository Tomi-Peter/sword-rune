import asyncio, os
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa')
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(proxy={'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}) if os.environ.get('https_proxy') else await pw.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844})
        page=await ctx.new_page(); errs=[]
        page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        page.on('pageerror',lambda e: errs.append(str(e)))
        await page.goto('http://127.0.0.1:8793/?qa=1')
        await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.evaluate('localStorage.clear()'); await page.reload()
        await page.wait_for_function('window.__game!==undefined',timeout=60000)
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{OUT}/overlap-title.png')
        if await page.locator('#titleStart').is_visible(): await page.locator('#titleStart').click()
        await page.wait_for_timeout(800)
        # setup: desert, companions, fps on, near skeleton poi
        await page.evaluate("""() => { const g=window.__game, s=g.scene;
          g.grant({level:12, hp:999, mp:99, gold:3927, essence:189, quest:'done', showFps:true,
            lighthouseLit:true, clearedBosses:{forest:true},
            companions:{ria:{recruited:true,deployed:true,plus:0,hp:999},
                        kai:{recruited:true,deployed:true,plus:0,hp:999},
                        somi:{recruited:true,deployed:true,plus:0,hp:999}}});
          s.applyQuality(); g.travel('desert');
          const poi=s.pois.find(p=>p.kind==='monster'&&p.regionId==='desert');
          g.teleport(poi.x, poi.y+60); s.cameras.main.centerOn(poi.x, poi.y+60);
        }""")
        await page.wait_for_timeout(2500)
        st=await page.evaluate('window.__game.state()')
        print('inBattle',st['inBattle'],'region',await page.evaluate('window.__game.region()'))
        await page.screenshot(path=f'{OUT}/overlap-battle.png')
        boxes=await page.evaluate("""() => { const r=id=>{const e=document.getElementById(id); if(!e) return null;
          const b=e.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),disp:getComputedStyle(e).display}};
          return {fps:r('fpsMeter'),profile:r('profile'),gold:r('goldPill'),minimap:r('minimap'),
                  region:r('regionLabel'),atb:r('atbWrap'),toast:r('toast'),btns:r('battleBtns'),left:r('battleLeft')}; }""")
        print(boxes)
        ov=await page.evaluate("""() => { const ids=['profile','goldPill','minimap','regionLabel','atbWrap','battleBtns','battleLeft','fpsMeter','nav'];
          const rs=ids.map(id=>{const e=document.getElementById(id);const b=e.getBoundingClientRect();
            return {id,x:b.x,y:b.y,r:b.right,b:b.bottom,vis:getComputedStyle(e).display!=='none'&&b.width>0}});
          const out=[]; for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i],c=rs[j];
            if(a.vis&&c.vis&&a.x<c.r-2&&c.x<a.r-2&&a.y<c.b-2&&c.y<a.b-2) out.push(a.id+' x '+c.id);} return out; }""")
        print('DOM overlaps',ov)
        await page.set_viewport_size({'width':844,'height':390}); await page.wait_for_timeout(2600)
        await page.screenshot(path=f'{OUT}/overlap-battle-landscape.png')
        await page.set_viewport_size({'width':390,'height':844}); await page.wait_for_timeout(800)
        # menus
        await page.evaluate('window.__game.scene.endBattleCleanup()')
        await page.wait_for_timeout(600)
        for nav,name in [('hero','hero'),('party','party'),('quest','quest')]:
            await page.locator(f'[data-nav="{nav}"]').click(); await page.wait_for_timeout(700)
            await page.screenshot(path=f'{OUT}/overlap-menu-{name}.png')
        await page.locator('#modalClose').click(); await page.wait_for_timeout(400)
        await page.locator('#minimap').click(); await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/overlap-fullmap.png')
        await page.locator('#fullMapTravel').click(); await page.wait_for_timeout(700)
        await page.screenshot(path=f'{OUT}/overlap-menu-map.png')
        print('errors',errs[:5])
        await b.close()
asyncio.run(main())
