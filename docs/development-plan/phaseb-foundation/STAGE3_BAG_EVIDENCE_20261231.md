# Sword & Rune Stage 3 — 가방 승인 디자인 적용 (2026-12-31)

- 로드맵: PR #38 `docs/release-master-roadmap-20261231` v2 **순번 03번(가방·장비·분해·세트)** — 04번 이후 미착수.
- 기반: PR #36 최종 HEAD `7469384d8d32ccd7b8bcc11718824f19862b725c` (`feature/ui-stage2-hud-nav-20261231`)
- 브랜치: `feature/ui-stage3-bag-20261231` → 별도 Draft PR (base `feature/ui-stage2-hud-nav-20261231`)
- 소스 커밋: **`77032d14f77c2f5a099b1f728829f764b95a8b2c`** (변경 3파일: `phase1/index.html`, `phase1/src/main.ts`, `phase1/src/design-common-ui.css`)
- 실행 패키지: **`phase1/qa/stage3-77032d14/`** (206파일), 패키지 커밋 **`9062875abc8cc8ad02e90d031c682883eb5d34f1`**
- 승인 디자인: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`
- 고정 SHA 실행 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/9062875abc8cc8ad02e90d031c682883eb5d34f1/phase1/qa/stage3-77032d14/index.html`
- 증거 폴더: [`evidence-stage3-77032d14/`](./evidence-stage3-77032d14/README.md) (비교 캡처 20장 · 9뷰포트 JSON · 조작 영상 · 에셋 해시)

병합·`gh-pages` 배포·Stage 4·지도/타 메뉴 디자인·게임 로직/밸런스/세이브 구조·에셋 재제작·Production Freeze `30698300` 변경 없음. PR #32/#34/#35/#36/#37/#38 무변경.

## 사용자 결정(1-B·2-A·3-A·4-A) 반영

| 결정 | 반영 |
|---|---|
| 1-B | 상세·세트 팝업은 승인 `.pop` 모양 그대로, `#itemSheet` dim 하단을 `#modalFoot` 상단에 맞춰 **하단 3버튼(자동 장착·잉여 일괄 분해·세트 자세히)이 상세 열림 중에도 표시·누름 가능**. 다른 하단 버튼은 상세를 닫고 기존 기능 실행 |
| 2-A | `세트 자세히` = `.pop.set-pop` (장착 세트 카드 2세트/4세트 적용·미적용) |
| 3-A | `잉여 일괄 분해` = `.pop.bulk-pop`(그룹 목록) + 실제 수수료 골드·룬 정수 행, 전체 화면 덮음 + 확인 중 다른 동작·중복 클릭 가드, 표시 수치 = 실제 처리 결과 |
| 4-A | 빈 자리 25칸 placeholders 제거(인벤토리/용량/로직 변경 없음) |
| 추가6 | 공통 `mhead`(아이콘+가방+`장비 N · 물약 N` chip+×), `.btn`/`.foot`, 승인 에셋(시안 참조 27/27 SHA-256 일치, 전설/신화/초월은 기존 gold), 분류 메뉴 바깥 클릭·ESC 닫힘 |

## 변경 요약

- `showBagPanel()` = 승인 bag-modal DOM: `.bag-filter.bagChips2`(분류/정렬 한 줄 44px) + `.bag-grid>.bag-cell>.slot`(등급 프레임 `--frame`, 아이콘 83%, `.check` ✓ / `.slotbadge` +N·×N·Lv.N·↑) + `#modalFoot` 3버튼 한 줄 고정. 목록(`.bag-grid`)만 내부 스크롤.
- `showItemDetail`/`showPotionDetail` = 승인 `.pop`(mhead 제목·닫기 / pop-body / foot 강화·장착·분해, 물약 구매·사용). 기존 G1·V2 상세 정보(스탯 비교·전투력·잠재·강화 비용·부가 옵션·세트·재련) 유지.
- 360×674 실측이 시안과 일치(modal 8,95,344,507 · mhead 16,103,328,44 · chips 44 · grid 17,201,326,339 · cell 61.2×77.2 · foot 16,546,328,48 · 버튼 107.3×44).

## 판정표 (구현자 자체 검증)

| 영역 | 판정 | 근거 |
|---|---|---|
| 기능 | **PASS** | 빈 가방·107개·선택 3상태 × 9뷰포트(뷰포트별 새 Chromium) 실조작: 장착·강화·분해(단일/일괄)·자동 장착·세트 자세히·물약 사용/구매·필터 8종·정렬 4종. 일괄 분해 16개/수수료 -16,000/정수 +324 = 실제 107→91 · 300,000→284,000 · 10→334 |
| 디자인 일치 | **PASS** | 승인 CSS/DOM 그대로 + 보완 38줄, 동일 조건 좌우 비교 캡처 20장(`browser/stage3-compare-*.png`), 육안 확인 |
| 에셋 | **PASS** | 시안 참조 가방 에셋 27/27 SHA-256 일치, 신규 에셋 0 |
| 회귀 | **PASS** | vitest 117/117 · tsc 0 · vite build 무경고·2회 빌드 171파일 동일 · 타 메뉴 5종 모달/닫기 정상 · 콘솔 오류 0 · 가로 overflow 0 · webglcontextlost 0 |
| 성능 | **NOT_TESTED** | FPS/메모리/로딩 실측 안 함 |
| 실기기 | **NOT_TESTED** | headless Chromium 모바일 에뮬레이션만 |

## 한계

- 1-B 제약으로 844×390·320×568 에서는 상세 팝업 본문만 내부 스크롤(주요 버튼 3개는 고정 footer 유지). 시안(전체 화면 기준)과 달리 팝업 영역이 footer 위로 제한됨.
- 자동 장착 미리보기·단일 분해 확인창은 기존 게임 다이얼로그 유지.
- 실기기·PWA·성능 NOT_TESTED.
