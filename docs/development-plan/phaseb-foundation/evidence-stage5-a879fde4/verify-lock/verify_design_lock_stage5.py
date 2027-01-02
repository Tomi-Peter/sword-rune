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
  const modal = document.querySelector(cfg.root || '.modal') || document.querySelector('.modal');
  if (!modal) return {error: 'modal not found'};
  const head = modal.querySelector('.mhead');
  const body = modal.querySelector(cfg.body_sel || '.body');
  const foot = modal.querySelector('.foot');
  const TRIM = cfg.trim_children || [];
  const EXCL_SCROLL = cfg.exclude_scroll_selectors || [];
  const isExcludedScroll = el => EXCL_SCROLL.some(s => { try { return el.matches(s); } catch (e) { return false; } });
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
  const edgeKey = e => { const r = e.getBoundingClientRect(); return (typeof e.className === 'string' ? e.className : '').replace(/\blocked-edge\b/, '').trim()
    + '|' + Math.round(r.x * 10) + '|' + Math.round(r.y * 10) + '|' + Math.round(r.width * 10); };

  // --- semantic structure tree (design roles, not internal DOM implementation) ---
  const DROP = new Set(['selected', 'open', 'locked', 'locked-edge', 'blue', 'green', 'hidden', 'sr-scroll-fit', 'sr-scroll-live', ...(cfg.ignored_classes || [])]);
  const IGNORE_RE = (cfg.ignored_class_patterns || []).map(p => new RegExp(p));
  const exc = cfg.exceptions || [];
  const variants = cfg.variants || [];
  const isExc = el => exc.some(x => { try { return el.matches(x.selector); } catch (err) { return false; } });
  const designClasses = el => (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/)
    .filter(c => c && !c.startsWith('sr-') && !DROP.has(c) && !IGNORE_RE.some(r => r.test(c)));
  const canon = (el, parent) => {
    const tag = el.tagName.toLowerCase();
    for (const v of variants) {
      if (v.tag && v.tag !== tag) continue;
      if (v.parent_cls && !(parent && parent.classList && parent.classList.contains(v.parent_cls))) continue;
      if (v.cls && !(el.classList && el.classList.contains(v.cls))) continue;
      if (v.within_cls) { const w = el.closest('.' + v.within_cls); if (!w || w === el) continue; }
      if (v.text_regex && !(new RegExp(v.text_regex).test(txt(el)))) continue;
      if (v.not_text_regex && new RegExp(v.not_text_regex).test(txt(el))) continue;
      return {t: v.canonical, c: ''};
    }
    return {t: tag, c: designClasses(el).slice(0, 5).join('.')};
  };
  const kids = el => { if (TRIM.some(s => { try { return el.matches(s); } catch (err) { return false; } })) return []; const seenEdge = new Set(); return [...el.children].filter(c => !['SCRIPT', 'STYLE', 'SVG'].includes(c.tagName) && vis(c) && !isExc(c)).filter(c => {
    // The approved incremental mockup (c89592b9) calls layoutTree() a second time, which re-prepends
    // an identical set of .edge spans (74 DOM edges = 37 distinct edges). Collapse geometrically identical
    // duplicate edges so the approved 37-edge design is compared once (raw count reported separately).
    if (c.classList && c.classList.contains('edge')) { const k = edgeKey(c); if (seenEdge.has(k)) return false; seenEdge.add(k); }
    return true; }); };
  const walk = (el, depth) => {
    const node = canon(el, el.parentElement);
    if (depth < 14) { const k = kids(el); if (k.length) node.k = k.map(c => walk(c, depth + 1)); }
    return node;
  };

  // --- geometry anchors (design boxes only; text-driven boxes are data roles) ---
  const anchors = {};
  for (const [name, sel, mode] of cfg.anchors || []) {
    // 'semantic' anchors are filled below from page-level / role-based measurements.
    // 'one' looks inside the modal first, then at document level (so the approved
    // modal and bottom nav anchors are really measured, not skipped as null==null).
    if (mode === 'semantic') anchors[name] = null;
    else if (mode === 'one') anchors[name] = rect(q(sel, modal) || q(sel));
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
  for (const [name, sel] of cfg.counts || []) {
    if (name === 'edge' && sel === '.edge') counts[name] = new Set(all(sel, modal).filter(vis).map(edgeKey)).size;
    else counts[name] = all(sel, modal).filter(vis).length;
  }
  const edgeRaw = all('.edge', modal).filter(vis).length;

  const tabs = all('.tabs .tab', modal).filter(vis).map(e => ({text: txt(e),
    selected: e.classList.contains('selected'), r: rect(e), hit: hit(e), touch: touchOk(e)}));
  const footBtns = (foot ? all('.foot .btn, .foot button', foot) : []).filter(vis).map(e => ({text: txt(e),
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
  // Any overflow at all (even 1px, no EPS) inside the modal — used for the zero-tolerance
  // must_not_scroll check of the approved 320×568 Jobs Option 2 fit exception.
  const scrollOverflowAny = [];
  for (const e of [modal, ...all('*', modal)]) {
    const s = getComputedStyle(e);
    if (!isExcludedScroll(e) && (s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight) {
      const cl = designClasses(e).slice(0, 3).join('.');
      scrollOverflowAny.push({element: e.tagName.toLowerCase() + (cl ? '.' + cl : ''), scrollHeight: e.scrollHeight,
        clientHeight: e.clientHeight, delta: e.scrollHeight - e.clientHeight});
    }
  }
  // HOLD(2026-12-31) fit-improvement guard (hardened 2027-01-01): vertical overflow clipped by
  // overflow-y:hidden/clip is masking, not fitting. Measured with no EPS (same as scrollOverflowAny).
  const scrollOverflowClipped = [];
  for (const e of [modal, ...all('*', modal)]) {
    const s = getComputedStyle(e);
    if (s.overflowY === 'hidden' || s.overflowY === 'clip') {
      const delta = e.scrollHeight - e.clientHeight;
      if (delta > 0) {
        const cl = designClasses(e).slice(0, 3).join('.');
        scrollOverflowClipped.push({element: e.tagName.toLowerCase() + (cl ? '.' + cl : ''), overflowY: s.overflowY,
          scrollHeight: e.scrollHeight, clientHeight: e.clientHeight, delta});
      }
    }
  }
  // HOLD(2026-12-31) fit-improvement guard (hardened 2027-01-01): ALL auto/scroll vertical overflow inside
  // the root, including the declared scroll container itself (no isExcludedScroll filter, no EPS).
  // Used by the fit-improvement rule (overflow <= 1px) and the baseline-regression check.
  const scrollOverflowAll = [];
  for (const e of [modal, ...all('*', modal)]) {
    const s = getComputedStyle(e);
    if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight) {
      const cl = designClasses(e).slice(0, 3).join('.');
      scrollOverflowAll.push({element: e.tagName.toLowerCase() + (cl ? '.' + cl : ''), overflowY: s.overflowY,
        scrollHeight: e.scrollHeight, clientHeight: e.clientHeight, delta: e.scrollHeight - e.clientHeight});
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
  for (const [name, sel] of cfg.chrome_styles || []) {
    const els = all(sel, document);
    if (!els.length) { styles['chrome:' + name] = {selector: sel, count: 0, elements: []}; continue; }
    const elements = els.map(e => {
      const cs = getComputedStyle(e); const o = {};
      for (const p of STYLE_PROPS) o[p] = cs.getPropertyValue(p.replace(/[A-Z]/g, m => '-' + m.toLowerCase()));
      return o;
    });
    styles['chrome:' + name] = {selector: sel, count: elements.length, elements};
  }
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
    const corners = cs ? [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius] : null;
    const artRect0 = art ? art.getBoundingClientRect() : null;
    let circular = false;
    if (cs) {
      if (/^circle\(/i.test((cs.clipPath || '').trim())) circular = true;
      else if (corners && corners.every(v => /^\s*50%/.test(v))) circular = true;
      else if (corners && corners.every(v => /px$/.test(v)) && artRect0 && Math.min(artRect0.width, artRect0.height) > 0
               && corners.every(v => parseFloat(v) >= Math.min(artRect0.width, artRect0.height) / 2 - 0.5)) circular = true;
    }
    nodes.push({id: nodeId(e), name: txt(e.querySelector('.node-name') || {textContent: ''}), kind,
      artTag: art ? art.tagName.toLowerCase() : null, hash: h, bgPos, bgSize,
      clipPath: cs ? (cs.clipPath || '') : null, borderRadius: corners ? corners.join(' ') : null,
      art_circular_clip: circular, art_rect: art ? rect(art) : null,
      loaded: art ? (art.tagName === 'IMG' ? !!(art.complete && art.naturalWidth > 0) : !!h && h !== 'ERR') : false});
  }

  // --- global bottom XP bar (approved incremental c89592b9) ---
  // Found anywhere OUTSIDE the modal subtree: the visible element whose own text is the approved
  // 'EXP <cur> / <max> (<pct>%)' readout (outermost match) — no candidate class name is assumed.
  const navEl = document.querySelector('.nav');
  const navGlobal = navEl ? rect(navEl) : null;
  const xpTextRe = /^EXP\s+[\d,]+\s*\/\s*[\d,]+\s*\(\d+%\)$/;
  const xpLikeOutside = [...document.querySelectorAll('body *')].filter(e => !modal.contains(e) && vis(e) && (() => {
    const t = txt(e); return t.length <= 60 && /^EXP\s/.test(t) && /%\)\s*$/.test(t); })());
  const xpBars = xpLikeOutside.filter(e => !xpLikeOutside.some(o => o !== e && o.contains(e)));
  const globalXp = xpBars.map(e => {
    const cs = getComputedStyle(e); const r = rect(e); const kids = [...e.children].filter(vis);
    return {rect: r, text: txt(e), matches_format: xpTextRe.test(txt(e)),
      role: e.getAttribute('role') || '', aria: e.getAttribute('aria-label') || '', tag: e.tagName.toLowerCase(),
      cls: (typeof e.className === 'string' ? e.className : '').slice(0, 80), height: r2(r[3]),
      position: cs.position, bottom: cs.bottom, left: cs.left, right: cs.right, boxSizing: cs.boxSizing,
      overflow: cs.overflow, child_count: kids.length,
      children: kids.map(c => ({tag: c.tagName.toLowerCase(), cls: (typeof c.className === 'string' ? c.className : '').slice(0, 60), rect: rect(c)}))};
  });
  // XP-like duplicates INSIDE the modal subtree (the approved character modal must contain zero)
  const modalXpLike = [...modal.querySelectorAll('*')].filter(e => {
    if (!vis(e)) return false; const t = txt(e); const al = e.getAttribute('aria-label') || '';
    const cls = (typeof e.className === 'string' ? e.className : '');
    return e.getAttribute('role') === 'progressbar' || /경험치/.test(al) || /^EXP\s/.test(t) || /경험치/.test(t)
      || /(^|\s)(power-xp|exp-row)(\s|$)/.test(cls);
  }).map(e => ({tag: e.tagName.toLowerCase(), cls: (typeof e.className === 'string' ? e.className : '').slice(0, 60),
      text: txt(e).slice(0, 60), role: e.getAttribute('role') || '', aria: e.getAttribute('aria-label') || ''}));
  // --- character stats: one line per stat (no wrap, no horizontal overflow) ---
  // Line count via a Range over the label/value text (getClientRects on a block box returns a
  // single box even when the text wrapped onto several lines, so it cannot detect wrapping).
  const textLineRects = e => { if (!e) return 0; const rng = document.createRange(); rng.selectNodeContents(e);
    return [...rng.getClientRects()].filter(r => r.width > 0 && r.height > 0).length; };
  const statLines = all('.stats .stat', modal).filter(vis).map(s => {
    const sp = s.querySelector('span'), vb = s.querySelector('b') || s.querySelector('strong');
    return {text: txt(s), sw: s.scrollWidth, cw: s.clientWidth, sh: s.scrollHeight, ch: s.clientHeight,
      label: sp ? txt(sp) : null, value: vb ? txt(vb) : null,
      label_rects: textLineRects(sp), value_rects: textLineRects(vb),
      white_space: getComputedStyle(s).whiteSpace};
  });

  // --- semantic power-row roles (approved incremental c89592b9): Lv.N badge on the left,
  // '전투력' label + value as one right-hand group; roles identified by text, not class names. ---
  const powerCard = modal.querySelector('.power-card');
  const stOf = e => { if (!e) return null; const cs = getComputedStyle(e); const o = {};
    for (const p of STYLE_PROPS) o[p] = cs.getPropertyValue(p.replace(/[A-Z]/g, m => '-' + m.toLowerCase()));
    return o; };
  const _cv = document.createElement('canvas'); const _cx = _cv.getContext('2d');
  const baselineOf = e => { const cs = getComputedStyle(e); _cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    const m = _cx.measureText(txt(e)); const asc = m.fontBoundingBoxAscent || 0, desc = m.fontBoundingBoxDescent || 0;
    const lh = parseFloat(cs.lineHeight) || (asc + desc); const r = e.getBoundingClientRect();
    return r2(r.y + (lh - (asc + desc)) / 2 + asc); };
  let powerRow = null;
  if (powerCard) {
    const els = [...powerCard.querySelectorAll('*')].filter(vis);
    const badge = els.find(e => /^Lv\.\d+$/.test(txt(e)) && ![...e.children].some(c => /^Lv\.\d+$/.test(txt(c)))) || null;
    const pair = els.find(e => e !== badge && /^전투력\s*[\d,]+\s*$/.test(txt(e))) || null;
    let label = null, value = null;
    if (pair) {
      label = [...pair.querySelectorAll('*')].find(e => txt(e) === '전투력' && ![...e.children].some(c => txt(c) === '전투력')) || null;
      const vs = [...pair.querySelectorAll('*')].filter(e => /^[\d,]+\s*$/.test(txt(e)));
      value = vs.length ? vs[vs.length - 1] : null;
    }
    const node = e => e ? {rect: rect(e), text: txt(e), style: stOf(e), baseline_y: baselineOf(e),
        tag: e.tagName.toLowerCase(), cls: (typeof e.className === 'string' ? e.className : '').slice(0, 60)} : null;
    powerRow = {card_rect: rect(powerCard), card_padding: getComputedStyle(powerCard).padding,
      card_padding_left: parseFloat(getComputedStyle(powerCard).paddingLeft) || 0,
      card_padding_right: parseFloat(getComputedStyle(powerCard).paddingRight) || 0,
      badge: node(badge), pair: node(pair), label: node(label), value: node(value),
      pair_align_items: pair ? getComputedStyle(pair).alignItems : null, pair_display: pair ? getComputedStyle(pair).display : null};
    const sem = {level_badge: badge, power_pair: pair, power_label: label, power_value: value};
    for (const [k, e] of Object.entries(sem)) {
      styles['inc.' + k] = e ? {selector: '(semantic) .power-card ' + k, count: 1, elements: [stOf(e)]}
                             : {selector: '(semantic) .power-card ' + k, count: 0, elements: []};
    }
  }
  anchors.inc_level_badge = powerRow && powerRow.badge ? powerRow.badge.rect : null;
  anchors.inc_power_pair = powerRow && powerRow.pair ? powerRow.pair.rect : null;
  anchors.inc_power_label = powerRow && powerRow.label ? powerRow.label.rect : null;
  anchors.inc_power_value = powerRow && powerRow.value ? powerRow.value.rect : null;
  anchors.global_xp_bar = globalXp.length === 1 ? globalXp[0].rect : null;

  const closeBtn = q('.mhead .close', modal);
  const skillSp = q('.mhead .skill-sp', modal);
  const headIcon = q('.mhead .head-icon', modal);
  const imgs = all('img', modal).filter(vis).map(e => ({src: (e.getAttribute('src') || '').slice(0, 100), loaded: e.complete && e.naturalWidth > 0}));
  const doc = document.documentElement;

  const listTemplates = {};
  for (const lt of (cfg.list_templates || [])) {
    const items = all(lt.item_selector, modal).filter(vis);
    listTemplates[lt.name] = items.map(e => JSON.stringify(walk(e, 0)));
  }
  return {
    list_templates: listTemplates,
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
    scroll_overflow_any: scrollOverflowAny,
    scroll_overflow_clipped: scrollOverflowClipped,
    scroll_overflow_all: scrollOverflowAll,
    forbidden_text: forbiddenText, texts, imgs, styles, rendered_assets: renderedAssets, nodes,
    global_xp: globalXp, nav_global: navGlobal, modal_xp_like: modalXpLike, stat_lines: statLines, power_row: powerRow,
    edge_raw_count: edgeRaw,
    doc: {sw: doc.scrollWidth, sh: doc.scrollHeight, cw: doc.clientWidth, ch: doc.clientHeight, scrollY: window.scrollY, iw: innerWidth, ih: innerHeight},
    trees: {head: head ? walk(head, 0) : null, body: body ? walk(body, 0) : null, foot: foot ? walk(foot, 0) : null}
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

# Title-screen probe (game candidates only): the global bottom XP bar must be hidden on Title.
SCREENS_TITLE_PROBE = r"""() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const txt = e => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const modal = document.getElementById('modal');
  const inModal = e => !!(modal && modal.contains(e));
  const xpLike = [...document.querySelectorAll('body *')].filter(e => !inModal(e) && vis(e)
    && txt(e).length <= 60 && /^EXP\s/.test(txt(e)) && /%\)\s*$/.test(txt(e)));
  const bars = xpLike.filter(e => !xpLike.some(o => o !== e && o.contains(e)));
  const title = document.getElementById('titleScreen');
  return {title_visible: !!(title && vis(title)), visible_xp_bars: bars.length,
    bars: bars.map(e => ({cls: (typeof e.className === 'string' ? e.className : '').slice(0, 60), text: txt(e).slice(0, 40)}))};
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
            meta = files[rel]
            ref = meta.get("ref", b["ref"]) if isinstance(meta, dict) else b["ref"]
            try:
                data = git(args.repo, "show", ref + ":" + b["dir"] + "/" + rel)
            except Exception as exc:
                raise ScreensNotTested("cannot read approved baseline from git %s: %s (%s)" % (ref, rel, exc))
            (d / rel).parent.mkdir(parents=True, exist_ok=True)
            (d / rel).write_bytes(data)
        source = "git:" + b["ref"] + ("+incremental:" + str(b.get("incremental", {}).get("ref")) if b.get("incremental") else "")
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
    base_entry = lock.get("baseline", {}).get("entry", "preview.html")
    mock_names = [base_entry, "preview.html"]
    if c == "baseline":
        return {"kind": "mockup", "source": "baseline", "dir": baseline_dir, "url": None, "entry": base_entry}
    if c.startswith("http://") or c.startswith("https://"):
        u = urlsplit(c)
        hit = next((n for n in mock_names if u.path.endswith("/" + n)), None)
        return {"kind": "mockup" if hit else "game", "source": c, "url": c, "dir": None, "entry": hit}
    p = Path(c)
    if not p.is_absolute():
        p = Path.cwd() / p
    if not p.exists():
        raise ScreensNotTested("candidate not found: " + c)
    if p.is_dir():
        hit = next((n for n in mock_names if (p / n).is_file()), None)
        if hit:
            return {"kind": "mockup", "source": str(p), "dir": p, "url": None, "entry": hit}
        entry = lock.get("candidate", {}).get("entry", "index.html")
        if not (p / entry).is_file():
            raise ScreensNotTested("candidate directory has no %s: %s" % (entry, p))
        return {"kind": "game", "source": str(p), "dir": p, "url": None}
    raise ScreensNotTested("candidate must be 'baseline', an http(s) URL, or a built dist directory")


def _sig(node):
    return node["t"] + ("." + node["c"] if node.get("c") else "")


def _screens_tree_diff(a, b, path, out):
    if a is None and b is None:
        return
    if a is None:
        out.append({"kind": "unapproved_extra_root", "path": path, "candidate": _sig(b)})
        return
    if b is None:
        out.append({"kind": "missing_approved_root", "path": path, "baseline": _sig(a)})
        return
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
        if isinstance(b, list) and (not b or isinstance(b[0], list)):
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


MOCKUP_FONT_PATH = Path(__file__).with_name("assets") / "PretendardVariable.woff2"
MOCKUP_FONT_CDN = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2"


def _screens_open_mockup(page, root, screen, entry="preview.html", timeout_ms=30000, root_selector=".modal", body_selector=".body"):
    page.goto(root.rstrip("/") + "/" + entry + "#" + screen, wait_until="load", timeout=timeout_ms)
    # 승인 목업 CSS 는 font-family:'Pretendard','Noto Sans CJK KR' 를 선언하지만 목업 HTML 에는 웹폰트 link 가 없다.
    # 실제 게임은 Pretendard Variable 웹폰트를 로드한다(승인 CSS 1순위 'Pretendard' 와 같은 서체 파일).
    # 목업에도 같은 파일을 'Pretendard' 로 별칭 등록해 양쪽을 같은 글꼴·글리프 폭으로 측정한다(허용오차 변경 없음).
    try:
        if MOCKUP_FONT_PATH.exists():
            _fb = MOCKUP_FONT_PATH.read_bytes()
            page.route("https://sr-gate-font.invalid/**",
                       lambda route: route.fulfill(status=200, body=_fb,
                                                   headers={"content-type": "font/woff2", "access-control-allow-origin": "*"}))
            _font_url = "https://sr-gate-font.invalid/PretendardVariable.woff2"
        else:
            _font_url = MOCKUP_FONT_CDN
        page.add_style_tag(content="@font-face{font-family:'Pretendard';src:url('%s') format('woff2');font-weight:45 920;font-style:normal;font-display:block}" % _font_url)
        page.evaluate("async () => { try { await document.fonts.load('12px Pretendard'); await document.fonts.ready; } catch (e) {} return 1; }")
        page.wait_for_timeout(120)
    except Exception:
        pass
    page.wait_for_timeout(500)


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
    # Probe the Title screen BEFORE entering: the global bottom XP bar must be hidden on Title.
    title_probe = None
    try:
        page.wait_for_function("() => !!document.getElementById('titleScreen')", timeout=timeout_ms)
        title_probe = page.evaluate(SCREENS_TITLE_PROBE)
    except Exception:
        title_probe = None
    try:
        page.wait_for_function("() => { const b = document.getElementById('titleStart'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && b.textContent.trim() === '모험 시작'; }", timeout=timeout_ms)
        page.click("#titleStart", timeout=10000)
    except Exception:
        pass
    page.wait_for_timeout(1300)
    def _settle(rounds):
        for _ in range(rounds):
            st = page.evaluate("""() => {
              const m = document.getElementById('modal');
              const mo = !!(m && m.classList.contains('open') && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 0);
              const d = document.getElementById('dialogue');
              const dlg = !!(d && getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().height > 0);
              const s = document.getElementById('itemSheet');
              const pop = !!(s && s.classList.contains('open'));
              return {mo, dlg, pop};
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
            elif st["pop"]:
                page.evaluate("() => { const b=document.querySelector('#itemSheet .close'); if (b) b.click(); else { const g=window.__game; if (g && g.scene && g.scene.hideItemSheet) g.scene.hideItemSheet(); } }")
                page.wait_for_timeout(180)
            else:
                return False
        return True
    _settle(40)
    page.wait_for_timeout(800)
    _settle(12)   # delayed auto-open attendance popup (60ms queue) settle
    page.wait_for_timeout(200)
    hero = contract.get("hero_nav", '.navBtn[data-nav="hero"]')
    page.wait_for_selector(hero, timeout=15000)
    page.wait_for_timeout(250)
    return title_probe


def _screens_goto_screen(page, contract, screen, lock, timeout_ms=20000):
    sc = lock["screens"][screen]
    setup = sc.get("candidate_setup")
    if setup:
        page.evaluate(setup)
        page.wait_for_timeout(300)
    nav = contract.get("nav", {}).get(screen)
    if nav:
        page.click(nav, timeout=timeout_ms)
        page.wait_for_timeout(350)
    if screen == "attendance":
        page.wait_for_function("() => { const m=document.getElementById('modal'); return !!(m && m.classList.contains('open')); }", timeout=timeout_ms)
        page.wait_for_timeout(250)
        sel = contract.get("attendance_open", ".mhead .att-entry")
        if page.locator(sel).count() > 0:
            page.click(sel, timeout=timeout_ms)
            try:
                page.wait_for_function("() => !!document.querySelector('.pop.att-pop .pop-body')", timeout=min(timeout_ms, 3500))
                page.wait_for_timeout(650)
            except Exception:
                page.wait_for_timeout(300)
        else:
            # older candidate build: no header attendance entry -> measure what the screen actually shows (real diff)
            page.wait_for_timeout(300)
    else:
        wait_cls = sc.get("modal_class")
        try:
            page.wait_for_function("(c) => { const m=document.getElementById('modal'); return !!(m && m.classList.contains('open') && m.classList.contains(c) && m.querySelector('.body')); }", arg=wait_cls, timeout=min(timeout_ms, 4000))
        except Exception:
            # missing expected modal class is a real failure (recorded by checks.modal_class), not a render crash
            page.wait_for_function("() => { const m=document.getElementById('modal'); return !!(m && m.classList.contains('open') && m.querySelector('.body')); }", timeout=5000)
        page.wait_for_timeout(750)


def _screens_scroll_behavior(page, screen_cfg, tol):
    """Real wheel input on the declared scroll container (or the body when none) and pinned check."""
    cont = screen_cfg.get("scroll_policy", {}).get("container")
    root_sel = screen_cfg.get("root", ".modal")
    body_sel = screen_cfg.get("body_sel", ".body")
    eps = tol["scroll_eps"]
    res = {"container": cont, "scrolled": False, "pinned_unchanged": False}
    probe = """(a) => {
      const sel = a[0], rootSel = a[1], bodySel = a[2];
      const m = document.querySelector(rootSel) || document.querySelector('.modal');
      if (!m) return {modal: null, head: null, foot: null, box: null, bodySt: 0, win: window.scrollY};
      const h = m.querySelector('.mhead'); const f = m.querySelector('.foot');
      const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x*100)/100, Math.round(r.y*100)/100, Math.round(r.width*100)/100, Math.round(r.height*100)/100]; };
      const c = sel ? m.querySelector(sel) : m.querySelector(bodySel);
      const b = c ? c.getBoundingClientRect() : null;
      const bd = m.querySelector(bodySel);
      return {modal: R(m), head: R(h), foot: R(f), box: b ? {x:b.x, y:b.y, w:b.width, h:b.height, st:c.scrollTop, sh:c.scrollHeight, ch:c.clientHeight} : null, bodySt: bd ? bd.scrollTop : 0, win: window.scrollY};
    }"""
    before = page.evaluate(probe, [cont, root_sel, body_sel])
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
    after = page.evaluate(probe, [cont, root_sel, body_sel])
    a = after["box"]
    res["before"] = {"scrollTop": b["st"], "scrollHeight": b["sh"], "clientHeight": b["ch"]}
    res["after"] = {"scrollTop": a["st"], "scrollHeight": a["sh"], "clientHeight": a["ch"]}
    res["scrolled"] = abs(a["st"] - b["st"]) > eps

    def _same(k):
        if before[k] is None and after[k] is None:
            return True  # e.g. the character modal footer is legitimately absent (c89592b9)
        return before[k] is not None and after[k] is not None and all(abs(before[k][i] - after[k][i]) <= 0.5 for i in range(4))

    res["pinned_unchanged"] = all(_same(k) for k in ("modal", "head", "foot"))
    res["body_scroll_unchanged"] = before["bodySt"] == after["bodySt"]
    res["window_scroll_unchanged"] = before["win"] == after["win"]
    return res


def _screens_measure(page, lock, screen):
    sc = lock["screens"][screen]
    cfg = {
        "root": sc.get("root", ".modal"),
        "body_sel": sc.get("body_sel", ".body"),
        "trim_children": sc.get("trim_children", []),
        "list_templates": sc.get("list_templates", []),
        "exclude_scroll_selectors": ([sc.get("scroll_policy", {}).get("container")] if sc.get("scroll_policy", {}).get("container") else []),
        "exceptions": [x for x in lock.get("approved_exceptions", []) if x.get("screen") == screen],
        "variants": lock.get("data_variants", []),
        "ignored_classes": lock.get("ignored_classes", []),
        "ignored_class_patterns": lock.get("ignored_class_patterns", []),
        "anchors": sc.get("anchors", []) + lock.get("common_anchors", []),
        "counts": sc.get("counts", []),
        "chrome_styles": lock.get("chrome_styles", []),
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
        _screens_open_mockup(page, cand_root, "jobs", cand.get("entry") or lock["baseline"].get("entry", "preview.html"))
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


def _screens_style_diff(base_styles, cand_styles, pair_min_roles=None):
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
        if len(bel) != len(cel) and role not in (pair_min_roles or set()):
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
        elif d["kind"] == "unapproved_extra_root":
            out.append("unapproved extra element %s at root %s (approved has no such section)" % (d.get("candidate"), d["path"]))
        elif d["kind"] == "missing_approved_root":
            out.append("missing approved section %s at root %s" % (d.get("baseline"), d["path"]))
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
        if rec.get("override_scroll_overflow_any"):
            out.append("must_not_scroll zero-tolerance overflow: %s" % (rec.get("override_scroll_overflow_any"),))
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
    inc_msgs = {
        "global_xp_bar_single_visible": "global bottom XP bar: expected exactly 1 visible bar outside the modal, got %s" % (len(rec.get("global_xp_bar") or []),),
        "global_xp_bar_geometry_matches_baseline": "global bottom XP bar geometry differs from approved c89592b9 baseline (%s)" % (rec.get("global_xp_bar_metrics") or rec.get("global_xp_bar")),
        "global_xp_bar_height_matches_approval": "global bottom XP bar height is not the approved 12px (%s)" % ([b.get("height") for b in (rec.get("global_xp_bar") or [])],),
        "global_xp_bar_format_matches_approval": "global bottom XP bar text is not 'EXP <cur> / <max> (<pct>%)' (" + repr([b.get("text") for b in (rec.get("global_xp_bar") or [])]) + ")",
        "nav_geometry_matches_baseline": "bottom nav geometry differs from approved c89592b9 baseline (nav=%s)" % (rec.get("nav_global_rect"),),
        "nav_height_matches_approval": "bottom nav height is not the approved 58px (%s)" % (rec.get("nav_global_rect"),),
        "global_xp_bar_directly_below_nav_no_overlap": "global XP bar is not directly below the nav / overlaps / clipped (%s)" % (rec.get("global_xp_bar_metrics"),),
        "global_xp_bar_inset_from_nav_matches_approval": "global XP bar is not inset 6px inside the nav edges (%s)" % (rec.get("global_xp_bar_metrics"),),
        "global_xp_bar_hidden_on_title": "global XP bar is visible on the Title screen: %s" % (rec.get("title_xp_probe"),),
        "character_modal_xp_bar_absent": "XP bar/element duplicated inside the character modal: %s" % (rec.get("modal_xp_like"),),
        "character_footer_absent": "character modal still has a footer / 가방 열기 button",
        "character_no_scroll": "character modal scrolls: %s" % (rec.get("candidate_scrollables"),),
        "character_power_row_left_right_group_alignment": "Lv.N left / 전투력 right group alignment invalid: %s" % (rec.get("power_row"),),
        "character_power_label_value_baseline_aligned": "전투력 label / value baseline alignment invalid: %s" % (rec.get("power_row") and [(rec["power_row"].get("label") or {}).get("baseline_y"), (rec["power_row"].get("value") or {}).get("baseline_y")],),
        "character_stats_single_line_no_wrap": "stat label/value wraps or overflows: %s" % (rec.get("stat_lines"),),
        "skill_node_kinds_match_baseline": "skill node kinds differ from approved baseline (30 nodes)",
        "skills_passive_art_circular_clipped": "passive skill artwork lacks circular clipping (radius 50% / clip-path circle)",
        "skills_active_awaken_art_not_circularly_clipped": "active/awaken skill artwork is wrongly circularly clipped",
    }
    for key, msg in inc_msgs.items():
        if rec["checks"].get(key) is False:
            out.append(msg)
    if rec.get("candidate_fit_improvement_rejected"):
        out.append("candidate fit improvement rejected: %s" % ("; ".join(rec["candidate_fit_improvement_rejected"].get("reasons") or [])))
    if rec["checks"].get("scroll_not_regressed_from_baseline") is False:
        out.append("scroll regression vs approved baseline: %s" % (rec.get("scroll_regression"),))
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
        "baseline": {"ref": lock["baseline"]["ref"], "dir": lock["baseline"]["dir"],
                     "entry": lock["baseline"].get("entry", "preview.html"),
                     "incremental_ref": (lock["baseline"].get("incremental") or {}).get("ref")},
        "incremental_approval": lock.get("incremental_approval"),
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
                entry_name = cand.get("entry") or lock["baseline"].get("entry", "preview.html")
                cand_root = cand["url"].rsplit("/" + entry_name, 1)[0]
            elif Path(cand["dir"]) == Path(baseline_dir):
                cand_root = base_root
            else:
                c_srv, c_port = _screens_http_server(cand["dir"])
                servers.append(c_srv)
                cand_root = "http://127.0.0.1:%d" % c_port
            report["candidate"]["url"] = cand_root + "/" + (cand.get("entry") or lock["baseline"].get("entry", "preview.html"))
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
        inc = lock.get("incremental_contract")
        screen_order = lock["screens_order"]
        viewport_results = []
        baseline_failures = []
        assets = None
        console_notes = {}
        title_probes = {}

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
                            _screens_open_mockup(pb, base_root, screen, lock["baseline"].get("entry", "preview.html"), root_selector=sc.get("root", ".modal"), body_selector=sc.get("body_sel", ".body"))
                            for _act in sc.get("baseline_pre_actions", []):
                                pb.click(_act, timeout=10000)
                                pb.wait_for_timeout(450)
                            base = _screens_measure(pb, lock, screen)
                            pb.screenshot(path=str(shot_dir / ("%s-%s-baseline.png" % (vp_tag, screen))))
                        except Exception as exc:
                            import traceback; traceback.print_exc()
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
                                _screens_open_mockup(pc, cand_root, screen, cand.get("entry") or lock["baseline"].get("entry", "preview.html"), root_selector=sc.get("root", ".modal"), body_selector=sc.get("body_sel", ".body"))
                                for _act in sc.get("baseline_pre_actions", []):
                                    pc.click(_act, timeout=10000)
                                    pc.wait_for_timeout(450)
                            else:
                                tp = _screens_enter_game(pc, cand_url, contract)
                                if tp is not None:
                                    title_probes.setdefault((w, h), tp)
                                _screens_goto_screen(pc, contract, screen, lock)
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
                        anchor_names = [a[0] for a in sc.get("anchors", [])] + [a[0] for a in lock.get("common_anchors", [])]
                        if ovr:
                            exempt = set(ovr.get("geometry_exempt_anchors", []))
                            anchor_names = [n for n in anchor_names if n not in exempt]
                            rec["approved_override_applied"] = {"id": ovr.get("id"), "reason": ovr.get("reason"),
                                                                 "geometry_exempt_anchors": sorted(exempt)}
                        # text-driven power-row boxes (Lv.N badge, 전투력 label/value/group) are DATA roles:
                        # their x/width follow the real level digits / power number and the loaded font metrics,
                        # so only the data-independent fields (y, height) are compared as geometry; left/right
                        # edges and text baseline alignment are enforced by the explicit character_power_* checks.
                        pr_cfg = ((inc or {}).get("character", {}) or {}).get("power_row_geometry", {}) if inc else {}
                        power_boxes = set(pr_cfg.get("text_boxes", []))
                        main_anchor_names = [n for n in anchor_names if n not in power_boxes]
                        rec["geometry_diffs"] = _screens_compare_anchors(base["anchors"], candm["anchors"], main_anchor_names, tol)
                        pr_flexible = {}
                        for n in anchor_names:
                            if n not in power_boxes:
                                continue
                            b_anc, c_anc = base["anchors"].get(n), candm["anchors"].get(n)
                            if b_anc is None and c_anc is None:
                                continue
                            if b_anc is None or c_anc is None:
                                rec["geometry_diffs"].append({"anchor": n, "problem": "missing_anchor" if c_anc is None else "unexpected_anchor",
                                                              "baseline": b_anc, "candidate": c_anc})
                                continue
                            for idx, fld in ((1, "y"), (3, "h")):
                                delta = abs(b_anc[idx] - c_anc[idx])
                                if delta > tol["abs_px"] + 1e-9:
                                    rec["geometry_diffs"].append({"anchor": n, "field": fld, "baseline": b_anc, "candidate": c_anc,
                                                                  "delta": round(delta, 2), "limit": tol["abs_px"]})
                            pr_flexible[n] = {"baseline": b_anc, "candidate": c_anc,
                                              "compared_fields": ["y", "h"], "data_flexible_fields_not_enforced": ["x", "w"]}
                        rec["power_row_geometry_data_flexible"] = pr_flexible
                        checks["geometry_within_tolerance"] = not rec["geometry_diffs"]
                        rec["count_diffs"] = [{"key": k, "baseline": base["counts"].get(k), "candidate": candm["counts"].get(k)}
                                              for k in sorted(set(base["counts"]) | set(candm["counts"]))
                                              if base["counts"].get(k) != candm["counts"].get(k)]
                        checks["counts_match_baseline"] = not rec["count_diffs"]
                        rec["list_template_diffs"] = []
                        rec["list_templates_seen"] = {}
                        for lt in sc.get("list_templates", []):
                            bset = set(base.get("list_templates", {}).get(lt["name"], []))
                            cl = candm.get("list_templates", {}).get(lt["name"], [])
                            rec["list_templates_seen"][lt["name"]] = {"baseline_count": len(bset), "candidate_count": len(cl),
                                                                      "baseline_distinct": len(bset)}
                            if not bset:
                                rec["list_template_diffs"].append({"list": lt["name"], "problem": "baseline templates missing"})
                            for i, sig in enumerate(cl):
                                if sig not in bset:
                                    rec["list_template_diffs"].append({"list": lt["name"], "index": i, "signature": sig[:400]})
                        checks["list_item_templates_match"] = not rec["list_template_diffs"]
                        # fixed design labels
                        label_ok = True
                        label_problems = []
                        for item in sc.get("fixed_labels", []):
                            name = item["name"]
                            bvals = base["texts"].get(name)
                            cvals = candm["texts"].get(name)
                            if bvals is None or cvals is None:
                                label_ok = False
                                label_problems.append({"label": name, "problem": "missing text role", "check": "fixed_labels"})
                                continue
                            if item.get("pattern"):
                                pat = item["pattern"]
                                if not all(re.search(pat, t) for t in bvals):
                                    baseline_failures.append("baseline fixed label %s %s does not match pattern %s" % (vp_tag, name, pat))
                                    label_ok = False
                                if len(bvals) != len(cvals) or not all(re.search(pat, t) for t in cvals):
                                    label_ok = False
                                    label_problems.append({"label": name, "baseline": bvals[:6], "candidate": cvals[:6], "pattern": pat, "check": "fixed_labels"})
                            elif bvals != cvals:
                                label_ok = False
                                label_problems.append({"label": name, "baseline": bvals[:6], "candidate": cvals[:6], "check": "fixed_labels"})
                        # tabs
                        tab_ok = ([t["text"] for t in base["tabs"]] == [t["text"] for t in candm["tabs"]]
                                  and [t["selected"] for t in base["tabs"]] == [t["selected"] for t in candm["tabs"]]
                                  and all(t["hit"] and t["touch"] for t in candm["tabs"]))
                        if not tab_ok:
                            label_problems.append({"label": "tabs", "check": "tabs",
                                                   "baseline": [t["text"] for t in base["tabs"]],
                                                   "candidate": [t["text"] for t in candm["tabs"]],
                                                   "candidate_selected": [t["selected"] for t in candm["tabs"]],
                                                   "candidate_touch_hit": [[t["hit"], t["touch"]] for t in candm["tabs"]]})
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
                                        label_problems.append({"label": "foot_btn[%d]" % i, "baseline": fb["text"], "candidate": fc["text"], "check": "footer_buttons"})
                                if not (fc["hit"] and fc["touch"]):
                                    foot_ok = False
                                    label_problems.append({"label": "foot_btn[%d] hit/touch" % i, "baseline": [fb["hit"], fb["touch"]], "candidate": [fc["hit"], fc["touch"]], "check": "footer_buttons"})
                        if not foot_ok and len(base["foot_btns"]) != len(candm["foot_btns"]):
                            label_problems.append({"label": "foot_btn count", "baseline": len(base["foot_btns"]), "candidate": len(candm["foot_btns"]), "check": "footer_buttons"})
                        checks["footer_buttons_match"] = bool(foot_ok)
                        rec["label_problems"] = label_problems
                        checks["fixed_labels_match"] = (not any(p for p in label_problems if p.get("check") == "fixed_labels")) if sc.get("fixed_labels") else True
                        # header
                        ci = candm.get("head_icon", {})
                        bh = base.get("head_icon", {})
                        checks["header_controls"] = bool(candm["close"] and candm["close"]["hit"] and candm["close"]["touch"]
                                                         and (bool(ci.get("present")) == bool(bh.get("present")))
                                                         and (not ci.get("present") or (ci.get("visible") and ci.get("loaded"))))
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
                            if not exp_cand_scroll and (candm.get("scroll_overflow_any") or []):
                                # zero tolerance when the approved override expects NO scroll at all
                                checks["scroll_regions_match_baseline"] = False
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
                        # HOLD(2026-12-31) fit improvement / regression rule (hardened 2027-01-01):
                        # 승인 기준이 스크롤로 넘치던 화면을 후보가 더 적은 스크롤(예: 0px)로 맞춘 경우만 '개선'으로 인정한다.
                        # 통과 조건(모두 만족): (a) 후보 scrollables 가 기준의 진부분집합(스크롤 감소),
                        # (b) 후보 auto/scroll 컨테이너의 세로 overflow <= 1px, (c) overflow-y:hidden/clip 마스킹 없음(>1px),
                        # (d) 기준 대비 스크롤 증가(회귀) 없음. >1px overflow·hidden/clip 마스킹·기준 대비 스크롤 증가는 FAIL.
                        # 허용오차 완화가 아니며 모든 판정을 rec 에 기록한다(승인 8건 2026-12-31 23:59 KST 범위).
                        fit_max_px = int((lock.get("fit_improvement_policy") or {}).get("max_overflow_px", 1))
                        base_ov = base.get("scroll_overflow_all") or []
                        cand_ov = candm.get("scroll_overflow_all") or []
                        cand_clip_all = candm.get("scroll_overflow_clipped") or []
                        rec["baseline_scroll_overflow_any"] = base_ov
                        rec["candidate_scroll_overflow_any"] = cand_ov
                        rec["candidate_scroll_overflow_clipped"] = cand_clip_all
                        b_max = max((x.get("delta", 0) for x in base_ov), default=0)
                        c_max = max((x.get("delta", 0) for x in cand_ov), default=0)
                        c_clip = [x for x in cand_clip_all if x.get("delta", 0) > fit_max_px]

                        def _ov_by_element(lst):
                            out = {}
                            for x in lst or []:
                                out[x.get("element")] = max(out.get(x.get("element"), 0), x.get("delta", 0))
                            return out
                        b_el, c_el = _ov_by_element(base_ov), _ov_by_element(cand_ov)
                        scroll_regressions = [{"element": k, "baseline_delta": b_el.get(k, 0), "candidate_delta": d}
                                              for k, d in sorted(c_el.items()) if d > b_el.get(k, 0)]
                        checks["scroll_not_regressed_from_baseline"] = not scroll_regressions
                        if scroll_regressions:
                            rec["scroll_regression"] = {"regressions": scroll_regressions,
                                "baseline_scroll_overflow_any": base_ov, "candidate_scroll_overflow_any": cand_ov}

                        if (not checks["scroll_regions_match_baseline"]) and cand["kind"] == "game" and not ovr:
                            bset, cset = sorted(base["scrollables"]), sorted(candm["scrollables"])
                            fit_shape = len(cset) < len(bset) and all(c in bset for c in cset)
                            if fit_shape:
                                fit_base = {
                                    "baseline_scrollables": bset, "candidate_scrollables": cset,
                                    "baseline_max_overflow_px": b_max, "candidate_max_overflow_px": c_max,
                                    "allowed_overflow_px": fit_max_px,
                                    "candidate_scroll_overflow_any": cand_ov,
                                    "candidate_scroll_overflow_clipped": c_clip,
                                    "scroll_regressions": scroll_regressions,
                                }
                                reject = []
                                if c_max > fit_max_px:
                                    reject.append("candidate overflow %dpx > %dpx (scroll_overflow_any=%s)" % (c_max, fit_max_px, cand_ov))
                                if c_clip:
                                    reject.append("hidden/clip overflow masking detected (overflow-y:hidden/clip, delta > %dpx): %s" % (fit_max_px, c_clip))
                                if scroll_regressions:
                                    reject.append("scroll regression vs approved baseline (candidate scrolls more): %s" % scroll_regressions)
                                if not reject:
                                    checks["scroll_regions_match_baseline"] = True
                                    want_scroll = False
                                    rec["candidate_fit_improvement"] = dict(fit_base, accepted=True,
                                        note="candidate fits with less/no scroll where approved baseline overflowed (overflow <= %dpx, no hidden/clip masking, no scroll regression; recorded, not an approved exception)" % fit_max_px)
                                else:
                                    rec["candidate_fit_improvement_rejected"] = dict(fit_base, accepted=False, reasons=reject)
                        checks["no_page_scroll"] = candm["doc"]["sh"] <= candm["doc"]["ch"] + tol["scroll_eps"] and candm["doc"]["scrollY"] == 0
                        checks["no_horizontal_overflow"] = candm["doc"]["sw"] <= candm["doc"]["iw"] + tol["scroll_eps"]
                        sb = _screens_scroll_behavior(pc, sc, tol)
                        rec["scroll_behavior"] = sb
                        body_is_container = (want_container == sc.get("body_sel", ".body"))
                        if want_scroll and body_is_container:
                            # the approved scroll container IS the screen body (.body/.pop-body): scrolling it is the expected input
                            checks["scroll_input_and_pinned"] = bool(sb.get("scrolled") and sb.get("pinned_unchanged") and sb.get("window_scroll_unchanged"))
                        elif want_scroll:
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
                            # ZERO TOLERANCE for the approved 320×568 Jobs Option 2 fit (must_not_scroll):
                            # scrollHeight must be <= clientHeight exactly; even a 1px internal scroll is FAIL
                            # (not hidden behind the global scroll_eps=2 tolerance).
                            if fit.get("must_not_scroll"):
                                strict_ov = candm.get("scroll_overflow_any") or []
                                rec["override_scroll_overflow_any"] = strict_ov
                                if strict_ov:
                                    viol.append("must_not_scroll violated (zero tolerance: scrollHeight must be <= clientHeight, any overflow fails): %s" % (strict_ov,))
                            rec["override_fit"] = {"ok": not viol, "violations": viol, "container": cont}
                            checks["approved_override_fit_valid"] = not viol
                        # 3b. zero-tolerance must-not-scroll (scrollHeight <= clientHeight exactly, no EPS)
                        zt = lock.get("zero_tolerance_no_scroll", {})
                        zt_vps = [list(v) for v in (sc.get("zero_tolerance_viewports") or [])]
                        if (screen in zt.get("screens", []) and (zt.get("viewports") == "all" or [w, h] in zt.get("viewports", []))) or ([w, h] in zt_vps):
                            zov = candm.get("scroll_overflow_any") or []
                            rec["zero_tolerance_scroll_overflow"] = zov
                            checks["zero_tolerance_no_scroll"] = not zov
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
                        all_style_diffs = _screens_style_diff(base.get("styles", {}), candm.get("styles", {}), set(lock.get("style_roles_pair_min", [])))
                        exempt_roles = set(ovr.get("style_exempt_roles", [])) if ovr else set()
                        exempt_props = set(ovr.get("style_exempt_props", ["fontSize", "lineHeight"])) if ovr else set()
                        rec["override_style_diffs_exempted"] = [d for d in all_style_diffs
                                                                if d.get("role") in exempt_roles and d.get("prop") in exempt_props]
                        rec["style_diffs"] = [d for d in all_style_diffs if d not in rec["override_style_diffs_exempted"]]
                        checks["computed_styles_match_baseline"] = not rec["style_diffs"]
                        # 4c. rendered asset usage (every visible <img> / background-image on screen)
                        rec["asset_usage_diffs"] = _screens_asset_usage_diff(
                            base.get("rendered_assets", []), candm.get("rendered_assets", []), sc.get("asset_usage_exclude", []))
                        _ex = sc.get("asset_usage_exclude_regexes", [])
                        if _ex:
                            rec["asset_usage_data_count_excluded"] = [d for d in rec["asset_usage_diffs"] if any(re.search(p, d.get("path", "")) for p in _ex)]
                            rec["asset_usage_diffs"] = [d for d in rec["asset_usage_diffs"] if not any(re.search(p, d.get("path", "")) for p in _ex)]
                        checks["rendered_assets_match_baseline"] = not rec["asset_usage_diffs"]
                        # 4d. per-skill-node icon mapping (skills screen): skill_id -> atlas position / icon bytes
                        rec["node_mapping_diffs"] = _screens_node_mapping_diff(base.get("nodes", []), candm.get("nodes", [])) if screen == "skills" else []
                        if screen == "skills":
                            checks["skill_node_icon_mapping"] = (not rec["node_mapping_diffs"]
                                                                 and len(base.get("nodes", [])) == 30 and len(candm.get("nodes", [])) == 30)
                        # 4e. incremental approval c89592b9 (approval record 344555ff): global bottom XP bar,
                        # character power row / no duplicate XP / no footer / single-line stats,
                        # circular clipping ONLY on passive skill artwork.
                        rec["global_xp_bar"] = candm.get("global_xp") or []
                        rec["nav_global_rect"] = candm.get("nav_global")
                        rec["title_xp_probe"] = (title_probes.get((w, h)) if cand["kind"] == "game"
                                                 else "NOT_APPLICABLE (approved mockup entry redirects #title to #character; title-hidden enforced on game candidates)")
                        if inc:
                            gp = inc.get("global_xp_bar", {})
                            hpx = gp.get("height_px", 12); htol = gp.get("height_tolerance_px", 0.5)
                            inset = gp.get("nav_inset_px", 6); itol = gp.get("inset_tolerance_px", 0.5)
                            navh = gp.get("nav_height_px", 58); nhtol = gp.get("nav_height_tolerance_px", 0.5)
                            maxgap = gp.get("max_gap_below_nav_px", 8)
                            xp = candm.get("global_xp") or []
                            base_xp = base.get("global_xp") or []
                            bar = xp[0] if len(xp) == 1 else None
                            base_bar = base_xp[0] if len(base_xp) == 1 else None
                            nav_rect = candm.get("nav_global")
                            base_nav_rect = base.get("nav_global")
                            checks["global_xp_bar_single_visible"] = len(xp) == 1
                            checks["global_xp_bar_geometry_matches_baseline"] = bool(bar and base_bar and not _screens_rect_cmp(base_bar["rect"], bar["rect"], tol))
                            checks["global_xp_bar_height_matches_approval"] = bool(bar and abs(bar["height"] - hpx) <= htol)
                            checks["global_xp_bar_format_matches_approval"] = bool(bar and re.match(gp.get("text_regex", r"^EXP\s+[\d,]+\s*/\s*[\d,]+\s*\(\d+%\)$"), bar["text"] or ""))
                            checks["nav_geometry_matches_baseline"] = bool(nav_rect and base_nav_rect and not _screens_rect_cmp(base_nav_rect, nav_rect, tol))
                            checks["nav_height_matches_approval"] = bool(nav_rect and abs(nav_rect[3] - navh) <= nhtol)
                            if bar and nav_rect:
                                nb = nav_rect[1] + nav_rect[3]; nr = nav_rect[0] + nav_rect[2]
                                gap = bar["rect"][1] - nb
                                checks["global_xp_bar_directly_below_nav_no_overlap"] = bool(
                                    -htol <= gap <= maxgap and bar["rect"][1] >= nb - htol
                                    and bar["rect"][1] + bar["rect"][3] <= candm["doc"]["ih"] + htol)
                                checks["global_xp_bar_inset_from_nav_matches_approval"] = bool(
                                    abs(bar["rect"][0] - (nav_rect[0] + inset)) <= itol
                                    and abs((bar["rect"][0] + bar["rect"][2]) - (nr - inset)) <= itol)
                                rec["global_xp_bar_metrics"] = {"bar": bar["rect"], "nav": nav_rect,
                                    "gap_nav_bottom_to_bar_top": round(gap, 2),
                                    "left_inset": round(bar["rect"][0] - nav_rect[0], 2),
                                    "right_inset": round(nr - (bar["rect"][0] + bar["rect"][2]), 2),
                                    "bar_text": bar.get("text"), "bar_role": bar.get("role"), "bar_aria": bar.get("aria")}
                            else:
                                checks["global_xp_bar_directly_below_nav_no_overlap"] = False
                                checks["global_xp_bar_inset_from_nav_matches_approval"] = False
                            if cand["kind"] == "game" and screen == screen_order[0]:
                                tp = title_probes.get((w, h))
                                checks["global_xp_bar_hidden_on_title"] = bool(tp and tp.get("visible_xp_bars") == 0 and tp.get("title_visible") is not False)
                            if screen == "character":
                                ch = inc.get("character", {})
                                rec["modal_xp_like"] = candm.get("modal_xp_like")
                                checks["character_modal_xp_bar_absent"] = len(candm.get("modal_xp_like") or []) == 0
                                checks["character_footer_absent"] = bool((candm.get("foot") or {}).get("visible") is False
                                                                         and not candm.get("foot_btns")
                                                                         and candm["anchors"].get("foot") is None)
                                checks["character_no_scroll"] = candm["scrollables"] == []
                                pr = candm.get("power_row") or {}
                                b_, p_, l_, v_ = pr.get("badge"), pr.get("pair"), pr.get("label"), pr.get("value")
                                cr = pr.get("card_rect")
                                align_ok = bool(cr and b_ and p_ and l_ and v_
                                    and abs(b_["rect"][0] - (cr[0] + pr.get("card_padding_left", 0))) <= 1.5
                                    and abs((p_["rect"][0] + p_["rect"][2]) - (cr[0] + cr[2] - pr.get("card_padding_right", 0))) <= 1.5
                                    and b_["rect"][0] + b_["rect"][2] <= p_["rect"][0] + 0.5
                                    and l_["text"] == ch.get("power_label", "전투력")
                                    and bool(re.match(ch.get("level_regex", r"^Lv\.\d+$"), b_["text"] or ""))
                                    and bool(re.match(r"^[\d,]+$", v_["text"] or "")))
                                checks["character_power_row_left_right_group_alignment"] = align_ok
                                checks["character_power_label_value_baseline_aligned"] = bool(
                                    l_ and v_ and abs((l_.get("baseline_y") or 0) - (v_.get("baseline_y") or 0)) <= ch.get("baseline_tolerance_px", 1.5))
                                sl = candm.get("stat_lines") or []
                                checks["character_stats_single_line_no_wrap"] = bool(
                                    len(sl) == 6 and all(s["sw"] <= s["cw"] + tol["scroll_eps"] and s["label_rects"] == 1 and s["value_rects"] == 1 for s in sl))
                                rec["power_row"] = pr
                                rec["stat_lines"] = sl
                            if screen == "skills":
                                bn_, cn_ = base.get("nodes", []), candm.get("nodes", [])
                                pass_b = [n for n in bn_ if "passive" in (n.get("kind") or "")]
                                pass_c = [n for n in cn_ if "passive" in (n.get("kind") or "")]
                                other_c = [n for n in cn_ if "passive" not in (n.get("kind") or "")]
                                checks["skill_node_kinds_match_baseline"] = ([n.get("kind") for n in bn_] == [n.get("kind") for n in cn_] and len(cn_) == 30)
                                checks["skills_passive_art_circular_clipped"] = bool(len(pass_c) == len(pass_b) > 0 and all(n.get("art_circular_clip") for n in pass_c))
                                checks["skills_active_awaken_art_not_circularly_clipped"] = bool(len(other_c) == len(bn_) - len(pass_b) and all(not n.get("art_circular_clip") for n in other_c))
                                rec["skill_clip"] = [{"id": n.get("id"), "name": n.get("name"), "kind": n.get("kind"),
                                                      "circular_clip": n.get("art_circular_clip"), "clipPath": n.get("clipPath"),
                                                      "borderRadius": n.get("borderRadius")} for n in cn_]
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
                        rec["baseline_edge_raw_count"] = base.get("edge_raw_count")
                        rec["candidate_edge_raw_count"] = candm.get("edge_raw_count")

                        # 5. runtime asset hashes: captured once at the first viewport, right after the skills screen
                        if "assets" in lock and assets is None and [w, h] == lock["viewports"][0] and screen == screen_order[-1]:
                            try:
                                assets = _screens_fetch_assets(pc, lock, cand, cand_root, screen, contract)
                            except Exception as exc:
                                ctx_c.close()
                                report["not_tested_reason"] = "asset capture failed: %s" % exc
                                return finish("NOT_TESTED", [report["not_tested_reason"]])
                        ctx_c.close()

                        rec["deviations_observed"] = []
                        if not getattr(args, "strict_baseline", False):
                            _apply_deviations(rec, lock, screen, [w, h])
                        else:
                            rec["strict_baseline"] = True
                        rec["status"] = "PASS" if all(checks.values()) else "FAIL"
                        rec["failed_checks"] = [k for k, v in checks.items() if not v]
                        rec["failure_summary"] = _screens_summarize_failures(rec)
                        viewport_results.append(rec)
                        report["viewport_results"] = viewport_results
            finally:
                if browser:
                    browser.close()

        # --- asset verification against approved 468b2222 hashes (only when the lock declares an asset set) ---
        if "assets" not in lock:
            asset_report = {"pass": True, "problems": [], "skipped": "Stage 5 lock declares no new approved asset set; rendered <img>/background hashes are compared per screen (rendered_assets_match_baseline)."}
            report["assets"] = asset_report
        else:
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
        observed_all = []
        for rec in viewport_results:
            for o in rec.get("deviations_observed", []):
                observed_all.append({"viewport": rec["viewport"], "screen": rec["screen"], "deviation_id": o["deviation_id"],
                                     "kind": o["kind"], "status": o["status"], "diff": o["diff"]})
        dev_approval = lock.get("deviation_approval") or {}
        report["functional_preservation_deviations"] = {
            "policy": dev_approval.get("policy") or "FUNCTIONAL_PRESERVATION_DEVIATION — see declared statuses.",
            "approval": ({"approved_by": dev_approval.get("approved_by"), "approved_at": dev_approval.get("approved_at"),
                           "source": dev_approval.get("source"), "approved_count": dev_approval.get("approved_count")}
                          if dev_approval else None),
            "strict_baseline_run": bool(getattr(args, "strict_baseline", False)),
            "declared": [{"id": d["id"], "screen": d["screen"], "status": d.get("status", "PENDING_USER_CONFIRMATION"),
                          "approved_item": d.get("approved_item"), "approved_at": d.get("approved_at"),
                          "reason": d.get("reason")} for d in lock.get("functional_preservation_deviations", [])],
            "observed": observed_all,
            "observed_count": len(observed_all),
        }
        report["fit_improvement_policy"] = lock.get("fit_improvement_policy")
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
        import traceback; traceback.print_exc()
        report["not_tested_reason"] = "unexpected error: %s: %s" % (type(exc).__name__, exc)
        return finish("NOT_TESTED", [report["not_tested_reason"]])
    finally:
        for s in servers:
            try:
                s.shutdown()
            except Exception:
                pass


def _dev_pattern_match(d, pat):
    for k, v in pat.items():
        if k == "fields_regex":
            import re as _re
            names = ",".join(x.get("field", "") for x in (d.get("fields") or []))
            if not _re.search(v, names):
                return False
            continue
        if k in ("path_regex", "anchor_regex", "role_regex", "selector_regex", "label_regex", "key_regex"):
            field = {"path_regex": "path", "anchor_regex": "anchor", "role_regex": "role",
                     "selector_regex": "selector", "label_regex": "label", "key_regex": "key"}[k]
            import re as _re
            if not _re.search(v, str(d.get(field) or "")):
                return False
        else:
            if d.get(k) != v:
                return False
    return True


def _dev_match(d, dev):
    pats = dev.get("patterns") or ([dev["pattern"]] if dev.get("pattern") else [])
    return any(_dev_pattern_match(d, p) for p in pats)


def _apply_deviations(rec, lock, screen, vp):
    """Stage 5: FUNCTIONAL_PRESERVATION_DEVIATION partition.

    Only diffs that match a declared, narrow deviation pattern are moved out of the failure lists into
    rec["deviations_observed"]. Each entry carries the lock's approval status (approved by the user on
    2026-12-31 23:59 KST for the 8 items listed in lock["approved_deviations"]; anything else stays
    PENDING_USER_CONFIRMATION). --strict-baseline leaves every one of them as a raw failure.
    """
    devs = [d for d in lock.get("functional_preservation_deviations", [])
            if d.get("screen") == screen and (d.get("viewports", "all") == "all" or vp in d.get("viewports", []))]
    observed = []
    def partition(kind, items):
        keep = []
        for it in items or []:
            hit = next((d for d in devs if kind in d.get("kinds", []) and _dev_match(it, d)), None)
            if hit:
                observed.append({"deviation_id": hit["id"], "kind": kind, "diff": it,
                                 "status": hit.get("status", "PENDING_USER_CONFIRMATION")})
            else:
                keep.append(it)
        return keep
    rec["structural_diffs"] = partition("structural", rec.get("structural_diffs", []))
    rec["geometry_diffs"] = partition("geometry", rec.get("geometry_diffs", []))
    rec["count_diffs"] = partition("counts", rec.get("count_diffs", []))
    rec["style_diffs"] = partition("style", rec.get("style_diffs", []))
    rec["label_problems"] = partition("labels", rec.get("label_problems", []))
    rec["asset_usage_diffs"] = partition("asset", rec.get("asset_usage_diffs", []))
    # check-level partition (declared deviation owns the consequence of a check, e.g. extra row making .body scroll at one viewport)
    checks = rec["checks"]
    for cname in [k for k, v in list(checks.items()) if not v]:
        hit = next((d for d in devs if "checks" in d.get("kinds", []) and cname in d.get("checks", [])), None)
        if hit:
            observed.append({"deviation_id": hit["id"], "kind": "check", "diff": {"check": cname}, "status": hit.get("status", "PENDING_USER_CONFIRMATION")})
            checks[cname] = True
    rec["deviations_observed"] = observed
    checks = rec["checks"]
    sc = lock["screens"][screen]
    checks["structure_matches_baseline"] = not rec["structural_diffs"]
    checks["geometry_within_tolerance"] = not rec["geometry_diffs"]
    checks["counts_match_baseline"] = not rec["count_diffs"]
    checks["computed_styles_match_baseline"] = not rec["style_diffs"]
    if "rendered_assets_match_baseline" in checks:
        checks["rendered_assets_match_baseline"] = not rec["asset_usage_diffs"]
    if sc.get("fixed_labels"):
        checks["fixed_labels_match"] = not any(p.get("check") == "fixed_labels" for p in rec["label_problems"])
    checks["tabs_match_baseline"] = not any(p.get("check") == "tabs" for p in rec["label_problems"])
    checks["footer_buttons_match"] = not any(p.get("check") == "footer_buttons" for p in rec["label_problems"])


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
    ap.add_argument("--strict-baseline", action="store_true", help="Stage 5: treat FUNCTIONAL_PRESERVATION_DEVIATION items as failures (raw unmodified baseline diff).")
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
