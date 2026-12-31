# Stage 3 수정 실행 패키지 — 소스 `c37ed9ad` (PR #39 Stage 3 잔여 결함 최소 수정: P1 X버튼 위치 + P2 타이틀 로딩 깨짐)

모바일 웹 RPG 「검과 룬」 Stage 3 가방 승인 디자인(`468b2222`) PR #39의 잔여 결함 2건을 최소 수정한 `phase1/dist/` 산출물을
고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 브랜치: `feature/ui-stage3-bag-20261231` (Draft PR #39)
- 기준 소스: `77032d14f77c2f5a099b1f728829f764b95a8b2c` (Stage 3 본 구현), 직전 HEAD: `9f717440c1c216856491ebc73f86e0ac669a1abd` (증거 커밋)
- 이번 수정 소스 커밋: **`c37ed9ad04687815b65824dd6fec078aad923877`** — 2파일: `phase1/src/main.ts`, `phase1/src/design-common-ui.css`
- 빌드: `npm run build` (`tsc --noEmit && vite build`; Node v22.24.0, vite 5.4.21, 경고 0)
- 기존 `phase1/qa/stage3-77032d14/`·`stage1-0f08402/`·`stage2-*/`·`integrated/`·PR #32/#34/#35/#36/#37/#38 무변경. 병합·`gh-pages` 배포·Stage 4 착수 없음.

## 수정 내역 (2파일)

| 파일 | 변경 요약 |
|---|---|
| `phase1/src/design-common-ui.css` | **P1**: `.sr-ui #itemSheet .mhead>#itemSheetClose` — 구형 전역 규칙(app-base.css·app.css: `position:absolute; right/top 8px; 34px 주황 원형`)을 승인 `.close` 모양·위치(position:static, 44×44, 금색 원 29px)로 덮어 세트(.set-pop)·잉여 일괄 분해(.bulk-pop) `.close` 와 통일. **P2**: `#titleScreen .title-bg/.title-logo/.title-scene img` 를 디코드 전 `opacity:0; visibility:hidden`, `.t-ready` 에서 공개, `.title-logo` 에 `aspect-ratio:640/563` 로 높이 예약(레이아웃 점프 0). |
| `phase1/src/main.ts` | **P2**: 모듈 로드 타이틀 이미지 5종에 `load → decode()` 완료 + `complete && naturalWidth>0` 확인 후 `.t-ready` 클래스 부여(디코드 전 깨진 로고·빈 이미지 박스 노출 방지). |

- 가방 기능·DOM·로직·에셋·다른 메뉴·Stage 1/2 무변경, 신규 에셋 0, 로딩 구조/속도 개편 없음.
- 로드 완료 후 타이틀 레이아웃은 수정 전과 픽셀 동일(320×568·390×844·844×390 diff 0).

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage3-c37ed9ad/index.html`
- `index.html` 은 `phase1/dist/index.html` 원문 그대로(`<base href>` 없음). 경로에 `/qa/` 가 있어 `IS_QA` true.

## 구성 (206개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 164 | `phase1/dist/assets/` 원문 (변경 2파일: 새 JS·CSS 해시, 나머지 162파일 기존과 동일) |
| `assets-b/` | 35 | dist 산출물 2종 + `stage3-77032d14` 패키지의 기존 assets-b 33종 |
| `README.md`, `STAGE3_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
