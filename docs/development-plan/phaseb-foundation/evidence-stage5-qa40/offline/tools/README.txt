This directory holds the offline guard and runner scripts of the PR #42 QA40 package.

- sitecustomize.py   : auto-imported through PYTHONPATH; blocks+logs any Python DNS lookup or TCP
                       connect that is not loopback (127.0.0.1 / ::1 / localhost) or AF_UNIX.
- chrome-offline     : Chromium wrapper that adds --host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1".
- run_offline_checks.py : runs the unmodified frozen verifier with lock/qa40-vp{1..4}.json
                       (approved / strict / baseline) and the frozen PR #41 verifier (Stage 4, 12 pairs).
- finalize_offline_run.py : merges the 4 viewport parts into qa40-{approved,strict,baseline}.json,
                       compares summaries + per-pair signatures with expected/, checks the network-guard log.
