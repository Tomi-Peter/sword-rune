# Stage 1 실행 패키지 — 소스 `c33fc2d` + `모험 시작` 버튼 세로 정중앙 정렬(사용자 명시 승인 2026-12-30)

PR #35(`feature/ui-stage1-foundation-20261230`) 1단계 소스 커밋
`c33fc2d7061c9493a7bea47078d9eb4fc372a654`(부모 `0f084023`, PR #34 HEAD)에 사용자(영훈 님)가 명시 승인한
최소 디자인 수정 1건을 반영해 재빌드한 `phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.
게임 로직·다른 디자인·에셋·기존 `phase1/qa/integrated/execution.html`은 수정하지 않았다.

## 이번 갱신(0f084023 → c33fc2d + 승인 1건) 요약

- `phase1/src/design-common-ui.css`만 변경(3곳):
  1. 상단 출처 주석 1줄 추가: `사용자 명시 승인(2026-12-30): 세로 .title-actions justify-items:center 정중앙 정렬`
  2. `.sr-ui .title-actions{width:100%;display:grid;gap:9px;text-align:center;justify-items:center}` (`justify-items:center` 추가)
  3. `.sr-ui .title-actions .btn{height:44px;font-size:16px;line-height:20px;max-width:240px;justify-self:center;width:100%}` (`justify-self:center;width:100%` 추가)
  - 가로(`orientation:landscape`) `@media` 블록의 기존 2열 레이아웃 규칙은 한 글자도 바꾸지 않았다.
- 재빌드 결과 dist 170개 파일 중 바뀐 것은 3개(이전 해시 경로 2개 삭제):
  - `assets/index-DvIJfvEA.css` 265,699 B (기존 `index-CcpiyXy4.css` 265,647 B → +52 B)
  - `index.html` 9,855 B (새 CSS/JS 파일명 참조)
  - `assets/index-BmbBkmX3.js` 1,949,492 B — 내용 SHA-256은 기존 `index-BwHuQYGR.js`와 **동일**(`cd6d5ca6…0305`), 파일명만 변경
  - 나머지 167개 파일(159개 복원 에셋 webp + `skill-icons-*.js` + dist `assets-b` 2종 + manifest/webmanifest/icon/sw/qa-sw)은 `0f084023` 빌드와 **바이트 동일**.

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
| `assets/` | 163 | 11,155,547 | `phase1/dist/assets/` 원문 (vite 해시 산출물: 159개 복원 원본 에셋 해시본 + `index-BmbBkmX3.js`/`index-DvIJfvEA.css`/`skill-icons-*.js`) |
| `assets-b/` | 35 | 27,053,620 | dist 산출물 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + `phase1/qa/integrated/assets-b@0f084023`의 기존 Git blob SHA를 그대로 재사용한 33종 |
| **합계** | **203** | **38,269,668** | |

- **dist 산출물 170개 파일 = 13,171,109 B**: `c33fc2d` 소스 + 위 승인 CSS 수정 3곳을 `npm run build`(tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21, `PATCH_VERSION`·`QA_BUILD`·`BUILD_COMMIT` 미설정)로 재빌드한 결과.
- `STAGE1_PACKAGE_MANIFEST.json`: 204개 파일 각각의 `bytes`·`sha256`·`git_blob_sha1`·`source`.

## 검증 요약 (2026-12-30~31, Playwright headless Chromium, 로컬 패키지 서버)

- 세로 8뷰포트(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932`):
  - `#titleStart`(`모험 시작`) 버튼 `240×44`, `left + width/2 == viewportWidth/2` **오차 0.00px(PASS 8/8)**.
    수정 전(`0f084023`)은 왼쪽 정렬로 오차 −24px(320) / −44px(360) / −59px(390) / −70px(412) / −79px(430).
  - `.title-actions` computed `justify-items:center`, 버튼 computed `justify-self:center; width:240px; max-width:240px; height:44px`.
  - `elementFromPoint` 히트 테스트(중앙·좌우·상하·4모서리 안쪽 8px, 9점) 전부 버튼 반환, 콘솔 오류 0, 4xx 0, 가로 스크롤 0(`scrollWidth == clientWidth`).
  - 로고 `#titleLogo` 다운로드 SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) 불변 — 8/8.
- 가로 `844×390`: 기존 `@media(orientation:landscape)` 2열 레이아웃 그대로(`.title-actions` `grid-column:1/3`, `grid-row:3`, grid 폭 808). 버튼 위치·크기는 수정 전과 동일(rect left 110.3 / top 345.89 / 240×44, `justify-self:center`는 원래 가로 미디어 규칙에 있던 값) — **변화 0**. 콘솔 오류 0, 가로 스크롤 0.
- 상세 실측 JSON: `stage1-centered-check.json`(보완 증거 커밋의 `docs/development-plan/phaseb-foundation/evidence-stage1-0f08402/`), 캡처: `stage1-centered-360x674.png`·`stage1-centered-390x844.png`·`stage1-centered-360x730.png`.

## 왜 `assets-b/` 33종을 더 넣었는가 — 입장 후 에셋 404 4건 해결(0f084023 보완 증거에서 유지)

- `c33fc2d` 빌드의 `dist/assets-b/`에는 `phase1/public/assets-b/`의 2종만 복사된다(vite `public/` 복사).
- 타이틀에서 "모험 시작"으로 입장하면 빌드된 코드가 `assets-b/lite-world-meadow.js`, `lite-enemies-meadow.js`, `lite-world-shared.js`를 요청하는데, 이 파일들은 전체 저장소의 `phase1/qa/integrated/assets-b/`(35종, 27,053,620 B)에만 있다.
- 이 패키지는 그 35종을 `assets-b/`에 기존 blob SHA 그대로 얹어, ① `index.html`/dist 파일은 한 바이트도 바꾸지 않고 ② 입장 후 404 4건을 패키지 내에서 200으로 해결하며 ③ 운영 origin으로 요청이 새지 않는다.
