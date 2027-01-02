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
        pg.evaluate("""() => { const s = window.__game.scene;
          Object.assign(s.save, {level:60, gold:50000, autoHunt:false,
            advanced:{swordsman:true}, advanced2:{},
            skillLevels:{heavy:3, whirl:2, heal:1, dawnblade:1,
              p_blade:3, p_runeedge:2, p_vital:1, p_guardstance:1},
            equippedActive:['whirl','heavy','heal'], equippedPassive:['p_blade','p_vital']});
          s.skillSel = 'p_runeedge'; s.heroTab = 'skill'; s.showHeroPanel();
        }""")
        pg.wait_for_timeout(500)
        info = pg.evaluate("""() => {
          const d = document.querySelector('.skillDetail2');
          const tree = document.getElementById('skillTreeScroll');
          const bar = document.querySelector('.skillActionBar');
          const btn = document.querySelector('.skillActionBtn');
          return {detailH: d.getBoundingClientRect().height,
            detailBtns: d.querySelectorAll('button').length,
            detailText: d.innerText.replace(/\\s+/g,' '),
            equipBtns: document.querySelectorAll('[data-eqskill],[data-eqpassive]').length,
            barBelowTree: bar.getBoundingClientRect().top >= tree.getBoundingClientRect().bottom - 1,
            btnText: btn.innerText.replace(/\\s+/g,' '), btnH: btn.getBoundingClientRect().height,
            overflowX: document.getElementById('modalBody').scrollWidth -
                       document.getElementById('modalBody').clientWidth};
        }""")
        print(tag, info)
        check(f'{tag} detail has no buttons', info['detailBtns'] == 0, str(info))
        check(f'{tag} no equip button', info['equipBtns'] == 0, str(info))
        check(f'{tag} detail compact <=88px', info['detailH'] <= 88, str(info['detailH']))
        check(f'{tag} action bar below tree', info['barBelowTree'], str(info))
        check(f'{tag} action btn is level-up', '레벨 업' in info['btnText'], info['btnText'])
        check(f'{tag} action btn >=44px', info['btnH'] >= 44, str(info['btnH']))
        check(f'{tag} no h-overflow', info['overflowX'] <= 0, str(info['overflowX']))
        pg.screenshot(path=str(qa/f'skilltree-r115-{tag}-bottom.png'))
        # Invest selected passive (unequipped, passive slots full 2/2):
        # two-tap confirm on bottom button, then it must auto-apply.
        pg.click('.skillActionBtn'); pg.wait_for_timeout(250)
        armed = pg.evaluate("document.querySelector('.skillActionBtn').textContent")
        check(f'{tag} invest confirm arm', '정말 투자' in armed, armed)
        pg.click('.skillActionBtn'); pg.wait_for_timeout(400)
        after = pg.evaluate("""() => ({lv: window.__game.scene.save.skillLevels['p_runeedge'],
          eq: window.__game.scene.save.equippedPassive,
          detail: document.querySelector('.skillDetail2').innerText.replace(/\\s+/g,' ')})""")
        print(tag, 'after invest', after)
        check(f'{tag} invested', after['lv'] == 3, str(after))
        check(f'{tag} auto-applied without equip button', 'p_runeedge' in after['eq'], str(after))
        check(f'{tag} detail compact after', '공격 +12%' in after['detail'], after['detail'])
        pg.screenshot(path=str(qa/f'skilltree-r115-{tag}-after.png'))
        pg.evaluate("() => { const s=window.__game.scene; s.heroTab='stats'; s.showHeroPanel(); }")
        pg.wait_for_timeout(400)
        stage = pg.evaluate("""() => { const st=document.querySelector('.charStage').getBoundingClientRect();
          const im=document.querySelector('.charStage img.heroFull').getBoundingClientRect();
          return {stageTop:st.top, imgTop:im.top, stageBottom:st.bottom, imgBottom:im.bottom}; }""")
        print(tag, 'char stage', stage)
        check(f'{tag} character head not cropped', stage['imgTop'] >= stage['stageTop'] - 1, str(stage))
        pg.screenshot(path=str(qa/f'charstage-r115-{tag}.png'))
        check(f'{tag} console errors 0', not errs, '; '.join(errs[:3]))
        pg.close()
    b.close()
print('FAILS', fails)
raise SystemExit(1 if fails else 0)
