import threading, http.server, functools, pathlib, json, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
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
CHECK = """() => {
  const b=document.getElementById('modalBody'), mo=document.getElementById('modal');
  const out={scroll:b.scrollHeight-b.clientHeight, hoverflow:document.documentElement.scrollWidth-innerWidth,
    modalH:mo.clientHeight, ratio:+(mo.clientHeight/innerHeight).toFixed(3), issues:[]};
  // text squeezed into vertical columns: narrow block with tall height & Korean text
  document.querySelectorAll('#modalBody .potionNm, #modalBody .mapNodeLabel, #modalBody .invCell .nm').forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.width>0 && r.height>r.width*1.6 && el.textContent.trim().length>=2)
      out.issues.push('vertical-text:'+el.className+':'+el.textContent.trim().slice(0,12)+':'+Math.round(r.width)+'x'+Math.round(r.height));
  });
  // world map node overlap + clipping
  const wrap=document.querySelector('.mapWrap.world');
  if(wrap){
    const wr=wrap.getBoundingClientRect();
    out.mapSize=[Math.round(wr.width),Math.round(wr.height)];
    const parts=[...document.querySelectorAll('.mapNodePin,.mapNodeLabel')].map(el=>({el,r:el.getBoundingClientRect(),t:el.textContent.trim().slice(0,10)}));
    for(const p of parts){
      if(p.r.left<wr.left-1||p.r.right>wr.right+1||p.r.top<wr.top-1||p.r.bottom>wr.bottom+1)
        out.issues.push('map-clip:'+p.t+':'+JSON.stringify([Math.round(p.r.left-wr.left),Math.round(p.r.top-wr.top),Math.round(p.r.right-wr.left),Math.round(p.r.bottom-wr.top)]));
    }
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      const a=parts[i].r,c=parts[j].r;
      const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left), oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
      if(ox>3&&oy>3) out.issues.push('map-overlap:'+parts[i].t+'/'+parts[j].t+':'+Math.round(ox)+'x'+Math.round(oy));
    }
  }
  // any modal element clipped horizontally by modal
  const mr=mo.getBoundingClientRect();
  document.querySelectorAll('#modalBody button, #modalBody select').forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.width>0&&(r.left<mr.left-1||r.right>mr.right+1)) out.issues.push('h-clip:'+el.textContent.trim().slice(0,14));
  });
  return out;
}"""
fails=[]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for vp in [{'width':412,'height':780},{'width':390,'height':844},{'width':360,'height':640}]:
        pg = b.new_page(viewport=vp)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(2200)
        pg.evaluate("""() => { const s = window.__game.scene; s.save.level=39; s.save.gold=42533;
          s.save.items=[]; const ids=['snowSword','snowBoots','desertArmor','desertHelm','snowSword','neck1','ring1'];
          ids.forEach((id,i)=>s.save.items.push({uid:'q'+i,defId:id,plus:10,optAtk:0,optDef:0,optHp:0}));
          s.save.consumables={hpPotion:14,mpPotion:5,hpPotionL:2};
          s.hero.x=600; s.hero.y=5600; }""")
        print('viewport', vp)
        for name, code in MENUS:
            pg.evaluate(f"() => {{ const s = window.__game.scene; {code}; }}")
            pg.wait_for_timeout(300)
            m = pg.evaluate(CHECK)
            tag = f"{vp['width']}x{vp['height']} {name}"
            print(f"  {name}: modalH={m['modalH']} ratio={m['ratio']} scroll={m['scroll']} hoverflow={m['hoverflow']} map={m.get('mapSize')} issues={m['issues']}")
            if m['issues'] or m['hoverflow']>0: fails.append(tag+': '+str(m['issues']))
            if vp['width']==412:
                pg.screenshot(path=str(qa/f'menu-r107-{name}.png'))
        if errs: fails.append(f"{vp} errors {errs}")
        print('errors', errs)
        pg.close()
    # landscape bag + world map
    pg = b.new_page(viewport={'width':844,'height':390})
    pg.goto(url); pg.wait_for_timeout(2200)
    pg.evaluate("""() => { const s=window.__game.scene; s.save.level=39;
      s.save.consumables={hpPotion:14,mpPotion:5,hpPotionL:2}; }""")
    for name, code in [("bag-land","s.showBagPanel()"),("map-world-land","s.mapTab='world'; s.showFullMap()")]:
        pg.evaluate(f"() => {{ const s=window.__game.scene; {code}; }}")
        pg.wait_for_timeout(300)
        m = pg.evaluate(CHECK)
        print(f"  {name}: scroll={m['scroll']} map={m.get('mapSize')} issues={m['issues']}")
        if m['issues']: fails.append(name+': '+str(m['issues']))
        pg.screenshot(path=str(qa/f'menu-r107-{name}.png'))
    pg.close()
    # potion grid cell -> use/buy popup interaction (412x780, user device size)
    pg = b.new_page(viewport={'width':412,'height':780})
    pg.goto(url); pg.wait_for_timeout(2200)
    pg.evaluate("""() => { const s=window.__game.scene; s.save.level=39; s.save.gold=1000;
      s.save.hp=100; s.save.consumables={hpPotion:14,mpPotion:5,hpPotionL:2}; s.showBagPanel(); }""")
    pg.wait_for_timeout(300)
    cells = pg.evaluate("() => document.querySelectorAll('[data-potion-cell]').length")
    strip = pg.evaluate("() => !!document.querySelector('.potionStrip')")
    print('potion cells in grid:', cells, 'old strip present:', strip)
    if cells != 3 or strip: fails.append(f'potion grid cells={cells} strip={strip}')
    pg.click('[data-potion-cell="hpPotion"]'); pg.wait_for_timeout(300)
    sheet = pg.evaluate("""() => { const sh=document.getElementById('itemSheet');
      return {open: sh.classList.contains('open'), text: sh.textContent.replace(/\\s+/g,' ').slice(0,120),
              use: !!document.getElementById('potionDetailUse'), buy: !!document.getElementById('potionDetailBuy')}; }""")
    print('potion popup:', sheet)
    if not (sheet['open'] and sheet['use'] and sheet['buy']): fails.append('potion popup missing use/buy')
    pg.screenshot(path=str(qa/'menu-r107-potion-popup.png'))
    pg.click('#potionDetailBuy'); pg.wait_for_timeout(300)
    after_buy = pg.evaluate("() => window.__game.scene.potionCount('hpPotion')")
    pg.click('#potionDetailUse'); pg.wait_for_timeout(300)
    after_use = pg.evaluate("() => window.__game.scene.potionCount('hpPotion')")
    print('count after buy/use:', after_buy, after_use)
    if after_buy != 15 or after_use != 14: fails.append(f'potion buy/use counts {after_buy}/{after_use}')
    pg.screenshot(path=str(qa/'menu-r107-bag-after.png'))
    pg.close(); b.close()
print('FAILS', len(fails))
for f in fails: print(' -', f)
sys.exit(1 if fails else 0)
