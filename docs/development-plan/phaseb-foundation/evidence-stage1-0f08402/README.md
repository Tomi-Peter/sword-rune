# Stage 1 `0f084023` 보완 증거 — 9뷰포트 비교 캡처 · 5종 에셋 실측

- 소스(빌드 기준) 커밋: `0f084023d9c3c3e9b0ff2be7800601381b34ed78` (PR #35 `feature/ui-stage1-foundation-20261230`, 부모 `92886e1d`)
- 승인 시안: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` (`docs/development-plan/references/ui-redesign-v1`)
- 수집: 2026-12-30, Playwright headless Chromium(DPR 1), 로컬 정적 서버가 `phase1/qa/stage1-0f08402/` 패키지를 `/phase1/qa/stage1-0f08402/index.html` 경로로 서빙(실제 공개 URL과 같은 `/qa/` 경로 규칙).
- 아래 blob/raw URL은 브랜치 `feature/ui-stage1-foundation-20261230` 기준이다. **고정 SHA URL**은 브랜치 자리에 이 디렉터리를 포함한 커밋(PR #35 HEAD) SHA를 넣으면 된다.

## 1. 비교 캡처 9종 (`stage1-compare-title-<뷰포트>.png`)

각 PNG는 **왼쪽 = 승인 시안 `preview.html#title`(468b2222)**, **오른쪽 = `0f084023` phase1/dist 타이틀 화면(1단계 빌드)** 좌우 비교 캡처다. 캡처 상단에 뷰포트·출처, 하단에 Stage 1 구분 문구가 들어 있다.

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

- `png-index.json`: 위 9장의 파일·뷰포트·픽셀·bytes·SHA-256 전체 값.

## 2. 5종 에셋 실측 JSON (`stage1-5asset-check.json`)

- 대상 요소: `#titleBg`(title-bg), `#titleLighthouse.lighthouse`, `#titleHero.hero`, `#titleSomi.somi`, `#titleLogo.title-logo`
- 9뷰포트 × 5요소 = 45건 실측: `complete`, `naturalWidth`/`naturalHeight`, `currentSrc`, `rect`, 표시 여부(`visible.rendered`·`checkVisibility`), `currentSrc`를 페이지에서 `fetch`한 바이트의 `bytes`·`SHA-256`(45/45 일치, `integrity.mismatch=[]`).
- `comparison`: 승인 `468b2222` `ui-redesign-v1` 원본(assets-02.js·assets-03.js의 SR_ASSETS base64 디코딩) vs `0f084023` 런타임 파일 1:1 대조 → **PASS (BYTE_IDENTICAL) 2종**(`.lighthouse`, `#titleLogo`) / **DIFF_MISMATCH 3종**(`#titleBg`, `.hero`, `.somi`) + 사유·원본SHA·런타임SHA·해상도·bytes·결정 항목.
- `post_entry_390x844`: `#titleStart` 클릭 입장 후 상태(entered=true), `assets-b/` 응답 4건 전부 HTTP 200, 콘솔 오류 0, 4xx 0, 운영 origin 요청 0.
- `rebuild_reproducibility`: 45파일 스냅샷 빌드·전체 517-blob 저장소 빌드 모두 dist 170/170 파일 SHA-256 동일.

| 파일 | bytes | SHA-256 | blob URL | raw URL |
|---|---:|---|---|---|
| `stage1-5asset-check.json` | 79,914 | `0d4fa2de1e6f6ab9ed682affc10ecc6550e808f862af44816342e124a6f24641` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-5asset-check.json) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-5asset-check.json) |
| `png-index.json` | 1,890 | `c3eb7a9cca258acc880d5f48b49eacc4b9748a11fa17610a869f542cdc821240` | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/png-index.json) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/png-index.json) |

## 3. `모험 시작` 세로 정중앙 정렬 보완 캡처 3종 (`stage1-centered-*.png`, 2026-12-30 추가)

사용자 명시 승인(2026-12-30)으로 반영한 `phase1/src/design-common-ui.css` 수정(`.sr-ui .title-actions {justify-items:center}`, `.sr-ui .title-actions .btn {justify-self:center;width:100%}`) 후보(부모 `c33fc2d` + 승인 1건 재빌드)를 승인 시안 원본과 같은 뷰포트에서 좌우 비교한 캡처다.
왼쪽 = 승인 시안 `preview.html#title`(468b2222), 오른쪽 = 수정 후보. 각 패널에 **청록 점선 = 화면 중앙선**, **주황 = 버튼 중심**을 표시하고, 중앙선 대비 버튼 중심 오차를 패널 안에 적었다.

| 뷰포트 | 파일 | PNG 픽셀 | bytes | SHA-256(앞 16) | 승인 시안 원본 오차 | 수정 후보 오차 | blob URL | raw URL |
|---|---|---|---:|---|---:|---:|---|---|
| 360x674 | `stage1-centered-360x674.png` | 766×753 | 938,207 | `da38c768e16f61c8…` | -44.0px | +0.0px | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x674.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x674.png) |
| 360x730 | `stage1-centered-360x730.png` | 766×809 | 992,419 | `946b4682e1332bcd…` | -44.0px | +0.0px | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x730.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-360x730.png) |
| 390x844 | `stage1-centered-390x844.png` | 826×923 | 1,203,894 | `9e0935db5817a9e6…` | -59.0px | +0.0px | [blob](https://github.com/Tomi-Peter/sword-rune/blob/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-390x844.png) | [raw](https://raw.githubusercontent.com/Tomi-Peter/sword-rune/feature/ui-stage1-foundation-20261230/docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/stage1-centered-390x844.png) |

- 실측 JSON: `stage1-centered-check.json`(수정 후 9뷰포트: 8세로 오차 0.00px·`240×44`·hit-test 9점 OK·콘솔 오류 0·가로 스크롤 0·로고 SHA-256 불변, 가로 844×390 무변화), `stage1-before-check.json`(수정 전 `0f084023` 빌드 비교값: −24.0/−44.0/−44.0/−44.0/−59.0/−59.0/−70.0/−79.0px).
- 워크스페이스 원본: `browser/stage1-centered-360x674.png`, `browser/stage1-centered-360x730.png`, `browser/stage1-centered-390x844.png`.
- 상세 표·diff·재빌드 결과: `docs/development-plan/phaseb-foundation/STAGE1_HOLD_EVIDENCE_20261230.md` §8.
