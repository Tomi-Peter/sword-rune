#!/usr/bin/env python3
"""G1-01~09 재작업 검증: 실제 상태 전이 + 다중 뷰포트 + 조작 영상."""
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
VIEWPORTS=[(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
results={'viewports':{},'errors':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for w,h in VIEWPORTS:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<h,device_scale_factor=2)
  pg=ctx.new_page();errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(URL+'?qa=1');pg.wait_for_timeout(1600)
  qa=json.loads(pg.evaluate("()=>document.getElementById('qa-result').textContent"))
  qa['errors']=errs
  results['viewports'][f'{w}x{h}']=qa
  if (w,h)==(390,844):
   pg.goto(URL);pg.wait_for_timeout(1400)
   pg.screenshot(path=str(OUT/'bag-g1-390x844.png'))
   pg.click('[data-f="potion"]');pg.wait_for_timeout(600)
   pg.screenshot(path=str(OUT/'bag-g1-potion-390x844.png'))
  if (w,h) in [(320,568),(430,932),(844,390)]:
   pg.goto(URL);pg.wait_for_timeout(1200)
   pg.screenshot(path=str(OUT/f'bag-g1-{w}x{h}.png'))
  ctx.close()
 # 조작 영상 390x844: 스크롤→선택→물약 필터→사용→전체→강화→장착→자동장착 미리보기 취소→적용→닫기/재열기
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2,
   record_video_dir=str(OUT/'video-tmp'),record_video_size={'width':390,'height':844})
 pg=ctx.new_page();errs=[]
 pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(URL);pg.wait_for_timeout(1500)
 pg.mouse.move(195,520)
 for _ in range(5):
  pg.mouse.wheel(0,220);pg.wait_for_timeout(240)
 pg.wait_for_timeout(500)
 pg.evaluate("()=>{const c=[...document.querySelectorAll('.cell')].find(e=>e.getBoundingClientRect().top>280&&e.getBoundingClientRect().bottom<620);c&&c.click()}")
 pg.wait_for_timeout(900)
 pg.click('[data-f="potion"]');pg.wait_for_timeout(900)
 pg.click('[data-act="use"]');pg.wait_for_timeout(1000)
 pg.click('[data-f="all"]');pg.wait_for_timeout(700)
 pg.evaluate("()=>{const c=document.querySelector('[data-uid=\"1\"]');c.scrollIntoView({block:'center'});c.click()}")
 pg.wait_for_timeout(800)
 pg.click('[data-act="enhance"]');pg.wait_for_timeout(1000)
 pg.click('[data-act="equip"]');pg.wait_for_timeout(1000)
 pg.click('[data-act="auto"]');pg.wait_for_timeout(1100)
 pg.screenshot(path=str(OUT/'bag-g1-auto-preview-390x844.png'))
 pg.click('#cfNo');pg.wait_for_timeout(800)
 pg.click('[data-act="auto"]');pg.wait_for_timeout(900)
 if pg.evaluate("()=>!document.getElementById('confirm').hidden"):
  pg.click('#cfYes');pg.wait_for_timeout(1000)
 pg.click('#closeBtn');pg.wait_for_timeout(900)
 pg.click('#reopen');pg.wait_for_timeout(1000)
 results['videoErrors']=errs
 video=pg.video
 ctx.close();b.close()
 if video:
  src=pathlib.Path(video.path());dst=OUT/'bag-g1-prototype-390x844.webm'
  src.replace(dst);results['video']=str(dst);results['videoBytes']=dst.stat().st_size
# 판정
def check(q):
 return {
  'G1-01 cnt': '150' not in q['cntText'] and q['cntText'].startswith('장비 64 · 물약 28'),
  'G1-02 filter detail': '체력 물약' in q['potionDetailName'],
  'G1-03 slot/check sync': q['slotPlus']==['+10','+9','+10','+8','+7','+10'] and q['equipChecks']==6
    and q['equip']['slotPlus']==q['equip']['expectedPlus'] and q['equip']['checks']==1,  # 무기 필터 내 장착 체크 1개
  'G1-04 state transitions': q['potionUse']['count']==q['potionUse']['expected']
    and q['potionBuy']['goldSpent']==60 and q['enhance']['plus']==q['enhance']['expected']
    and q['enhance']['goldSpent']==q['enhance']['expectedGold']
    and q['equip']['equippedUid']==q['equip']['expected']
    and q['decompose']['removed'] and q['decompose']['essGain']==q['decompose']['expectedYield']
    and q['autoPreviewShown'] and q['autoCancelNoChange'] and q['autoApplied']
    and q['bulkCancelNoChange'],
  'G1-05 potion actions': q['potionNoDecompose'],
  'G1-06 close/reopen': q['detailClosed'] and q['modalClosed'] and q['modalReopened'],
  'G1-08 touch>=44': q['minTouch']>=44,
  'scroll fixed': q['scrollable'] and q['fixedStay'] and q['scrollPreservedOnSelect'],
  'overflow/broken/errors': q['overflowX']==0 and q['brokenImages']==0 and not q['errors'],
 }
results['checks']={k:check(v) for k,v in results['viewports'].items()}
ok=all(all(c.values()) for c in results['checks'].values()) and not results['videoErrors'] and results.get('videoBytes',0)>10000
results['verdict']='PASS' if ok else 'FAIL'
(OUT/'g1-qa-result.json').write_text(json.dumps(results,ensure_ascii=False,indent=1))
for k,c in results['checks'].items(): print(k,c)
print('video',results.get('videoBytes'),'errors',results['videoErrors'])
print(results['verdict'])
sys.exit(0 if ok else 1)
