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


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--candidate", required=True, type=Path)
    ap.add_argument("--lock", type=Path, default=HERE/"design-lock.json")
    ap.add_argument("--repo", type=Path)
    ap.add_argument("--base")
    ap.add_argument("--head")
    ap.add_argument("--cache", type=Path)
    ap.add_argument("--chromium")
    ap.add_argument("--assets-only", action="store_true", help="Partial asset-only run; never produces full PASS.")
    ap.add_argument("--out", type=Path, default=Path("bag-design-gate-result.json"))
    args=ap.parse_args()
    lock=json.loads(args.lock.read_text())
    source=args.candidate.read_bytes()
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
