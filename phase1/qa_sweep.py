import subprocess,time,os,signal,sys,json
from playwright.sync_api import sync_playwright
ROOT=os.path.expanduser('~/workspace/sword-rune')
proc=subprocess.Popen(['python3','-m','http.server','8799','--directory',ROOT+'/deploy'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1)
issues=[]
def check(pg,label):
    bad=pg.evaluate("""()=>{const t=document.body.innerText;const out=[];
      if(/NaN|undefined|\\[object/.test(t))out.push('bad-text:'+(t.match(/.{0,20}(NaN|undefined).{0,20}/)||[])[0]);
      const els=['profile','goldPill','minimap','regionLabel','atbWrap','battleBtns','battleLeft','fpsMeter','bottomNav','questChip']
        .map(id=>document.getElementById(id)).filter(e=>e&&e.offsetParent!==null&&e.getBoundingClientRect().width>0);
      for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
        const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
        const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
        if(ox>4&&oy>4)out.push('overlap:'+els[i].id+'/'+els[j].id);}
      document.querySelectorAll('button').forEach(b=>{const r=b.getBoundingClientRect();
        if(r.width>0&&(r.right>innerWidth+2||r.left<-2))out.push('btn-offscreen:'+b.textContent.trim().slice(0,12));});
      return out}""")
    for b in bad: issues.append(f"{label}: {b}")
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for rnd,(w,h) in enumerate([(390,844),(360,740),(844,390)]):
      pg=b.new_page(viewport={'width':w,'height':h})
      errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8799/?qa=1'); pg.wait_for_timeout(3200)
      pg.evaluate("""()=>{const g=window.__game;const ids=['sword2','staff1','bow1','armor2','helm2','boots1','ring2','neck2','desertSword','forestArmor'];
        g.grant({items:ids.map((d,i)=>({uid:'qa'+i,defId:d,plus:i%5,optAtk:1,optDef:1,optHp:5})),gold:99999,essence:999,level:15,
        companions:{ria:{recruited:true,plus:2,hp:999,aiMode:'balanced'},kai:{recruited:true,plus:1,hp:999,aiMode:'attack'},somi:{recruited:true,plus:3,hp:999,aiMode:'support'}}})}""")
      for nav in ['hero','bag','party','quest','online','settings','explore']:
        pg.evaluate(f"()=>document.querySelector('[data-nav={nav}]').click()"); pg.wait_for_timeout(450)
        check(pg,f"r{rnd}-{nav}")
        # click every tab/sort/filter inside panel once
        n=pg.evaluate("()=>document.querySelectorAll('#modalBody .tabBtn,#modalBody [data-sort]').length")
        for i in range(min(n,14)):
          pg.evaluate(f"()=>{{const t=document.querySelectorAll('#modalBody .tabBtn,#modalBody [data-sort]');if(t[{i}])t[{i}].click()}}")
          pg.wait_for_timeout(220); check(pg,f"r{rnd}-{nav}-tab{i}")
        # scroll to bottom, click last enabled button, verify no crash + scroll kept-ish
        pg.evaluate("()=>{const m=document.getElementById('modalBody');if(m)m.scrollTop=99999}"); pg.wait_for_timeout(150)
        check(pg,f"r{rnd}-{nav}-bottom")
      # full map
      pg.evaluate("()=>document.getElementById('minimap').click()"); pg.wait_for_timeout(500); check(pg,f"r{rnd}-fullmap")
      pg.evaluate("()=>document.getElementById('modalClose').click()"); pg.wait_for_timeout(300)
      # battle in each region via travel + auto hunt wait
      for region in ['meadow','forest','desert','snow','dungeon']:
        try:
          pg.evaluate(f"()=>window.__game.travel('{region}')"); pg.wait_for_timeout(700)
          check(pg,f"r{rnd}-{region}")
        except Exception as e: issues.append(f"r{rnd}-{region}: travel-fail {e}")
      if errs: issues.append(f"r{rnd} pageerrors: {errs[:3]}")
      pg.screenshot(path=f"{ROOT}/phase1/qa/sweep-r{rnd}.png")
      pg.close()
      print('round',rnd,'done issues so far',len(issues))
    b.close()
finally: proc.send_signal(signal.SIGTERM)
print(json.dumps(sorted(set(issues)),ensure_ascii=False,indent=1))
print('TOTAL unique issues',len(set(issues)))
