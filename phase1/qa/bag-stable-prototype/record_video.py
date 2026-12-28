#!/usr/bin/env python3
import functools,http.server,json,pathlib,sys,threading
sys.path.insert(0,str(pathlib.Path.home()/'.local/lib/python3.12/site-packages'))
from playwright.sync_api import sync_playwright
BASE=pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
OUT=BASE/'bag-stable-prototype'
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(BASE)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/bag-stable-prototype/index.html'
results={}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();errs=[]
 pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL);pg.wait_for_timeout(1400)
 results['hud']=pg.evaluate("()=>({who:document.querySelector('.hud .who').textContent.trim().slice(0,40),hp:!!document.querySelector('.bar.hp'),mp:!!document.querySelector('.bar.mp'),cur:document.querySelector('.hud .cur').textContent.trim()})")
 results['cells']=pg.evaluate("()=>document.querySelectorAll('.cell').length")
 results['equipChecks']=pg.evaluate("()=>document.querySelectorAll('.eqcheck').length")
 pg.screenshot(path=str(OUT/'bag-stable-390x844.png'))
 # scroll grid only (touch swipe x2)
 pg.mouse.move(195,520)
 for _ in range(6):
  pg.mouse.wheel(0,220);pg.wait_for_timeout(260)
 pg.wait_for_timeout(600)
 results['scrollTop']=pg.evaluate("()=>document.getElementById('gridwrap').scrollTop")
 # select a visible cell
 pg.evaluate("()=>{const c=[...document.querySelectorAll('.cell')].find(e=>e.getBoundingClientRect().top>260&&e.getBoundingClientRect().bottom<640);c&&c.click()}")
 pg.wait_for_timeout(900)
 # weapon filter
 pg.click('[data-f="weapon"]');pg.wait_for_timeout(900)
 results['weaponCells']=pg.evaluate("()=>document.querySelectorAll('.cell').length")
 # potion filter + select + use
 pg.click('[data-f="potion"]');pg.wait_for_timeout(900)
 results['potionCells']=pg.evaluate("()=>document.querySelectorAll('.cell').length")
 pg.screenshot(path=str(OUT/'bag-stable-potion-390x844.png'))
 pg.evaluate("()=>document.querySelectorAll('.cell')[1].click()");pg.wait_for_timeout(700)
 pg.click('[data-act="use"]');pg.wait_for_timeout(1100)
 # all + sort power + auto equip
 pg.click('[data-f="all"]');pg.wait_for_timeout(700)
 pg.select_option('#sortSel','power');pg.wait_for_timeout(900)
 pg.click('[data-act="auto"]');pg.wait_for_timeout(1200)
 results['overflowX']=pg.evaluate("()=>document.documentElement.scrollWidth-innerWidth")
 results['navSelected']=pg.evaluate("()=>document.querySelector('.nav .on .nav-label').textContent")
 results['errors']=errs
 video=pg.video
 ctx.close();b.close()
 if video:
  src=pathlib.Path(video.path())
  dst=OUT/'bag-stable-prototype-390x844.webm'
  src.replace(dst)
  results['video']=str(dst);results['videoBytes']=dst.stat().st_size
print(json.dumps(results,ensure_ascii=False,indent=1))
(OUT/'video-result.json').write_text(json.dumps(results,ensure_ascii=False,indent=1))
ok=(results['cells']==68 and results['equipChecks']==6 and results['potionCells']==4
    and results['scrollTop']>50 and results['overflowX']==0 and not errs and results.get('videoBytes',0)>10000)
print('PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
