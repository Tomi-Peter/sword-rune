# Integrated PR16+17+19 candidate QA (2026-12-29)
- PR16 skilltree (candidate approved) + PR17 common UI (candidate approved) + PR19 title/loading optimization, integrated separately; no production merge/deploy.
- Conflicts resolved: main.ts (skill panel block from PR16, setNavActive party/quest/settings from PR17 ce210fc, title/lazy-load from PR19), common-ui.css (PR17 latest), character-g3.css + skill-atlas.ts (PR16).
- tsc PASS, vite build PASS, unit 104/104 PASS.
- Runtime 360x674: title ready 1.57s local, skill nodes 30, overflowX 0, nav active bag/party/quest/settings correct, page errors 0.
- NOT_TESTED: real device, Actions (base not develop), ChatGPT QA, Design Freeze verifier.

### Execution candidate v2: asset packs, no CDN (2026-12-29)
- The earlier integrated execution.html/parts/ rewrote WebP URLs to
  cdn.jsdelivr.net/gh/Tomi-Peter/sword-rune@<sha>/assets/*.webp, but the
  repo has no assets/ directory (same P0 as PR19), so art 404'd.
- Fix (candidate only, no merge/deploy): branch
  work/integrated-16-17-19-v2 from PR19 head 8edb704; the integrated
  dist's 159 hashed WebP files (7,488,540 bytes) ship as base64 JSON
  text packs asset-packs/pack0..13.txt (pack0 = title/critical, rest
  background), main/skill JS as opt-parts/main1..3.txt + skill1..4.txt
  with placeholder origin https://sr-asset.invalid/<hashed>.webp.
  execution.html loader (PR19 technique) intercepts Image/fetch/XHR and
  serves blob URLs; skill icons stay lazy; B-asset packs load from the
  deployed site via <base>. Loader pins raw.githubusercontent to the
  packs/parts commit. No cdn.jsdelivr references remain.
- Builder: build_execution_integrated.py <packs-parts-sha>.
- Verification (headless Chromium 360x674, raw-GitHub paths routed to the
  exact local files, B-packs to local dist copy): title ready (r137,
  art naturalWidth 780/246/420/243, overflowX 0), 159/159 assets
  resolved, 모험 시작 click enters game (canvas), skill panel 30 nodes,
  bag/party/settings nav active with modals open, page errors 0,
  console errors 0, CDN requests 0, placeholder network requests 0.
  Reassembled main/skill/loader pass node --check; every packed WebP
  SHA-256 matches the dist source. Script: qa_execution_integrated.py.
- NOT_TESTED: real device (htmlpreview + raw.githubusercontent on a
  phone, touch, mobile network), 360x730/390x844 for this loader,
  ChatGPT QA, Design Freeze verifier, Actions.

### Execution candidate v3: htmlpreview abandoned, raw.githack (2026-12-29)
- Real device: htmlpreview URL stuck at loading 0%, no title art, even
  after jsDelivr/gzip/progress fix. htmlpreview rewrites the page
  client-side; the module loader never ran there (static title + watchdog
  retry only). Local headless with identical files passed, so the defect
  is the htmlpreview hosting path, not the game/loader logic.
- Fix: serve execution.html as-is via raw.githack (correct text/html,
  no rewrite). Loader is now a classic script at end of body (no module
  top-level await), packs/parts fetched same-origin relative to the
  execution file, jsDelivr pinned URL only as fallback, 20s fetch
  timeout, error message includes the failing stage/URL, progress starts
  at 1% immediately.
- Verification (headless Chromium 360x674 mobile, local same-origin
  serving = githack layout, B-packs routed to local dist copy): title
  ready 1.97s, art naturalWidth 780/246/420/243, assets 159/159, game
  entry canvas, skill nodes 30, settings patch-notes present, page/
  console errors 0, external requests 0 besides production B-packs.
- NOT_TESTED: real-device githack loading/touch (sandbox tunnel blocks
  direct headless access to raw.githack.com; file serving confirmed via
  text fetch). Muse file storage rejected as host: serves
  application/octet-stream (download, no render).
