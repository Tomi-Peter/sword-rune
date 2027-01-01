#!/bin/sh
# Rebuild the offline independent-QA package for PR #42 (Stage 5) from a sword-rune repository
# checkout at HEAD 75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc plus this evidence folder.
#
# usage: assemble_offline_qa40.sh <out_dir> [repo_dir]
#   repo_dir   : sword-rune checkout whose tree contains phase1/qa/stage5-a879fde4 and
#                phase1/qa/stage4-8e45aefb, and whose git object store can resolve the approved
#                baseline refs 468b2222... and c89592b9... (e.g. a full clone); default: .
#   BASELINE_SRC=<dir>  optional: copy the 19 approved baseline files from <dir> instead of
#                       reading them from git objects (their SHA-256 is verified either way).
set -eu
OUT=${1:?usage: assemble_offline_qa40.sh <out_dir> [repo_dir]}
REPO=${2:-.}
EVID=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$OUT/lib" "$OUT/verifier/assets" "$OUT/lock" "$OUT/pr41" "$OUT/expected" "$OUT/out"

cp -a "$REPO/phase1/qa/stage5-a879fde4" "$OUT/candidate"
cp -a "$REPO/phase1/qa/stage4-8e45aefb" "$OUT/pr41/candidate-stage4-8e45aefb"
cp "$REPO/docs/development-plan/phaseb-foundation/evidence-stage5-a879fde4/verify-lock/verify_design_lock_stage5.py" "$OUT/verifier/"
cp "$REPO/docs/development-plan/phaseb-foundation/evidence-stage5-a879fde4/verify-lock/assets/PretendardVariable.woff2" "$OUT/verifier/assets/"
cp "$REPO/docs/development-plan/phaseb-foundation/evidence-stage5-a879fde4/verify-lock/design-lock.stage5.json" "$OUT/lock/original-design-lock.stage5.json"
cp "$EVID/locks/design-lock.stage5.qa40.json" "$EVID/locks/qa40-vp1.json" "$EVID/locks/qa40-vp2.json" "$EVID/locks/qa40-vp3.json" "$EVID/locks/qa40-vp4.json" "$OUT/lock/"
cp "$EVID/locks/LOCK_DIFF.unified.diff" "$OUT/lock/"

cp "$EVID/offline/tools/run_qa.sh" "$OUT/run_qa.sh"
cp "$EVID/offline/tools/chrome-offline" "$EVID/offline/tools/sitecustomize.py" "$EVID/offline/tools/run_offline_checks.py" "$EVID/offline/tools/finalize_offline_run.py" "$EVID/offline/tools/README.txt" "$OUT/lib/"
chmod +x "$OUT/run_qa.sh" "$OUT/lib/chrome-offline" "$OUT/lib/run_offline_checks.py" "$OUT/lib/finalize_offline_run.py"
cp "$EVID/offline/README.offline.md" "$OUT/README.md"
cp "$EVID/offline/VERSIONS.offline.txt" "$OUT/VERSIONS.txt"

cp "$EVID/results/qa40-approved.json" "$EVID/results/qa40-strict.json" "$EVID/results/qa40-baseline.json" "$OUT/expected/"
cp "$EVID/results/pr41-result.json" "$OUT/expected/pr41-result.json"
cp "$EVID/results/signature-approved.json" "$EVID/results/signature-strict.json" "$OUT/expected/"
# frozen PR #41 verifier + lock (pinned SHA-256 0d2e9e1d... / 5f436ea8...), copied from this evidence folder
cp "$EVID/offline/frozen-pr41/verify_design_lock_stage4_frozen.py" "$OUT/pr41/verify_design_lock_stage4_frozen.py"
cp "$EVID/offline/frozen-pr41/design-lock.stage4.json" "$OUT/pr41/design-lock.stage4.json"

# approved baseline (468b2222 + incremental c89592b9) — 19 files, SHA-256 verified against the lock
python3 - "$REPO" "$OUT" <<'PY'
import hashlib, json, os, subprocess, sys
repo, out = sys.argv[1], sys.argv[2]
lock = json.load(open(os.path.join(out, 'lock', 'original-design-lock.stage5.json')))
b = lock['baseline']
src = os.environ.get('BASELINE_SRC', '')
for rel, meta in b['files'].items():
    ref = meta.get('ref', b['ref']) if isinstance(meta, dict) else b['ref']
    if src:
        data = open(os.path.join(src, rel), 'rb').read()
    else:
        data = subprocess.check_output(['git', '-C', repo, 'show', '%s:%s/%s' % (ref, b['dir'], rel)])
    assert hashlib.sha256(data).hexdigest() == meta['sha256'], rel
    assert len(data) == meta['bytes'], rel
    p = os.path.join(out, 'baseline', rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'wb').write(data)
print('baseline files verified:', len(b['files']))
PY

cd "$OUT"
find . -type f ! -path './out/*' ! -name 'SHA256SUMS.txt' -print0 | sort -z | xargs -0 sha256sum | sed 's#  \./#  #' > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt --quiet
echo "package assembled at $OUT (files: $(wc -l < SHA256SUMS.txt), SHA256SUMS verified)"
