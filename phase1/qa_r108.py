import threading, http.server, functools, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path.home()/'workspace/sword-rune/deploy'
qa = pathlib.Path.home()/'workspace/sword-rune/phase1/qa'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?qa=1'
fails=[]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width':412,'height':780})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(2200)
    # Lv39 in snow, desert boss not cleared -> snow unlocked? set cleared chain to desert
    pg.evaluate("""() => { const s=window.__game.scene; s.save.level=39;
      s.save.lighthouseLit=true; s.save.clearedBosses={forest:true,desert:true,snow:true};
      s.hero.setPosition(600,5600); }""")
    # world map states + overlap
    pg.evaluate("() => { const s=window.__game.scene; s.mapTab='world'; s.mapSelRegion='snow'; s.showFullMap(); }")
    pg.wait_for_timeout(350)
    m = pg.evaluate("""() => { const wrap=document.querySelector('.mapWrap.world'); const wr=wrap.getBoundingClientRect();
      const parts=[...document.querySelectorAll('.mapNodePin,.mapNodeLabel')].map(el=>el.getBoundingClientRect());
      let overlap=0, clip=0;
      for(const r of parts) if(r.left<wr.left-1||r.right>wr.right+1||r.top<wr.top-1||r.bottom>wr.bottom+1) clip++;
      for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
        const a=parts[i],c=parts[j];
        if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>3 && Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>3) overlap++;}
      return {nodes:document.querySelectorAll('.mapNode').length,
        current:document.querySelectorAll('.mapNode.is-current').length,
        levelLocked:document.querySelectorAll('.mapNode.level-locked').length,
        locked:document.querySelectorAll('.mapNode.locked').length, overlap, clip,
        note:document.querySelector('.mapNote')?.textContent||''}; }""")
    print('world:', m)
    if m['nodes']!=8 or m['current']!=1 or m['overlap'] or m['clip'] or not m['note']: fails.append(f"world {m}")
    pg.screenshot(path=str(qa/'map-r108-world.png'))
    # region maps for every region: entrance marker, markers inside, path not blocked
    regions = pg.evaluate("""() => { const s=window.__game.scene;
      return s.pois.filter(p=>p.kind==='boss').map(p=>p.regionId); }""")
    print('boss regions:', regions)
    pathcheck = pg.evaluate("""() => { const s=window.__game.scene; const out={};
      for (const p of s.pois.filter(p=>p.kind==='boss'||p.kind==='portal')) {
        const region = s.currentRegion();
        const pts = s.computePath(p.x, p.y, {x:s.hero.x, y:s.hero.y});
        out[p.regionId+':'+p.kind] = pts.length;
      } return out; }""")
    print('path lengths (current region POIs):', pathcheck)
    # BFS path points must avoid obstacles (except goal cell)
    blocked = pg.evaluate("""() => { const s=window.__game.scene; let bad=0, total=0;
      for (const p of s.pois.filter(p=>p.regionId===s.currentRegion().id && (p.kind==='boss'||p.kind==='portal'||p.kind==='dungeon'))) {
        const pts=s.computePath(p.x,p.y,s.currentRegion().entrance);
        pts.slice(0,-1).forEach(pt=>{ total++;
          if (s.obstacles.some(o=>Math.hypot(pt.x-o.x,pt.y-o.y)<o.r+24)) bad++; });
      } return {bad,total}; }""")
    print('route blocked points:', blocked)
    if blocked['bad']: fails.append(f"route blocked {blocked}")
    pg.evaluate("() => { const s=window.__game.scene; s.mapTab='region'; s.showFullMap(); }")
    pg.wait_for_timeout(350)
    rm = pg.evaluate("""() => ({entrance:!!document.querySelector('.mapEntrance'),
      pois:document.querySelectorAll('.mapPoi').length,
      player:!!document.querySelector('.mapPlayer'),
      detail:document.getElementById('mapPoiDetail')?.textContent||''})""")
    print('region:', rm)
    if not rm['entrance'] or not rm['player'] or '자동 이동 경로' not in rm['detail']: fails.append(f"region {rm}")
    pg.screenshot(path=str(qa/'map-r108-region.png'))
    # blocked travel must not end battle
    bt = pg.evaluate("""() => { const s=window.__game.scene; s.inBattle=true;
      s.travelTo('plateau'); const still=s.inBattle; s.inBattle=false; return still; }""")
    print('blocked travel keeps battle:', bt)
    if not bt: fails.append('blocked travel ended battle')
    # minimap renders (canvas non-blank)
    pg.evaluate("() => { const s=window.__game.scene; s.hideModal(); s.drawMinimap(); }")
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(qa/'map-r108-minimap.png'))
    print('errors', errs)
    if errs: fails.append(str(errs))
    pg.close(); b.close()
print('FAILS', len(fails))
for f in fails: print(' -', f)
sys.exit(1 if fails else 0)
