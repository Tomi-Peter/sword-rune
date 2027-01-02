import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails = []
def check(name, cond, detail=''):
    print(('PASS' if cond else 'FAIL'), name, detail)
    if not cond: fails.append(f'{name} {detail}')

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h, tag in [(390, 844, '390x844'), (390, 720, '390x720')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(url); pg.wait_for_function('window.__game!==undefined', timeout=60000)
        pg.wait_for_timeout(900)
        # Seed: Lv60 advanced swordsman, root maxed, branches partly learned,
        # capstone learned, new passives partly learned (one MAX).
        pg.evaluate("""() => { const s = window.__game.scene;
          Object.assign(s.save, {level:60, gold:50000, autoHunt:false,
            advanced:{swordsman:true}, advanced2:{},
            skillLevels:{heavy:3, whirl:2, heal:1, dawnblade:1,
              p_blade:3, p_runeedge:2, p_vital:1, p_guardstance:1, p_dawnwill:1, p_dawnedge:1, p_ironwill:1, p_warriorheart:1, p_critblade:1, p_swiftblade:1, p_lighthouserune:1, chargeblade:2, swordwave:1, bloodoath:1, heavensword:1, p_bladedance:3, p_stonebody:1, p_parry:1, p_berserk:1, p_windstep2:1, p_dawnchampion:1},
            equippedActive:['whirl','heavy','heal'], equippedPassive:['p_blade']});
          s.skillSel = 'p_runeedge'; s.heroTab = 'skill'; s.showHeroPanel();
        }""")
        pg.wait_for_timeout(500)
        info = pg.evaluate("""() => {
          const nodes = [...document.querySelectorAll('.skillTreeCanvas [data-skill-node]')];
          const rects = nodes.map(e => { const r = e.getBoundingClientRect();
            return {id:e.dataset.skillNode, x:r.x, y:r.y, w:r.width, h:r.height,
              cls:e.className}; });
          let overlap = 0;
          for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) {
            const a=rects[i], c=rects[j];
            if (a.x < c.x+c.w-2 && c.x < a.x+a.w-2 && a.y < c.y+c.h-2 && c.y < a.y+a.h-2) overlap++;
          }
          const sc = document.getElementById('skillTreeScroll');
          return {count:nodes.length, overlap,
            ranks:nodes.map(e=>e.querySelector('.treeRank').textContent),
            maxRibbons:document.querySelectorAll('.skillTreeCanvas .maxRibbon').length,
            linesOn:document.querySelectorAll('.treeLine.on').length,
            linesOff:document.querySelectorAll('.treeLine.off').length,
            selected:document.querySelector('.skillTreeCanvas .treeNode2.selected')?.dataset.skillNode,
            detail:document.querySelector('.skillDetail2')?.innerText.replace(/\\s+/g,' '),
            detailTop:document.querySelector('.skillDetail2').getBoundingClientRect().top,
            treeTop:sc.getBoundingClientRect().top,
            scrollTop:sc.scrollTop, scrollMax:sc.scrollHeight-sc.clientHeight,
            overflowX:document.getElementById('modalBody').scrollWidth-
                      document.getElementById('modalBody').clientWidth,
            square:nodes.every(e=>e.getBoundingClientRect().width<=58), maxW:Math.max(...nodes.map(e=>e.getBoundingClientRect().width))};
        }""")
        print(tag, info)
        geom2 = pg.evaluate("""() => { const c=document.querySelector('.skillTreeCanvas'); const nodes=[...c.querySelectorAll('[data-skill-node]')]; const ys=[...new Set(nodes.map(e=>Math.round(e.offsetTop)))].sort((a,b)=>a-b); const gaps=ys.slice(1).map((y,i)=>y-ys[i]); const h=nodes[0].offsetHeight; return {canvas:c.offsetHeight, ys, gaps, boxH:h, clear:gaps.map(g=>g-h)}; }""")
        print(tag,'tier geom',geom2)
        check(f'{tag} tier clear gap >= box height', min(geom2['clear']) >= geom2['boxH']-2, str(geom2))
        check(f'{tag} 25 nodes', info['count'] == 25, str(info['count']))
        check(f'{tag} no node overlap', info['overlap'] == 0, str(info['overlap']))
        check(f'{tag} MAX ribbons', info['maxRibbons'] >= 2, str(info['maxRibbons']))
        check(f'{tag} solid lines when unlocked', info['linesOn'] >= 10,
              f"on={info['linesOn']} off={info['linesOff']}")
        check(f'{tag} selected orange node', info['selected'] == 'p_runeedge', str(info['selected']))
        check(f'{tag} detail above tree', info['detailTop'] < info['treeTop'])
        check(f'{tag} detail before-after', '공격 +8%' in info['detail'] and '공격 +12%' in info['detail'],
              info['detail'][:160])
        check(f'{tag} starts at bottom root', info['scrollTop'] >= info['scrollMax'] - 2,
              f"{info['scrollTop']}/{info['scrollMax']}")
        check(f'{tag} no h-overflow', info['overflowX'] <= 0, str(info['overflowX']))
        pg.screenshot(path=str(qa/f'skilltree-r114-{tag}-bottom.png'))
        # Scroll to top to see capstone + MAX, select capstone.
        pg.evaluate("document.getElementById('skillTreeScroll').scrollTop = 0")
        pg.wait_for_timeout(350)
        pg.screenshot(path=str(qa/f'skilltree-r114-{tag}-top.png'))
        pg.click('[data-skill-node="dawnblade"]'); pg.wait_for_timeout(350)
        cap = pg.evaluate("""() => document.querySelector('.skillDetail2').innerText.replace(/\\s+/g,' ')""")
        print(tag, 'capstone detail:', cap[:200])
        check(f'{tag} capstone awakened mult in detail', '×2.21' in cap or '×2.2' in cap, cap[:160])
        # Invest new passive p_guardstance (prereq p_blade learned) via detail.
        pg.evaluate("""() => { const s=window.__game.scene;
          s.skillSel='p_guardstance'; s.showHeroPanel(); }""")
        pg.wait_for_timeout(350)
        pg.click('[data-invest="p_guardstance"]'); pg.wait_for_timeout(250)
        armed = pg.evaluate("document.querySelector('[data-invest=\"p_guardstance\"]').textContent")
        check(f'{tag} invest confirm arm', '정말 투자' in armed, armed)
        btn_h = pg.evaluate("document.querySelector('[data-invest=\"p_guardstance\"]').getBoundingClientRect().height")
        check(f'{tag} detail CTA >=44px (ISS-09)', btn_h >= 44, str(btn_h))
        pg.click('[data-invest="p_guardstance"]'); pg.wait_for_timeout(350)
        lv = pg.evaluate("window.__game.scene.save.skillLevels['p_guardstance'] ?? 0")
        check(f'{tag} invest new passive', lv == 2, str(lv))
        # Fresh save: locked nodes must show dashed lines + lock badges.
        pg.evaluate("""() => { const s=window.__game.scene;
          s.save.skillLevels = {heavy:1}; s.save.advanced = {};
          s.skillSel='dawnblade'; s.showHeroPanel(); }""")
        pg.wait_for_timeout(350)
        locked = pg.evaluate("""() => ({off:document.querySelectorAll('.treeLine.off').length,
          on:document.querySelectorAll('.treeLine.on').length,
          locks:document.querySelectorAll('.skillTreeCanvas .lockBadge').length,
          detail:document.querySelector('.skillDetail2').innerText.replace(/\\s+/g,' ')})""")
        print(tag, 'locked state:', locked)
        check(f'{tag} dashed lines when locked', locked['off'] > 0 and locked['locks'] > 0,
              str(locked))
        check(f'{tag} lock reason in detail', '전직' in locked['detail'], locked['detail'][:160])
        pg.screenshot(path=str(qa/f'skilltree-r114-{tag}-locked.png'))
        geom = pg.evaluate("""() => { const paths=[...document.querySelectorAll('.treeLine')];
          const nodes=[...document.querySelectorAll('.skillTreeCanvas [data-skill-node]')];
          return {paths:paths.length, straight:paths.every(p=>p.getAttribute('d').includes(' L ') && !p.getAttribute('d').includes(' C ')),
            widths:paths.map(p=>getComputedStyle(p).strokeWidth),
            classes:paths.map(p=>p.getAttribute('class')),
            nodeZ:getComputedStyle(nodes[0]).zIndex,
            lineZ:getComputedStyle(document.querySelector('.treeLines')).zIndex}; }""")
        print(tag,'line geom',geom)
        check(f'{tag} straight thin lines', geom['straight'] and geom['paths']==24, str(geom))
        check(f'{tag} lines below nodes', geom['lineZ']=='0' and geom['nodeZ']=='1', str(geom))
        check(f'{tag} console errors 0', not errs, '; '.join(errs[:3]))
        pg.close()
    b.close()
print('FAILS', fails)
raise SystemExit(1 if fails else 0)
