import threading, http.server, functools, pathlib, json
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
MENUS = [
 ("hero-stats", "s.heroTab='stats'; s.showHeroPanel()"),
 ("hero-class", "s.heroTab='class'; s.classDetail=null; s.showHeroPanel()"),
 ("hero-skill", "s.heroTab='skill'; s.showHeroPanel()"),
 ("bag", "s.showBagPanel()"),
 ("party", "s.showPartyPanel()"),
 ("quest-main", "s.questTab='main'; s.showQuestPanel()"),
 ("quest-sub", "s.questTab='sub'; s.showQuestPanel()"),
 ("quest-travel", "s.questTab='travel'; s.showQuestPanel()"),
 ("settings", "s.showSettingsPanel()"),
 ("map-region", "s.mapTab='region'; s.showFullMap()"),
 ("map-world", "s.mapTab='world'; s.showFullMap()"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vp in [{'width':390,'height':844},{'width':390,'height':720}]:
        pg = b.new_page(viewport=vp)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(2200)
        pg.evaluate("""() => { const s = window.__game.scene; s.save.level=75;
          s.save.items=[]; const ids=['sword1','staff1','bow1','armor1','helm1','boots1','ring1','neck1','forestSword','desertSword','snowSword','abyssSword','canyonSword','ruinsSword','plateauSword','plateauArmor','plateauHelm','plateauBoots','plateauRing','plateauNeck','armor2','helm2'];
          ids.forEach((id,i)=>s.save.items.push({uid:'q'+i,defId:id,plus:i%11,optAtk:0,optDef:0,optHp:0}));
          s.save.consumables={hpPotion:5,mpPotion:3,hpPotionL:2}; }""")
        print('viewport', vp)
        for name, code in MENUS:
            pg.evaluate(f"() => {{ const s = window.__game.scene; {code}; }}")
            pg.wait_for_timeout(350)
            m = pg.evaluate("""() => { const b=document.getElementById('modalBody'), mo=document.getElementById('modal');
              return {modalH: mo.clientHeight, bodyH: b.clientHeight, scroll: b.scrollHeight-b.clientHeight,
                      ratio: +(mo.clientHeight/innerHeight).toFixed(3)}; }""")
            print(f"  {name}: modalH={m['modalH']} ratio={m['ratio']} scroll={m['scroll']}")
            if vp['height']==844:
                pg.screenshot(path=str(qa/f'menu-r106-{name}.png'))
        print('errors', errs)
        pg.close()
    b.close()
print('QA r106 audit done')
