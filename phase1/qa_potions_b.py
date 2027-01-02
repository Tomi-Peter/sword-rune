import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path.home()/'workspace/sword-rune/phase1/dist'
label = sys.argv[2] if len(sys.argv) > 2 else 'after'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa/potions-b-v1-evidence'
qa.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1&potions={label}'
fails=[]
def check(name,ok,detail=''):
    print(('PASS' if ok else 'FAIL'),name,detail)
    if not ok: fails.append(name)

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(390,844),(360,740),(430,932),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        errors=[]; failed=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.on('requestfailed',lambda r:failed.append(r.url))
        page.goto(url,wait_until='domcontentloaded')
        page.wait_for_function('window.__game !== undefined',timeout=90000)
        page.wait_for_timeout(1500)
        if page.locator('#titleStart').is_visible():
            page.locator('#titleStart').click(); page.wait_for_timeout(500)
        page.evaluate('''window.__game.grant({level:200,gold:999999,essence:9999,hp:1,mp:1,autoHunt:false,
          consumables:{hpPotion:7,mpPotion:6,hpPotionL:5,cleansePotion:4}})''')
        page.evaluate('window.__game.showBag()'); page.wait_for_timeout(700)
        info=page.evaluate('''() => ({
          overflow:document.documentElement.scrollWidth-innerWidth,
          cells:[...document.querySelectorAll('[data-potion-cell]')].map(e=>e.dataset.potionCell),
          imgs:[...document.querySelectorAll('[data-potion-cell] img')].map(i=>({src:i.src.slice(0,30),nw:i.naturalWidth,nh:i.naturalHeight,cls:i.className})),
          svgs:document.querySelectorAll('[data-potion-cell] svg').length,
          chipImg:!!document.querySelector('[data-bag-chip="consumable"] img'),
          chipSvg:!!document.querySelector('[data-bag-chip="consumable"] svg'),
          nav:[...document.querySelectorAll('.nav-label')].map(e=>e.textContent)
        })''')
        print(w,h,info)
        check(f'{w} bag overflow',info['overflow']<=1,str(info['overflow']))
        check(f'{w} four potion cells',info['cells']==['hpPotion','mpPotion','hpPotionL','cleansePotion'],str(info['cells']))
        if label=='after':
            # frame + potion img per cell = 8 imgs, all loaded, no svg
            check(f'{w} potion imgs loaded',len(info['imgs'])==8 and all(i['nw']>0 for i in info['imgs']),str(info['imgs']))
            check(f'{w} no potion svg',info['svgs']==0)
            check(f'{w} filter chip img',info['chipImg'] and not info['chipSvg'])
        if w==390 and h==844:
            page.screenshot(path=str(qa/f'{label}-bag-all-390x844.png'))
        # potion filter
        page.locator('[data-bag-chip="consumable"]').click(); page.wait_for_timeout(500)
        filt=page.evaluate('''() => ({cells:document.querySelectorAll('[data-potion-cell]').length,
          overflow:document.documentElement.scrollWidth-innerWidth})''')
        check(f'{w} filter cells',filt['cells']==4,str(filt))
        check(f'{w} filter overflow',filt['overflow']<=1)
        if w==390 and h==844:
            page.screenshot(path=str(qa/f'{label}-bag-filter-390x844.png'))
            # detail for each potion, screenshot cleanse + hp
            for pid in ['hpPotion','mpPotion','hpPotionL','cleansePotion']:
                page.locator(f'[data-potion-cell="{pid}"]').click(); page.wait_for_timeout(400)
                d=page.evaluate('''() => ({open:document.getElementById('itemSheet').classList.contains('open'),
                  text:document.getElementById('itemSheet').innerText,
                  imgs:[...document.querySelectorAll('#itemSheet img')].map(i=>i.naturalWidth),
                  svgs:document.querySelectorAll('#itemSheet svg').length})''')
                print('detail',pid,d)
                check(f'detail {pid} open',d['open'])
                if label=='after':
                    check(f'detail {pid} img',len(d['imgs'])>=2 and all(x>0 for x in d['imgs']) and d['svgs']==0,str(d))
                if pid in ('hpPotion','cleansePotion'):
                    page.screenshot(path=str(qa/f'{label}-detail-{pid}-390x844.png'))
                page.locator('#itemSheetClose').click(); page.wait_for_timeout(200)
            # buy + use function: buy hp (7->8), use mp detail (mp 1 -> restored, 6->5)
            page.locator('[data-potion-cell="hpPotion"]').click(); page.wait_for_timeout(300)
            page.locator('#potionDetailBuy').click(); page.wait_for_timeout(400)
            st=page.evaluate('window.__game.state()')
            check('buy hpPotion 7->8',st['consumables']['hpPotion']==8,str(st['consumables']))
            page.locator('#itemSheetClose').click(); page.wait_for_timeout(200)
            page.locator('[data-potion-cell="mpPotion"]').click(); page.wait_for_timeout(300)
            page.locator('#potionDetailUse').click(); page.wait_for_timeout(400)
            st=page.evaluate('window.__game.state()')
            check('use mpPotion 6->5',st['consumables']['mpPotion']==5,str(st['consumables']))
            check('mp restored',st['mp']>1,str(st['mp']))
            page.locator('#itemSheetClose').click(); page.wait_for_timeout(200)
            # close modal, start battle for quickslot
            page.evaluate('''() => { const s=window.__game.scene; s.hideModal();
              s.potionCooldownUntil=0; s.save.hp=1; s.refreshPotionBtn();
              const poi=s.pois.find(p=>p.kind==='monster'&&p.alive); s.startBattle(poi); }''')
            page.wait_for_timeout(1200)
            q=page.evaluate('''() => { const b=document.getElementById('potionBtn');
              return {exists:!!b,text:b?b.innerText:'',imgs:b?[...b.querySelectorAll('img')].map(i=>i.naturalWidth):[],
              svgs:b?b.querySelectorAll('svg').length:-1,disabled:b?b.disabled:null,
              overflow:document.documentElement.scrollWidth-innerWidth}; }''')
            print('quickslot',q)
            check('quickslot exists',q['exists'])
            if label=='after':
                check('quickslot img loaded',len(q['imgs'])==1 and q['imgs'][0]>0 and q['svgs']==0,str(q))
            check('battle overflow',q['overflow']<=1)
            page.screenshot(path=str(qa/f'{label}-battle-quickslot-390x844.png'))
            # use quickslot (best = hpPotionL 5 -> 4, hp restored)
            before=page.evaluate('window.__game.state()')
            page.locator('#potionBtn').click(); page.wait_for_timeout(500)
            after=page.evaluate('window.__game.state()')
            print('quick use',before['consumables'],after['consumables'],before['hp'],after['hp'])
            check('quickslot use hpPotionL 5->4',after['consumables']['hpPotionL']==4)
            check('quickslot hp restored',after['hp']>before['hp'])
        check(f'{w} console errors 0',not errors,'; '.join(errors[:3]))
        check(f'{w} request failures 0',not failed,'; '.join(failed[:3]))
        page.close()
    browser.close()
print('FAILS',len(fails),fails)
sys.exit(1 if fails else 0)
