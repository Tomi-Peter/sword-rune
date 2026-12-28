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
