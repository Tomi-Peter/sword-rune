# Stage 4 R5 실행 패키지 — 소스 `2bc4d678` (PR #40: 버튼 타이포그래피 상속을 승인 468b2222 computed 값과 일치)

승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-8497fd33/` (소스 `8497fd33`) — 그대로 유지.
- 이번 소스 커밋: **`2bc4d678ca78e0afe44c4560428aafd1895d19df`** (부모 `a5e4d710` 위 1커밋)
- 변경 파일 1개: `phase1/src/design-common-ui.css` (+14줄: 빈 줄 1 + 주석 6 + 규칙 8)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0, vite 5.4.21)
- 무변경: 로직·DOM·레이아웃 수치·에셋·Stage 1~3·타 메뉴·ROADMAP.

## R5 수정 (승인 468b2222 기준 — 버튼 타이포그래피 상속)
`verify_design_lock.py` computed style 대조에서 남은 버튼 타이포 상속 차이(8개 규칙, Stage 4 모달 한정):
- 원인: 승인 `common-ui.css` 의 전역 `button,select{font:inherit;color:inherit;cursor:pointer}` 미이식 →
  `<button>` 이 UA `font-size:13.3333px` / `line-height:normal` 을 받고, 게임 전역 `button{font-weight:var(--sr-weight-hud)}`(600)와
  `b`/`strong` 의 UA bolder(600→900)가 Stage 4 버튼·자식에 샘.
- 수정 (`phase1/src/design-common-ui.css` 끝):
  - `.character-modal/.jobs-modal/.skill-modal .mhead .close{line-height:30.8px}` (승인 30.8px)
  - `.character-modal .doll-slot{line-height:14px}` (승인 14px)
  - `.jobs-modal .job-choice, .job-choice.selected{line-height:15.4px}` (승인 15.4px)
  - `.jobs-v2 .job-stage, .job-stage.selected{font-size:12px;font-weight:400;line-height:16.8px}` (승인 12px / 400 / 16.8px)
  - `.jobs-v2 .stage-label{line-height:14px}` (승인 14px)
  - `.jobs-v2 .job-stage strong{font-weight:700}` (승인 700, 900→700)
  - `.jobs-v2 .stage-condition{font-weight:400}` (승인 400, 600→400)
  - `.jobs-v2 .stage-cost{font-weight:700}` (승인 700, 900→700)
- 320×568 Option 2 압축 `@media` 규칙은 더 높은 특이도로 그대로 우선(무스크롤 193/193 유지).
- **검증(로컬 빌드, 승인 468b2222 동일 브라우저·뷰포트 대조)**:
  - character 4/4 · skills 4/4 · jobs 360×674 · 390×844 · 844×390 **전 항목 PASS**(computed styles 포함).
  - jobs 320×568: 지오메트리·스크롤·fit·에셋 PASS(`scrollHeight 193 = clientHeight 193`, `geometry_diffs []`).
    남은 style diff 는 Option 2 압축 규칙의 의도된 글자 크기 축소(9/8.5/10px·11/12px)뿐 — R4 이전부터 동일.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-2bc4d678/index.html`

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
