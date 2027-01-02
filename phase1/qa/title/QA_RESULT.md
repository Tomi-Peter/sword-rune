# Title loading + animation candidate QA

Base: PR #17 `work/ui-unified-css-v1` @ `650ce534c2349fc53a9293ac40c8b44abe9c1bbc`.
Separate Draft candidate. Not merged, not deployed. Production r137 untouched.

## Changes
- `phase1/index.html`: start button initial disabled `로딩 중… 0%`, `#titleError`, `#titleVersion`; gold gradient logo + outline/shadow/backdrop + shine, loading progress fill, version bottom-right 12px / safe-area+8px / 11px, CSS ambient animation.
- `phase1/src/main.ts`: Phaser loader PROGRESS -> button %, FILE_LOAD_ERROR count, create() end -> enable `모험 시작`; failures -> error message + `다시 시도` (reload). Late progress cannot overwrite ready/error state.
- `phase1/vite.config.ts`: `__PATCH_VERSION__` define from `PATCH_VERSION` env, else package.json version.
- `phase1/src/vite-env.d.ts`: declare const.
- Animation (CSS only, no GIF, existing art untouched): hero/Somi idle bob, lighthouse rune glow pulse, titleGlow pulse, slow background drift, logo gold shine. Transform/opacity/filter only; `prefers-reduced-motion` disables.

## QA (headless Chromium, local dist + production asset packs)
- Build PASS: `PATCH_VERSION=r137-candidate npx vite build`.
- 360x674, 360x730, 390x844: `모험 시작` enabled, error hidden, version `r137-candidate`, right gap 12px, bottom gap 8px, font 11px, overflowX 0, page errors 0.
- Computed animations: hero/Somi `titleIdle`, lighthouse `titleLighthouseGlow`, background `titleBgDrift`.
- Failure injection PASS: exactly one Phaser preload image src corrupted via init script -> `다시 시도` enabled, visible error `에셋 로딩에 실패했습니다 (1개)...`, retry click reloads (injection repeats and error returns).
- Evidence: `title-qa.json`, `qa_title_candidate.py`, `compare-title-360x674.svg`, `parts/` (dist JS split, SHA-256 `80114d057e2219f2b3563f0780e60ec525da2df404ea32ed295deed411f0324b`).
- NOT_TESTED: real device, ChatGPT independent QA, Design Freeze verifier, Actions.

## Loading optimization (approval hold follow-up, 2026-12-29)
Goal: adventure start within 3s in a general mobile environment, quality/function preserved. No merge/deploy.

### Bottleneck causes (measured)
1. `assetsInlineLimit: 16MB` + `inlineDynamicImports`: 159 legacy WebP (7.49MB) base64-inlined into a 14.46MB JS bundle (gzip 9.99MB); skill-icon PNG data URLs added 2.60MB. Parse/decode blocked ready.
2. `boot()` awaited core + current-region enemy/world + world-shared B-asset packs (~10.88MB) before creating Phaser, although swap-in paths already existed.
3. Phaser `preload()` loaded all 159 legacy images before title ready.
4. Title art duplicated: data URLs in `index.html` (435KB, gzip 239KB) and again imported in JS.
5. `create()` baked every animation state frame for every character up front (~3.3s locally); progress stalled ~14s after 87% in independent evaluation (16.8s ready).

### Changes
- Images ship as hashed, individually cacheable files (`assetsInlineLimit: 4096`); main JS 14.46MB -> 1.86MB (gzip 9.99MB -> 0.46MB). Skill icons are a lazy chunk loaded at idle / on skill-tab open.
- Title art data URLs removed from `index.html` (435KB -> 175KB, gzip 239KB -> 40KB); 4 title images preloaded (bg high priority, others low), same hashed files reused by Phaser (no duplicate download).
- Critical preload only: start-region background/monsters, current-class hero, 리아/솜이, lighthouse (~0.59MB WebP). Decor/props/other regions/heroes load after title ready in priority batches and swap in (alpha restored; B-asset swaps also restore alpha).
- B-asset packs (core/region/world) start only after title ready; existing swap paths apply HUD/world/enemy art.
- Animation frames: idle baked at creation, other states bake lazily on first `playChar` use. Same frames/art.
- Bundle-failure watchdog: 20s without progress change -> error + `다시 시도`.
- Perf marks `sr:boot/save-loaded/preload-start/create-start/create-world-done/title-ready`.

### Measurements (local dist, gzip + immutable cache headers approximating GitHub Pages; fresh browser profile per condition; 360x674)
Evidence: `qa_loading_perf.py`, `loading-perf-before2.json`, `loading-perf-before3.json`, `loading-perf-after-final.json`.
| Condition | Before ready | After ready | Server bytes to ready (before -> after) |
| --- | ---: | ---: | ---: |
| Unthrottled first | 12.26s | 1.06s | 19.38MB -> 1.22MB |
| Unthrottled revisit | 14.69s | 0.89s | - -> 0.04MB (cache) |
| 4Mbps/20ms first | 45.13s | 2.94s | 19.38MB -> 1.22MB |
| 4Mbps/20ms revisit | 8.32s | 0.92s | - -> cache (background packs still fetching) |
After stage marks (4Mbps first): boot 1.70s, preload-start 2.01s, create-start 2.31s, title-ready 2.90s.
Note: 4Mbps first-visit margin under 3s is slim (runs 2.63-2.94s); real-device CPU/RTT NOT_TESTED.

### Functional QA after optimization
- `qa_title_candidate.py` PASS: 360x674/360x730/390x844 ready, version gaps 12/8px, 11px, overflowX 0, page errors 0, animations present. Failure injection (404 one critical image file, SW blocked) -> error + retry, retry reloads and fails again.
- `qa_gameplay_after_perf.py` PASS: at ready hero/title art visible; after 12s background loading POI alpha0 159->0, decor alpha0 302->0, missing textures 0, world meadow/forest applied, enemy B textures 11, HUD/nav images loaded; temple teleport alpha0 0; skill panel icons 8/8 loaded; page errors 0. Evidence `gameplay-after-perf.json`.
- `npx tsc --noEmit` PASS, Vite build PASS. Vitest 102/104 PASS; 2 failures are pre-existing ENOENT for `supabase/migrations/20261228001000_net001_player_authority.sql` absent from this local copy, unrelated to this change.
- NOT_TESTED: real device (first/revisit, address bar, touch), Slow 4G 1.6Mbps, ChatGPT independent QA, Design Freeze verifier, Actions. Execution loader `execution.html`/`parts/` still represent the pre-optimization single-file build and do not reflect optimized loading; a dist-hosted execution candidate is still needed for phone verification.

### P0 fix: execution loader CDN 404 (2026-12-29)
- Root cause: `execution-opt.html` loader rewrote 159 WebP URLs to
  `cdn.jsdelivr.net/gh/Tomi-Peter/sword-rune@2e165f1/assets/*.webp`, but the
  repo has no `assets/` directory, so title/game art 404'd on a real phone.
- Fix (candidate only, no merge/deploy): the 159 referenced WebP files
  (7,488,540 bytes) ship as base64 JSON text packs
  `asset-packs/pack0..13.txt` (push_files is UTF-8 only). pack0 = title /
  critical art (15 files) loads first in parallel with the main JS; title
  bg/hero/Somi/lighthouse are set from pack0 blob URLs. Remaining packs load
  in the background (3 workers); main JS WebP URLs use the placeholder
  origin `https://sr-asset.invalid/<name>.webp` and the loader intercepts
  Image src / DOM img / fetch / XHR for that origin, waiting for the pack
  and then serving the blob URL, so deferred textures never 404. Skill
  icons stay lazy (wrapper module fetches skill parts on first import).
  No `cdn.jsdelivr` references remain in execution-opt.html, opt-parts, or
  asset-packs.
- Local verification (headless Chromium 360x674, raw-GitHub paths routed to
  the exact local files): title art naturalWidth > 0 for bg/hero/Somi/
  lighthouse, `모험 시작` enabled, click enters the game (title hidden,
  canvas present), 159/159 assets resolved, 0 CDN requests, 0 placeholder
  network requests. Reassembled main/skill/loader JS pass `node --check`;
  every packed WebP SHA-256 matches the local source file.
- Caveat: in the local VM the production B-asset packs
  (`tomi-peter.github.io/sword-rune/assets-b/*`) were unreachable
  (ERR_TUNNEL_CONNECTION_FAILED), so HUD B-art showed placeholders locally;
  on a phone those load from the deployed site via the existing base href.
- NOT_TESTED: real device (first/revisit, address bar, touch, mobile
  network timing), htmlpreview + raw.githubusercontent on a phone,
  ChatGPT independent QA, Design Freeze verifier, Actions.
