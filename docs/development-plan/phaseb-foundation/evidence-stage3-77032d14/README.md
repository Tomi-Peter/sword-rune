# Stage 3 증거 — 가방 승인 디자인 적용 (소스 `77032d14`, 패키지 `phase1/qa/stage3-77032d14`, 패키지 커밋 `9062875abc8cc8ad02e90d031c682883eb5d34f1`)

- 로드맵 참조: **PR #38 `docs/release-master-roadmap-20261231` v2 — 순번 03번(가방·장비·분해·세트, IN_PROGRESS)**. 01·02(Stage 1·2)는 APPROVED 로 재구현·반복 검증하지 않음. 04번 이후 미착수.
- 기반: PR #36 최종 HEAD **`7469384d8d32ccd7b8bcc11718824f19862b725c`** (`feature/ui-stage2-hud-nav-20261231`).
- 브랜치: **`feature/ui-stage3-bag-20261231`** → 별도 **Draft PR (base `feature/ui-stage2-hud-nav-20261231`)**.
- 승인 디자인: **`468b2222d69953c22df6fbd8d3ad9e19941a87f3`** `docs/development-plan/references/ui-redesign-v1/` (README/common-ui.css/preview.js/preview.html/asset-references.json Git blob SHA 로컬 대조 일치).
- **고정 SHA 실행 URL (raw.githack)**:
  `https://raw.githack.com/Tomi-Peter/sword-rune/9062875abc8cc8ad02e90d031c682883eb5d34f1/phase1/qa/stage3-77032d14/index.html`

> 병합·`gh-pages` 배포·Stage 4 착수·지도/타 메뉴 디자인 변경·게임 로직/밸런스/세이브 구조 변경·에셋 재제작 없음. PR #32/#34/#35/#36/#37/#38 무변경.

## 변경 파일 (3파일, 부모 `7469384d`)

| 파일 | 변경 |
|---|---|
| `phase1/index.html` | `#modalHead`에 `<span class="head-chip" id="modalHeadChip" hidden>`, `#modal`에 `<footer class="foot" id="modalFoot" hidden>` (가방 전용, 다른 메뉴에서는 showModal 이 hidden 처리) |
| `phase1/src/main.ts` | `showBagPanel()` 승인 bag-modal DOM·이벤트, `showItemDetail·showPotionDetail` 승인 `.pop` 상세, `showSetPopup`(2-A)·`showBulkPopup`(3-A) 추가, `fitItemSheetToBagRow()`=`#modalFoot` 기준(1-B), `showModal()` chip/foot 초기화+가방 head-icon, `hideModal()` 필터 닫힘, ESC·바깥 클릭 분류 메뉴 닫힘, bulk 확인 가드 |
| `phase1/src/design-common-ui.css` | Stage 3 보완 38줄(승인 규칙 값 변경 없음): `.foot[hidden]`, 구형 `.slot` 레거시 무력화, `.check.up`(↑ 원형), item-pop·bulk 소형 보완 |

## 사용자 결정(1-B · 2-A · 3-A · 4-A) 및 추가 조건 6건 반영

| # | 결정/조건 | 구현·실측 |
|---|---|---|
| 1-B | 상세 팝업 열려도 하단 3버튼 계속 표시 | `#itemSheet`(dim) 하단 = `#modalFoot` 상단 (9뷰포트 전부 `overlayBottom == footTop`, 예 360×674 546=546). 선택 상태에서 3버튼 hit-test 5점 전부 true (9/9) |
| 추가2 | 다른 하단 버튼 → 상세 닫고 기능 실행 | 상세 열림 중 `세트 자세히` → `.item-pop` 닫힘 + `.set-pop` 열림 / `자동 장착` → 상세 닫힘 + 미리보기 다이얼로그 / `잉여 일괄 분해` → 상세 닫힘 + `.bulk-pop` (9/9) |
| 추가3 | 일괄 분해 확인 중 중복 실행 차단 | bulk 확인 중 다른 버튼 JS 클릭 3종 → 상태 불변·bulk 유지·dialog 0 (9/9). `분해 확인` 2연타 → 1회만 적용 |
| 추가4 | 분해 대상·비용·보상 1:1 | 360×674: 표시/실제 `16개·16종 / 수수료 -16,000 / 룬 정수 +324` = items 107→91, gold 300,000→284,000, essence 10→334 (9/9 동일) |
| 2-A | 세트 자세히 = `.pop.set-pop` | 장착 세트 카드(2세트/4세트 적용·미적용)·`효과 적용 N종` 태그·닫기. 장착 6종 상태에서 4세트 카드 표시 |
| 3-A | 잉여 일괄 분해 = `.pop.bulk-pop` | 그룹 목록(세로 2열/가로 3열) + 실제 수수료 골드·룬 정수 행, 전체 화면 덮음 |
| 4-A | 빈 자리 25칸 제거 | `.invEmpty` 0개. 빈 가방 = 물약 셀만, 필터 결과 없을 때만 기존 "해당 종류의 장비가 없다" 문구. 아이템/용량/로직 변경 없음 |
| 추가6 | 승인 에셋·공통 mhead·`.btn`/`.foot`·필터 닫힘 | 아래 에셋 표(시안 참조 27/27 SHA-256 일치), 헤더 공통 mhead+chip, 바깥 클릭·ESC 로 분류 메뉴만 닫힘(모달 유지) 9/9 |

## 9뷰포트 가방 검증 (뷰포트별 **새 Chromium 프로세스**, `stage3-verification.json` · `stage3-bag-9vp.json`)

| 뷰포트 | 모달(y..bottom, 폭) | 107 목록 sh/ch | footer y · 버튼 | 3상태 버튼 hit/한줄 | 스크롤 끝 마지막 셀 | 선택 팝업(x,y w×h) | 내부 스크롤 | 오류/ctxlost |
|---|---|---|---|---|---|---|---|---|
| 320×568 | 95..496, 306 | 1738/233 | 440 · 94.7×44 | ✓ | 도달·footer 위 | 16,16 288×408 | bagGridWrap+pop-body | 0 / 0 |
| 360×674 | 95..602, 344 | 1831/339 | 546 · 107.3×44 | ✓ | 도달·footer 위 | 16,34.6 328×476.8 | bagGridWrap | 0 / 0 |
| 360×730 | 95..658, 344 | 1831/395 | 602 · 107.3×44 | ✓ | 도달·footer 위 | 16,62.6 328×476.8 | bagGridWrap | 0 / 0 |
| 360×740 | 95..668, 344 | 1831/405 | 612 · 107.3×44 | ✓ | 도달·footer 위 | 16,67.6 328×476.8 | bagGridWrap | 0 / 0 |
| 390×720 | 95..648, 374 | 1963/385 | 592 · 117.3×44 | ✓ | 도달·footer 위 | 16,57.6 358×476.8 | bagGridWrap | 0 / 0 |
| 390×844 | 95..772, 374 | 1963/509 | 716 · 117.3×44 | ✓ | 도달·footer 위 | 16,119.6 358×476.8 | bagGridWrap | 0 / 0 |
| 412×915 | 95..843, 396 | 2060/580 | 787 · 124.7×44 | ✓ | 도달·footer 위 | 26,155.1 360×476.8 | bagGridWrap | 0 / 0 |
| 430×932 | 95..860, 414 | 2139/597 | 804 · 130.7×44 | ✓ | 도달·footer 위 | 35,163.6 360×476.8 | bagGridWrap | 0 / 0 |
| 844×390 | 95..320, 641.5 | 2201/57 | 264 · 206.5×44 | ✓ | 도달·footer 위 | 242,16 360×232 | bagGridWrap+pop-body(상세만) | 0 / 0 |

- 360×674 승인 시안 실측과 일치: modal (8,95,344,507) · mhead (16,103,328,44) · chips [17,154,210.2×44 / 232.2,154,110.8×44] · grid (17,201,326,339) · cell 61.2×77.2 · slot 61.2×61.2 · 이름 10.5px/700/13px · foot (16,546,328,48) · 버튼 107.3×44 · chip `장비 107 · 물약 3`.
- 승인 시안 대비 8px 차이: 시안 grid 는 스크롤바 레일용 `margin -4px/padding 4px`(총 334px) 이지만 셀 폭은 동일 61.2px.
- 필터 메뉴: 세로 2열×4행 152×44 옵션 8종 / 가로 4열×2행(top 0) — 시안과 동일. 열림 중 바깥 클릭·ESC → 메뉴만 닫힘(모달 유지). 필터 `무기` 48셀, 정렬 4종 순환, 버튼 rect 불변.
- 상태 표시: 장착 ✓ = `.check`(금 원형), 강화 +N = `.slotbadge`, +0 이 더 좋음 = `.slotbadge` ↑(시안과 동일), 강화품이 더 좋음 = `.check.up`(초록 원형 ↑) + `.slotbadge +N`. 물약 ×N / 잠금 Lv.N = `.slotbadge`.

## 승인 에셋 (원본 그대로, `stage3-asset-hash-check.json`)

- 시안 mock 이 참조하는 가방 에셋 **27/27** SHA-256 일치: `bag-frame` blue/purple/green/slate(4), `hud-icon/filter_*`(7), `potion` hp/mp/hpPotionL(3), `bag-icon` 11종 + `hud-icon/nav_bag`.
- 시안 offline subset 에 없는 등급/아이콘 12종(예: gold 프레임, silver/gold/violet 투구·armor·boots·ring·sword 등)은 같은 승인 lite pack(`all-graphics-lite-v1 @724b3af`) 원본 그대로 — 임의 제작·대체 없음. 전설/신화/초월 프레임은 기존 승인 `gold` 유지.

## 기능 실조작 (각 뷰포트 동일, `stage3-verification.json` `ops`)

| 기능 | 전 → 후 (360×674) |
|---|---|
| 빈 가방 자동 장착 | 토스트 "이미 최상의 장비다", 상태 불변 |
| 빈 가방 잉여 일괄 분해 | 토스트 "분해할 잉여 장비(+0, 미장착)가 없다", 팝업 0 |
| 장착 | `equipped 0→1`, 상세 버튼 "장착 중"(disabled), 카드 ✓ |
| 강화 | `별빛 룬검 +6→+7`, gold 284,000→283,750, essence 334→320 (= 강화 비용 250G·14) |
| 단일 분해 | 확인창 "별빛 룬검 +5 (신화) … 룬 정수 +75" → items 91→90, essence 320→395 |
| 물약 사용/구매 | hpPotion 3→2→3, 구매 골드 -60 (60G) |
| 옵션 재련(T4 폭풍 검) | 상세 pop-body 에 `옵션 재련` 버튼 표시(320×568 확인) |
| 자동 장착 미리보기 | 다이얼로그 → 교체 적용 → `equipped 1→6` |
| 세트 자세히(장착 6종) | `장착 세트 4종 · 효과 적용 0종` 카드 4개 |

## 회귀·빌드

- `npx tsc --noEmit` 0 오류 · `npm test` **117/117 PASS**(7파일) · `npm run build` 무경고(vite 5.4.21/Node v22.24.0) · 같은 소스 2회 빌드 dist 171파일 SHA-256 전부 동일.
- 타 메뉴 5종(도전·캐릭터·동료·퀘스트·설정) 실제 nav 클릭: 모달 열림·공통 mhead·`#modalFoot`/`#modalHeadChip` hidden·`bag-modal` 없음·닫기 hit — 320×568 PASS (`stage3-bag-extra.json`). 가방 재진입 시 chip·footer 복원.
- 콘솔/페이지 오류 0, 4xx 0, 깨진 이미지 0, 문서 가로 overflow 0 (9뷰포트).

## 비교 캡처·영상

- `stage3-compare-<vp>-<화면>.png` 20장(승인 468b2222 좌 | 게임 우): 360×674·390×844·844×390·320×568 × 가방107/분류메뉴/아이템 상세/세트 자세히/잉여 일괄 분해. `/workspace/browser/` 동일 사본.
- `stage3-bag-9vp-contact.png`: 9뷰포트 × (빈 가방·107·선택) 콘택트시트.
- `stage3-bag-actions.mp4` (40.7s, 390×844): 빈 가방→107→목록 스크롤→분류/정렬→상세→세트→장착→잉여 일괄 분해(가드 포함)→자동 장착 미리보기→세트 카드→물약 상세.

## 판정표 (구현자 자체 검증 · 독립 QA 는 ChatGPT)

| 영역 | 판정 | 근거 |
|---|---|---|
| 기능 | **PASS** | 위 실조작 전부·9/9 뷰포트 |
| 디자인 일치 | **PASS** | 시안 동일 CSS/DOM, 360×674 실측 일치, 좌우 비교 캡처 20장, 전부 육안 확인 |
| 에셋 | **PASS** | 시안 참조 27/27 SHA-256 일치, 신규 에셋 0 |
| 회귀 | **PASS** | 117/117, tsc, build 재현, 타 메뉴·닫기·가방 재진입, 9뷰포트 오류 0 |
| 성능 | **NOT_TESTED** | FPS/메모리/로딩 예산 실측 안 함 |
| 실기기 | **NOT_TESTED** | headless Chromium 모바일 에뮬레이션만 (Android 실폰 미실행) |

## 한계·남은 항목

- 가로 844×390·소형 320×568 에서는 1-B 제약상 상세 팝업 영역이 `#modalFoot` 위(844×390 232px, 320×568 408px)로 줄어 **팝업 본문만** 내부 스크롤(주요 버튼 3개는 고정 footer 에 항상 표시). 시안은 전체 화면 기준이므로 이 높이 차이는 1-B 결정의 결과다.
- 자동 장착 미리보기 다이얼로그·단일 분해 확인창(`bagConfirm`)은 기존 게임 다이얼로그 그대로(승인 시안에 별도 목업 없음).
- 실기기 터치·PWA·성능은 NOT_TESTED. `evictFarEnemyTextures` 간헐 오류(Stage 2 별도 이슈)는 이번 범위 밖.
