# PR #35 1단계 조건부 HOLD 보완 증거 (2026-12-30)

- 대상: PR #35 `feature/ui-stage1-foundation-20261230` → `integration/stabilization-20261230` (Draft · QA 대기)
- 기준 소스 커밋: `0f084023d9c3c3e9b0ff2be7800601381b34ed78` (부모 `92886e1d`, PR #34 HEAD)
- 승인 시안: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` (`docs/development-plan/references/ui-redesign-v1`)
- 이 문서를 포함한 커밋이 PR #35의 새 HEAD다. **고정 SHA URL의 `<EVIDENCE_COMMIT>`에는 그 커밋 SHA를 넣는다.**
- 제약 준수: 게임 로직·CSS·디자인 변경 0, 기존 PR #32(`2c390658`)·PR #34(`92886e1d`) 무변경, 기존 `phase1/qa/integrated/execution.html` 수정·재사용 0, 2단계 착수 0, 병합·`gh-pages` 배포 0.

## 0. 판정 분리 요약

| 영역 | 판정 | 근거 | 비고 |
|---|---|---|---|
| 디자인 대조 9뷰포트 | **PASS** (캡처 증거 등록) | `evidence-stage1-0f08402/stage1-compare-title-*.png` 9장. 주요 요소 rect 델타 0px, 가로 넘침 0, 타이틀 콘솔 오류 0 (이전 수집 `browser/stage1-qa-results.json` 2026-12-30 23:22). 텍스트 길이에 따른 차이만 존재: `.subtitle` x +5/w −10(세로 8뷰포트), 844×390 `.version` x +49/w −49·`.title-actions .btn` x +24.5(목업 캡션 문자열 `디자인 시안 · r135 B안 기준` vs 게임 `r138`이 그리드 폭에 반영). | 승인 CSS·DOM·타이틀 로고 기준 |
| 5종 에셋 승인 원본(`468b2222`) 일치 | **부분 PASS** — PASS 2/5, **DIFF_MISMATCH 3/5** | `stage1-5asset-check.json` §아래 3장 표. `#titleLogo`·`.lighthouse` = `PASS (BYTE_IDENTICAL)`. `#titleBg`·`.hero`·`.somi` = `DIFF_MISMATCH`(승인 목업은 축소본, 런타임은 게임 고해상 원본). | 3종은 영훈 님/ChatGPT 결정 항목 |
| 1단계 실제 화면 적용 | **PASS** | 실제 교체 1종(타이틀 로고 `title/sword-rune-logo.webp` → `title-logo-approved.webp` → dist `title-logo-approved-bm4kUAeK.webp`, 런타임 SHA-256 일치). 나머지 4종은 기존 런타임 원본 유지(변경 0). | 92경로 "등록" ≠ 92경로 "적용" (§4) |
| 기능(타이틀 로딩·시작·실패/재시도·watchdog·입장) | **PASS** | 9뷰포트 ready 9/9·타이틀 콘솔 오류 0·`docScrollWidth == innerWidth`. 시작 버튼 `240×44`·중심/4모서리 hit·클릭 입장(`entered=true`). 실패/재시도·watchdog(21.0s) 동작. 패키지 입장 후 `assets-b` 4요청 전부 200·콘솔 오류 0. | `stage1-5asset-check.json` `post_entry_390x844` |
| 실행 패키지(`phase1/qa/stage1-0f08402/`) | **PASS** (로컬 패키지 서버, 9뷰포트 + 입장) / 공개 `raw.githack.com` URL은 푸시 후 검증(최종 보고) | 203파일, dist 산출물 170/170 SHA-256 = `0f084023` `phase1/dist`. 로컬 정적 서버 9뷰포트 ready·콘솔 오류 0·4xx 0·운영 origin 요청 0. | `phase1/qa/stage1-0f08402/README.md`·`STAGE1_PACKAGE_MANIFEST.json` |
| 빌드 재현성 | **PASS** | 45파일 스냅샷 빌드 = 전체 저장소(고정 커밋 tarball 517/517 파일, blob SHA 517/517 일치) 빌드 = 원본 dist, **170/170 파일 SHA-256 동일**. | 아래 §5 |
| 입장 후 에셋 404 4건 | 원인 확정 · **패키지 내 해결**(입장 후 0건) | 45파일 스냅샷에 `phase1/qa/integrated/assets-b/`(35종)가 없어 발생. 패키지 `assets-b/`에 기존 blob SHA 재사용으로 35종 배치 → 4xx 0. dist는 무변경. | 아래 §5 |
| 운영 origin fallback | **0건** | 타이틀·입장 전체 요청 중 `tomi-peter.github.io`/`github.io`/`githubusercontent.com`/`raw.githack.com` 0건. 비로컬 요청은 기존 head의 Pretendard CDN뿐. 패키지 `index.html`에 `<base>` 없음. | 구 `execution.html`과의 결정적 차이 |
| PR #32 / PR #34 무변경 | **확인** | head/base/state/updatedAt 푸시 전후 동일 (§6). | |

## 1. 보완 증거 ① — `0f084023` 전용 실행 패키지 + 고정 SHA 테스트 URL

### 1-1. 패키지

- 경로: **`phase1/qa/stage1-0f08402/`** (구 `phase1/qa/integrated/execution.html` 미수정·미재사용)
- 구성: `index.html`·`manifest.webmanifest`·`icon.svg`·`sw.js`·`qa-sw.js`(5) + `assets/`(163) + `assets-b/`(35) + `README.md` + `STAGE1_PACKAGE_MANIFEST.json` = **205파일**

| 블록 | 파일 수 | bytes | 출처 |
|---|---:|---:|---|
| 루트(dist 원문) | 5 | 60,501 | `phase1/dist/` |
| `assets/`(vite 해시 산출물: 159개 복원 원본 에셋 해시본 + `index-*.js`/`index-*.css`/`skill-icons-*.js`) | 163 | 11,155,495 | `phase1/dist/assets/` |
| `assets-b/` | 35 | 27,053,620 | `phase1/dist/assets-b/` 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + `phase1/qa/integrated/assets-b@0f084023`의 기존 Git blob SHA 재사용 33종 |
| 합계 | 203 (+README·manifest) | 38,269,616 (+문서) | |

- **dist 산출물 170개 파일 = 13,171,057 B**가 `0f084023`의 `phase1/dist/`와 **전수 SHA-256 동일**.
- 패키지에 추가한 `assets-b/` 33종은 **기존 blob SHA를 그대로 참조**(신규 blob 업로드 0, 바이트 변경·재가공 0). 35/35 blob SHA-1이 `phase1/qa/integrated/assets-b/`@`0f084023`과 일치.
- `phase1/qa/stage1-0f08402/STAGE1_PACKAGE_MANIFEST.json`: 204개 파일(README 포함, manifest 자체 제외)의 `bytes`·`sha256`·`git_blob_sha1`·`source` 기록.
- 대표 파일 SHA-256:
  - `index.html` 9,855 B · `fda6ea83dea4f3547e19bf5551a3b090c07bcf377ca55dbc4c8b520cfa29f906`
  - `assets/index-BwHuQYGR.js` 1,949,492 B · `cd6d5ca65d81219354810c992390fada152760b7978532f98ddf3d1ffb340305`
  - `assets/index-CcpiyXy4.css` 265,647 B · `5031fa2f159ced486eb9ba94e8ccb304f6ed394a964dbc1d896a338664d94a4b`
  - `assets/title-logo-approved-bm4kUAeK.webp` 111,868 B · `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`
- **운영 origin fallback 0건**: 패키지 `index.html`은 dist 원문이라 `<base href="https://tomi-peter.github.io/sword-rune/">`(구 `phase1/qa/integrated/execution.html`에 있음)가 없다. `./assets/...`·`./assets-b/...`가 같은 패키지 경로에서 로드된다. 경로에 `/qa/`가 있으므로 빌드 코드의 `IS_QA`가 true → `qa-sw.js?v=local` 등록·QA 세이브 키(`sword-rune-qa-save-v1`/IndexedDB `sword-rune-qa`) 사용(운영 세이브 분리).

### 1-2. 고정 SHA 테스트 URL

- **고정 SHA URL**: `https://raw.githack.com/Tomi-Peter/sword-rune/<EVIDENCE_COMMIT>/phase1/qa/stage1-0f08402/index.html`
  - `<EVIDENCE_COMMIT>` = 이 문서·패키지·증거를 포함한 커밋(PR #35 새 HEAD). 정확한 값과 푸시 후 HTTP 200/브라우저 검증 결과는 최종 보고에 기록.
- 브랜치 URL(참고, 캐시될 수 있음): `https://raw.githack.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/phase1/qa/stage1-0f08402/index.html`
- 참고: `raw.githack.com`은 브라우저 UA GET에 HTTP 200을 준다(무UA HEAD는 Cloudflare 403). HTML에 `<base>`를 주입하지 않는다(구 execution.html의 base 태그는 파일 자체에 있던 것).
- 푸시 전 실행 검증(로컬 정적 서버가 `/phase1/qa/stage1-0f08402/index.html` 경로로 서빙 — raw.githack과 같은 `/qa/` 경로 규칙):
  - 9뷰포트(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`): ready 9/9, 타이틀 콘솔 오류 0, 4xx 응답 0, 운영 origin 요청 0.
  - 390×844 입장: `#titleStart` 클릭 → `entered=true`·`#titleScreen display:none`·`#profile flex`. `assets-b` 응답 4건(`hud-essential-lite.js`, `lite-enemies-meadow.js`, `lite-world-meadow.js`, `lite-world-shared.js`) **전부 HTTP 200**, 콘솔 오류 0, 4xx 0, 운영 origin 요청 0.

## 2. 보완 증거 ② — 승인 시안(`468b2222`) vs 실제 타이틀 화면 9뷰포트 비교 캡처

증거 디렉터리: **`docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/`**
(왼쪽 = 승인 시안 `preview.html#title` 468b2222, 오른쪽 = `0f084023` phase1/dist 타이틀 화면. 2026-12-30, Playwright headless Chromium, DPR 1.)

| 뷰포트 | 파일 | PNG 픽셀 | bytes | SHA-256(앞 16) | blob URL | raw URL |
|---|---|---|---:|---|---|---|
| 320×568 | `stage1-compare-title-320x568.png` | 686×647 | 668,229 | `a35a7b3ab9294bdc…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-320x568.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-320x568.png) |
| 360×674 | `stage1-compare-title-360x674.png` | 766×753 | 911,557 | `326c1f7e47db8a56…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x674.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x674.png) |
| 360×730 | `stage1-compare-title-360x730.png` | 766×809 | 966,538 | `f5b4870d57d48884…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x730.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x730.png) |
| 360×740 | `stage1-compare-title-360x740.png` | 766×819 | 977,689 | `54d71e4e89390a53…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x740.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-360x740.png) |
| 390×720 | `stage1-compare-title-390x720.png` | 826×799 | 1,038,687 | `7ebcc06e18e6067d…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-390x720.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-390x720.png) |
| 390×844 | `stage1-compare-title-390x844.png` | 826×923 | 1,173,306 | `e58b7581a22bb005…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-390x844.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-390x844.png) |
| 412×915 | `stage1-compare-title-412x915.png` | 870×994 | 1,320,019 | `52b866b758a2fcc5…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-412x915.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-412x915.png) |
| 430×932 | `stage1-compare-title-430x932.png` | 906×1011 | 1,393,543 | `250aec70a09c63b5…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-430x932.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-430x932.png) |
| 844×390 | `stage1-compare-title-844x390.png` | 1734×469 | 1,069,894 | `34b3374b017562cc…` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-844x390.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-compare-title-844x390.png) |

- 인덱스: `evidence-stage1-0f08402/README.md`(URL 표 포함), `evidence-stage1-0f08402/png-index.json`(전체 SHA-256).

## 3. 보완 증거 ③ — 배경·등대·주인공·솜이(+로고) 5종 실제 표시 및 승인 원본 일치 검증

실측: Playwright headless Chromium, 패키지 9뷰포트 × 5요소 = **45건**.
각 요소에서 `complete`, `naturalWidth×naturalHeight`, `currentSrc`, `rect`, 표시 여부, `currentSrc` fetch 바이트의 `bytes`·`SHA-256`을 측정(45/45 모두 `complete=true`, `naturalWidth>0`, 표시됨, 다운로드 SHA-256·bytes가 해당 dist 파일과 일치).
승인 원본: `468b2222` `ui-redesign-v1`의 `assets-02.js`·`assets-03.js` `SR_ASSETS` base64를 그대로 디코딩(재가공 없음).
전체 데이터: **`docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-5asset-check.json`**

### PASS (BYTE_IDENTICAL) — 2종

| DOM 요소 | 승인 `468b2222` 원본 | 런타임 `0f084023` (dist 파일) | 해상도 | bytes | SHA-256 | 판정 |
|---|---|---|---|---:|---|---|
| `.lighthouse` (`#titleLighthouse`) | `title/obj-lighthouse.webp` (assets-02.js) | `assets/obj-lighthouse-D8FZAzCZ.webp` | 243×434 (=) | 21,306 (=) | `edf495ec0908da03bd42ee3439b56601acbd86b57869e894ee9690db8c9ee6fd` (양쪽 동일) | **PASS (BYTE_IDENTICAL)** |
| `#titleLogo` (`title-logo`) | `title/sword-rune-logo.webp` (assets-03.js) | `assets/title-logo-approved-bm4kUAeK.webp` | 640×563 (=) | 111,868 (=) | `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520` (양쪽 동일) | **PASS (BYTE_IDENTICAL)** |

### DIFF_MISMATCH — 3종 (숨기지 않음 · 영훈 님/ChatGPT 결정 항목)

| DOM 요소 | 승인 `468b2222` 원본 | 런타임 `0f084023` (dist 파일) | 해상도(승인 → 런타임) | bytes(승인 → 런타임) | SHA-256(승인 / 런타임) | 판정 |
|---|---|---|---|---|---|---|
| `#titleBg` (`title-bg`) | `title/bg-field-hd.webp` (assets-02.js) | `assets/bg-field-hd-Ct_QzRuf.webp` | 520×780 → **780×1170** | 167,576 → **213,174** | `995386a8f2c2db419756a9fbbc5b737c9e92194d140afa19d03eef97bef863bc` / `c47cf7106759d421710fbd5dfc97a0eb8ac64676917cf3d0205dc91037e60609` | **DIFF_MISMATCH** |
| `.hero` (`#titleHero`) | `title/hero-knight-f.webp` (assets-02.js) | `assets/hero-knight-f-v3RRuPIz.webp` | 211×360 → **246×420** | 32,434 → **34,978** | `b14415cc6ad82f547a9441886213b6345647c298de6718a5a7b9faea2f75f160` / `dd065a2b82a2e939bfbb5b2121d45dae6be2901959c9b6ef1439ef7f91b17ad1` | **DIFF_MISMATCH** |
| `.somi` (`#titleSomi`) | `title/comp-somi.webp` (assets-02.js) | `assets/comp-somi-Vx7LSxT-.webp` | 300×274 → **420×383** | 35,468 → **44,552** | `ef92247af0e7555bf40272eea56a6577b8364d0a27912a771835cce5d803c688` / `a9e0fdefb6f10c0adb3a21789559b719ab312a1bbaf8407a6080f9a68f454490` | **DIFF_MISMATCH** |

**사유(3종 공통):** 승인 목업은 게임 원본을 축소한 `title/*.webp`(520×780 / 211×360 / 300×274)을 `preview.html`에 넣었고, 게임 런타임은 1단계에서 기존 고해상 원본(`assets/bg-field-hd.webp` 780×1170, `assets/hero-knight-f.webp` 246×420, `assets/comp-somi.webp` 420×383 — r134 스냅샷에서 SHA-256 검증해 복원한 159개 원본)을 그대로 빌드해 사용한다. 런타임 dist 파일은 각각 그 복원 원본과 바이트 동일(예: `bg-field-hd-Ct_QzRuf.webp` SHA-256 = `assets/bg-field-hd.webp` = `c47cf710…0609`)이다.
**결정 항목(영훈 님/ChatGPT):** ① 세로 3종을 목업 축소본으로 "다운스케일 등록"할지, 게임 고해상 원본 유지가 승인 의도인지 ② 1단계 실제 화면 교체는 로고 1종뿐이므로, 3종을 1단계에 교체해야 하는지(또는 2단계 이후로 둘지). **어느 것도 PASS로 처리하지 않았다.**

### currentSrc (390×844 예, 패키지 경로 기준)
- `#titleBg` → `assets/bg-field-hd-Ct_QzRuf.webp`, `.lighthouse` → `assets/obj-lighthouse-D8FZAzCZ.webp`, `.hero` → `assets/hero-knight-f-v3RRuPIz.webp`, `.somi` → `assets/comp-somi-Vx7LSxT-.webp`, `#titleLogo` → `assets/title-logo-approved-bm4kUAeK.webp` (각 `http://127.0.0.1:<port>/phase1/qa/stage1-0f08402/` 기준; 전체 뷰포트 값은 JSON).

## 4. 보완 증거 ④ — 3가지 개념 명확 분리 표

| # | 개념 | 무엇인가 | 근거·산출물 | 수량 · 검증 | 1단계에서 바뀐 것? |
|---|---|---|---|---|---|
| ① | **기존 159개 에셋 복원** | 저장소에 원래 없던 `assets/*.webp` 159개를 `r134` `gh-pages` 스냅샷(`c88cf0b956217cc81b29dce576cb5e4fb3e5fff7`)의 청크에서 SHA-256으로 골라 **바이트 그대로** 복원 | `.github/ci/assets-manifest.json`(159개·7,488,540 B·경로/bytes/SHA-256), `.github/ci/restore-assets.mjs`(전 159개 SHA-256 검증 실패 시 exit 1), `phase1/package.json` `prebuild`; `phase1/src/main.ts`가 `../../assets/*.webp?url` 159개 import(중복 0) | 159/159 SHA-256·bytes 일치. 이번 재현에서 스냅샷 빌드·전체 저장소 빌드 모두 `OK restored 159 originals (7488540 bytes), SHA-256 verified`. vite가 `dist/assets/*-HASH.webp`로 해시 출력 | **복원(빌드 인프라)만.** 게임 에셋 내용 변경 0 (159개 원본 그대로) |
| ② | **승인 디자인 92경로 등록** | 승인 시안 `468b2222` `ui-redesign-v1/assets-01..06.js`의 `SR_ASSETS`에서 디코딩한 승인 에셋 **92경로 대조표**(승인 경로·런타임 ID·SHA-256·bytes·치수·출처 js·상태) | `docs/development-plan/phaseb-foundation/approved-asset-manifest-stage1.json`(schema `sword-rune-approved-asset-manifest-stage1`, `status: STAGE1_REGISTERED`) | 92/92 SHA-256·bytes 일치(`reference_sha256_bytes_match 92`, mismatch 0). 상태: `APPLIED_STAGE1` 1, `MOCKUP_ONLY_TITLE_REDUCED` 2(`title/comp-somi`, `title/hero-knight-f`), `RUNTIME_ORIGINAL_BYTE_IDENTICAL_IN_45FILE_SNAPSHOT` 32, `RUNTIME_LITE_ID_OUTSIDE_45FILE_SNAPSHOT` 57. `promotion_art` 8종은 `HOLD_MISMATCH`(8/8 불일치 — 사용 안 함) | **등록만(Manifest 1파일 추가).** 92경로를 화면에 적용한 것이 아님 |
| ③ | **실제 화면 적용** | 1단계에서 실제 타이틀 화면에 적용·교체한 것 | `phase1/src/assets/title-logo-approved.webp`(111,868 B, SHA-256 `3604a37f…d520`) → `phase1/src/main.ts` import → `dist/assets/title-logo-approved-bm4kUAeK.webp`, `#titleScreen img#titleLogo.title-logo` (`alt="검과 룬"`). DOM은 승인 `.title-screen` 구조로 정렬 | **실제 변경 1종 = 타이틀 로고**(런타임 currentSrc SHA-256·bytes·해상도 승인 원본과 동일, 9뷰포트 45/45). 나머지 4종: `.lighthouse`는 승인 원본과 바이트 동일(런타임 기존 원본 그대로), `#titleBg`·`.hero`·`.somi`는 승인 목업 축소본과 **DIFF_MISMATCH**(기존 런타임 고해상 원본 유지) | **로고 1종 교체.** 배경·등대·주인공·솜이는 화면 교체 0 (등대=동일 바이트, 3종=목업과 다름 → 결정 필요) |

> 요약: ①은 "빌드에 필요한 게임 원본 159개의 복원", ②는 "승인 시안 에셋 92경로의 대조표 등록", ③은 "실제로 화면이 바뀐 것(로고 1종)". ②의 92경로는 ③의 1종과 같지 않다.

## 5. 보완 증거 ⑤ — 입장 후 에셋 404 4건 원인·해결 범위, 전체 저장소 빌드 재현성

### 5-1. 404 4건 (구 실행 기록 `browser/stage1-qa-results.json`, 0f084023 dist를 45파일 스냅샷에서 빌드해 로컬 서빙한 시점)

`post_click_console_errors`/`console_errors` 4건(전부 404, `http://127.0.0.1:41783` 기준)과 요청자 코드 라인:

| # | 404 URL | 파일명 정의 | 요청자 코드 라인 |
|---|---|---|---|
| 1 | `/assets-b/lite-world-meadow.js?v=130` | `phase1/src/b-asset-packs.ts:24` `"world-meadow": ["lite-world-meadow.js"]` | `phase1/src/main.ts:1441` `loadBAssetPackHead('world-meadow')` ← `loadWorldRegion('meadow')` (입장 직후) |
| 2 | `/assets-b/lite-enemies-meadow.js?v=130` | `phase1/src/b-asset-packs.ts:11` `"meadow": ["lite-enemies-meadow.js"]` | `phase1/src/main.ts:1256` `loadBAssetPack('meadow')` ← `main.ts:2022` `loadRegionEnemies('meadow')` |
| 3 | `/assets-b/lite-world-meadow.js?v=130` (재요청) | (위 1과 같은 파일) | `phase1/src/main.ts:1451` `loadBAssetPack('world-meadow')` — 1이 실패해 `loadedPackFiles`에 없어서 재시도 |
| 4 | `/assets-b/lite-world-shared.js?v=130` | `phase1/src/b-asset-packs.ts:31` `"world-shared": ["lite-world-shared.js"]` | `phase1/src/main.ts:1452` `loadBAssetPack('world-shared')` |

- 경로 결정: `phase1/src/b-assets.ts:64-75` `bPackCandidates(file)` — `location.pathname`에 `/qa/`가 있으면 `qa=true`, `lite-*`·`hud-*`는 `[local] = new URL('assets-b/<file>?v=130', location.href)`만 시도(운영 origin으로 넘지 않음).
- **원인:** `0f084023` 저장소(전체 517 blob)에서 이 파일들은 **`phase1/qa/integrated/assets-b/`(35파일, 27,053,620 B)에만 존재**한다.
  - `phase1/public/assets-b/`: 2파일(`hud-essential-lite.js` 614,799 B blob `a8fedf8e…`, `hud-menu-extra.js` 1,340,262 B blob `ffe6d39d…`) → `vite build`가 `dist/assets-b/`로 복사하는 것은 이 2개뿐.
  - 그래서 `0f084023`의 `dist/assets-b/`(전체 저장소 빌드에서도 동일)에는 lite 팩 33종이 없음. 45파일 스냅샷은 `phase1/qa/integrated/`를 아예 포함하지 않았음(스냅샷 47파일은 `0f084023` 원격 blob과 전부 일치, 누락은 QA 디렉터리).
  - 이는 **Stage 1 회귀가 아니다**: 기준선 `92886e1d`에서도 `phase1/public/assets-b/`는 같은 2파일이다. 구 `phase1/qa/integrated/execution.html`은 같은 디렉터리의 `assets-b/`(35종)를 상대경로로 읽어 404는 없었지만 `<base href="https://tomi-peter.github.io/sword-rune/">`로 운영 origin fallback이 있었다.
  - `phase1/qa/integrated/assets-b/` 35종 구성: `core-11.js`(blob `ab940ee3…`), `core-12.js`(`f4fec7a1…`), `hud-essential-lite.js`(`a8fedf8e…`), `hud-lite-manifest.json`(`5164b8e2…`), `hud-menu-extra.js`(`ffe6d39d…`), `lite-menu-1/2/3.js`, `lite-world-*.js` 14종(meadow `445947dd…` 1,173,804 B, shared `cc7c9c57…` 284,269 B 포함), `lite-enemies-*.js` 13종(meadow `8306267f…` 476,945 B 포함).
  - 참고: `phase1/make_b_asset_packs.py`(팩 생성 스크립트)의 입력 QA 폴더(`qa/enemies-b-v1-prototype`, `qa/world-b-v1-prototype` 등)는 `0f084023` 트리에 없어 재실행 불가 → 현존하는 `phase1/qa/integrated/assets-b/` blob이 유일한 팩 원본.

### 5-2. 해결 범위

| 구분 | 내용 | 검증 |
|---|---|---|
| **패키지 내 해결 (이번 커밋)** | `phase1/qa/stage1-0f08402/assets-b/`에 `phase1/qa/integrated/assets-b@0f084023` 35종 전체를 **기존 blob SHA 재사용**으로 배치(신규 blob 0, 바이트 변경 0). dist 산출물 170파일은 한 바이트도 바꾸지 않음 | Playwright 390×844 입장: `assets-b` 응답 4건 전부 200, 4xx 0, 콘솔 오류 0, 운영 origin 0 (`stage1-5asset-check.json`) |
| **dist(빌드 산출물) 자체** | 변경 0 — 전체 저장소 빌드 dist/assets-b도 2종(원본 그대로). `0f084023` 빌드와 바이트 동일 | 170/170 SHA-256 = 원본 dist |
| **공식 배포·빌드 파이프라인 (별도 범위, 이번 PR에서 변경 안 함)** | `phase1/public/assets-b/`에 lite 33종이 없는 상태는 기준선부터의 구조적 사항. 운영 `/sword-rune/qa/`는 코드 주석(`b-assets.ts:71-73`)상 `qa/assets-b`에 QA 팩을 두는 구조이고, 저장소의 팩 원본은 `phase1/qa/integrated/assets-b`다. 빌드 파이프라인이 이 팩들을 `public/assets-b`로 넣을지(재생성 스크립트 복구 또는 배포 시 배치)는 **2단계/별도 PR 결정 범위**로 남긴다(본 PR은 로직·빌드 설정·워크플로 무변경) | — |

### 5-3. 45파일 스냅샷 빌드 vs 전체 저장소(515/517 blob) 빌드 차이 · 재현성 확보 방안

**차이(사실):**
- 45파일 스냅샷 빌드: `0f084023` 원격과 일치하는 빌드 입력 47파일(phase1 소스·설정·`.github/ci`·manifest 등) + r134 스냅샷에서 복원한 159개 에셋 + 로컬 node_modules. QA 디렉터리·문서·서버·워크플로 등 154개 비-QA 파일과 QA 316파일(121.0 MB)은 없음.
- 전체 저장소 `0f084023`: blob 517개(129,158,333 B) = 비-QA 201개(8.14 MB) + QA 316개(121.02 MB: QA 증거 SVG/JSON·`phase1/qa/integrated/*`·`qa/regression-guard/*` 등). 이 중 **vite 빌드 입력은 동일**(QA 디렉터리·문서는 빌드에 안 들어감). 런타임에 의미 있는 차이는 `phase1/qa/integrated/assets-b/` 35종(위 5-1)뿐.
- 결과: **빌드 산출물 dist 170파일은 양쪽 모두 동일(170/170 SHA-256 일치).**

**본 환경 제약(실측 2026-12-30):**
- `git clone https://github.com/Tomi-Peter/sword-rune.git` → `error: RPC failed; HTTP 413` (환경 포워드 프록시의 smart-HTTP 팩 응답 제한). `gh api` 대용량 PUT·tarball은 정상.
- 우회 실측: `https://codeload.github.com/Tomi-Peter/sword-rune/tar.gz/0f084023…` → HTTP 200, 88,932,598 B 수신·517파일 추출, **추출 517파일 Git blob SHA-1 517/517 = tree `0f084023` 일치**.

**재현성 확보 공식 방안(제안 · 별도 PR/트리거 변경 없음):**
1. **(검증 완료, 이번에 실행)** 고정 커밋 tarball(codeload, `0f084023`)로 전체 체크아웃 → `cd phase1 && npm ci && npm run build`. `prebuild`(`restore-assets.mjs --fetch ..`)가 r134 스냅샷 청크에서 159개 원본을 SHA-256 검증해 복원. 결과: `OK restored 159 originals (7488540 bytes), SHA-256 verified`, `tsc --noEmit` 0, vite build, **dist 170/170 SHA-256 = 원본 dist**. (이번 로컬 실행은 `npm ci` 대신 lock이 같은 로컬 node_modules를 재사용; `package-lock.json` SHA-256 `ff3ca525…17d3`은 원격 `0f084023` blob과 일치.)
2. **(검증 완료, 대체)** `gh api` Git Data API로 필요한 blob을 개별 취득(읽기 전용) — 이번에 `phase1/qa/integrated/assets-b/` 35종(27,053,620 B)을 내려받아 blob SHA-1 35/35 검증·패키지에 반영. 413 제약 환경에서도 `gh api`로 `assets-b` 포함 재현 가능.
3. **(공식 CI 경로, 변경 없음)** `.github/workflows/sword-rune-qa.yml`: `pull_request` base `develop` / push `develop`·`ci/qa-gate-stage2`에서 전체 checkout + Node 22 + `npm ci` + `npm test` + `npm run build`. `.github/workflows/sword-rune-regression-guard.yml`: `pull_request` base `develop`에서 동일 빌드 + 117 모바일 조합 회귀, `SR_ASSETS_B_LOCAL=candidate/phase1/qa/integrated/assets-b`로 QA 팩 사용. PR #35는 base가 `integration/stabilization-20261230`이라 현재 이 워크플로가 트리거되지 않는다 → **통합 후 `develop` 대상 PR/푸시 경로에서 공식 CI가 전체 저장소 빌드를 수행**한다(워크플로·트리거 수정 불요).

## 6. 보안·증거 업로드 및 검증

- **한 번의 커밋**으로 `feature/ui-stage1-foundation-20261230`(PR #35)에 추가(부모 `0f084023d9c3c3e9b0ff2be7800601381b34ed78`, `gh api` Git Data API, 각 blob SHA-1 검증):
  - `phase1/qa/stage1-0f08402/` — 실행 패키지 205파일 (203파일 + `README.md` + `STAGE1_PACKAGE_MANIFEST.json`)
  - `docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/` — `README.md`, `stage1-5asset-check.json`, `png-index.json`, 비교 캡처 PNG 9장
  - `docs/development-plan/phaseb-foundation/STAGE1_HOLD_EVIDENCE_20261230.md` — 이 문서
- 삭제·수정 파일 0. 기존 파일 덮어쓰기 0. `phase1/qa/integrated/execution.html`·`phase1/phase1` 소스·CSS·워크플로 변경 0.
- 업로드 blob 검증: 전 파일 로컬 `git blob SHA-1` = GitHub `POST /git/blobs` 응답 SHA = 커밋 tree 항목 SHA. `assets-b/` 33종은 **기존 blob SHA 참조**(업로드 0).
- 푸시 후 검증(최종 보고에 기록): PR #35 새 HEAD SHA, `raw.githack.com` 고정 SHA URL HTTP 200(index.html·assets JS/CSS·5종 이미지·assets-b lite 팩), Playwright 외부 URL 접근성(9뷰포트/입장·콘솔 오류·운영 origin 0), PR #32(`2c390658…` OPEN, updatedAt `2026-12-30T13:07:55Z`)·PR #34(`92886e1d…` OPEN, updatedAt `2026-12-30T13:58:08Z`) 무변경.

## 7. 미검증 / 남은 결정

- **미검증**
  - 공개 `raw.githack.com` 고정 SHA URL의 실제 브라우저 로드: 이 커밋 푸시 후 확인(푸시 전에는 로컬 정적 서버의 동일 경로 규칙으로만 검증). 결과는 최종 보고.
  - 실기기(iOS/Android Safari·Chrome), `gh-pages` 배포, 2단계 이후 화면(HUD/하단 메뉴/모달/가방/출석) — 범위 밖(NOT_TESTED).
  - 전체 저장소를 `npm ci`부터 클린 설치해 빌드하는 것: 이번에는 lock 동일 로컬 `node_modules` 재사용(네트워크 npm registry 설치는 미실행). CI 공식 경로(§5-3-3)에서 `npm ci`가 수행된다.
- **결정 필요 (영훈 님 / ChatGPT)**
  1. `#titleBg`·`.hero`·`.somi` 3종: 승인 목업의 축소본과 런타임 고해상 원본의 차이(`DIFF_MISMATCH`)를 1단계에서 어떻게 처리할지 — 유지(현행) / 축소본 등록 / 2단계 이후.
  2. 입장 후 lite 팩 33종이 `phase1/public/assets-b/`에 없는 구조를 공식 빌드/배포 파이프라인에서 다룰지(별도 PR·2단계 범위).

## 8. 보완 (2026-12-30 추가) — 사용자 명시 승인 반영: 세로 `모험 시작` 버튼 정중앙 정렬

- **승인·범위:** 영훈 님 명시 승인(2026-12-30) `세로 .title-actions justify-items:center 정중앙 정렬` 1건만 반영. 부모 커밋 `c33fc2d7061c9493a7bea47078d9eb4fc372a654` 위 단일 커밋.
- 변경 대상: `phase1/src/design-common-ui.css` 1파일(3곳) + 재빌드 산출물 갱신(`phase1/qa/stage1-0f08402/`) + 이 증거 문서·캡처. 게임 로직·다른 디자인·에셋(`#titleBg`/`.hero`/`.somi`)·가로 `@media(orientation:landscape)` 블록·구 `phase1/qa/integrated/execution.html`·PR #32(`2c390658`)·PR #34(`92886e1d`) 무변경, 2단계 착수 0, 병합·배포 0.

### 8-1. CSS 변경 3곳 (diff)

| 위치 | 변경 전 | 변경 후 |
|---|---|---|
| 상단 출처 주석 | (없음) | `사용자 명시 승인(2026-12-30): 세로 .title-actions justify-items:center 정중앙 정렬` 1줄 추가 |
| `.sr-ui .title-actions` (172행) | `width:100%;display:grid;gap:9px;text-align:center` | `width:100%;display:grid;gap:9px;text-align:center;justify-items:center` |
| `.sr-ui .title-actions .btn` (306행) | `height:44px;font-size:16px;line-height:20px;max-width:240px` | `height:44px;font-size:16px;line-height:20px;max-width:240px;justify-self:center;width:100%` |

- 가로 `@media(orientation:landscape)` 블록(199~228행)은 변경 0.

### 8-2. 재빌드 검증

- 작업 디렉터리: `/workspace/.local/sr-stage1-work` (소스 파일 29/29가 `c33fc2d` 트리 blob SHA-1과 일치).
- `npx tsc --noEmit`: exit 0, 오류 0.
- `npm test`: **117/117 PASS** (7 test files; Node v22.24.0, `NODE_OPTIONS=--require /workspace/.local/localhost-fix.cjs`).
- `npm run build`: `OK restored 159 originals (7488540 bytes), SHA-256 verified` → `tsc --noEmit && vite build` → `✓ built in 5.00s`. dist 170파일 **13,171,109 B** (이전 13,171,057 B, +52 B).
- 바뀐 파일 3개(이전 해시 경로 2개 삭제):

| 파일 | bytes | SHA-256 | 비고 |
|---|---:|---|---|
| `assets/index-DvIJfvEA.css` | 265,699 | `fa5488f1a751fa314cdab902c85141f7586147ad6456e3574db1bb3c576da7a5` | 이전 `index-CcpiyXy4.css` 265,647 B → +52 B |
| `index.html` | 9,855 | `c5d766b45eb33a561aa9ae2f2eeea23e25d4c5d47bb28e4f04ce652b7bb637c5` | 새 CSS/JS 파일명 참조 |
| `assets/index-BmbBkmX3.js` | 1,949,492 | `cd6d5ca65d81219354810c992390fada152760b7978532f98ddf3d1ffb340305` | 내용 SHA-256은 이전 `index-BwHuQYGR.js`와 동일 — 파일명만 변경 |

- 나머지 167개 파일(webp 159 + `skill-icons-*.js` + dist `assets-b` 2 + manifest/webmanifest/icon/sw/qa-sw)은 `0f084023` 빌드와 바이트 동일.

### 8-3. 세로 8뷰포트 실측 (Playwright headless Chromium, 로컬 패키지 서버 `/phase1/qa/stage1-0f08402/index.html`)

판정 기준: `|(btnRect.left + btnRect.width/2) − viewportWidth/2| ≤ 1.0px`, 버튼 `240×44`, `elementFromPoint` hit-test OK, 콘솔 오류 0, 가로 스크롤 0, 로고 SHA-256 불변.

| 뷰포트 | 수정 전(`0f084023`) 오차 | 수정 후 오차 | 버튼 rect (x..x+w / y) | 크기 | justify-items / justify-self | hit-test | 콘솔 오류 | 4xx | 가로 스크롤 | 로고 SHA-256 |
|---|---:|---:|---|---|---|---|---:|---:|---:|---|
| 320x568 | -24.0px | +0.0px | 40..280 / y 430 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 360x674 | -44.0px | +0.0px | 60..300 / y 536 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 360x730 | -44.0px | +0.0px | 60..300 / y 592 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 360x740 | -44.0px | +0.0px | 60..300 / y 602 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 390x720 | -59.0px | +0.0px | 75..315 / y 582 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 390x844 | -59.0px | +0.0px | 75..315 / y 706 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 412x915 | -70.0px | +0.0px | 86..326 / y 777 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |
| 430x932 | -79.0px | +0.0px | 95..335 / y 794 | 240×44 | center / center | OK(9/9점) | 0 | 0 | 0 | `3604a37f…d520` |

- **세로 8/8 PASS**: 오차 0.00px (최대 0.00px), `justify-items:center`·`justify-self:center; width:240px; max-width:240px; height:44px` 확인. 320px에서도 240×44(viewport−32px=288 → max-width 240).
- hit-test는 버튼 중앙·좌우·상하·4모서리 **안쪽 8px**(border-radius 12px 코너 밖을 피함) + 중앙 = 9점 모두 `#titleStart` 반환.
- 수정 전(`0f084023`)은 `justify-self:auto`로 왼쪽 정렬(오차 −24.0px@320, −44.0px@360, −59.0px@390, −70.0px@412, −79.0px@430).

### 8-4. 가로 `844×390` 상태 (기존 2열 레이아웃 무변경)

- 수정 전·후 완전 동일: `.title-actions` `grid-column:1 / 3`, `grid-row:3`, grid 폭 808px(`left 18`), `grid-template-columns:424.594px 374.406px`; 버튼 rect `left 110.3 / top 345.89 / 240×44`, 뷰포트 중앙 대비 오차 **−191.7px은 가로 2열 레이아웃의 기존 값 그대로**(가로 미디어 규칙의 `justify-self:center`가 1열 안에서 중앙 정렬, `max-width:240px`).
- computed 차이: `.title-actions justify-items` `normal` → `center`(기본 규칙에 추가한 값), 레이아웃·rect 변화 0. 콘솔 오류 0, 4xx 0, 가로 스크롤 0, 로고 SHA-256 동일.

### 8-5. 갱신 비교 캡처 3종 (승인 시안 원본 좌 vs 수정 후보 우, 중앙선·오차 표기)

| 뷰포트 | 파일 | PNG 픽셀 | bytes | SHA-256(앞 16) | 승인 시안 원본 오차 | 수정 후보 오차 | raw URL |
|---|---|---|---:|---|---:|---:|---|
| 360x674 | `stage1-centered-360x674.png` | 766×753 | 938,207 | `da38c768e16f61c8…` | -44.0px | +0.0px | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x674.png) |
| 360x730 | `stage1-centered-360x730.png` | 766×809 | 992,419 | `946b4682e1332bcd…` | -44.0px | +0.0px | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x730.png) |
| 390x844 | `stage1-centered-390x844.png` | 826×923 | 1,203,894 | `9e0935db5817a9e6…` | -59.0px | +0.0px | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-390x844.png) |

- 워크스페이스 원본: `browser/stage1-centered-360x674.png`, `browser/stage1-centered-360x730.png`, `browser/stage1-centered-390x844.png`; 증거 폴더 사본: `evidence-stage1-0f08402/stage1-centered-*.png`.
- 실측 JSON: `evidence-stage1-0f08402/stage1-centered-check.json`(수정 후 9뷰포트 전체), `evidence-stage1-0f08402/stage1-before-check.json`(수정 전 비교값).
- 캡처 구성: 왼쪽 = 승인 시안 `preview.html#title`(468b2222, `justify-items:normal`, 오차 −44.0/−44.0/−59.0px), 오른쪽 = 수정 후보(오차 0.0px). 청록 점선=화면 중앙선, 주황=버튼 중심.

### 8-6. 갱신 실행 패키지 (`phase1/qa/stage1-0f08402/`)

- 최신 빌드로 `index.html`·`assets/`(이전 `index-BwHuQYGR.js`·`index-CcpiyXy4.css` 제거, `index-BmbBkmX3.js`·`index-DvIJfvEA.css` 추가)·`STAGE1_PACKAGE_MANIFEST.json`·`README.md` 갱신. 총 **205파일**(README 포함, manifest 자체 제외 38,276,013 B + manifest 66,283 B).
- `assets-b/` 35종은 무변경(35/35 blob SHA-1이 `0f084023`의 `phase1/qa/integrated/assets-b/`와 동일, 기존 blob 재사용).
- 고정 SHA 테스트 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/<이 커밋 SHA>/phase1/qa/stage1-0f08402/index.html` — 이 커밋(PR #35 새 HEAD) SHA와 HTTP 200 검증 결과는 최종 보고에 기록.
