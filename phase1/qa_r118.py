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
    for w,h,tag in [(390,844,'390x844'),(390,720,'390x720')]:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(900)
        pg.evaluate("""()=>{const s=window.__game.scene; Object.assign(s.save,{level:150,autoHunt:false}); s.mapTab='world'; s.showFullMap();}""")
        pg.wait_for_timeout(600)
        info=pg.evaluate("""()=>{const wrap=document.querySelector('.mapWrap.world');
          const nodes=[...document.querySelectorAll('.mapNode')];
          const detail=document.querySelector('.mapDetail').getBoundingClientRect();
          const modal=document.querySelector('#modal').getBoundingClientRect();
          return {nodes:nodes.length, scrollH:wrap.scrollHeight, clientH:wrap.clientHeight,
            scrollMax:wrap.scrollHeight-wrap.clientHeight, scrollTop:wrap.scrollTop,
            overflowY:getComputedStyle(wrap).overflowY, overflowX:wrap.scrollWidth-wrap.clientWidth,
            detailIn:detail.bottom<=modal.bottom+1,
            labels:nodes.map(n=>n.querySelector('.mapNodeLabel').innerText.replace(/\\s+/g,' '))};}""")
        print(tag,info)
        check(f'{tag} 13 nodes',info['nodes']==13)
        check(f'{tag} scrollable',info['scrollMax']>200 and info['overflowY']=='auto',str(info['scrollMax']))
        check(f'{tag} no h-overflow',info['overflowX']<=1)
        check(f'{tag} detail fixed in modal',info['detailIn'])
        pg.screenshot(path=str(qa/f'worldmap-r118-{tag}-scroll.png'))
        pg.evaluate("()=>{document.querySelector('.mapWrap.world').scrollTop=99999}")
        pg.wait_for_timeout(400)
        bottom=pg.evaluate("()=>{const w=document.querySelector('.mapWrap.world');return w.scrollTop>200}")
        check(f'{tag} can scroll to bottom',bottom)
        pg.screenshot(path=str(qa/f'worldmap-r118-{tag}-bottom.png'))
        check(f'{tag} console 0',not errs,';'.join(errs[:3]))
        pg.close()
    b.close()
print('FAILS',fails)
raise SystemExit(1 if fails else 0)
