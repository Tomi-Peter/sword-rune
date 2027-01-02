"""Read-only QA for the built game. Never updates golden files or deployment."""
import argparse
import hashlib
import json
import math
import os
import re
import statistics
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VIEWPORTS = [(360,674),(360,730),(320,568),(360,740),(390,720),(390,844),(412,915),(430,932),(844,390)]
CLASSES = ("swordsman","mage","guardian","archer")
SCREENS = ("title","field","stats",*("class-"+c for c in CLASSES),"skill","bag","party","quest","settings","patch")
SHA = re.compile(r"^[0-9a-f]{40}$")
MANUAL = ("real-device-address-bar","normal-combat","boss-combat","boss-nameplate-and-turn-panel","all-skill-prerequisites","long-name-full-bag","old-save-migration","published-qa-url-and-assets","independent-visual-review","actual-touch-video","service-worker-update-and-offline")
PROFILES = ("cold_start_ms","slow_start_ms","warm_start_ms")

def case_ids():
    return [f"{w}x{h}/{screen}" for w,h in VIEWPORTS for screen in SCREENS]

def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def finite_number(n):
    return isinstance(n,(float,int)) and not isinstance(n,bool) and math.isfinite(n)

def rect_overlap_area(a,b):
    """Intersection area of two {top,bottom,left,right} rects (0 = no overlap)."""
    x=max(0.0,min(a["right"],b["right"])-max(a["left"],b["left"]))
    y=max(0.0,min(a["bottom"],b["bottom"])-max(a["top"],b["top"]))
    return x*y

def rect_fully_inside(inner,outer,tol=1.0):
    return (inner["left"]>=outer["left"]-tol and inner["right"]<=outer["right"]+tol
            and inner["top"]>=outer["top"]-tol and inner["bottom"]<=outer["bottom"]+tol)

def diff_ratio(a,b,box=None):
    from PIL import Image, ImageChops
    with Image.open(a) as ai, Image.open(b) as bi:
        a,b = ai.convert("RGB"), bi.convert("RGB")
        if a.size != b.size:
            raise ValueError("screenshot size mismatch")
        if box is not None:
            x,y,w,h = box
            if not all(isinstance(v,int) for v in box) or x<0 or y<0 or w<=0 or h<=0 or x+w>a.width or y+h>a.height:
                raise ValueError("invalid approved crop")
            a,b = a.crop((x,y,x+w,y+h)),b.crop((x,y,x+w,y+h))
        delta = ImageChops.difference(a,b)
        return sum(1 for p in delta.getdata() if max(p)>12)/(a.width*a.height)

def validate_baseline(b, base=ROOT):
    errors=[]
    if b.get("schema")!=1 or b.get("status")!="APPROVED" or b.get("approved_by")!="Tomi" or not SHA.fullmatch(str(b.get("approved_source_sha",""))) or not str(b.get("approval_url","")).startswith("https://github.com/Tomi-Peter/sword-rune/"):
        errors.append("Approved golden baseline missing (HOLD; no auto-approval).")
    if b.get("viewports") != [list(x) for x in VIEWPORTS] or b.get("screens")!=list(SCREENS) or b.get("manual_required")!=list(MANUAL):
        errors.append("Required scenarios/viewports changed.")
    refs=b.get("references",{})
    if not isinstance(refs,dict) or set(refs)!=set(case_ids()):
        errors.append("Golden screenshot coverage incomplete.")
        refs={}
    for case,ref in refs.items():
        try:
            if not isinstance(ref,dict): raise ValueError("invalid reference")
            path=base/"golden"/(case+".png")
            if not path.is_file() or sha256(path)!=ref.get("sha256"): raise ValueError("missing/changed golden PNG")
            if not finite_number(ref.get("max_changed_ratio")) or not 0<=ref["max_changed_ratio"]<=0.05:
                raise ValueError("invalid approved visual tolerance")
            from PIL import Image
            with Image.open(path) as im:
                expected=tuple(map(int,case.split("/")[0].split("x")))
                if im.size!=expected: raise ValueError("reference dimensions")
                im.verify()
            if ref.get("crop") is not None: diff_ratio(path,path,ref["crop"])
            if case.endswith("/field"):
                if not finite_number(ref.get("hero_font_px")) or not 0<ref["hero_font_px"]<=30:
                    raise ValueError("missing approved hero name font size")
        except (OSError,ValueError,TypeError) as exc:
            errors.append(f"{case}: {exc}")
    for k in PROFILES:
        n=b.get("performance",{}).get(k)
        if not finite_number(n) or n<=0: errors.append("Missing approved performance budget: "+k)
    return errors

def validate_report(b,r,out,expected_sha,base=ROOT):
    errors=validate_baseline(b,base)
    if not SHA.fullmatch(expected_sha) or r.get("candidate_sha")!=expected_sha:
        errors.append("Candidate SHA mismatch.")
    if r.get("served_sha") not in (expected_sha, r.get("runtime_sha")):
        errors.append("Served build SHA mismatch (QA head != candidate): "+str(r.get("served_sha")))
    cases=r.get("cases",{})
    if not isinstance(cases,dict) or set(cases)!=set(case_ids()):
        errors.append("Incomplete scenario coverage.")
        cases={}
    for case,data in cases.items():
        if data.get("status")!="PASS":
            errors.append(f"{case}: {data.get('status','NOT_TESTED')} {data.get('errors',[])}")
        path=out/(case+".png")
        if not path.is_file() or data.get("sha256")!=sha256(path):
            errors.append(f"{case}: missing/changed candidate capture")
            continue
        ref=b.get("references",{}).get(case)
        if ref and not validate_reference_exists(base,case):
            errors.append(f"{case}: reference not found")
        elif ref:
            try:
                ratio=diff_ratio(base/"golden"/(case+".png"),path,ref.get("crop"))
                if ratio>ref["max_changed_ratio"]:
                    errors.append(f"{case}: visual diff {ratio:.3%} exceeds approved threshold")
                if case.endswith("/field") and abs(data["hero_font_px"]-ref["hero_font_px"])>0.1:
                    errors.append(f"{case}: hero name font differs from approved computed CSS")
            except (ValueError,OSError,KeyError,TypeError) as exc: errors.append(f"{case}: {exc}")
    for k in PROFILES:
        samples=r.get("performance",{}).get(k,[])
        budget=b.get("performance",{}).get(k)
        if not isinstance(samples,list) or len(samples)<3 or not all(finite_number(n) and n>0 for n in samples):
            errors.append(k+": NOT_TESTED (3 real samples required)")
        elif finite_number(budget) and statistics.median(samples)>budget:
            errors.append(f"{k}: median {statistics.median(samples):.0f}ms > {budget}ms")
    if r.get("browser_errors"):
        errors.append("Browser errors: "+str(r["browser_errors"]))
    return errors

def validate_reference_exists(base,case):
    return (base/"golden"/(case+".png")).is_file()

# Real decoded image, not a transparent/white substitute; opacity inherited from ancestors.
IMAGE_JS = """img => {
  if (!img.complete || img.naturalWidth < 2 || img.naturalHeight < 2) return 'missing/1px placeholder';
  const r=img.getBoundingClientRect();
  if(r.width<2 || r.height<2) return 'zero-sized';
  for(let n=img;n;n=n.parentElement){
    const s=getComputedStyle(n);
    if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)<0.05) return 'hidden/transparent CSS';
  }
  try{
    const c=document.createElement('canvas'); c.width=c.height=48;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0,48,48);
    const a=ctx.getImageData(0,0,48,48).data;
    let colored=0;
    for(let i=0;i<a.length;i+=4)
      if(a[i+3]>24 && Math.min(a[i],a[i+1],a[i+2])<235) colored++;
    if(colored<5) return 'white/transparent image';
  }catch(e){return 'cannot inspect image: '+e.message;}
  return '';
}"""

def inspect_image(page,selector,count,errors):
    nodes=page.locator(selector)
    try:
        nodes.first.wait_for(state="attached",timeout=4000)
        if nodes.count()!=count: errors.append(f"{selector}: expected {count} images, got {nodes.count()}")
        for i in range(nodes.count()):
            node=nodes.nth(i)
            # Late image decode receives bounded grace period; still fails if hidden/blank.
            end=time.monotonic()+4
            while True:
                reason=node.evaluate(IMAGE_JS)
                if not reason or time.monotonic()>=end: break
                page.wait_for_timeout(120)
            if reason: errors.append(f"{selector}[{i}]: {reason}")
    except Exception as e:
        errors.append(f"{selector}: {str(e).splitlines()[0]}")

def boot(page,url):
    t=time.monotonic()
    page.goto(url,wait_until="domcontentloaded",timeout=30000)
    page.locator("#titleStart").wait_for(state="visible",timeout=30000)
    page.wait_for_function("""() => {
      const b=document.querySelector('#titleStart');
      return b && !b.disabled && b.textContent.includes('모험 시작');
    }""",timeout=30000)
    return (time.monotonic()-t)*1000

def start(page):
    # Title button pulses (CSS animation) so Playwright actionability never
    # sees it "stable"; tap its center like a real finger instead.
    box=page.locator("#titleStart").bounding_box()
    page.touchscreen.tap(box["x"]+box["width"]/2, box["y"]+box["height"]/2)
    page.wait_for_function("""() => {
      const t=document.querySelector('#titleScreen');
      return !t || t.classList.contains('hide') || getComputedStyle(t).display==='none';
    }""",timeout=20000)
    page.locator("#nav [data-nav=hero]").wait_for(state="visible",timeout=20000)
    page.wait_for_timeout(700)
    # Attendance (PR #31) auto-opens once on first daily entry and blocks the
    # field fixture behind its modal. Close it without claiming so the field
    # and bag checks verify the real screens; attendance itself is covered by
    # unit tests and its own panel capture, not hidden by this dismissal.
    if page.locator(".attGrid").is_visible():
        page.locator("#modalClose").click(timeout=4000,no_wait_after=True)
        page.wait_for_function("""() => {
          const m=document.querySelector('#modal');
          return !m || getComputedStyle(m).display==='none';
        }""",timeout=10000)
        page.wait_for_timeout(300)

def modal(page,name):
    # no_wait_after: in-game clicks never navigate, but Playwright's default
    # post-click navigation wait intermittently stalls ("click action done,
    # waiting for scheduled navigations") under load -- the settings timeout.
    # The modal visibility waits below are the real completion condition.
    close=page.locator("#modalClose")
    if close.is_visible():
        close.click(timeout=4000,no_wait_after=True)
        # The closing modal overlay still intercepts nav taps until it is
        # fully hidden; clicking through it is the intermittent timeout
        # (worst at 320x568 where the modal covers most of the viewport).
        page.wait_for_function("""() => {
          const m=document.querySelector('#modal');
          return !m || getComputedStyle(m).display==='none' || m.getBoundingClientRect().height===0;
        }""",timeout=5000)
    page.locator(f"#nav [data-nav={name}]").click(timeout=5000,no_wait_after=True)
    page.locator("#modalBody").wait_for(state="visible",timeout=5000)

def bounds(page,errors):
    overflow=page.evaluate("() => document.documentElement.scrollWidth - innerWidth")
    if overflow>1: errors.append(f"horizontal document overflow: {overflow}")
    nav=page.locator("#nav .navBtn")
    if nav.count()!=6: errors.append("six navigation tabs required")
    for i in range(nav.count()):
        n=nav.nth(i)
        if n.is_visible():
            box=n.bounding_box()
            if not box or box["width"]<43.5 or box["height"]<43.5:
                errors.append(f"nav[{i}] touch target under 44 CSS px")

LAYOUT_JS = """(sel) => {
  const n=document.querySelector(sel); if(!n) return {missing:true};
  const rect=e=>{const r=e.getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,w:r.width,h:r.height};};
  let scroller=null,p=n.parentElement;
  while(p){const cs=getComputedStyle(p);
    if(/(auto|scroll)/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight+1){scroller=p;break;}
    p=p.parentElement;}
  const r=rect(n),cx=r.left+r.w/2,cy=r.top+r.h/2;
  const hit=(cx>=0&&cy>=0&&cx<innerWidth&&cy<innerHeight)?document.elementFromPoint(cx,cy):null;
  return {rect:r,hitSelf:!!hit&&(hit===n||n.contains(hit)),
    hitTag:hit?(hit.id||hit.className||hit.tagName):null,
    inViewport:r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1,
    scroller:scroller?{rect:rect(scroller),scrollH:scroller.scrollHeight,
      clientH:scroller.clientHeight,scrollTop:scroller.scrollTop}:null};
}"""

def check_settings_layout(page,errors):
    """Patch-notes button below the modal scroll fold is normal scrolling only
    if scrolling makes it fully visible inside the modal body and clickable.
    Still clipped after scroll, or hit intercepted, is a layout defect."""
    btn=page.locator("#patchNotesOpen")
    if btn.count()!=1:
        errors.append(f"patchNotesOpen count {btn.count()} != 1"); return
    before=page.evaluate(LAYOUT_JS,"#patchNotesOpen")
    btn.scroll_into_view_if_needed(timeout=4000); page.wait_for_timeout(200)
    after=page.evaluate(LAYOUT_JS,"#patchNotesOpen")
    if after.get("missing"):
        errors.append("patchNotesOpen missing after scroll"); return
    sc=after.get("scroller")
    if sc and not rect_fully_inside(after["rect"],sc["rect"]):
        errors.append(f"settings patch button still clipped by modal fold after scroll: "
                      f"btn={after['rect']} modalBody={sc['rect']} scrollTop={sc['scrollTop']}")
    if not after["inViewport"] or not after["hitSelf"]:
        errors.append(f"settings patch button not clickable after scroll: {after}")

def check_skill_layout(page,errors):
    """Skill nodes crossing the tree scroll boundary are normal only if every
    node can be scrolled fully into the tree viewport (top row at scrollTop=0,
    bottom row at max scroll) and no node name is permanently clipped."""
    info=page.evaluate("""()=>{
      const nodes=[...document.querySelectorAll('[data-skill-node]')];
      let sc=null,p=nodes[0]?.parentElement;
      while(p){const cs=getComputedStyle(p);
        if(/(auto|scroll)/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight+1){sc=p;break;}
        p=p.parentElement;}
      if(!sc||!nodes.length) return {missing:true,count:nodes.length};
      const rect=e=>{const r=e.getBoundingClientRect();
        return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,w:r.width,h:r.height,
          text:(e.innerText||'').replace(/\\n/g,' ').slice(0,40)};};
      const saved=sc.scrollTop;
      const nameClipped=nodes.filter(n=>{const e=n.querySelector('[class*=name]')||n;
        return e.scrollWidth>e.clientWidth+1;}).length;
      sc.scrollTop=0;
      const sr=rect(sc);
      const topClipped=nodes.map(rect).filter(r=>r.top<sr.top-1&&r.bottom>sr.top);
      sc.scrollTop=sc.scrollHeight;
      const sr2=rect(sc);
      const bottomClipped=nodes.map(rect).filter(r=>r.bottom>sr2.bottom+1&&r.top<sr2.bottom);
      sc.scrollTop=saved;
      return {count:nodes.length,scrollH:sc.scrollHeight,clientH:sc.clientHeight,
        nameClipped,topClipped,bottomClipped};
    }""")
    if info.get("missing"):
        errors.append(f"skill tree scroller/nodes missing: {info}"); return
    if info["nameClipped"]:
        errors.append(f"skill node names permanently clipped: {info['nameClipped']}")
    if info["topClipped"]:
        errors.append(f"skill nodes clipped at tree top even at scrollTop=0: {info['topClipped']}")
    if info["bottomClipped"]:
        errors.append(f"skill nodes clipped at tree bottom even at max scroll: {info['bottomClipped']}")

def check_party_layout(page,errors):
    """Party label vs stance buttons: real overlap is rect intersection > 0
    or a button whose center hit-test lands on another element. Inline
    proximity inside the same paragraph is not overlap."""
    info=page.evaluate("""()=>{
      const rect=e=>{const r=e.getBoundingClientRect();
        return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,w:r.width,h:r.height};};
      let label=null;
      const walker=document.createTreeWalker(document.querySelector('#modalBody'),NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){const t=walker.currentNode;
        if(/파티/.test(t.textContent)){const rg=document.createRange();rg.selectNodeContents(t);
          label={text:t.textContent.trim(),...rect(rg)};break;}}
      const btns=[...document.querySelectorAll('#modalBody button')]
        .filter(b=>/균형|공격|지원/.test(b.innerText||''))
        .map(b=>{const r=rect(b);
          const hit=document.elementFromPoint(r.left+r.w/2,r.top+r.h/2);
          return {text:(b.innerText||'').trim(),...r,
            hitSelf:!!hit&&(hit===b||b.contains(hit)),
            hitTag:hit?(hit.id||hit.className||hit.tagName):null};});
      return {label,buttons:btns};
    }""")
    btns=info.get("buttons") or []
    if len(btns)!=3:
        errors.append(f"party stance buttons: {len(btns)} != 3"); return
    label=info.get("label")
    if label:
        for b in btns:
            area=rect_overlap_area(label,b)
            if area>0: errors.append(f"party label overlaps {b['text']}: {area:.1f}px2")
    for i,a in enumerate(btns):
        for b in btns[i+1:]:
            area=rect_overlap_area(a,b)
            if area>0: errors.append(f"party buttons overlap {a['text']}/{b['text']}: {area:.1f}px2")
        if not a["hitSelf"]:
            errors.append(f"party button {a['text']} hit intercepted by {a['hitTag']}")

def capture(page,out,case,errors,**extra):
    path=out/(case+".png")
    path.parent.mkdir(parents=True,exist_ok=True)
    try:
        page.screenshot(path=str(path),animations="disabled",timeout=10000)
        result={"sha256":sha256(path),**extra}
    except Exception as e:
        errors.append("capture failed: "+str(e))
        result=extra
    return {"status":"FAIL" if errors else "PASS","errors":errors,**result}

# assets-b packs (approved B art) ship only on gh-pages, not in the repo, so a
# local preview build 404s them and HUD art never renders. Serve the exact
# production pack bytes for those paths; every other request stays local and
# any pack fetch failure still surfaces as a browser error (no weakening).
ASSETS_B_ORIGIN = "https://tomi-peter.github.io/sword-rune/"
_assets_b_cache = {}
SUBSTITUTED=[]
def route_assets_b(page):
    def handler(route):
        SUBSTITUTED.append(route.request.url.split("/assets-b/",1)[1].split("?",1)[0])
        url = route.request.url
        rel = url.split("/assets-b/",1)[1].split("?",1)[0]
        try:
            local=Path(os.environ.get("SR_ASSETS_B_LOCAL",""))/rel
            if local.is_file():
                route.fulfill(status=200, content_type="application/javascript", body=local.read_bytes()); return
            if rel not in _assets_b_cache:
                with urllib.request.urlopen(ASSETS_B_ORIGIN+"assets-b/"+rel, timeout=30) as r:
                    _assets_b_cache[rel] = r.read()
            route.fulfill(status=200, content_type="application/javascript", body=_assets_b_cache[rel])
        except Exception:
            # QA-only packs (core-11/12 staff/bow) do not exist on
            # production; they ship with the candidate under qa/assets-b/.
            # Substituting production bytes for them manufactured a 404 and
            # hid the candidate's own pack. Fall through to the local
            # server so the candidate bytes are what actually renders;
            # if neither exists the local 404 still surfaces as an error.
            route.continue_()
    page.route("**/assets-b/**", handler)

def run_browser(url,out,sha,published=False,runtime_sha=None):
    from playwright.sync_api import sync_playwright
    report={"candidate_sha":sha,"runtime_sha":runtime_sha or sha,"published":published,"served_sha":None,"url":url,"cases":{},"performance":{k:[] for k in PROFILES},"browser_errors":[],"service_worker":"NOT_TESTED (contexts block SW; manual item required)","assets_b_substituted":[]}
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('REGRESSION_CHROMIUM_EXECUTABLE'))
        for w,h in VIEWPORTS:
            prefix=f"{w}x{h}/"
            context=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=True,has_touch=True,locale="ko-KR",reduced_motion="reduce",service_workers="allow" if published else "block")
            page=context.new_page()
            if not published: route_assets_b(page)
            page.on("pageerror",lambda e:report["browser_errors"].append(str(e)))
            page.on("response",lambda r: report["browser_errors"].append(f"HTTP {r.status}: {r.url}") if r.status>=400 else None)
            try:
                boot(page,url)
                served=page.evaluate("() => window.__SR_BUILD__?.commit || null")
                if report["served_sha"] is None: report["served_sha"]=served
                if sha and served!=(runtime_sha or sha):
                    report["browser_errors"].append(f"served build SHA {served} != candidate {runtime_sha or sha}")
                if published:
                    title=page.evaluate("() => document.body.innerText.slice(0,400)")
                    if "QA ·" not in title or (runtime_sha or sha)[:7] not in title:
                        report["browser_errors"].append("QA title fingerprint missing: "+title[:120])
                errs=[]
                for sel in ("#titleBg","#titleHero","#titleSomi","#titleLighthouse"): inspect_image(page,sel,1,errs)
                report["cases"][prefix+"title"]=capture(page,out,prefix+"title",errs)
                start(page)
                errs=[]; bounds(page,errs)
                for sel,n in (("#portrait",1),("#portraitFrame",1),(".nameplateArt",1),("#goldPill .curIc",2),("#nav .navIc",6)):
                    inspect_image(page,sel,n,errs)
                hero=page.locator("#heroName")
                hero_info=hero.evaluate("""n=>{const a=n.getBoundingClientRect(),b=document.querySelector('#profileInfo').getBoundingClientRect();
                  return {font:parseFloat(getComputedStyle(n).fontSize), gap:a.top-b.top, inside:a.left>=b.left && a.right<=b.right+1 && a.bottom<=b.bottom+1, clipped:n.scrollWidth>n.clientWidth+1};}""")
                if not hero_info["inside"] or hero_info["gap"]<3 or hero_info["clipped"]:
                    errs.append("hero name clipped or against nameplate border: "+str(hero_info))
                # Currency regeneration: change gold via QA hook (refreshHud)
                # and re-inspect; icons must survive without node recreation.
                try:
                    before=page.evaluate("() => { const i=document.querySelector('#goldPill .curIc'); i.dataset.guardMark='1'; return document.querySelector('#goldAmt')?.textContent; }")
                    page.evaluate("() => { const g=window.__game; if(g) g.grant({gold:(g.state().gold||0)+12345}); }")
                    page.wait_for_timeout(300)
                    after=page.evaluate("() => ({amt:document.querySelector('#goldAmt')?.textContent, sameNode:!!document.querySelector('#goldPill .curIc[data-guard-mark]'), icons:[...document.querySelectorAll('#goldPill .curIc')].map(i=>i.dataset.bAsset)})")
                    if not after["sameNode"]: errs.append("currency icon node recreated on refreshHud")
                    if after["icons"]!=["hud-icon:gold_coin","hud-icon:essence_gem"]: errs.append("currency icons wrong: "+str(after["icons"]))
                    if before==after["amt"]: errs.append("gold amount did not change after grant")
                    inspect_image(page,"#goldPill .curIc",2,errs)
                except Exception as e: errs.append("currency regeneration check: "+str(e).splitlines()[0])
                report["cases"][prefix+"field"]=capture(page,out,prefix+"field",errs,hero_font_px=hero_info["font"])
                def screen(name,action,check=None):
                    errs=[]
                    try:
                        action()
                        bounds(page,errs)
                        if check: check(errs)
                    except Exception as e: errs.append(str(e).splitlines()[0])
                    report["cases"][prefix+name]=capture(page,out,prefix+name,errs)
                screen("stats",lambda: (modal(page,"hero"),page.locator('[data-tab=stats]').click(timeout=4000,no_wait_after=True)))
                def choose_class(c):
                    modal(page,"hero")
                    page.locator('[data-tab=class]').click(timeout=4000,no_wait_after=True)
                    page.locator(f'[data-pick-class={c}]').click(timeout=4000,no_wait_after=True)
                def check_class(errs):
                    if page.locator(".advCard").count()!=3: errs.append("Expected three advancement cards")
                    inspect_image(page,".advCard img",3,errs)
                    # A badge is allowed only alongside actual original art, never as its replacement.
                    if page.locator(".advCard").count()==3:
                        for card in page.locator(".advCard").all():
                            if card.locator("img").count()!=1: errs.append("Missing advancement portrait: "+card.inner_text())
                    # Promotion buttons must be reachable and unclipped.
                    btns=page.locator(".advBtnRow .g3Btn")
                    if btns.count()!=2: errs.append(f"advBtnRow buttons: {btns.count()} != 2")
                    for i in range(btns.count()):
                        b=btns.nth(i); b.scroll_into_view_if_needed(timeout=4000); page.wait_for_timeout(120)
                        geo=b.evaluate("""n=>{const r=n.getBoundingClientRect(),m=document.querySelector('#modal').getBoundingClientRect();
                          const cx=r.left+r.width/2,cy=r.top+r.height/2,hit=document.elementFromPoint(cx,cy);
                          return {w:r.width,h:r.height,inside:r.left>=m.left-1&&r.right<=m.right+1&&r.top>=m.top-1&&r.bottom<=m.bottom+1,
                            inView:r.top>=0&&r.bottom<=innerHeight,hit:!!hit&&(hit===n||n.contains(hit)),
                            textClipped:n.scrollWidth>n.clientWidth+1};}""")
                        if not geo["inside"] or not geo["inView"] or not geo["hit"] or geo["textClipped"] or geo["h"]<36:
                            errs.append(f"promotion button[{i}] clipped/unreachable: {geo}")
                for c in CLASSES:
                    screen("class-"+c,lambda c=c:choose_class(c),check_class)
                def check_skill(errs):
                    nodes=page.locator("[data-skill-node]")
                    kinds=set(nodes.evaluate_all("ns=>ns.map(n=>n.dataset.kind)"))
                    if nodes.count()!=30 or kinds!={"active","passive","awaken"}:
                        errs.append(f"Expected 30 unified active/passive/awakening nodes, found {nodes.count()}, {sorted(kinds)}")
                    check_skill_layout(page,errs)
                screen("skill",lambda:(modal(page,"hero"),page.locator('[data-tab=skill]').click(timeout=4000,no_wait_after=True)),check_skill)
                def check_bag(errs):
                    # Bag icons load lazily (core-6..12 after entry); wait for
                    # the actual decode condition instead of a fixed sleep.
                    try:
                        page.wait_for_function("""() => [...document.querySelectorAll('[data-b-icon="weapon_sprout_staff"],[data-b-icon="weapon_wind_bow"]')]
                          .every(i => i.complete && i.naturalWidth > 1)""",timeout=15000)
                    except Exception:
                        pass  # inspect_image below records the precise failure
                    # PR18 staff/bow must render registered PNGs, never temp SVG.
                    for icon in ("weapon_sprout_staff","weapon_wind_bow"):
                        sel=f'[data-b-icon="{icon}"]'
                        if page.locator(sel).count()<1: errs.append(f"bag missing registered icon {icon} (temp graphic?)")
                        else: inspect_image(page,sel,page.locator(sel).count(),errs)
                def open_bag():
                    page.evaluate("""() => { const g=window.__game; if(!g) return;
                      const inv=[...(g.state().items||[])];
                      for(const d of ['staff1','bow1']) if(!inv.some(i=>i.defId===d))
                        inv.push({uid:'guard-'+d,defId:d,plus:0,optAtk:0,optDef:0,optHp:0});
                      g.grant({items:inv}); }""")
                    modal(page,"bag"); page.wait_for_timeout(600)
                screen("bag",open_bag,check_bag)
                screen("party",lambda:modal(page,"party"),lambda errs:check_party_layout(page,errs))
                screen("quest",lambda:modal(page,"quest"))
                screen("settings",lambda:modal(page,"settings"),lambda errs:check_settings_layout(page,errs))
                def open_patch():
                    # At 320x568 the button sits below the modal scroll fold;
                    # scroll it into view first (same as promotion buttons)
                    # instead of relying on click auto-scroll under load.
                    btn=page.locator("#patchNotesOpen")
                    btn.scroll_into_view_if_needed(timeout=4000)
                    btn.click(timeout=4000,no_wait_after=True)
                screen("patch",open_patch)
            except Exception as e:
                report["browser_errors"].append(f"{prefix}: {str(e).splitlines()[0]}")
            finally:
                context.close()
            for s in SCREENS:
                report["cases"].setdefault(prefix+s,{"status":"NOT_TESTED","errors":["scenario not reached"]})
        # Cold, throttled (4 Mbps, 100ms RTT simulation), and warm start. Three samples each.
        for _ in range(3):
            ctx=browser.new_context(viewport={"width":360,"height":674},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="allow" if published else "block")
            try:
                page=ctx.new_page()
                if not published: route_assets_b(page)
                report["performance"]["cold_start_ms"].append(boot(page,url))
                report["performance"]["warm_start_ms"].append(boot(page,url))
            except Exception as e: report["browser_errors"].append("cold/warm: "+str(e).splitlines()[0])
            finally: ctx.close()
            ctx=browser.new_context(viewport={"width":360,"height":674},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="allow" if published else "block")
            try:
                page=ctx.new_page()
                if not published: route_assets_b(page)
                cdp=ctx.new_cdp_session(page)
                cdp.send("Network.enable")
                cdp.send("Network.emulateNetworkConditions",{"offline":False,"latency":100,"downloadThroughput":500000,"uploadThroughput":500000})
                report["performance"]["slow_start_ms"].append(boot(page,url))
            except Exception as e: report["browser_errors"].append("slow: "+str(e).splitlines()[0])
            finally: ctx.close()
        browser.close()
    report["assets_b_substituted"]=sorted(set(SUBSTITUTED))
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    return report

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("mode",choices=("capture","verify","baseline"))
    ap.add_argument("--url",default="http://127.0.0.1:4173/")
    ap.add_argument("--out",type=Path,default=Path("regression-output"))
    ap.add_argument("--sha",default="")
    a=ap.parse_args()
    b=json.loads((ROOT/"baseline.json").read_text())
    if a.mode=="capture":
        if not SHA.match(a.sha or ""):
            print("capture requires --sha <40-hex candidate SHA>"); return 1
        r=run_browser(a.url,a.out,a.sha)
        failed=[k for k,v in r["cases"].items() if v["status"]!="PASS"]
        print("Browser capture:",len(r["cases"])-len(failed),"PASS;",len(failed),"FAIL/NOT_TESTED")
        return 1 if failed or r["browser_errors"] or any(len(r["performance"][k])<3 for k in PROFILES) else 0
    elif a.mode=="baseline": errors=validate_baseline(b)
    else:
        try: errors=validate_report(b,json.loads((a.out/"report.json").read_text()),a.out,a.sha)
        except (OSError,ValueError,TypeError,KeyError) as e: errors=["Report invalid or missing: "+str(e)]
    print("\n".join(errors) if errors else "Automated visual/performance gate PASS; independent and real-device approval still required.")
    return 1 if errors else 0

if __name__=="__main__":
    sys.exit(main())
