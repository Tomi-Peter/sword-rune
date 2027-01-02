import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]
def check(n,c,d=''):
    print(('PASS' if c else 'FAIL'),n,d)
    if not c: fails.append(n)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h,tag in [(390,844,'390x844'),(390,720,'390x720'),(844,390,'844x390')]:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(900)
        pg.evaluate("""()=>{const s=window.__game.scene; Object.assign(s.save,{level:150,autoHunt:false}); s.mapTab='world'; s.showFullMap();}""")
        pg.wait_for_timeout(600)
        info=pg.evaluate("""()=>{const wrap=document.querySelector('.mapWrap.world');
          const inner=document.querySelector('.worldMapInner');
          const cv=document.querySelector('#worldMap');
          const nodes=[...document.querySelectorAll('.mapNode')];
          const ir=inner.getBoundingClientRect(), cr=cv.getBoundingClientRect();
          const detail=document.querySelector('.mapDetail').getBoundingClientRect();
          const modal=document.querySelector('#modal').getBoundingClientRect();
          const tops=nodes.map(n=>n.offsetTop).sort((a,b)=>a-b);
          const gaps=tops.slice(1).map((t,i)=>t-tops[i]);
          const labelOverflow=nodes.some(n=>{const l=n.querySelector('.mapNodeLabel').getBoundingClientRect();
            return l.left<ir.left-1||l.right>ir.right+1;});
          return {nodes:nodes.length, innerW:ir.width, innerH:ir.height,
            innerRatio:ir.width/ir.height, backingRatio:cv.width/cv.height,
            scaleX:cr.width/1080, scaleY:cr.height/3024,
            scrollMax:wrap.scrollHeight-wrap.clientHeight,
            overflowY:getComputedStyle(wrap).overflowY, overflowX:wrap.scrollWidth-wrap.clientWidth,
            detailIn:detail.bottom<=modal.bottom+1, minGap:Math.min(...gaps),
            labelOverflow};}""")
        print(tag,info)
        check(f'{tag} 13 nodes',info['nodes']==13)
        check(f'{tag} inner ratio 5/14',abs(info['innerRatio']-5/14)<0.002,str(info['innerRatio']))
        check(f'{tag} backing ratio 5/14',abs(info['backingRatio']-5/14)<0.002,str(info['backingRatio']))
        check(f'{tag} uniform x/y scale',abs(info['scaleX']-info['scaleY'])<0.001,
              f"{info['scaleX']:.4f}/{info['scaleY']:.4f}")
        check(f'{tag} scrollable',info['scrollMax']>200 and info['overflowY']=='auto',str(info['scrollMax']))
        check(f'{tag} no h-overflow',info['overflowX']<=1)
        check(f'{tag} labels inside',not info['labelOverflow'])
        check(f'{tag} detail in modal',info['detailIn'])
        pg.evaluate("()=>{document.querySelector('.mapWrap.world').scrollTop=0}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(qa/f'worldmap-r119-{tag}-top.png'))
        pg.evaluate("()=>{const w=document.querySelector('.mapWrap.world');w.scrollTop=(w.scrollHeight-w.clientHeight)/2}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(qa/f'worldmap-r119-{tag}-middle.png'))
        pg.evaluate("()=>{document.querySelector('.mapWrap.world').scrollTop=99999}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(qa/f'worldmap-r119-{tag}-bottom.png'))
        check(f'{tag} console 0',not errs,';'.join(errs[:3]))
        if tag=='844x390':
            check('landscape map width capped',info['innerW']<=342,str(info['innerW']))
        # region map + minimap pilot checks
        pg.evaluate("""()=>{const s=window.__game.scene; s.mapTab='region'; s.showFullMap();}""")
        pg.wait_for_timeout(500)
        rinfo=pg.evaluate("""()=>{const cv=document.querySelector('#regionMap');
          const wrap=document.querySelector('.mapWrap.region');
          const modal=document.querySelector('#modal').getBoundingClientRect();
          const wr=wrap.getBoundingClientRect();
          return {backing:cv.width/cv.height, css:wr.width/wr.height,
            markers:document.querySelectorAll('.mapPoi').length,
            player:!!document.querySelector('.mapPlayer'),
            entrance:!!document.querySelector('.mapEntrance'),
            inModal:wr.bottom<=modal.bottom+1&&wr.top>=modal.top-1};}""")
        print(tag,'region',rinfo)
        check(f'{tag} region ratio match',abs(rinfo['backing']-rinfo['css'])<0.02)
        check(f'{tag} region markers/player/entrance',rinfo['markers']>0 and rinfo['player'] and rinfo['entrance'])
        check(f'{tag} region in modal',rinfo['inModal'])
        pg.screenshot(path=str(qa/f'regionmap-r119-{tag}.png'))
        pg.evaluate("""()=>{window.__game.scene.hideModal();}""")
        pg.wait_for_timeout(300)
        pg.click('#minimap'); pg.wait_for_timeout(500)
        check(f'{tag} minimap opens region map',
              pg.evaluate("()=>!!document.querySelector('.mapWrap.region')"))
        pg.close()
    b.close()
print('FAILS',fails)
raise SystemExit(1 if fails else 0)
