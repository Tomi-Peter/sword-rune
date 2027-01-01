#!/bin/sh
# Offline independent QA reproduction for PR #42 (Stage 5 — a879fde4 / HEAD 75c3b06f).
#
#   ./run_qa.sh                 # SHA256 manifest check + all 4 modes (approved, strict, baseline, pr41)
#   CHROME=/path/to/chrome-headless-shell ./run_qa.sh
#   ./run_qa.sh --skip-sums     # skip the manifest check
#
# Runtime network use: NONE. Chromium resolves every host except 127.0.0.1 to NOTFOUND and
# the Python child processes block+log any non-loopback DNS lookup/connect (lib/sitecustomize.py).
set -eu
cd "$(dirname "$0")"
SKIP_SUMS=0
for a in "$@"; do [ "$a" = "--skip-sums" ] && SKIP_SUMS=1; done
if [ "$SKIP_SUMS" = "0" ]; then
  echo "== verifying SHA256SUMS.txt =="
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c SHA256SUMS.txt --quiet || { echo "SHA256SUMS verification FAILED"; exit 2; }
  else
    shasum -a 256 -c SHA256SUMS.txt | grep -v ': OK$' && { echo "SHA256SUMS verification FAILED"; exit 2; } || true
  fi
  echo "SHA256SUMS OK"
fi
python3 lib/run_offline_checks.py --modes approved,strict,baseline,pr41
python3 lib/finalize_offline_run.py
