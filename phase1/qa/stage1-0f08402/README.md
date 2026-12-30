# Stage 1 실행 패키지 — 소스 `0f084023` (`phase1/dist/` 빌드 산출물, 고정 경로 독립 실행)

PR #35(`feature/ui-stage1-foundation-20261230`) 1단계 소스 커밋
`0f084023d9c3c3e9b0ff2be7800601381b34ed78`의 `phase1/dist/` 빌드 산출물을 고정 경로에서 독립 실행하기 위한
QA·검증용 정적 패키지다. 게임 로직·CSS·디자인·기존 `phase1/qa/integrated/execution.html`은 수정하지 않았다.

## 실행 방법

- 로컬 정적 서버: 저장소 루트를 `python3 -m http.server` 등으로 서빙한 뒤
  `http://127.0.0.1:<port>/phase1/qa/stage1-0f08402/index.html` 접속.
- 고정 SHA(불변) 공개 URL:
  `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage1-0f08402/index.html`
  (브랜치 URL `https://raw.githack.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/phase1/qa/stage1-0f08402/index.html`은 캐시될 수 있으므로 검증에는 커밋 SHA를 쓴다.)
- 구 `phase1/qa/integrated/execution.html`과의 핵심 차이: 이 패키지의 `index.html`은 `phase1/dist/index.html` 원문 그대로이며
  `<base href="https://tomi-peter.github.io/sword-rune/">`가 **없다**. 따라서 `./assets/...`·`./assets-b/...` 상대경로가
  이 패키지 경로(`.../phase1/qa/stage1-0f08402/`)에서 로드되고 `tomi-peter.github.io` 등 운영 origin fallback은 디자인상 0건이다.
  (경로에 `/qa/`가 있으므로 빌드 코드의 `IS_QA`가 true → `qa-sw.js?v=local` 등록, QA 세이브 키 `sword-rune-qa-save-v1`/IndexedDB `sword-rune-qa` 사용으로 운영 세이브와 분리된다.)

## 구성 (203개 파일 + 문서)

| 경로 | 수 | 바이트 | 출처 |
|---|---:|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | 60,501 | `phase1/dist/` 원문 |
| `assets/` | 163 | 11,155,495 | `phase1/dist/assets/` 원문 (vite 해시 산출물: 159개 복원 원본 에셋 해시본 + `index-*.js`/`index-*.css`/`skill-icons-*.js`) |
| `assets-b/` | 35 | 27,053,620 | dist 산출물 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + `phase1/qa/integrated/assets-b@0f084023`의 기존 Git blob SHA를 그대로 재사용한 33종 |
| **합계** | **203** | **38,269,616** | |

- **dist 산출물 170개 파일 = 13,171,057 B**: `0f084023`의 `phase1/dist/`와 전수 SHA-256 동일.
  같은 소스를 ① 45파일 스냅샷에서 재빌드 → 170/170 SHA-256 동일, ② 전체 저장소(tarball 517파일, blob SHA 517/517 검증) + r134 스냅샷 159개 에셋 복원 후 재빌드 → 170/170 SHA-256 동일.
  (`PATCH_VERSION`·`QA_BUILD`·`BUILD_COMMIT` 미설정, Node v22.24.0, vite 5.4.21.)
- `STAGE1_PACKAGE_MANIFEST.json`: 203개 파일 각각의 `bytes`·`sha256`·`git_blob_sha1`·`source`.
- `assets-b/` 35종은 35/35 모두 `0f084023`의 `phase1/qa/integrated/assets-b/`와 **Git blob SHA-1 동일**(바이트 변경·재가공 0, 신규 blob 업로드 0 — 기존 blob SHA 재사용).
  이 중 `hud-essential-lite.js`·`hud-menu-extra.js` 2종은 `phase1/dist/assets-b/` 산출물과도 동일한 blob이다.

## 왜 `assets-b/` 33종을 더 넣었는가 — 입장 후 에셋 404 4건 해결

- `0f084023` 빌드의 `dist/assets-b/`에는 `phase1/public/assets-b/`의 2종만 복사된다(vite `public/` 복사).
- 타이틀에서 "모험 시작"으로 입장하면 빌드된 코드가 다음을 요청한다:
  - `assets-b/lite-world-meadow.js?v=130` ← `main.ts:1441` (`loadBAssetPackHead('world-meadow')`, 월드 진입)
  - `assets-b/lite-enemies-meadow.js?v=130` ← `main.ts:1256` (`loadBAssetPack('meadow')`, `main.ts:2022` `loadRegionEnemies('meadow')`)
  - `assets-b/lite-world-meadow.js?v=130` ← `main.ts:1451` (`loadBAssetPack('world-meadow')`, 앞 요청 실패 시 재시도)
  - `assets-b/lite-world-shared.js?v=130` ← `main.ts:1452` (`loadBAssetPack('world-shared')`)
  - 팩 파일명: `phase1/src/b-asset-packs.ts:11,24,31` / 경로 규칙: `phase1/src/b-assets.ts:64-75` (`/qa/` 경로에서 `lite-*`·`hud-*`는 `[local] = assets-b/<file>?v=130`만 시도).
- 이 파일들은 전체 저장소 `0f084023`의 `phase1/qa/integrated/assets-b/`(35종, 27,053,620 B)에만 있고, 45파일 스냅샷·`phase1/public/assets-b/`·`phase1/dist/assets-b/`에는 없다.
  구 `phase1/qa/integrated/execution.html`은 같은 디렉터리의 `assets-b/`(35종)를 상대경로로 읽었기 때문에 404가 없었으나, `<base href="https://tomi-peter.github.io/sword-rune/">`가 있어 운영 origin fallback이 일어났다.
- 이 패키지는 그 35종을 `assets-b/`에 기존 blob SHA 그대로 얹어, ① `index.html`/dist 파일은 한 바이트도 바꾸지 않고 ② 입장 후 404 4건을 패키지 내에서 200으로 해결하며 ③ 운영 origin으로 요청이 새지 않는다.
- Playwright(headless Chromium) 입장 검증: 390×844에서 `#titleStart` 클릭 → `entered=true`, `assets-b/` 응답 4건(`hud-essential-lite.js`, `lite-enemies-meadow.js`, `lite-world-meadow.js`, `lite-world-shared.js`) 전부 HTTP 200, 콘솔 오류 0, 4xx 0, 운영 origin 요청 0.

## 검증 요약 (2026-12-30, Playwright headless Chromium)

- 9뷰포트(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`) 타이틀 화면: ready 9/9, 콘솔 오류 0, 4xx 응답 0, 운영 origin 요청 0.
- 5개 이미지 요소(`#titleBg`, `.lighthouse`, `.hero`, `.somi`, `#titleLogo`) 실측 및 `468b2222` 승인 원본 1:1 대조: `docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-5asset-check.json`.
  - PASS (BYTE_IDENTICAL) 2종: `#titleLogo`, `.lighthouse`
  - DIFF_MISMATCH 3종: `#titleBg`, `.hero`, `.somi` (승인 목업의 축소본 vs 게임 런타임 고해상 원본 — 결정 필요 항목)
