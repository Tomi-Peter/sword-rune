"""Read-only public QA check; expected identifiers must come from the tested build, not the live page."""
import argparse
import hashlib
import json
import re
import time
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

import guard

URL = "https://tomi-peter.github.io/sword-rune/qa/"
HEX256 = re.compile(r"^[0-9a-f]{64}$")
BASE = re.compile(r"""const\s+SR_BASE\s*=\s*['"]https://raw\.githubusercontent\.com/Tomi-Peter/sword-rune/([0-9a-f]{40})/phase1/qa/integrated/['"]""")
RELATIVE = re.compile(r"""const\s+SR_SHA\s*=\s*['"]([0-9a-f]{40})['"]""")
# Single-SHA QA loader: parts/packs ship under qa/ itself, pinned by SR_SHA
# cache-buster; manifest commit == sourceCommit == runtime == SR_SHA.
SHA_PIN = re.compile(r"""const\s+SR_SHA\s*=\s*['"]([0-9a-f]{40})['"]""")
REL_BASE = re.compile(r"""const\s+SR_BASE\s*=\s*new URL\(['"]\./['"],\s*location\.href\)\.href""")

def digest(data):
    return hashlib.sha256(data).hexdigest()

def check_identity(manifest,html,source,package,index_sha256):
    errors=[]
    if not guard.SHA.fullmatch(source) or not guard.SHA.fullmatch(package) or not HEX256.fullmatch(index_sha256):
        return ["Expected trusted full source/package SHA and index SHA256 required"]
    if manifest.get("environment")!="QA": errors.append("Not a QA manifest")
    if manifest.get("sourceCommit")!=source: errors.append("QA manifest sourceCommit != tested source SHA")
    if manifest.get("commit")!=package: errors.append("QA manifest commit != tested packaging SHA")
    if manifest.get("saveNamespace")!="sword-rune-qa": errors.append("QA save namespace not isolated")
    text=html.decode("utf-8",errors="strict")
    pins=BASE.findall(text)
    sha_pins=SHA_PIN.findall(text)
    # Loader pins the packaging commit (where opt-parts/asset-packs live);
    # runtime/source identity is checked via manifest + served SHA.
    # Single-SHA form: SR_SHA pin + QA-relative base, all identities equal.
    if sha_pins:
        if sha_pins!=[package] or source!=package or not REL_BASE.search(text):
            errors.append("Single-SHA loader pin/base differs from tested SHA or is ambiguous")
    elif pins!=[package]: errors.append("Pinned loader package differs from tested SHA or is missing/ambiguous")
    if digest(html)!=index_sha256: errors.append("Published index bytes differ from tested package")
    return errors

def get_bytes(path):
    # Use a fresh network observation, not browser cache; browser tests separately use normal URL.
    url=URL+path+"?regression_audit="+str(time.time_ns())
    req=urllib.request.Request(url,headers={"Cache-Control":"no-cache","Pragma":"no-cache"})
    with urllib.request.urlopen(req,timeout=30) as res:
        expected=urlsplit(URL+path)
        actual=urlsplit(res.geturl())
        if (actual.scheme,actual.netloc,actual.path)!=(expected.scheme,expected.netloc,expected.path):
            raise ValueError("Unexpected redirect: "+res.geturl())
        return res.read()

def observe(source,package,index_sha256):
    manifest=json.loads(get_bytes("qa-manifest.json"))
    html=get_bytes("index.html")
    return {"manifest":manifest,"index_sha256":digest(html),"errors":check_identity(manifest,html,source,package,index_sha256)}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--source-sha",required=True)
    ap.add_argument("--package-sha",required=True)
    ap.add_argument("--runtime-sha",required=True)
    ap.add_argument("--index-sha256",required=True)
    ap.add_argument("--out",type=Path,default=Path("published-regression-output"))
    ap.add_argument("--identity-only",action="store_true",help="Diagnostic only; no browser PASS.")
    a=ap.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    proof={"url":URL,"source_sha":a.source_sha,"package_sha":a.package_sha,"runtime_sha":a.runtime_sha,"expected_index_sha256":a.index_sha256,"status":"HOLD","browser":"NOT_TESTED","errors":[]}
    try:
        if a.runtime_sha not in (a.source_sha,a.package_sha):
            raise ValueError("Runtime SHA must be the trusted source or package SHA")
        proof["before"]=observe(a.source_sha,a.package_sha,a.index_sha256)
        proof["errors"].extend(proof["before"]["errors"])
        if not proof["errors"] and not a.identity_only:
            r=guard.run_browser(URL,a.out,a.source_sha,published=True,runtime_sha=a.runtime_sha)
            b=json.loads((guard.ROOT/"baseline.json").read_text())
            proof["errors"].extend(guard.validate_report(b,r,a.out,a.source_sha))
            proof["browser"]="PASS" if all(v["status"]=="PASS" for v in r["cases"].values()) and not r["browser_errors"] else "FAIL"
            proof["after"]=observe(a.source_sha,a.package_sha,a.index_sha256)
            proof["errors"].extend(proof["after"]["errors"])
            if proof["before"]!=proof["after"]:
                proof["errors"].append("QA changed during validation")
            if proof["browser"]!="PASS": proof["errors"].append("Public browser capture failed")
        elif a.identity_only:
            proof["errors"].append("Identity-only diagnostic; real published rendering NOT_TESTED")
    except Exception as e:
        proof["errors"].append(str(e))
    if not proof["errors"] and proof["browser"]=="PASS":
        proof["status"]="PASS_AUTOMATED_ONLY"
    (a.out/"public-proof.json").write_text(json.dumps(proof,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(proof,ensure_ascii=False,indent=2))
    return 0 if proof["status"]=="PASS_AUTOMATED_ONLY" else 1

if __name__=="__main__":
    raise SystemExit(main())
