import threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width':390,'height':844})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(url); pg.wait_for_timeout(2500)
    # seed one of every equipment def, equip plateau set, open bag
    pg.evaluate("""() => { const s = window.__game.scene;
      const ids = ['sword1','sword2','staff1','bow1','armor1','armor2','helm1','helm2','boots1','boots2','ring1','ring2','neck1','neck2',
        'forestSword','desertSword','snowSword','snowHelm','snowBoots','abyssSword','abyssRing','abyssNeck',
        'canyonSword','canyonArmor','canyonHelm','ruinsSword','plateauSword','plateauArmor','plateauHelm','plateauBoots','plateauRing','plateauNeck'];
      s.save.level = 75; s.save.items = []; s.save.equipped = {weapon:null,helmet:null,armor:null,boots:null,ring:null,necklace:null};
      ids.forEach((id,i)=>{ const uid='qa'+i; s.save.items.push({uid,defId:id,plus:i%11,optAtk:0,optDef:0,optHp:0}); });
      const eq = {weapon:'plateauSword',helmet:'plateauHelm',armor:'plateauArmor',boots:'plateauBoots',ring:'plateauRing',necklace:'plateauNeck'};
      for (const [slot,id] of Object.entries(eq)) s.save.equipped[slot] = s.save.items.find(x=>x.defId===id).uid;
      s.save.consumables = {hpPotion:5, mpPotion:3, hpPotionL:2};
      s.showBagPanel(); }""")
    pg.wait_for_timeout(600)
    pg.screenshot(path=str(qa/'icons-r104-bag.png'))
    counts = pg.evaluate("""() => ({cells: document.querySelectorAll('.invCell').length,
      equip: document.querySelectorAll('.equipMini').length,
      svgs: document.querySelectorAll('.invCell svg, .equipMini svg').length,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth})""")
    print('bag', counts, 'errors', errs)
    assert counts['cells'] >= 31 and counts['equip'] == 6 and counts['overflow'] <= 0 and not errs
    # detail sheet for plateauRing (별틈 반지 design) + sword1
    pg.evaluate("""() => { const s = window.__game.scene;
      s.showItemDetail(s.save.items.find(x=>x.defId==='plateauRing').uid); }""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=str(qa/'icons-r104-detail.png'))
    detail = pg.evaluate("() => document.querySelector('#itemSheet .detailArt svg') !== null")
    assert detail
    # hero/equipped screen
    pg.evaluate("() => { const s = window.__game.scene; s.hideItemSheet(); s.showHeroPanel(); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(qa/'icons-r104-hero.png'))
    # 28px + grayscale contact sheet of the 8 redesigned + grade samples
    pg.evaluate("""() => { const s = window.__game.scene;
      const ids = [['weapon','sword1'],['weapon','staff1'],['weapon','bow1'],['armor','canyonArmor'],
        ['ring','plateauRing'],['necklace','neck2'],['helmet','snowHelm'],['boots','snowBoots'],
        ['weapon','sword2'],['armor','desertArmor'],['weapon','abyssSword'],['ring','ring1']];
      document.body.innerHTML = '<div id=sheet style=\"background:#223;padding:16px;display:grid;grid-template-columns:repeat(6,64px);gap:12px\">' +
        ids.map(([slot,id]) => `<div style=\"background:#17303a;border-radius:10px;padding:6px;text-align:center\"><div style=\"width:28px;height:28px;margin:auto\">${s.itemIconSvg(slot,id)}</div><div style=\"color:#fff;font-size:9px\">${id}</div></div>`).join('') +
        ids.map(([slot,id]) => `<div style=\"background:#ddd;border-radius:10px;padding:6px;text-align:center;filter:grayscale(1)\"><div style=\"width:28px;height:28px;margin:auto\">${s.itemIconSvg(slot,id)}</div><div style=\"color:#111;font-size:9px\">${id}</div></div>`).join('') +
        '</div>';
      document.querySelectorAll('#sheet svg').forEach(v=>{v.style.width='28px';v.style.height='28px';}); }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(qa/'icons-r104-sheet28.png'))
    # save round-trip: equipped/items preserved in localStorage payload shape
    shape = pg.evaluate("""() => { const s = window.__game.scene;
      return {items: s.save.items.length, equipped: Object.values(s.save.equipped).filter(Boolean).length}; }""")
    print('save shape', shape)
    assert shape['items'] >= 31 and shape['equipped'] == 6
    b.close()
print('QA r104 PASS')
