#!/usr/bin/env python3
import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1'
QA=BASE/'qa/bag-scroll';QA.mkdir(parents=True,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[];results={}
def check(n,ok,d=''):
 print('PASS' if ok else 'FAIL',n,d,flush=True);results[n]={'ok':bool(ok),'detail':str(d)[:500]}
 if not ok:fails.append(n)
FIX="""()=>{const defs=['sword1','sword2','staff1','bow1','citadelHelm','citadelArmor','citadelBoots','citadelRing','citadelNeck'];
 const items=Array.from({length:60},(_,i)=>({uid:'b'+i,defId:defs[i%defs.length],plus:i%11}));
 window.__game.grant({level:60,gold:999999,essence:9999,items,equipped:{weapon:'b0'}});
 window.__game.scene.showBagPanel();}"""
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in [(390,844),(360,780),(320,568)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  pg=ctx.new_page();errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL);pg.wait_for_timeout(3000)
  pg.evaluate("()=>document.body.classList.remove('title-on')")
  pg.evaluate(FIX);pg.wait_for_timeout(600)
  m=pg.evaluate("""()=>{const b=document.getElementById('modalBody');return{sh:b.scrollHeight,ch:b.clientHeight,cells:document.querySelectorAll('.invCell').length,overflowX:document.documentElement.scrollWidth-innerWidth}}""")
  check(f'bag scrollable {w}',m['sh']>m['ch'] and m['cells']>=55,m)
  # programmatic scroll then select a lower cell -> re-render must preserve
  pg.evaluate("()=>{document.getElementById('modalBody').scrollTop=400}")
  pg.wait_for_timeout(300)
  before=pg.evaluate("()=>document.getElementById('modalBody').scrollTop")
  pg.evaluate("""()=>{const c=[...document.querySelectorAll('.invCell')].find(e=>e.getBoundingClientRect().top>200&&e.getBoundingClientRect().bottom<innerHeight-90);c&&c.click()}""")
  pg.wait_for_timeout(600)
  after=pg.evaluate("()=>document.getElementById('modalBody').scrollTop")
  check(f'scroll preserved on select {w}',before>200 and abs(after-before)<=8,{'before':before,'after':after})
  # touch swipe scroll
  pg.evaluate("()=>{document.getElementById('modalBody').scrollTop=0}")
  pg.wait_for_timeout(200)
  cdp=ctx.new_cdp_session(pg)
  for typ,y in [('touchStart',int(h*0.75)),('touchMove',int(h*0.55)),('touchMove',int(h*0.35)),('touchEnd',int(h*0.35))]:
   cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':w//2,'y':y,'id':1}] if typ!='touchEnd' else []})
   pg.wait_for_timeout(120)
  pg.wait_for_timeout(500)
  st=pg.evaluate("()=>document.getElementById('modalBody').scrollTop")
  check(f'touch swipe scrolls {w}',st>50,{'scrollTop':st})
  check(f'no pageerror {w}',not errs,errs)
  pg.screenshot(path=str(QA/f'bag-scroll-{w}x{h}.png'))
  ctx.close()
 b.close()
(QA/'SUMMARY.json').write_text(json.dumps({'fails':fails,'results':results},ensure_ascii=False,indent=1))
print('FAIL',len(fails),fails)
sys.exit(1 if fails else 0)
