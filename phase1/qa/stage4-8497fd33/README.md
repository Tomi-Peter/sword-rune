# Stage 4 R4 실행 패키지 — 소스 `8497fd33` (PR #40: 직업·전직 `.job-stage` 글자색 승인 `#34291c` 상속 1줄 수정)

승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-e82f5df1/` (소스 `e82f5df1`) — 그대로 유지.
- 이번 소스 커밋: **`8497fd3375703a0df07360b913099c75729693a5`** (부모 `488d5c5e` 위 1커밋)
- 변경 파일 1개: `phase1/src/design-common-ui.css` (+4줄: 빈 줄 1 + 주석 2 + 규칙 1)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0, vite 5.4.21) · `vitest run` 117/117 PASS
  (이 실행 환경에 localhost DNS 해석이 없어 테스트 러너만 127.0.0.1 shim 경유; 소스·설정 무변경)
- 무변경: 로직·DOM·레이아웃 수치·에셋·Stage 1~3·타 메뉴·ROADMAP.

## R4 수정 1건 (승인 468b2222 기준)
- **원인**: `.job-stage` 는 `<button class="card job job-stage">` 인데 승인 `common-ui.css` 의 전역
  `button,select{font:inherit;color:inherit;cursor:pointer}` 를 전역 오염 방지로 이식하지 않아 UA 기본 `buttontext`(검정 `rgb(0,0,0)`)를 받았다.
  승인은 `#34291c` = `rgb(52,41,28)`.
- **수정**: `phase1/src/design-common-ui.css` 끝에 1규칙 추가
  `.sr-ui .jobs-v2 .job-stage{color:inherit}` — `.jobs-v2 .job-stage` 에만 한정, 다른 버튼 무영향.
- **확인(360×674)**: `.job-stage`·`.job-stage.selected`·`.job-stage strong`·`.stage-condition`·`.stage-cost`·`.stage-requirement`
  모두 `rgb(52, 41, 28)` (승인 `preview.html#jobs` 와 동일), `.stage-label` `rgb(113,85,33)`, `.tag` `rgb(114,92,53)`/`rgb(244,215,142)` 승인과 일치,
  `#modal` 내 검정(`rgb(0,0,0)`) 텍스트 0개.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-8497fd33/index.html`

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
