#!/usr/bin/env python3
"""Independent, fail-closed G1 bag visual gate. Run the trusted main copy.

Requires Python 3 and Playwright Chromium. No game save or production access.
The asset cache is optional: <cache>/<commit>/<asset path>[.b64].
Without it, assets are read from pinned Git objects (not the candidate worktree).
"""
import argparse
import base64
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit, unquote

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
RAW = "raw.githubusercontent.com"
OWNER_REPO = "/Tomi-Peter/sword-rune/"
EPS = 2


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args],
                                   stderr=subprocess.DEVNULL)


def read_asset(asset, ref, repo, cache):
    if ref not in asset["allowed_refs"]:
        raise ValueError("unapproved asset ref: " + ref)
    path = asset["path"]
    if cache and (cache / ref / path).is_file():
        data = (cache / ref / path).read_bytes()
    elif cache and (cache / ref / (path + ".b64")).is_file():
        data = base64.b64decode((cache / ref / (path + ".b64")).read_text(), validate=False)
    elif repo:
        data = git(repo, "show", ref + ":" + path)
    else:
        raise FileNotFoundError(ref + ":" + path)
    if sha(data) != asset["sha256"]:
        raise ValueError("SHA-256 mismatch: " + path)
    if "bytes" in asset and len(data) != asset["bytes"]:
        raise ValueError("byte length mismatch: " + path)
    return data


def check_scope(args, lock, source):
    if not args.repo or not args.base or not args.head:
        return {"status": "NOT_TESTED", "reason": "Pass --repo, --base and --head to verify exact candidate diff."}
    try:
        base = git(args.repo, "rev-parse", args.base + "^{commit}").decode().strip()
        head = git(args.repo, "rev-parse", args.head + "^{commit}").decode().strip()
        if base != lock["g1_diff_base"]:
            return {"status":"FAIL","reason":"Wrong G1 diff base; use the locked base.",
                    "base":base,"expected":lock["g1_diff_base"],"head":head}
        git(args.repo, "merge-base", "--is-ancestor", base, head)
        changed = git(args.repo, "diff", "--name-only", "--no-renames", "-z", base, head).decode().split("\0")
        changed = [p for p in changed if p]
        bad = [p for p in changed if not p.startswith(lock["allowed_candidate_prefix"])]
        exact = git(args.repo, "show", head + ":" + lock["allowed_candidate_prefix"] + "execution.html") == source
        return {"status": "PASS" if changed and not bad and exact else "FAIL",
                "base": base, "head": head, "changed": changed, "out_of_scope": bad,
                "candidate_matches_head": exact}
    except Exception as exc:
        return {"status": "FAIL", "reason": str(exc)}


# Measure both dimensions, ancestor clipping and physical hit target, not DOM visibility alone.
# Disabled actions still must be visible; they do not need to accept a click.
MEASURE = r"""() => {
  const eps=2, q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const visible=e=>{if(!e)return false;const r=rect(e),s=getComputedStyle(e);
    return r.w>0&&r.h>0&&s.visibility!=='hidden'&&s.display!=='none'};
  const hit=e=>{
    if(!visible(e))return {pass:false,reason:'hidden or missing'};
    const r=rect(e);let l=0,t=0,rr=innerWidth,b=innerHeight;
    for(let p=e.parentElement;p;p=p.parentElement){
      const s=getComputedStyle(p),a=p.getBoundingClientRect();
      const x=a.left+p.clientLeft,y=a.top+p.clientTop;
      if(['auto','scroll','hidden','clip'].includes(s.overflowX)){l=Math.max(l,x);rr=Math.min(rr,x+p.clientWidth)}
      if(['auto','scroll','hidden','clip'].includes(s.overflowY)){t=Math.max(t,y);b=Math.min(b,y+p.clientHeight)}
    }
    const full=r.x>=l-eps&&r.y>=t-eps&&r.right<=rr+eps&&r.bottom<=b+eps;
    const target=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);
    return {pass:full&&!!target&&(target===e||e.contains(target)),full,hit:!!target&&(target===e||e.contains(target)),rect:r,
      clip:{left:l,top:t,right:rr,bottom:b},minTouch:r.w>=43.9&&r.h>=43.9,disabled:!!e.disabled};
  };
  const box=s=>{const e=q(s);return visible(e)?{...rect(e),client:e.clientHeight,scroll:e.scrollHeight,scrollTop:e.scrollTop,
      clientWidth:e.clientWidth,scrollWidth:e.scrollWidth}:null};
  const chips=all('.chips button,.chips select,.chips [role=button]').filter(visible);
  const rows=[];
  for(const e of chips){const y=rect(e).y;if(!rows.some(t=>Math.abs(t-y)<=4))rows.push(y)}
  const controls={};
  for(const [key,s] of Object.entries({close:'.xbtn',auto:'[data-act=auto]',bulk:'[data-act=bulk]',set:'[data-act=setToggle]',
      enhance:'[data-act=enhance]',equip:'[data-act=equip]',decompose:'[data-act=decompose]',detailClose:'.dx'})){
    if(q(s))controls[key]=hit(q(s));
  }
  const filterHits=chips.map(e=>({label:e.getAttribute('aria-label')||e.textContent.trim(),...hit(e)}));
  const g=q('.grid'),d=q('.detail');
  const overlap=(a,b)=>!!a&&!!b&&Math.min(a.right,b.right)-Math.max(a.x,b.x)>eps&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>eps;
  const grid=box('.gridwrap'),detail=box('.detail'),fixed=box('.fixed'),nav=box('.nav');
  const cells=all('.cell'),last=cells.at(-1);
  const equippedMarked=cells.filter(e=>e.querySelector('.eqcheck')).map(e=>e.getAttribute('data-uid'));
  const equippedLabels=cells.filter(e=>(e.getAttribute('aria-label')||'').includes('장착 중')).map(e=>e.getAttribute('data-uid'));
  const equippedBadgesAgree=equippedMarked.every(uid=>!!uid)&&new Set(equippedMarked).size===equippedMarked.length&&JSON.stringify([...equippedMarked].sort())===JSON.stringify([...equippedLabels].sort());
  const bindings=[
    ['.avatar .pframe','src','art/hud-b-v1/components/portrait_frame.png'],
    ['.nameplate>img','src','art/hud-b-v1/components/character_nameplate.png'],
    ['.lv img','src','art/hud-b-v1/components/level_badge.png'],
    ['.bar .track img','src','art/hud-b-v1/components/meter_track.png'],
    ['#hpFill img','src','art/hud-b-v1/components/hp_fill.png'],
    ['#mpFill img','src','art/hud-b-v1/components/mp_fill.png'],
    ['.pill>img','src','art/hud-b-v1/components/currency_capsule.png'],
    ['.modal','borderImageSource','art/hud-b-v1/components/panel_cream.png'],
    ['.nav','backgroundImage','art/hud-b-v1/components/nav_bar.png'],
    ['.nav .on .selbg','src','art/hud-b-v1/components/nav_selected.png'],
    ...['adventure','character','bag','companions','quests','settings'].map(n=>
      ['.nav [data-nav='+n+'] .ic','src','art/hud-b-v1/icons/nav_'+n+'.png'])
  ];
  const assetBindings=bindings.map(([selector,attr,path])=>{
    const e=q(selector);const value=e?(attr==='src'?e.currentSrc:getComputedStyle(e)[attr]):'';
    return {selector,path,pass:!!value&&value.includes('/'+path)};
  });
  return {viewport:[innerWidth,innerHeight],widthOverflow:document.documentElement.scrollWidth-innerWidth,
    pageScroll:scrollY,boxes:{grid,detail,fixed,nav},filter:{rows:rows.length,box:box('.chips'),controls:filterHits},
    columns:g?getComputedStyle(g).gridTemplateColumns.trim().split(/\s+/).length:0,
    equipped:all('.slot').length,equippedRowPresent:!!q('.equip,#equip'),equippedMarked,equippedLabels,equippedBadgesAgree,
    cells:cells.length,controls,last:last?rect(last):null,firstCell:cells.length?hit(cells[0]):null,
    overlap:overlap(grid,detail)||overlap(grid,fixed)||overlap(detail,nav),
    badImages:all('img').filter(e=>!e.complete||!e.naturalWidth).map(e=>e.getAttribute('src')),
    unpinnedImages:all('img').filter(e=>!e.currentSrc.startsWith('https://raw.githubusercontent.com/Tomi-Peter/sword-rune/')).map(e=>e.getAttribute('src')),
    assetBindings,
    coreVisible:{hud:visible(q('.hud')),header:visible(q('.mhead')),nav:visible(q('.nav'))}
  };
}"""


def run(args, lock, source):
    assets = {a["path"]: a for a in lock["assets"]}
    loaded = {}
    inventory = []
    for a in assets.values():
        errors = []
        for ref in a["allowed_refs"]:
            try:
                loaded[(ref, a["path"])] = read_asset(a, ref, args.repo, args.cache)
                inventory.append({"path": a["path"], "ref": ref, "status": "PASS"})
                break
            except Exception as exc:
                errors.append(str(exc))
        else:
            inventory.append({"path": a["path"], "status": "FAIL", "errors": errors})
    if args.assets_only:
        return {"asset_inventory": inventory, "used_locked_assets": [],
                "blocked_resources": [], "viewports": [],
                "browser_execution": "NOT_TESTED (assets-only)"}
    used = set()
    blocked = []
    viewport_reports = []
    outdir = args.out.parent / (args.out.stem + "-screens")
    outdir.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        chrome = args.chromium or os.environ.get("CHROMIUM_PATH")
        try:
            browser = p.chromium.launch(executable_path=chrome, headless=True, args=["--no-sandbox"])
        except Exception as exc:
            return {"asset_inventory": inventory, "used_locked_assets": [],
                    "blocked_resources": [], "viewports": [],
                    "browser_execution": "NOT_TESTED", "execution_error": str(exc)}
        try:
            for width, height in lock["layout"]["viewports"]:
                record = {"viewport": [width, height], "checks": {}, "console_errors": []}
                checks = record["checks"]
                context = browser.new_context(viewport={"width": width, "height": height},
                                              device_scale_factor=1, has_touch=True, is_mobile=True,
                                              service_workers="block")
                page = context.new_page()
                errors = record["console_errors"]
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

                def serve(route):
                    url = route.request.url
                    u = urlsplit(url)
                    try:
                        if u.scheme != "https" or u.netloc != RAW or not u.path.startswith(OWNER_REPO):
                            raise ValueError("unregistered network resource")
                        ref, path = unquote(u.path[len(OWNER_REPO):]).split("/", 1)
                        a = assets[path]
                        if ref not in a["allowed_refs"]:
                            raise ValueError("unregistered ref")
                        key = (ref, path)
                        if key not in loaded:
                            loaded[key] = read_asset(a, ref, args.repo, args.cache)
                        used.add(path)
                        route.fulfill(status=200, body=loaded[key],
                                      content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
                    except Exception as exc:
                        blocked.append({"url": url, "reason": str(exc)})
                        route.abort()

                page.route("**/*", serve)
                try:
                    before_block = len(blocked)
                    page.set_content(source.decode("utf-8"), wait_until="load", timeout=30000)
                    page.screenshot(path=str(outdir / f"{width}x{height}-initial.png"))
                    m = page.evaluate(MEASURE)
                    record["initial"] = m
                    grid, detail = m["boxes"]["grid"], m["boxes"]["detail"]
                    chip = m["filter"]["box"]
                    req = ["close", "auto", "bulk", "set"]
                    if m["controls"].get("detailClose"):
                        req += ["detailClose", "enhance", "equip", "decompose"]
                    checks["viewport_exact"] = m["viewport"] == [width, height]
                    checks["five_columns_no_duplicate_slots"] = (m["columns"] == lock["layout"]["grid_columns"] and m["equipped"] == lock["layout"]["equipped_slots"] and not m["equippedRowPresent"])
                    checks["equipped_badges_preserved"] = m["equippedBadgesAgree"] and len(m["equippedMarked"]) == lock["layout"]["fixture_equipped_badges"]
                    checks["initial_unselected"] = "detailClose" not in m["controls"]
                    checks["filter_one_row"] = m["filter"]["rows"] == 1
                    checks["filter_no_horizontal_overflow"] = bool(chip and chip["scrollWidth"] <= chip["clientWidth"] + EPS)
                    checks["filter_touch_and_hit"] = bool(m["filter"]["controls"]) and all(c["pass"] and c.get("minTouch") for c in m["filter"]["controls"])
                    checks["required_controls_hit"] = all(m["controls"].get(k, {}).get("pass", False) and m["controls"][k].get("minTouch", False) for k in req)
                    checks["detail_no_second_scroll"] = bool(detail and detail["scroll"] <= detail["client"] + EPS)
                    checks["no_overlap"] = not m["overlap"] and m["widthOverflow"] <= EPS
                    checks["core_hud_header_nav"] = all(m["coreVisible"].values())
                    checks["image_integrity"] = not m["badImages"] and not m["unpinnedImages"] and len(blocked) == before_block
                    checks["locked_hud_nav_asset_bindings"] = bool(m["assetBindings"]) and all(b["pass"] for b in m["assetBindings"])
                    checks["list_scrollable"] = bool(grid and grid["h"] > 44 and grid["scroll"] > grid["client"])
                    # Genuine wheel input and before/after comparison. The fixture is not mutated by JS clicks.
                    if grid and grid["w"] > 0 and grid["h"] > 0:
                        page.mouse.move(grid["x"] + grid["w"]/2, grid["y"] + grid["h"]/2)
                        page.mouse.wheel(0, 100000)
                        page.wait_for_timeout(180)
                        after = page.evaluate(MEASURE)
                        record["after_scroll"] = after
                        def unchanged(name):
                            a,b=m["boxes"][name],after["boxes"][name]
                            return bool(a and b and abs(a["y"]-b["y"])<=EPS and abs(a["h"]-b["h"])<=EPS)
                        checks["fixed_before_after_scroll"] = unchanged("fixed") and unchanged("detail") and unchanged("nav") and m["pageScroll"]==after["pageScroll"]
                        g2=after["boxes"]["grid"]
                        checks["scroll_reached_end"] = bool(g2 and g2["scrollTop"] > 0 and g2["scrollTop"]+g2["client"] >= g2["scroll"]-EPS and after["last"] and after["last"]["bottom"] <= g2["bottom"]+EPS)
                        checks["controls_remain_hit_after_scroll"] = all(after["controls"].get(k,{}).get("pass",False) for k in req)
                        page.screenshot(path=str(outdir/f"{width}x{height}-bottom.png"))
                    else:
                        checks["fixed_before_after_scroll"] = checks["scroll_reached_end"] = checks["controls_remain_hit_after_scroll"] = False
                    # The approved initial state is unselected. Return to the top and
                    # actually select a visible item, then close it and verify list restoration.
                    # No forced DOM click or mutation of candidate state.
                    if grid and grid["w"] > 0 and grid["h"] > 0:
                        page.mouse.move(grid["x"] + grid["w"]/2, grid["y"] + grid["h"]/2)
                        page.mouse.wheel(0, -100000)
                        page.wait_for_timeout(180)
                    top = page.evaluate(MEASURE)
                    record["before_detail_selection"] = top
                    checks["detail_select_hit"] = bool(top.get("firstCell") and top["firstCell"].get("pass"))
                    if checks["detail_select_hit"]:
                        page.locator(".grid .cell").first.click(timeout=2000)
                        selected = page.evaluate(MEASURE)
                        record["after_detail_selection"] = selected
                        selected_req = ["close", "auto", "bulk", "set", "detailClose", "enhance", "equip", "decompose"]
                        checks["selected_primary_controls_hit"] = all(selected["controls"].get(k,{}).get("pass",False) and selected["controls"][k].get("minTouch",False) for k in selected_req)
                        sd = selected["boxes"]["detail"]
                        checks["selected_detail_no_second_scroll"] = bool(sd and sd["scroll"] <= sd["client"] + EPS)
                        checks["selected_no_overlap"] = not selected["overlap"] and selected["widthOverflow"] <= EPS
                        if selected["controls"].get("detailClose", {}).get("pass"):
                            page.locator(".dx").click(timeout=2000)
                            closed=page.evaluate(MEASURE)
                            record["after_detail_close"]=closed
                            checks["detail_close_removes_selection"] = "detailClose" not in closed["controls"]
                            checks["closed_primary_controls_hit"] = all(closed["controls"].get(k,{}).get("pass",False) and closed["controls"][k].get("minTouch",False) for k in ["auto","bulk","set"])
                            cg = closed["boxes"]["grid"]
                            checks["detail_close_restores_grid"] = bool(grid and cg and abs(cg["h"]-grid["h"])<=EPS)
                        else:
                            checks["detail_close_removes_selection"] = checks["closed_primary_controls_hit"] = checks["detail_close_restores_grid"] = False
                    else:
                        checks["selected_primary_controls_hit"] = checks["selected_detail_no_second_scroll"] = checks["selected_no_overlap"] = False
                        checks["detail_close_removes_selection"] = checks["closed_primary_controls_hit"] = checks["detail_close_restores_grid"] = False
                    checks["no_console_or_resource_errors"] = not errors and len(blocked)==before_block
                except Exception as exc:
                    record["exception"] = str(exc)
                    checks["execution_completed"] = False
                finally:
                    context.close()
                    record["status"] = "PASS" if checks and all(checks.values()) else "FAIL"
                    viewport_reports.append(record)
        finally:
            browser.close()
    return {"asset_inventory": inventory, "used_locked_assets": sorted(used),
            "blocked_resources": blocked, "viewports": viewport_reports,
            "browser_execution":"TESTED","screenshots_local": str(outdir)}


# ---------------------------------------------------------------------------
# "screens" mode — approved-design gate for the Stage 4 screens (character /
# jobs / skills) against approved baseline 468b2222.
#
# Selected only when the lock JSON carries "mode": "screens" (design-lock.stage4.json).
# The bag G1 code path above is untouched and the default lock (design-lock.json)
# keeps its exact previous behaviour.
#
# The approved mockup (468b2222 preview.html/preview.js/common-ui.css) is rendered
# in the SAME browser and SAME viewport as the candidate game, and every baseline
# value is measured live in that run (no hand-written golden numbers).  Real game
# data (numbers / names / level / gold / stats) is recorded separately from design
# structure, geometry, scroll, pinned UI and asset hashes.
# Exit codes: 0 = PASS, 1 = FAIL (design mismatch), 2 = NOT_TESTED (could not run).
# ---------------------------------------------------------------------------

SCREENS_MEASURE = r"""async (cfg) => {
  const EPS = 2;
  const modal = document.querySelector('.modal');
  if (!modal) return {error: 'modal not found'};
  const head = modal.querySelector('.mhead');
  const body = modal.querySelector('.body');
  const foot = modal.querySelector('.foot');
  const q = (s, r) => (r || document).querySelector(s);
  const all = (s, r) => [...(r || document).querySelectorAll(s)];
  const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const r2 = v => Math.round(v * 100) / 100;
  const rect = e => { if (!e) return null; const r = e.getBoundingClientRect();
    return [r2(r.x), r2(r.y), r2(r.width), r2(r.height)]; };
  const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return {x:r2(r.x), y:r2(r.y), w:r2(r.width), h:r2(r.height), sh:e.scrollHeight, ch:e.clientHeight,
      sw:e.scrollWidth, cw:e.clientWidth, ovY:s.overflowY, ovX:s.overflowX, st:e.scrollTop}; };
  const inScroll = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p); if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + EPS) return true; } return false; };
  const hit = e => { if (!vis(e)) return false; const r = e.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  const touchOk = e => { const r = e.getBoundingClientRect(); return r.width >= 43.9 && r.height >= 43.9; };
  const txt = e => (e.textContent || '').replace(/\s+/g, ' ').trim();

  // --- semantic structure tree (design roles, not internal DOM implementation) ---
  const DROP = new Set(['selected', 'open', 'locked', 'locked-edge', 'blue', 'green', 'hidden', 'sr-scroll-fit', 'sr-scroll-live', ...(cfg.ignored_classes || [])]);
  const exc = cfg.exceptions || [];
  const variants = cfg.variants || [];
  const isExc = el => exc.some(x => { try { return el.matches(x.selector); } catch (err) { return false; } });
  const designClasses = el => (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/)
    .filter(c => c && !c.startsWith('sr-') && !DROP.has(c));
  const canon = (el, parent) => {
    const tag = el.tagName.toLowerCase();
    for (const v of variants) {
      if (v.tag && v.tag !== tag) continue;
      if (v.parent_cls && !(parent && parent.classList && parent.classList.contains(v.parent_cls))) continue;
      if (v.cls && !(el.classList && el.classList.contains(v.cls))) continue;
      return {t: v.canonical, c: ''};
    }
    return {t: tag, c: designClasses(el).slice(0, 5).join('.')};
  };
  const kids = el => [...el.children].filter(c => !['SCRIPT', 'STYLE', 'SVG'].includes(c.tagName) && vis(c) && !isExc(c));
  const walk = (el, depth) => {
    const node = canon(el, el.parentElement);
    if (depth < 14) { const k = kids(el); if (k.length) node.k = k.map(c => walk(c, depth + 1)); }
    return node;
  };

  // --- geometry anchors (design boxes only; text-driven boxes are data roles) ---
  const anchors = {};
  for (const [name, sel, mode] of cfg.anchors || []) {
    if (mode === 'one') anchors[name] = rect(q(sel, modal));
    else if (mode === 'all') anchors[name] = all(sel, modal).filter(vis).map(rect);
    else if (mode.startsWith('rel:')) {
      const baseEl = q(mode.slice(4), modal); const b = baseEl ? baseEl.getBoundingClientRect() : null;
      anchors[name] = b ? all(sel, modal).filter(vis).map(e => { const r = e.getBoundingClientRect();
        return [r2(r.x - b.x), r2(r.y - b.y), r2(r.width), r2(r.height)]; }) : [];
    }
    else if (mode.startsWith('relscroll:')) {
      const baseEl = q(mode.slice(10), modal); const b = baseEl ? baseEl.getBoundingClientRect() : null;
      anchors[name] = b ? all(sel, modal).filter(vis).map(e => { const r = e.getBoundingClientRect();
        return [r2(r.x - b.x), r2(r.y - b.y + baseEl.scrollTop), r2(r.width), r2(r.height)]; }) : [];
    }
  }
  const counts = {};
  for (const [name, sel] of cfg.counts || []) counts[name] = all(sel, modal).filter(vis).length;

  const tabs = all('.tabs .tab', modal).filter(vis).map(e => ({text: txt(e),
    selected: e.classList.contains('selected'), r: rect(e), hit: hit(e), touch: touchOk(e)}));
  const footBtns = all('.foot .btn, .foot button', foot || document).filter(vis).map(e => ({text: txt(e),
    r: rect(e), hit: hit(e), disabled: !!e.disabled, touch: touchOk(e)}));

  const interactive = [];
  for (const e of all('button,[role=button],a[href],select,input', modal)) {
    if (!vis(e)) continue; const r = e.getBoundingClientRect();
    interactive.push({label: (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30),
      cls: (typeof e.className === 'string' ? e.className : '').trim().slice(0, 40),
      w: r2(r.width), h: r2(r.height), scroll: inScroll(e), hit: hit(e), touch: touchOk(e)});
  }

  const scrollables = [];
  for (const e of [modal, ...all('*', modal)]) {
    const s = getComputedStyle(e);
    if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + EPS) {
      const cl = designClasses(e).slice(0, 3).join('.');
      scrollables.push(e.tagName.toLowerCase() + (cl ? '.' + cl : ''));
    }
  }

  const exceptions = exc.map(x => {
    const nodes = all(x.selector, modal).filter(vis);
    const cont = q(x.container || '.modal', modal);
    const cr = cont ? cont.getBoundingClientRect() : null;
    const out = {id: x.id, selector: x.selector, count: nodes.length, container: !!cont};
    if (nodes.length) {
      const e = nodes[0]; const r = e.getBoundingClientRect();
      out.rect = rect(e);
      out.label = (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      out.aria = e.getAttribute('aria-label') || '';
      out.within_container = !!cr && r.x >= cr.x - EPS && r.y >= cr.y - EPS && r.right <= cr.right + EPS && r.bottom <= cr.bottom + EPS;
      out.requires = (x.requires || []).map(sel => ({selector: sel, count: all(sel, e).length}));
      out.siblings_overlap = false;
      if (cont) for (const sib of [...cont.children]) {
        if (sib === e || sib.contains(e) || e.contains(sib) || !vis(sib)) continue;
        const sr = sib.getBoundingClientRect();
        if (Math.min(r.right, sr.right) - Math.max(r.left, sr.left) > EPS && Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top) > EPS) out.siblings_overlap = true;
      }
    }
    return out;
  });

  const forbidden = (cfg.forbidden || []).map(x => ({selector: x.selector, reason: x.reason, count: all(x.selector, modal).length}));
  const modalText = (modal.innerText || '').replace(/\s+/g, ' ');
  const forbiddenText = (cfg.forbidden_text || []).map(t => ({text: t.text, reason: t.reason, found: modalText.includes(t.text)}));

  const texts = {};
  for (const [name, sel] of cfg.text_roles || []) texts[name] = all(sel, modal).filter(vis).map(txt);

  // --- computed style snapshot (colors / borders / typography) ---
  // Element-by-element: capture EVERY element matched by each style role selector in DOM order
  // (querySelectorAll, not querySelector's first match only) so non-first buttons/cards
  // (.job-choice[1], .job-stage[2], .doll-slot[2], .foot .btn[1], ...) are compared too.
  // Element counts are recorded and compared against the approved baseline as well.
  const STYLE_PROPS = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor',
    'borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopLeftRadius','borderTopRightRadius',
    'borderBottomLeftRadius','borderBottomRightRadius','fontSize','fontWeight','lineHeight','letterSpacing','fontFamily'];
  const styles = {};
  for (const [name, sel] of cfg.style_roles || []) {
    const els = all(sel, modal);
    if (!els.length) { styles[name] = {selector: sel, count: 0, elements: []}; continue; }
    const elements = els.map(e => {
      const cs = getComputedStyle(e); const o = {};
      for (const p of STYLE_PROPS) o[p] = cs.getPropertyValue(p.replace(/[A-Z]/g, m => '-' + m.toLowerCase()));
      return o;
    });
    styles[name] = {selector: sel, count: elements.length, elements};
  }

  // --- rendered asset usage & per-skill-node icon mapping ---
  const hashData = async (s) => {
    const m = String(s).match(/data:image\/[a-z+]+;base64,([A-Za-z0-9+/=]+)/);
    if (!m) return null;
    const bin = atob(m[1]); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const d = await crypto.subtle.digest('SHA-256', arr);
    return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
  };
  const hashUrl = async (u) => {
    try { const buf = await (await fetch(u, {cache: 'no-store'})).arrayBuffer();
      const d = await crypto.subtle.digest('SHA-256', buf);
      return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (err) { return 'ERR'; }
  };
  const nodeId = el => el.getAttribute('data-id') || el.getAttribute('data-skill-node') || el.getAttribute('data-node') || el.getAttribute('data-skill') || '';
  const pathOf = (e) => {
    const segs = []; let cur = e;
    while (cur && cur !== modal) {
      const p = cur.parentElement; const cls = designClasses(cur).slice(0, 2).join('.');
      const sibs = [...p.children].filter(x => x.tagName === cur.tagName && designClasses(x).slice(0, 2).join('.') === cls);
      let seg = cur.tagName.toLowerCase() + (cls ? '.' + cls : '');
      if (cur.classList && cur.classList.contains('node')) seg += '#' + nodeId(cur);
      else if (sibs.length > 1) seg += '[' + sibs.indexOf(cur) + ']';
      segs.unshift(seg); cur = p;
    }
    return segs.join('>');
  };
  const renderedAssets = [];
  for (const e of all('img', modal)) {
    if (!vis(e)) continue;
    const src = e.currentSrc || e.src || '';
    let h = null;
    if (src.startsWith('data:')) h = await hashData(src);
    else if (src.startsWith('http')) h = await hashUrl(src);
    renderedAssets.push({path: pathOf(e), kind: 'img', hash: h, bgPos: null, bgSize: null, loaded: !!(e.complete && e.naturalWidth > 0)});
  }
  for (const e of all('*', modal)) {
    if (!vis(e)) continue; const cs = getComputedStyle(e); const bg = cs.backgroundImage;
    if (!bg || bg === 'none' || !bg.includes('url(')) continue;
    const m = bg.match(/url\(["']?([^"')]+)["']?\)/); if (!m) continue;
    const u = m[1]; const h = u.startsWith('data:') ? await hashData(u) : await hashUrl(u);
    renderedAssets.push({path: pathOf(e), kind: 'bg', hash: h, bgPos: cs.backgroundPosition, bgSize: cs.backgroundSize, loaded: !!h && h !== 'ERR'});
  }
  const nodes = [];
  for (const e of all('.node', modal)) {
    if (!vis(e)) continue;
    const art = e.querySelector('.nodeart'); const cs = art ? getComputedStyle(art) : null;
    let h = null, bgPos = null, bgSize = null;
    if (art) {
      const bg = cs.backgroundImage;
      if (bg && bg.includes('url(')) { const u = bg.match(/url\(["']?([^"')]+)/)[1]; h = u.startsWith('data:') ? await hashData(u) : await hashUrl(u); bgPos = cs.backgroundPosition; bgSize = cs.backgroundSize; }
      else if (art.tagName === 'IMG') { const src = art.currentSrc || art.src; h = src.startsWith('data:') ? await hashData(src) : await hashUrl(src); }
    }
    const kind = ['active', 'passive', 'awaken'].filter(k => e.classList.contains(k)).join(',');
    nodes.push({id: nodeId(e), name: txt(e.querySelector('.node-name') || {textContent: ''}), kind,
      artTag: art ? art.tagName.toLowerCase() : null, hash: h, bgPos, bgSize,
      loaded: art ? (art.tagName === 'IMG' ? !!(art.complete && art.naturalWidth > 0) : !!h && h !== 'ERR') : false});
  }

  const closeBtn = q('.mhead .close', modal);
  const skillSp = q('.mhead .skill-sp', modal);
  const headIcon = q('.mhead .head-icon', modal);
  const imgs = all('img', modal).filter(vis).map(e => ({src: (e.getAttribute('src') || '').slice(0, 100), loaded: e.complete && e.naturalWidth > 0}));
  const doc = document.documentElement;

  return {
    viewport: [innerWidth, innerHeight],
    modal: {rect: rect(modal), cls: modal.className, visible: vis(modal)},
    head: {rect: rect(head), visible: vis(head)},
    body: box(body),
    foot: {rect: rect(foot), visible: vis(foot), box: box(foot)},
    tabs, foot_btns: footBtns,
    close: closeBtn ? {r: rect(closeBtn), hit: hit(closeBtn), touch: touchOk(closeBtn)} : null,
    skill_sp: (skillSp && vis(skillSp)) ? {r: rect(skillSp), text: txt(skillSp), hit: hit(skillSp), touch: touchOk(skillSp)} : null,
    head_icon: headIcon ? {present: true, visible: vis(headIcon), loaded: headIcon.complete && headIcon.naturalWidth > 0, r: rect(headIcon)} : {present: false},
    anchors, counts, scrollables, interactive, exceptions, forbidden,
    forbidden_text: forbiddenText, texts, imgs, styles, rendered_assets: renderedAssets, nodes,
    doc: {sw: doc.scrollWidth, sh: doc.scrollHeight, cw: doc.clientWidth, ch: doc.clientHeight, scrollY: window.scrollY, iw: innerWidth, ih: innerHeight},
    trees: {head: walk(head, 0), body: walk(body, 0), foot: walk(foot, 0)}
  };
}
"""

SCREENS_HASHES = r"""async (urls) => {
  const out = {};
  for (const u of urls) {
    try {
      const buf = await (await fetch(u, {cache: 'no-store'})).arrayBuffer();
      const d = await crypto.subtle.digest('SHA-256', buf);
      out[u] = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (err) { out[u] = 'ERR:' + String(err); }
  }
  return out;
}"""

SCREENS_ATLAS = r"""() => {
  const out = [];
  for (const e of document.querySelectorAll('.tree-body .nodeart, .tree-body [style*="background-image"]')) {
    const bg = getComputedStyle(e).backgroundImage || '';
    const m = bg.match(/data:image\/[a-z+]+;base64,([A-Za-z0-9+/=]+)/);
    if (m) out.push(m[1]);
  }
  return out;
}"""


class ScreensNotTested(Exception):
    pass


def _screens_http_server(directory):
    import functools
    import http.server
    import socketserver
    import threading

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    handler = functools.partial(Quiet, directory=str(directory))
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    srv.daemon_threads = True
    srv.allow_reuse_address = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def _screens_baseline_dir(args, lock):
    """Materialize the approved baseline (468b2222) files and verify their locked bytes."""
    import tempfile
    b = lock["baseline"]
    files = b["files"]
    if args.baseline_dir:
        d = args.baseline_dir
        source = "baseline-dir:" + str(d)
    elif args.repo:
        d = Path(tempfile.mkdtemp(prefix="design-lock-baseline-"))
        for rel in files:
            try:
                data = git(args.repo, "show", b["ref"] + ":" + b["dir"] + "/" + rel)
            except Exception as exc:
                raise ScreensNotTested("cannot read approved baseline from git %s: %s (%s)" % (b["ref"], rel, exc))
            (d / rel).parent.mkdir(parents=True, exist_ok=True)
            (d / rel).write_bytes(data)
        source = "git:" + b["ref"]
    else:
        raise ScreensNotTested("approved baseline source missing: pass --baseline-dir or --repo (git objects at %s)" % b["ref"])
    for rel, meta in files.items():
        p = d / rel
        if not p.is_file():
            raise ScreensNotTested("approved baseline file missing: " + rel)
        data = p.read_bytes()
        if sha(data) != meta["sha256"]:
            raise ScreensNotTested("approved baseline file differs from locked 468b2222 bytes: " + rel)
        if "bytes" in meta and len(data) != meta["bytes"]:
            raise ScreensNotTested("approved baseline file byte length mismatch: " + rel)
    return Path(d), source


def _screens_candidate(args, lock, baseline_dir):
    c = str(args.candidate)
    if c == "baseline":
        return {"kind": "mockup", "source": "baseline", "dir": baseline_dir, "url": None}
    if c.startswith("http://") or c.startswith("https://"):
        u = urlsplit(c)
        kind = "mockup" if u.path.endswith("/preview.html") else "game"
        return {"kind": kind, "source": c, "url": c, "dir": None}
    p = Path(c)
    if not p.is_absolute():
        p = Path.cwd() / p
    if not p.exists():
        raise ScreensNotTested("candidate not found: " + c)
    if p.is_dir():
        if (p / "preview.html").is_file():
            return {"kind": "mockup", "source": str(p), "dir": p, "url": None}
        entry = lock.get("candidate", {}).get("entry", "index.html")
        if not (p / entry).is_file():
            raise ScreensNotTested("candidate directory has no %s: %s" % (entry, p))
        return {"kind": "game", "source": str(p), "dir": p, "url": None}
    raise ScreensNotTested("candidate must be 'baseline', an http(s) URL, or a built dist directory")


def _sig(node):
    return node["t"] + ("." + node["c"] if node.get("c") else "")


def _screens_tree_diff(a, b, path, out):
    if a["t"] != b["t"] or a.get("c", "") != b.get("c", ""):
        out.append({"kind": "node_mismatch", "path": path, "baseline": _sig(a), "candidate": _sig(b)})
        return
    ka, kb = a.get("k", []), b.get("k", [])
    for i in range(min(len(ka), len(kb))):
        _screens_tree_diff(ka[i], kb[i], path + " > " + _sig(ka[i]), out)
    for x in kb[len(ka):]:
        out.append({"kind": "extra_candidate_node", "path": path, "candidate": _sig(x)})
    for x in ka[len(kb):]:
        out.append({"kind": "missing_candidate_node", "path": path, "baseline": _sig(x)})


def _screens_rect_cmp(base, cand, tol):
    if base is None and cand is None:
        return []
    if base is None:
        return [{"problem": "unexpected_anchor"}]
    if cand is None:
        return [{"problem": "missing_anchor"}]
    bad = []
    for i, name in enumerate(["x", "y", "w", "h"]):
        limit = tol["abs_px"] if i < 2 else max(tol["abs_px"], tol["rel_frac"] * abs(base[i]))
        d = abs(base[i] - cand[i])
        if d > limit + 1e-9:
            bad.append({"field": name, "baseline": base[i], "candidate": cand[i], "delta": round(d, 2), "limit": round(limit, 2)})
    return bad


def _screens_compare_anchors(base, cand, anchor_names, tol):
    diffs = []
    for name in anchor_names:
        b = base.get(name)
        c = cand.get(name)
        if isinstance(b, list) and b and isinstance(b[0], list):
            if not isinstance(c, list):
                diffs.append({"anchor": name, "problem": "missing", "baseline": b, "candidate": c})
                continue
            if len(b) != len(c):
                diffs.append({"anchor": name, "problem": "count", "baseline": len(b), "candidate": len(c)})
                continue
            for i, (rb, rc) in enumerate(zip(b, c)):
                bad = _screens_rect_cmp(rb, rc, tol)
                if bad:
                    diffs.append({"anchor": "%s[%d]" % (name, i), "baseline": rb, "candidate": rc, "fields": bad})
        else:
            bad = _screens_rect_cmp(b, c, tol)
            if bad:
                diffs.append({"anchor": name, "baseline": b, "candidate": c, "fields": bad})
    return diffs


def _screens_open_mockup(page, root, screen, timeout_ms=30000):
    page.goto(root.rstrip("/") + "/preview.html#" + screen, wait_until="load", timeout=timeout_ms)
    page.wait_for_function("() => !!document.querySelector('.modal') && document.querySelectorAll('.tabs .tab').length === 3", timeout=timeout_ms)
    page.wait_for_timeout(400)


def _screens_enter_game(page, url, contract, timeout_ms=60000):
    page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
    # raw.githack can show an "External Content Notice" gate before the real page; open it if present.
    try:
        gate = page.get_by_role("button", name="Open the page")
        if gate.count() > 0 and not page.evaluate("() => !!document.getElementById('titleScreen')"):
            gate.first.click(timeout=5000)
            page.wait_for_function("() => !!document.getElementById('titleScreen')", timeout=timeout_ms)
            page.wait_for_timeout(1200)
    except Exception:
        pass
    try:
        page.wait_for_function("() => { const b = document.getElementById('titleStart'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && b.textContent.trim() === '모험 시작'; }", timeout=timeout_ms)
        page.click("#titleStart", timeout=10000)
    except Exception:
        pass
    page.wait_for_timeout(1300)
    for _ in range(40):
        st = page.evaluate("""() => {
          const m = document.getElementById('modal');
          const mo = !!(m && m.classList.contains('open') && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 0);
          const d = document.getElementById('dialogue');
          const dlg = !!(d && getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().height > 0);
          return {mo, dlg};
        }""")
        if st["mo"]:
            if not page.evaluate("() => !!document.getElementById('modalClose')"):
                break
            page.click("#modalClose", timeout=5000)
            page.wait_for_timeout(180)
        elif st["dlg"]:
            if not page.evaluate("() => !!document.getElementById('dlgNext')"):
                break
            page.click("#dlgNext", timeout=5000)
            page.wait_for_timeout(180)
        else:
            break
    hero = contract.get("hero_nav", '.navBtn[data-nav="hero"]')
    page.wait_for_selector(hero, timeout=15000)
    page.click(hero, timeout=10000)
    page.wait_for_function("() => { const m = document.getElementById('modal'); return !!(m && m.classList.contains('open') && m.querySelectorAll('.tabs .tab').length === 3); }", timeout=15000)
    page.wait_for_timeout(700)


def _screens_goto_tab(page, contract, screen, timeout_ms=15000):
    tab = contract.get("tabs", {}).get(screen)
    if not tab:
        return
    if page.evaluate("(sel) => { const b = document.querySelector(sel); return !!(b && b.classList.contains('selected')); }", tab):
        return
    page.click(tab, timeout=timeout_ms)
    page.wait_for_timeout(1200 if screen == "skills" else 800)


def _screens_scroll_behavior(page, screen_cfg, tol):
    """Real wheel input on the declared scroll container (or the body when none) and pinned check."""
    cont = screen_cfg.get("scroll_policy", {}).get("container")
    eps = tol["scroll_eps"]
    res = {"container": cont, "scrolled": False, "pinned_unchanged": False}
    probe = """(sel) => {
      const m = document.querySelector('.modal'); const h = m.querySelector('.mhead'); const f = m.querySelector('.foot');
      const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x*100)/100, Math.round(r.y*100)/100, Math.round(r.width*100)/100, Math.round(r.height*100)/100]; };
      const c = sel ? m.querySelector(sel) : m.querySelector('.body');
      const b = c ? c.getBoundingClientRect() : null;
      const bd = m.querySelector('.body');
      return {modal: R(m), head: R(h), foot: R(f), box: b ? {x:b.x, y:b.y, w:b.width, h:b.height, st:c.scrollTop, sh:c.scrollHeight, ch:c.clientHeight} : null, bodySt: bd ? bd.scrollTop : 0, win: window.scrollY};
    }"""
    before = page.evaluate(probe, cont)
    if not before.get("box"):
        res["error"] = "probe target missing"
        return res
    b = before["box"]
    page.mouse.move(b["x"] + b["w"] / 2, b["y"] + b["h"] / 2)
    if b["st"] + b["ch"] < b["sh"] - eps:
        page.mouse.wheel(0, 300)
    elif b["st"] > eps:
        page.mouse.wheel(0, -300)
    page.wait_for_timeout(220)
    after = page.evaluate(probe, cont)
    a = after["box"]
    res["before"] = {"scrollTop": b["st"], "scrollHeight": b["sh"], "clientHeight": b["ch"]}
    res["after"] = {"scrollTop": a["st"], "scrollHeight": a["sh"], "clientHeight": a["ch"]}
    res["scrolled"] = abs(a["st"] - b["st"]) > eps
    res["pinned_unchanged"] = all(
        before[k] is not None and after[k] is not None and all(abs(before[k][i] - after[k][i]) <= 0.5 for i in range(4))
        for k in ("modal", "head", "foot"))
    res["body_scroll_unchanged"] = before["bodySt"] == after["bodySt"]
    res["window_scroll_unchanged"] = before["win"] == after["win"]
    return res


def _screens_measure(page, lock, screen):
    sc = lock["screens"][screen]
    cfg = {
        "exceptions": [x for x in lock.get("approved_exceptions", []) if x.get("screen") == screen],
        "variants": lock.get("data_variants", []),
        "ignored_classes": lock.get("ignored_classes", []),
        "anchors": sc.get("anchors", []),
        "counts": sc.get("counts", []),
        "forbidden": lock.get("forbidden", {}).get(screen, []),
        "forbidden_text": [x for x in lock.get("forbidden_text", []) if x.get("screen") == screen],
        "text_roles": sc.get("data_roles", []),
        "style_roles": sc.get("style_roles", []),
    }
    return page.evaluate(SCREENS_MEASURE, cfg)


def _screens_fetch_assets(page, lock, cand, cand_root, screen, contract):
    """Return runtime asset hashes for the candidate (promotion art 8종 + skill atlas)."""
    out = {"promotion_art": {}, "skill_atlas": {"data_uri_hashes": []}}
    page.wait_for_timeout(500)
    atlas = page.evaluate(SCREENS_ATLAS)
    seen = set()
    for b64 in atlas:
        if b64 in seen:
            continue
        seen.add(b64)
        try:
            raw = base64.b64decode(b64, validate=False)
        except Exception:
            continue
        out["skill_atlas"]["data_uri_hashes"].append({"bytes": len(raw), "sha256": sha(raw)})
    if cand["kind"] == "mockup":
        _screens_open_mockup(page, cand_root, "jobs")
    else:
        _screens_goto_tab(page, contract, "jobs")
    for i, key in enumerate(lock["assets"]["promotion_art_order"]):
        choices = page.locator(".modal .job-choice")
        if choices.count() <= i:
            out["promotion_art"][key] = {"error": "job-choice %d missing" % i}
            continue
        choices.nth(i).click(timeout=5000)
        page.wait_for_timeout(450)
        sprites = page.evaluate("""() => [...document.querySelectorAll('.modal .job-stage img.promotion-sprite')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.currentSrc || e.src)""")
        hashes = page.evaluate(SCREENS_HASHES, sprites) if sprites else {}
        out["promotion_art"][key] = [{"src": u, "sha256": hashes.get(u)} for u in sprites]
    return out


def _screens_text_compare(base_texts, cand_texts):
    diffs = []
    for name in base_texts:
        b = base_texts.get(name, [])
        c = cand_texts.get(name, [])
        if b != c:
            diffs.append({"role": name, "baseline": b[:8], "candidate": c[:8]})
    return diffs


def _screens_style_diff(base_styles, cand_styles):
    """Strict computed-style comparison against the approved mockup (same browser/viewport).

    Element-by-element (querySelectorAll): for every style role selector the element COUNT and
    EACH element index i (DOM order) are compared, so a change on a non-first button/card
    (.job-choice[1], .job-stage[2], .foot .btn[1], .doll-slot[2], ...) is caught exactly like
    a change on the first element. Every mismatch reports selector, index i, property,
    approved value and candidate value.

    Colors/borders/fontWeight are exact; px lengths (fontSize/lineHeight/letterSpacing/border widths/radii)
    allow only 0.26px rounding; fontFamily compares the first family token with a fallback-safe
    normalization (e.g. 'Pretendard Variable' == 'Pretendard')."""
    import re as _re

    def norm_font(f):
        t = (f or "").split(",")[0].strip().strip('"').strip("'").lower()
        return t.replace(" variable", "")

    def px(v):
        m = _re.match(r"^(-?[\d.]+)px$", (v or "").strip())
        return float(m.group(1)) if m else None

    def unpack(entry, role):
        """(selector, [element style dict, ...]) — new {selector,count,elements} form or legacy single-object form."""
        if entry is None:
            return role, None
        if isinstance(entry, dict) and "elements" in entry:
            return entry.get("selector") or role, list(entry.get("elements") or [])
        if isinstance(entry, list):
            return role, list(entry)
        return role, [entry]

    diffs = []
    for role, bs in base_styles.items():
        bsel, bel = unpack(bs, role)
        csel, cel = unpack(cand_styles.get(role), role)
        sel = bsel or csel or role
        if bel is None:
            continue  # legacy record with no baseline element: nothing approved to compare against
        if cel is None:
            cel = []
        if len(bel) != len(cel):
            diffs.append({"role": role, "selector": sel, "index": "(count)", "prop": "(element_count)",
                          "baseline": len(bel), "candidate": len(cel)})
        for i in range(min(len(bel), len(cel))):
            be, ce = bel[i], cel[i]
            if not isinstance(be, dict):
                continue
            for prop, bv in be.items():
                cv = ce.get(prop)
                if prop == "fontFamily":
                    if norm_font(bv) != norm_font(cv):
                        diffs.append({"role": role, "selector": sel, "index": i, "prop": prop,
                                      "baseline": bv, "candidate": cv})
                    continue
                bp, cp = px(bv), px(cv)
                if bp is not None and cp is not None:
                    if abs(bp - cp) > 0.26:
                        diffs.append({"role": role, "selector": sel, "index": i, "prop": prop,
                                      "baseline": bv, "candidate": cv})
                elif bv != cv:
                    diffs.append({"role": role, "selector": sel, "index": i, "prop": prop,
                                  "baseline": bv, "candidate": cv})
    return diffs


def _screens_asset_usage_diff(base_assets, cand_assets, exclude_substrings):
    """Compare every rendered <img>/background-image on the screen by element path:
    same asset bytes (SHA-256), same background-position/size, loaded, not missing/swapped."""

    def excluded(p):
        return any(x in p for x in (exclude_substrings or []))

    ba = {a["path"]: a for a in base_assets if not excluded(a["path"])}
    ca = {a["path"]: a for a in cand_assets if not excluded(a["path"])}
    diffs = []
    for p in sorted(set(ba) | set(ca)):
        x, y = ba.get(p), ca.get(p)
        if x is None:
            diffs.append({"path": p, "problem": "unexpected_asset", "candidate_hash": (y or {}).get("hash")})
            continue
        if y is None:
            diffs.append({"path": p, "problem": "missing_asset", "baseline_hash": x.get("hash")})
            continue
        if not y.get("loaded"):
            diffs.append({"path": p, "problem": "not_loaded"})
        if x.get("hash") != y.get("hash"):
            diffs.append({"path": p, "problem": "asset_hash_mismatch", "baseline_hash": x.get("hash"), "candidate_hash": y.get("hash")})
        if x.get("bgPos") != y.get("bgPos") or x.get("bgSize") != y.get("bgSize"):
            diffs.append({"path": p, "problem": "background_geometry",
                          "baseline": [x.get("bgPos"), x.get("bgSize")], "candidate": [y.get("bgPos"), y.get("bgSize")]})
    return diffs


def _screens_node_mapping_diff(base_nodes, cand_nodes):
    """Per-skill-node icon mapping: skill_id -> rendered atlas position/icon bytes vs approved 468b2222."""
    bn = {n["id"]: n for n in base_nodes if n.get("id")}
    cn = {n["id"]: n for n in cand_nodes if n.get("id")}
    diffs = []
    for sid, x in bn.items():
        y = cn.get(sid)
        if y is None:
            diffs.append({"skill_id": sid, "problem": "missing_node", "candidate_nodes_without_id": len(cand_nodes) if not cn else 0})
            continue
        if x.get("kind") != y.get("kind"):
            diffs.append({"skill_id": sid, "problem": "kind_mismatch", "baseline": x.get("kind"), "candidate": y.get("kind")})
        if x.get("artTag") != y.get("artTag"):
            diffs.append({"skill_id": sid, "problem": "icon_source_changed", "baseline": x.get("artTag"), "candidate": y.get("artTag")})
        if not y.get("loaded"):
            diffs.append({"skill_id": sid, "problem": "icon_not_loaded", "candidate_hash": y.get("hash")})
        if x.get("bgPos") != y.get("bgPos") or x.get("bgSize") != y.get("bgSize"):
            diffs.append({"skill_id": sid, "problem": "atlas_position_mismatch",
                          "baseline": [x.get("bgPos"), x.get("bgSize")], "candidate": [y.get("bgPos"), y.get("bgSize")]})
        if x.get("hash") != y.get("hash"):
            diffs.append({"skill_id": sid, "problem": "icon_hash_mismatch",
                          "baseline_hash": x.get("hash"), "candidate_hash": y.get("hash"),
                          "baseline_name": x.get("name"), "candidate_name": y.get("name")})
    for sid in cn:
        if sid not in bn:
            diffs.append({"skill_id": sid, "problem": "unexpected_node"})
    return diffs


def _screens_summarize_failures(rec):
    """Human-readable citations of real design mismatches for one viewport/screen."""
    out = []
    for d in rec["structural_diffs"]:
        if d["kind"] == "extra_candidate_node":
            out.append("unapproved extra element %s in %s" % (d["candidate"], d["path"]))
        elif d["kind"] == "missing_candidate_node":
            out.append("missing approved element %s in %s" % (d["baseline"], d["path"]))
        else:
            out.append("structure mismatch at %s: approved=%s candidate=%s" % (d["path"], d["baseline"], d["candidate"]))
    for g in rec["geometry_diffs"]:
        out.append("geometry %s: approved=%s candidate=%s %s" % (g["anchor"], g.get("baseline"), g.get("candidate"), g.get("fields") or g.get("problem")))
    if not rec["checks"].get("scroll_regions_match_baseline"):
        out.append("scroll regions differ: approved=%s candidate=%s" % (rec.get("baseline_scrollables"), rec.get("candidate_scrollables")))
    if not rec["checks"].get("scroll_input_and_pinned"):
        out.append("scroll input/pinned check failed: %s" % (rec.get("scroll_behavior"),))
    for f in rec["forbidden_hits"]:
        out.append("forbidden UI present: %s (%s)" % (f.get("selector"), f.get("reason")))
    for t in rec["touch_failures"][:6]:
        out.append("touch target <44 or not hit: %s (%sx%s)" % (t.get("label"), t.get("w"), t.get("h")))
    for p in rec.get("label_problems", []):
        out.append("label mismatch: %s" % (p,))
    if rec["checks"].get("approved_override_fit_valid") is False:
        out.append("approved override fit invalid: %s" % (rec.get("override_fit"),))
    if not rec["checks"].get("approved_exceptions_valid"):
        out.append("approved exception malformed: %s" % (rec.get("approved_exceptions_used"),))
    if not rec["checks"].get("image_integrity"):
        out.append("broken image(s): %s" % (rec.get("bad_images")))
    for d in rec.get("style_diffs", [])[:12]:
        idx = d.get("index")
        tag = "" if idx is None else "[%s]" % (idx,)
        out.append("computed style %s%s (%s) %s: approved=%s candidate=%s" % (
            d.get("role"), tag, d.get("selector") or d.get("role"), d.get("prop"), d.get("baseline"), d.get("candidate")))
    for d in rec.get("asset_usage_diffs", [])[:12]:
        out.append("rendered asset %s at %s: approved=%s candidate=%s" % (d.get("problem"), d.get("path"), d.get("baseline_hash") or d.get("baseline"), d.get("candidate_hash") or d.get("candidate")))
    for d in rec.get("node_mapping_diffs", [])[:30]:
        out.append("skill node %s: %s (approved=%s candidate=%s)" % (d.get("skill_id"), d.get("problem"), d.get("baseline_hash") or d.get("baseline") or d.get("baseline_name"), d.get("candidate_hash") or d.get("candidate") or d.get("candidate_name")))
    return out


def run_screens_gate(args, lock):
    import re
    import time

    report = {
        "mode": "screens",
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "verdict": "NOT_TESTED",
        "lock_version": lock.get("version"),
        "lock_sha256": sha(args.lock.read_bytes()),
        "verifier_sha256": sha(Path(__file__).read_bytes()),
        "baseline": {"ref": lock["baseline"]["ref"], "dir": lock["baseline"]["dir"]},
        "scope": lock.get("scope"),
        "excluded": lock.get("excluded", ["map"]),
        "viewports": lock["viewports"],
        "screens": lock.get("screens_order", list(lock["screens"].keys())),
        "tolerance": lock.get("tolerance"),
        "approval": "NOT_GRANTED - automated approved-design comparison only; independent QA and user approval still required",
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    shot_dir = args.out.parent / (args.out.stem + "-screens")
    shot_dir.mkdir(parents=True, exist_ok=True)
    report["screenshots_local"] = str(shot_dir)
    servers = []
    browser = None

    def finish(verdict, reasons=None):
        report["verdict"] = verdict
        if reasons:
            report["reasons"] = reasons
        args.out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        return {"PASS": 0, "FAIL": 1, "NOT_TESTED": 2}[verdict]

    try:
        tol = lock["tolerance"]
        try:
            baseline_dir, baseline_source = _screens_baseline_dir(args, lock)
            cand = _screens_candidate(args, lock, baseline_dir)
        except ScreensNotTested as exc:
            report["not_tested_reason"] = str(exc)
            return finish("NOT_TESTED", [str(exc)])
        report["baseline"]["source"] = baseline_source
        report["candidate"] = {"kind": cand["kind"], "source": cand["source"]}

        base_srv, base_port = _screens_http_server(baseline_dir)
        servers.append(base_srv)
        base_root = "http://127.0.0.1:%d" % base_port
        cand_root = None
        cand_url = None
        if cand["kind"] == "mockup":
            if cand["url"]:
                cand_root = cand["url"].rsplit("/preview.html", 1)[0]
            elif Path(cand["dir"]) == Path(baseline_dir):
                cand_root = base_root
            else:
                c_srv, c_port = _screens_http_server(cand["dir"])
                servers.append(c_srv)
                cand_root = "http://127.0.0.1:%d" % c_port
            report["candidate"]["url"] = cand_root + "/preview.html"
        else:
            if cand["url"]:
                u = urlsplit(cand["url"])
                path = u.path + "index.html" if u.path.endswith("/") else u.path
                cand_url = "%s://%s%s%s" % (u.scheme, u.netloc, path, ("?" + u.query) if u.query else "")
            else:
                c_srv, c_port = _screens_http_server(cand["dir"])
                servers.append(c_srv)
                cand_url = "http://127.0.0.1:%d/%s" % (c_port, lock.get("candidate", {}).get("entry", "index.html"))
            report["candidate"]["url"] = cand_url

        try:
            from playwright.sync_api import sync_playwright as _sync_playwright
        except Exception as exc:
            report["not_tested_reason"] = "playwright unavailable: %s" % exc
            return finish("NOT_TESTED", [report["not_tested_reason"]])

        contract = lock.get("candidate", {})
        exceptions_def = lock.get("approved_exceptions", [])
        screen_order = lock["screens_order"]
        viewport_results = []
        baseline_failures = []
        assets = None
        console_notes = {}

        with _sync_playwright() as p:
            chrome = args.chromium or os.environ.get("CHROMIUM_PATH")
            try:
                kw = {"headless": True, "args": ["--no-sandbox"]}
                if chrome:
                    kw["executable_path"] = chrome
                browser = p.chromium.launch(**kw)
            except Exception as exc:
                report["not_tested_reason"] = "browser launch failed: %s" % exc
                return finish("NOT_TESTED", [report["not_tested_reason"]])
            try:
                for (w, h) in lock["viewports"]:
                    vp_tag = "%dx%d" % (w, h)
                    for screen in screen_order:
                        sc = lock["screens"][screen]
                        rec = {"viewport": [w, h], "screen": screen, "checks": {}, "structural_diffs": [],
                               "geometry_diffs": [], "data_diffs": [], "touch_failures": [],
                               "forbidden_hits": [], "approved_exceptions_used": []}
                        # --- baseline (approved 468b2222 mockup) ---
                        ctx_b = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                                                    has_touch=True, is_mobile=True, service_workers="block")
                        pb = ctx_b.new_page()
                        errs_b = []
                        pb.on("pageerror", lambda e, errs=errs_b: errs.append("pageerror: " + str(e)))
                        pb.on("console", lambda m, errs=errs_b: errs.append(m.text) if m.type == "error" else None)
                        try:
                            _screens_open_mockup(pb, base_root, screen)
                            base = _screens_measure(pb, lock, screen)
                            pb.screenshot(path=str(shot_dir / ("%s-%s-baseline.png" % (vp_tag, screen))))
                        except Exception as exc:
                            ctx_b.close()
                            report["not_tested_reason"] = "baseline render failed (%s %s): %s" % (vp_tag, screen, exc)
                            return finish("NOT_TESTED", [report["not_tested_reason"]])
                        ctx_b.close()
                        if base.get("error"):
                            report["not_tested_reason"] = "baseline measure failed (%s %s): %s" % (vp_tag, screen, base["error"])
                            return finish("NOT_TESTED", [report["not_tested_reason"]])
                        base["console_errors"] = errs_b[:8]

                        # --- candidate ---
                        ctx_c = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                                                    has_touch=True, is_mobile=True, service_workers="block")
                        pc = ctx_c.new_page()
                        errs_c = []
                        pc.on("pageerror", lambda e, errs=errs_c: errs.append("pageerror: " + str(e)))
                        pc.on("console", lambda m, errs=errs_c: errs.append(m.text) if m.type == "error" else None)
                        try:
                            if cand["kind"] == "mockup":
                                _screens_open_mockup(pc, cand_root, screen)
                            else:
                                _screens_enter_game(pc, cand_url, contract)
                                _screens_goto_tab(pc, contract, screen)
                            candm = _screens_measure(pc, lock, screen)
                            pc.screenshot(path=str(shot_dir / ("%s-%s-candidate.png" % (vp_tag, screen))))
                        except Exception as exc:
                            ctx_c.close()
                            report["not_tested_reason"] = "candidate render failed (%s %s): %s" % (vp_tag, screen, exc)
                            return finish("NOT_TESTED", [report["not_tested_reason"]])
                        if candm.get("error"):
                            ctx_c.close()
                            report["not_tested_reason"] = "candidate measure failed (%s %s): %s" % (vp_tag, screen, candm["error"])
                            return finish("NOT_TESTED", [report["not_tested_reason"]])
                        candm["console_errors"] = errs_c[:8]
                        rec["screenshots"] = {"baseline": "%s-%s-baseline.png" % (vp_tag, screen),
                                              "candidate": "%s-%s-candidate.png" % (vp_tag, screen)}

                        checks = rec["checks"]
                        exp_cls = sc.get("modal_class")
                        checks["viewport_exact"] = (candm.get("viewport") == [w, h] == base.get("viewport"))
                        checks["modal_class"] = bool(exp_cls) and (exp_cls in str(candm["modal"]["cls"]).split())
                        # 1. screen structure (semantic)
                        for part in ("head", "body", "foot"):
                            _screens_tree_diff(base["trees"][part], candm["trees"][part], part, rec["structural_diffs"])
                        checks["structure_matches_baseline"] = not rec["structural_diffs"]
                        # narrow, explicit user-approved exception for one (screen, viewport) pair only
                        ovr = None
                        if cand["kind"] == "game":
                            for o in lock.get("approved_viewport_overrides", []):
                                if o.get("screen") == screen and o.get("viewport") == [w, h]:
                                    ovr = o
                        # 2. geometry (anchors measured live from the approved mockup)
                        anchor_names = [a[0] for a in sc.get("anchors", [])]
                        if ovr:
                            exempt = set(ovr.get("geometry_exempt_anchors", []))
                            anchor_names = [n for n in anchor_names if n not in exempt]
                            rec["approved_override_applied"] = {"id": ovr.get("id"), "reason": ovr.get("reason"),
                                                                 "geometry_exempt_anchors": sorted(exempt)}
                        rec["geometry_diffs"] = _screens_compare_anchors(base["anchors"], candm["anchors"], anchor_names, tol)
                        checks["geometry_within_tolerance"] = not rec["geometry_diffs"]
                        checks["counts_match_baseline"] = base["counts"] == candm["counts"]
                        # fixed design labels
                        label_ok = True
                        label_problems = []
                        for item in sc.get("fixed_labels", []):
                            name = item["name"]
                            bvals = base["texts"].get(name)
                            cvals = candm["texts"].get(name)
                            if bvals is None or cvals is None:
                                label_ok = False
                                label_problems.append({"label": name, "problem": "missing text role"})
                                continue
                            if item.get("pattern"):
                                pat = item["pattern"]
                                if not all(re.search(pat, t) for t in bvals):
                                    baseline_failures.append("baseline fixed label %s %s does not match pattern %s" % (vp_tag, name, pat))
                                    label_ok = False
                                if len(bvals) != len(cvals) or not all(re.search(pat, t) for t in cvals):
                                    label_ok = False
                                    label_problems.append({"label": name, "baseline": bvals[:6], "candidate": cvals[:6], "pattern": pat})
                            elif bvals != cvals:
                                label_ok = False
                                label_problems.append({"label": name, "baseline": bvals[:6], "candidate": cvals[:6]})
                        rec["label_problems"] = label_problems
                        checks["fixed_labels_match"] = bool(label_ok) if sc.get("fixed_labels") else True
                        # tabs
                        tab_ok = ([t["text"] for t in base["tabs"]] == [t["text"] for t in candm["tabs"]]
                                  and [t["selected"] for t in base["tabs"]] == [t["selected"] for t in candm["tabs"]]
                                  and all(t["hit"] and t["touch"] for t in candm["tabs"]))
                        checks["tabs_match_baseline"] = bool(tab_ok)
                        # footer buttons
                        vals = lock.get("label_variants", [])
                        foot_ok = len(base["foot_btns"]) == len(candm["foot_btns"])
                        variant_diffs = []
                        if foot_ok:
                            for i, (fb, fc) in enumerate(zip(base["foot_btns"], candm["foot_btns"])):
                                if fb["text"] != fc["text"]:
                                    allowed = None
                                    for v in vals:
                                        if v.get("screen") == screen and v.get("role") == "foot_btn" and v.get("index") == i:
                                            allowed = v["allowed"]
                                    if allowed and fb["text"] in allowed and fc["text"] in allowed:
                                        variant_diffs.append({"role": "foot_btn[%d]" % i, "baseline": fb["text"], "candidate": fc["text"]})
                                    else:
                                        foot_ok = False
                                        label_problems.append({"label": "foot_btn[%d]" % i, "baseline": fb["text"], "candidate": fc["text"]})
                                if not (fc["hit"] and fc["touch"]):
                                    foot_ok = False
                        checks["footer_buttons_match"] = bool(foot_ok)
                        # header
                        ci = candm.get("head_icon", {})
                        checks["header_controls"] = bool(candm["close"] and candm["close"]["hit"] and candm["close"]["touch"]
                                                         and ci.get("present") and ci.get("visible") and ci.get("loaded"))
                        checks["skill_sp_screen_presence"] = (base["skill_sp"] is not None) == (candm["skill_sp"] is not None) and (
                            candm["skill_sp"] is None or (candm["skill_sp"]["hit"] and candm["skill_sp"]["touch"]))
                        # 3. scroll presence / region / pinned behaviour
                        pol = sc.get("scroll_policy", {})
                        want_container = pol.get("container")
                        sv = pol.get("scroll_viewports", "all")
                        want_scroll = bool(want_container) and (sv == "all" or [w, h] in sv)
                        exp_scroll = [pol.get("signature", want_container)] if want_scroll else []
                        if ovr:
                            # approved exception replaces only the scroll/layout expectation of this one pair
                            exp_cand_scroll = list(ovr.get("candidate_scrollables", []))
                            checks["scroll_regions_match_baseline"] = sorted(candm["scrollables"]) == sorted(exp_cand_scroll)
                            want_scroll = bool(exp_cand_scroll)
                            base_policy_ok = (sorted(base["scrollables"]) == sorted(ovr.get("baseline_scrollables", base["scrollables"])))
                            if not base_policy_ok:
                                baseline_failures.append("baseline does not match override baseline_scrollables %s %s" % (vp_tag, screen))
                            checks["scroll_policy_calibrated"] = bool(base_policy_ok)
                        else:
                            checks["scroll_regions_match_baseline"] = sorted(base["scrollables"]) == sorted(candm["scrollables"])
                            base_policy_ok = sorted(base["scrollables"]) == sorted(exp_scroll)
                            if not base_policy_ok:
                                baseline_failures.append("baseline scroll policy mismatch %s %s: baseline=%s policy=%s" % (vp_tag, screen, base["scrollables"], exp_scroll))
                            checks["scroll_policy_calibrated"] = bool(base_policy_ok)
                        checks["no_page_scroll"] = candm["doc"]["sh"] <= candm["doc"]["ch"] + tol["scroll_eps"] and candm["doc"]["scrollY"] == 0
                        checks["no_horizontal_overflow"] = candm["doc"]["sw"] <= candm["doc"]["iw"] + tol["scroll_eps"]
                        sb = _screens_scroll_behavior(pc, sc, tol)
                        rec["scroll_behavior"] = sb
                        if want_scroll:
                            checks["scroll_input_and_pinned"] = bool(sb.get("scrolled") and sb.get("pinned_unchanged")
                                                                    and sb.get("body_scroll_unchanged") and sb.get("window_scroll_unchanged"))
                        else:
                            checks["scroll_input_and_pinned"] = bool(sb.get("pinned_unchanged") and sb.get("body_scroll_unchanged")
                                                                    and sb.get("window_scroll_unchanged") and not sb.get("scrolled"))
                        # narrow exception: fit-within-container validation replaces baseline geometry for the exempt anchors
                        if ovr and ovr.get("fit"):
                            fit = ovr["fit"]
                            cont = candm["anchors"].get(fit["container_anchor"])
                            viol = []
                            if not cont:
                                viol.append("container anchor missing: " + fit["container_anchor"])
                            else:
                                cx, cy, cw, chh = cont
                                for an in fit.get("fit_anchors", []):
                                    rr = candm["anchors"].get(an)
                                    rects = rr if isinstance(rr, list) and rr and isinstance(rr[0], list) else ([rr] if rr else [])
                                    if not rects:
                                        viol.append("missing anchor " + an)
                                    for r in rects:
                                        if (r[0] < cx - tol["abs_px"] or r[1] < cy - tol["abs_px"]
                                                or r[0] + r[2] > cx + cw + tol["abs_px"] or r[1] + r[3] > cy + chh + tol["abs_px"]):
                                            viol.append("%s outside %s: %s vs %s" % (an, fit["container_anchor"], r, cont))
                                fa = fit.get("follow_anchor")
                                if fa:
                                    fr = candm["anchors"].get(fa)
                                    if not fr:
                                        viol.append("missing follow anchor " + fa)
                                    elif fr[1] < cy + chh - tol["abs_px"]:
                                        viol.append("%s overlaps %s: %s vs %s" % (fa, fit["container_anchor"], fr, cont))
                            if fit.get("must_not_scroll") and candm["scrollables"]:
                                viol.append("expected no scroll but scrollables=%s" % candm["scrollables"])
                            rec["override_fit"] = {"ok": not viol, "violations": viol, "container": cont}
                            checks["approved_override_fit_valid"] = not viol
                        # 4. touch targets & header/footer hit
                        tf = [{"label": i["label"], "cls": i["cls"], "w": i["w"], "h": i["h"], "hit": i["hit"], "scroll": i["scroll"]}
                              for i in candm["interactive"] if (not i["touch"]) or ((not i["scroll"]) and (not i["hit"]))]
                        rec["touch_failures"] = tf
                        checks["touch_targets_44_and_hit"] = not tf
                        # 7. explicit removals / additions
                        hits = [f for f in candm["forbidden"] if f["count"] > 0]
                        hits += [{"selector": "(text) " + f["text"], "reason": f["reason"], "count": 1} for f in candm["forbidden_text"] if f["found"]]
                        rec["forbidden_hits"] = hits
                        checks["forbidden_absent"] = not hits
                        exc_ok = True
                        used = []
                        for x in exceptions_def:
                            if x.get("screen") != screen:
                                continue
                            got = [e for e in candm["exceptions"] if e["id"] == x["id"]]
                            e = got[0] if got else None
                            if e is None:
                                exc_ok = False
                                continue
                            if e["count"] > x.get("max_count", 1):
                                exc_ok = False
                            if e["count"] > 0:
                                used.append({"id": e["id"], "selector": e["selector"], "count": e["count"], "rect": e.get("rect"),
                                             "within_container": e.get("within_container"), "label": e.get("label"),
                                             "siblings_overlap": e.get("siblings_overlap"), "requires": e.get("requires")})
                                if not e.get("within_container", False):
                                    exc_ok = False
                                if e.get("siblings_overlap"):
                                    exc_ok = False
                                for rq in e.get("requires", []):
                                    if rq["count"] < 1:
                                        exc_ok = False
                                prefix = x.get("aria_prefix")
                                if prefix and not (e.get("aria", "").startswith(prefix) or e.get("label", "").startswith(prefix)):
                                    exc_ok = False
                        rec["approved_exceptions_used"] = used
                        checks["approved_exceptions_valid"] = bool(exc_ok)
                        bad_imgs = [i["src"] for i in candm["imgs"] if not i["loaded"]]
                        rec["bad_images"] = bad_imgs
                        checks["image_integrity"] = not bad_imgs
                        # 4b. computed styles (colors / borders / typography) vs approved 468b2222
                        all_style_diffs = _screens_style_diff(base.get("styles", {}), candm.get("styles", {}))
                        exempt_roles = set(ovr.get("style_exempt_roles", [])) if ovr else set()
                        exempt_props = set(ovr.get("style_exempt_props", ["fontSize", "lineHeight"])) if ovr else set()
                        rec["override_style_diffs_exempted"] = [d for d in all_style_diffs
                                                                if d.get("role") in exempt_roles and d.get("prop") in exempt_props]
                        rec["style_diffs"] = [d for d in all_style_diffs if d not in rec["override_style_diffs_exempted"]]
                        checks["computed_styles_match_baseline"] = not rec["style_diffs"]
                        # 4c. rendered asset usage (every visible <img> / background-image on screen)
                        rec["asset_usage_diffs"] = _screens_asset_usage_diff(
                            base.get("rendered_assets", []), candm.get("rendered_assets", []), sc.get("asset_usage_exclude", []))
                        checks["rendered_assets_match_baseline"] = not rec["asset_usage_diffs"]
                        # 4d. per-skill-node icon mapping (skills screen): skill_id -> atlas position / icon bytes
                        rec["node_mapping_diffs"] = _screens_node_mapping_diff(base.get("nodes", []), candm.get("nodes", [])) if screen == "skills" else []
                        if screen == "skills":
                            checks["skill_node_icon_mapping"] = (not rec["node_mapping_diffs"]
                                                                 and len(base.get("nodes", [])) == 30 and len(candm.get("nodes", [])) == 30)
                        # 6. real game data differences are recorded, never a failure
                        rec["data_diffs"] = _screens_text_compare(base["texts"], candm["texts"]) + variant_diffs
                        rec["baseline_console_errors"] = base.get("console_errors", [])
                        rec["candidate_console_errors"] = candm.get("console_errors", [])
                        rec["baseline_scrollables"] = base["scrollables"]
                        rec["candidate_scrollables"] = candm["scrollables"]
                        rec["baseline_anchors"] = base["anchors"]
                        rec["candidate_anchors"] = candm["anchors"]
                        rec["baseline_counts"] = base["counts"]
                        rec["candidate_counts"] = candm["counts"]

                        # 5. runtime asset hashes: captured once at the first viewport, right after the skills screen
                        if assets is None and [w, h] == lock["viewports"][0] and screen == screen_order[-1]:
                            try:
                                assets = _screens_fetch_assets(pc, lock, cand, cand_root, screen, contract)
                            except Exception as exc:
                                ctx_c.close()
                                report["not_tested_reason"] = "asset capture failed: %s" % exc
                                return finish("NOT_TESTED", [report["not_tested_reason"]])
                        ctx_c.close()

                        rec["status"] = "PASS" if all(checks.values()) else "FAIL"
                        rec["failed_checks"] = [k for k, v in checks.items() if not v]
                        rec["failure_summary"] = _screens_summarize_failures(rec)
                        viewport_results.append(rec)
                        report["viewport_results"] = viewport_results
            finally:
                if browser:
                    browser.close()

        # --- asset verification against approved 468b2222 hashes ---
        exp_assets = lock["assets"]
        asset_report = {"promotion_art": {}, "skill_atlas": {}, "pass": False, "problems": []}
        base_expected_prom = exp_assets["promotion_art"]
        if assets is None:
            asset_report["problems"].append("runtime asset capture did not run")
        else:
            seen_hashes = set()
            for key in exp_assets["promotion_art_order"]:
                exp = base_expected_prom[key]
                got = assets["promotion_art"].get(key) or []
                ok = isinstance(got, list) and len(got) == len(exp) and all(isinstance(g, dict) and g.get("sha256") == exp[i]["sha256"] for i, g in enumerate(got))
                asset_report["promotion_art"][key] = {"expected": [x["sha256"] for x in exp],
                                                      "candidate": [g.get("sha256") if isinstance(g, dict) else None for g in got] if isinstance(got, list) else got,
                                                      "candidate_src": [g.get("src") if isinstance(g, dict) else None for g in got] if isinstance(got, list) else [],
                                                      "pass": bool(ok)}
                if not ok:
                    asset_report["problems"].append("promotion art mismatch: " + key)
                if isinstance(got, list):
                    for g in got:
                        if isinstance(g, dict) and g.get("sha256"):
                            seen_hashes.add(g["sha256"])
            if len(seen_hashes) != 8:
                asset_report["problems"].append("promotion art distinct hashes=%d (expected 8)" % len(seen_hashes))
            exp_atlas = exp_assets["skill_atlas"]["sha256"]
            cand_atlas = [x["sha256"] for x in assets["skill_atlas"]["data_uri_hashes"]]
            atlas_ok = exp_atlas in cand_atlas
            asset_report["skill_atlas"] = {"expected_sha256": exp_atlas, "expected_bytes": exp_assets["skill_atlas"].get("bytes"),
                                           "candidate_hashes": cand_atlas, "pass": bool(atlas_ok)}
            if not atlas_ok:
                asset_report["problems"].append("skill atlas hash mismatch or not found in runtime DOM")
            asset_report["pass"] = not asset_report["problems"]
        report["assets"] = asset_report

        failed = []
        for rec in viewport_results:
            for k in rec["failed_checks"]:
                failed.append("%s %s: %s" % ("%dx%d" % tuple(rec["viewport"]), rec["screen"], k))
        if not asset_report["pass"]:
            failed.extend(asset_report["problems"])
        if baseline_failures:
            report["not_tested_reason"] = "approved baseline does not satisfy the locked contract: " + "; ".join(baseline_failures[:5])
            return finish("NOT_TESTED", [report["not_tested_reason"]])
        report["failed_checks"] = failed
        report["summary"] = {
            "viewport_screen_pairs": len(viewport_results),
            "passed_pairs": sum(1 for r in viewport_results if r["status"] == "PASS"),
            "failed_checks": len(failed),
        }
        if failed:
            return finish("FAIL", failed[:60])
        if len(viewport_results) != len(lock["viewports"]) * len(screen_order):
            return finish("NOT_TESTED", ["incomplete viewport coverage"])
        return finish("PASS")
    except ScreensNotTested as exc:
        report["not_tested_reason"] = str(exc)
        return finish("NOT_TESTED", [str(exc)])
    except Exception as exc:
        report["not_tested_reason"] = "unexpected error: %s: %s" % (type(exc).__name__, exc)
        return finish("NOT_TESTED", [report["not_tested_reason"]])
    finally:
        for s in servers:
            try:
                s.shutdown()
            except Exception:
                pass


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--candidate", required=True, help="Bag G1: candidate HTML path. Screens mode: baseline, an http(s) URL, or a built dist directory.")
    ap.add_argument("--lock", type=Path, default=HERE/"design-lock.json")
    ap.add_argument("--repo", type=Path)
    ap.add_argument("--base")
    ap.add_argument("--head")
    ap.add_argument("--cache", type=Path)
    ap.add_argument("--chromium")
    ap.add_argument("--assets-only", action="store_true", help="Partial asset-only run; never produces full PASS.")
    ap.add_argument("--out", type=Path, default=Path("bag-design-gate-result.json"))
    ap.add_argument("--baseline-dir", type=Path, help="Screens mode: local approved baseline directory (default: read from --repo git objects).")
    args=ap.parse_args()
    lock=json.loads(args.lock.read_text())
    if lock.get("mode") == "screens":
        return run_screens_gate(args, lock)
    source=Path(args.candidate).read_bytes()
    scope=check_scope(args,lock,source)
    report=run(args,lock,source)
    report.update({"candidate_sha256":sha(source),"scope":scope,"lock_version":lock["version"],
                   "visual_baseline_comparison":"NOT_TESTED - approved same-fixture screenshots required",
                   "actual_device_and_game_regression":"NOT_TESTED",
                   "integration_or_deployment_approval":"NOT_GRANTED"})
    failed=scope["status"]=="FAIL" or any(a["status"]=="FAIL" for a in report["asset_inventory"]) or any(v["status"]=="FAIL" for v in report["viewports"]) or bool(report["blocked_resources"])
    report["automated_verdict"]="FAIL" if failed else "NOT_TESTED" if scope["status"]!="PASS" or report["browser_execution"]!="TESTED" or len(report["viewports"])!=len(lock["layout"]["viewports"]) else "PASS"
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps({"verdict":report["automated_verdict"],"assets_pass":sum(a["status"]=="PASS" for a in report["asset_inventory"]),
        "assets_total":len(report["asset_inventory"]),"scope":scope["status"],
        "viewports":[{"viewport":v["viewport"],"status":v["status"],"failed":[k for k,val in v["checks"].items() if not val]} for v in report["viewports"]]},ensure_ascii=False,indent=2))
    return {"FAIL":1,"NOT_TESTED":2,"PASS":0}[report["automated_verdict"]]


if __name__=="__main__":
    sys.exit(main())
