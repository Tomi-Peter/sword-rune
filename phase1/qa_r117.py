import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]
def check(n,c,d=''):
    print(('PASS' if c else 'FAIL'),n,d)
    if not c: fails.append(f'{n} {d}')
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h,tag in [(390,844,'390x844'),(390,720,'390x720'),(360,640,'360x640')]:
        pg=b.new_page(viewport={'width':w,'height':h}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto(url); pg.wait_for_function('window.__game!==undefined',timeout=60000); pg.wait_for_timeout(900)
        # mid-progress save: root maxed, branches learned, bottleneck available, top locked
        pg.evaluate("""() => { const s=window.__game.scene;
          const act=Object.keys(s.save.skillLevels);
          Object.assign(s.save,{level:60,gold:50000,autoHunt:false,advanced:{swordsman:true},advanced2:{}});
          s.save.skillLevels={};
          const ids=[...document.querySelectorAll('[data-skill-node]')].map(e=>e.dataset.skillNode);
          s.heroTab='skill'; s.showHeroPanel(); }""")
        pg.wait_for_timeout(400)
        # learn by tier order via node ids from DOM rows
        pg.evaluate("""() => { const s=window.__game.scene;
          const nodes=[...document.querySelectorAll('.skillTreeCanvas [data-skill-node]')]
            .map(e=>({id:e.dataset.skillNode,tier:+e.dataset.tier}));
          const lv={}; nodes.filter(n=>n.tier<=1).forEach(n=>lv[n.id]=3);
          nodes.filter(n=>n.tier===2).forEach((n,i)=>lv[n.id]=i+1);
          s.save.skillLevels=lv;
          s.skillSel=nodes.find(n=>n.tier===3).id; s.showHeroPanel(); }""")
        pg.wait_for_timeout(500)
        info=pg.evaluate("""() => {
          const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
          const modal=q('#modal').getBoundingClientRect(), body=q('#modalBody');
          const detail=q('.skillDetail2').getBoundingClientRect();
          const tree=q('#skillTreeScroll'), cta=q('.skillCta').getBoundingClientRect();
          const tiles=qa('.skillTreeCanvas .treeNode2').map(e=>e.getBoundingClientRect());
          const rows={}; qa('.skillTreeCanvas .treeNode2').forEach(e=>{const r=e.dataset.tier;(rows[r]=rows[r]||[]).push(e.getBoundingClientRect())});
          const rowC=Object.keys(rows).sort((a,b)=>a-b).map(r=>rows[r][0].top+rows[r][0].height/2);
          const pitches=rowC.slice(1).map((y,i)=>Math.abs(rowC[i]-y));
          const lines=qa('.treeLine');
          return {modalH:modal.height, vh:innerHeight, detailH:detail.height,
            ctaH:cta.height, ctaBottom:cta.bottom, modalBottom:modal.bottom,
            bodyScroll:body.scrollHeight-body.clientHeight,
            bodyOverflowX:body.scrollWidth-body.clientWidth,
            treeOverflowX:tree.scrollWidth-tree.clientWidth,
            tileW:tiles[0].width, tileH:tiles[0].height,
            tileSame:tiles.every(t=>Math.abs(t.width-tiles[0].width)<=1&&Math.abs(t.height-tiles[0].height)<=1),
            nodes:tiles.length, pitches:pitches.map(p=>Math.round(p)),
            lines:lines.length, lineCls:[...new Set(lines.map(l=>l.getAttribute('class')))],
            curves:lines.filter(l=>/[CQ]/.test(l.getAttribute('d'))).length,
            lockEmoji:document.body.innerText.includes('\\u{1F512}'),
            badge:q('.skillBadgeTab').innerText, compare:q('.skillCompare').innerText.replace(/\\s+/g,' '),
            cta:q('.skillCta').innerText.replace(/\\s+/g,' '),
            detailBtns:q('.skillDetail2').querySelectorAll('button').length,
            scrollTop:tree.scrollTop, scrollMax:tree.scrollHeight-tree.clientHeight,
            topText:q('.skillTopText').innerText, topCut:q('.skillTopText').scrollWidth-q('.skillTopText').clientWidth};
        }""")
        print(tag,info)
        check(f'{tag} modal 80dvh',abs(info['modalH']-info['vh']*0.8)<=2,str(info['modalH']))
        check(f'{tag} detail 94',abs(info['detailH']-(84 if h<=700 else 94))<=4,str(info['detailH']))
        check(f'{tag} cta 52 inside modal',abs(info['ctaH']-52)<=2 and info['ctaBottom']<=info['modalBottom']+1,str(info))
        check(f'{tag} modalBody no scroll',info['bodyScroll']<=1,str(info['bodyScroll']))
        check(f'{tag} no h-overflow',info['bodyOverflowX']<=0 and info['treeOverflowX']<=1,str(info))
        check(f'{tag} tiles equal 50/48',info['tileSame'] and info['tileW'] in (50,48),str(info['tileW']))
        check(f'{tag} 25 nodes',info['nodes']==25)
        check(f'{tag} row pitch 88/84',all(abs(p-(84 if w<=360 else 88))<=2 for p in info['pitches']),str(info['pitches']))
        check(f'{tag} lines straight 2 kinds',info['curves']==0 and all((' on ' in ' '+c+' ' or c.endswith(' on') or ' off' in c) for c in info['lineCls']),str(info['lineCls']))
        check(f'{tag} no lock emoji',not info['lockEmoji'])
        check(f'{tag} detail no buttons',info['detailBtns']==0)
        check(f'{tag} header not cut',info['topCut']<=1,info['topText'])
        pg.screenshot(path=str(qa/f'skilltree-r117-{tag}-bottom.png'))
        # scroll to top (locked area), select a locked node
        pg.evaluate("""() => { const t=document.getElementById('skillTreeScroll'); t.scrollTop=0; }""")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(qa/f'skilltree-r117-{tag}-top.png'))
        # select locked capstone
        pg.evaluate("""() => { const s=window.__game.scene;
          const cap=document.querySelector('.skillTreeCanvas .treeNode2.capstone');
          s.skillSel=cap.dataset.skillNode; s.showHeroPanel();
          document.getElementById('skillTreeScroll').scrollTop=0; }""")
        pg.wait_for_timeout(400)
        locked=pg.evaluate("""() => ({badge:document.querySelector('.skillBadgeTab').innerText,
          compare:document.querySelector('.skillCompare').innerText.replace(/\\s+/g,' '),
          pills:document.querySelectorAll('.skillCompare span').length,
          cta:document.querySelector('.skillCta').innerText.replace(/\\s+/g,' '),
          ctaDisabled:document.querySelector('.skillCta').disabled})""")
        print(tag,'locked',locked)
        check(f'{tag} locked 1 pill + reason cta',locked['pills']==1 and locked['ctaDisabled'] and '선행' in locked['cta'],str(locked))
        pg.screenshot(path=str(qa/f'skilltree-r117-{tag}-locked.png'))
        check(f'{tag} console 0',not errs,';'.join(errs[:3]))
        pg.close()
    b.close()
print('FAILS',fails)
raise SystemExit(1 if fails else 0)
