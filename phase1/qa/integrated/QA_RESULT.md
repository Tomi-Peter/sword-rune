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
