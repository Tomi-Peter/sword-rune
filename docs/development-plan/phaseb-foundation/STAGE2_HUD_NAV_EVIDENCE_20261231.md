# Sword & Rune 2단계 실제 게임 UI 구현 + HOLD 보완 증거 (2026-12-31)

- 기반: PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481` (1단계 타이틀 로고·단일 공통 CSS·세로 `모험 시작` 정중앙)
- 브랜치: `feature/ui-stage2-hud-nav-20261231` (Draft PR #36, base `feature/ui-stage1-foundation-20261230`)
- 소스 커밋: `067ef5ea` (구현) → `4c142e58` (CSS 정리) → `516995b2` (HOLD 1~3 이름표·HP 바·겹침 방지) → `8951ccdaa6160ff2cb4feaf15756baa62d53665b` (HOLD 3 필드 HP 바, 1차 HOLD) → `3fd5c432775afd9189d4de73baa695ac24d501fc` (1차 HOLD 패키지 커밋) → **`cef4146bd4985e2ba891c4e41b3780acd0b4c4c8`** (ChatGPT 최종 HOLD 3건 + P1 가방 회귀 수정, 최종 소스)
- 실행 패키지: **`phase1/qa/stage2-cef4146b/`** (최종, 206파일) · 이전 `phase1/qa/stage2-8951ccda/` 유지(역사 기록)
- 증거 폴더: **`docs/development-plan/phaseb-foundation/evidence-stage2-cef4146b/`** · 이전 `evidence-stage2-8951ccda/` 유지
- PR #32/#34/#35(`2c390658`·`92886e1d`·`e12a3ee9`)·`phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/` 무변경.
- 승인 시안: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/` (`preview.html#field/#battle/#challenge/#bag`, `common-ui.css`)

> 병합·`gh-pages` 배포·Actions 변경·지도 개편·게임 로직/세이브/밸런스/월드 변경·3단계(가방/캐릭터/동료/퀘스트/출석/설정 본문) 재설계 없음.
> PR #32(`2c390658`)·PR #34(`92886e1d`)·PR #35(`e12a3ee9`)와 기존 `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/` 무변경.

## 최신: ChatGPT 최종 HOLD 3건 + P1 가방 회귀 수정 (소스 `cef4146b`, 2026-12-31)

이전 HEAD `3fd5c432775afd9189d4de73baa695ac24d501fc` 위에 새 소스 커밋 **`cef4146bd4985e2ba891c4e41b3780acd0b4c4c8`**(변경: `phase1/src/main.ts`, `phase1/src/design-common-ui.css` 2파일)으로 반영했다.
정상 반영된 디자인·게임 로직·밸런스·세이브·지도·월드 구조는 변경하지 않았다(아래 §0의 1차 HOLD 기록은 그대로 유지).

### 0-A. 판정표 (최종 HOLD 3건 + P1 가방 회귀 4건)

| # | 항목 | 결함(이전 HEAD `3fd5c432` 실측) | 수정(최소) | 수정 후 실측(`cef4146b`) | 판정 |
|---|---|---|---|---|---|
| 1 | **HOLD 1** `320×568` 전투: ATB 패널 ↔ 보스 이름표·HP 바 | 보스 이름표 `(101.7, 106.2, 116.6×21.0)`·HP `(113.9, 129.1, 92.1×4.9)` 가 ATB `(8, 95, 134.4×73)` 와 **854.3 + 139.5px²** 겹침(이름표가 ATB 뒤에 가려짐). `360×674`도 이름표 `(123.4, 163.8)` 가 ATB 와 **138.6px²** 겹침 | `layoutBattleLabels()`: 행 후보 `[0,±30,…,±240]` 월드px 확장 + 화면 밖 후보 제외, 플레이어/동료 이름표+HP 바 실제 박스 금지 영역 추가, 다수 적 가로 후보(±24/±48). 후보 X는 `clampBattleLabelX()` 결과 기준으로 계산해 `refreshBattleUi` 실제 렌더와 일치(`labelLx`) | `320×568`: 이름표 `(101.7, 178.6, 116.6×21.0)`·HP `(113.9, 201.6, 92.1×4.9)` — ATB 하단(168) 아래, **충돌 0**(`labelDy +120`). `360×674`: 이름표 y 190.9, **충돌 0**(`labelDy +90`). 다른 7뷰포트 좌표·충돌 0 유지 | **PASS** |
| 2 | **HOLD 2** `360×730` 필드·전투 비교 캡처가 출석창(`매일 출석`) 열린 채 촬영 | 기존 `stage2-matched-{field,battle}-360x730.png` 둘 다 `매일 출석` 모달이 `#modal`(open) 상태로 촬영됨. 원인: `hideModal()` 이 `attendanceQueued` 일 때 60ms 뒤 `maybeOpenAttendance()` 를 예약 — 캡처 스크립트가 모달이 잠깐 닫힌 순간 루프를 빠져나가 이후 다시 열린 채 촬영 | 소스 변경 없음 — 캡처 스크립트(`overlap_check.py`)가 모달·대화·출석 자동열림 큐가 **1.2초간 조용해질 때까지** 닫은 뒤 촬영, 촬영 직전 `#modal`·`#dialogue` none 확인 | 5뷰포트 × field/battle = **10장 전부** `modal=none · dialogue=none` 확인. `360×730` 2장 재촬영 완료(`browser/stage2-matched-{field,battle}-360x730.png`) | **PASS** |
| 3 | **HOLD 3** `844×390` 필드: `리아와 대화하기` 버튼 ↔ 플레이어(토미) 이름표·HP 바 | 버튼 `(362.5, 212, 119×44)` 가 토미 이름표 `(405, 201, 34×21.4)` 와 **353.6px²**, HP 바 `(393, 224.4, 58×5)` 와 **290px²** 겹침. `field_npc_above/right` 에서는 리아 이름표 ↔ 퀘스트 바/버튼 겹침도 함께 | CSS `.sr-ui #interactBtn.avoid-plate{left:auto;right:63px;transform:none}` / `.avoid-plate-left{left:63px;right:auto}` + JS `placeInteractBtn()` 이 `heroPlateCssBox()`(이름표+HP 바 CSS 박스)와 겹칠 때만 클래스 부여(겹치면 우측→좌측 순 시도). 세로 배치·승인 버튼 모양 무변경 | `844×390`: 버튼 `(662, 212, 119×44)` `class=avoid-plate` — 토미 이름표·HP 바 겹침 **0**. 세로 8뷰포트는 중앙 배치 그대로(`320×568` x 100.5 / `360×674` x 120.5 / `360×730` x 120.5 / `390×844` x 135.5, class 없음) | **PASS** |
| 4 | **P1 회귀** 가방 하단 3버튼(`자동 장착`·`잉여 일괄 분해`·`세트 자세히`) 잘림 | `390×844` 107개 장비: `.bag2` 높이 **1,934.4px**, `#bagGridWrap` 이 함께 늘어 스크롤 없음(1783/1783), 3버튼 y **1996.7** — 모달 bottom **762** 밖(`inModal=false`, `hit=false`). `360×674`: `.bag2` 1912.4, 버튼 bottom 1974.6 > 모달 592. `844×390`: 빈 가방도 버튼 bottom 388 > 모달 322 | `#modalBody>.bag2{flex:1 1 0;min-height:0;overflow:hidden}` — `.bag2` 만 남은 높이에 맞추고 목록(`#bagGridWrap`, 이미 `flex:1 1 auto;min-height:0;overflow-y:auto`)만 내부 스크롤, `.bagAutoRow{flex:0 0 auto}` 그대로 모달 안쪽 한 줄 고정. `fitItemSheetToBagRow()` 로 `#itemSheet` 오버레이가 `.bagAutoRow` 상단까지만 덮게 함(+`#shell>#itemSheet{overflow:hidden}`, `.popcard{max-height:100%}`), 하단 3버튼 클릭 시 `closeBagPopup()` 후 기존 동작. 가로 ≤480px 세트 상세 `max-height:36px` | **9뷰포트 × 3상태 = 27/27 통과** — 3버튼 표시·`bottom<=modal.bottom`(여유 8px)·한 줄(`sameRow=true`)·hit-test 5점 통과(선택 상태 포함). `390×844` 107개: `.bag2` 691.8px, `#bagGridWrap` 1783/541 내부 스크롤, 버튼 bottom 754 ≤ 762. 선택 상태 `#itemSheet` 높이 703(=버튼 줄 상단) / `.popcard` 181~522 | **PASS** |

### 0-A-1. HOLD 1·3 전투·필드 실측 좌표 (수정 전 `3fd5c432` → 수정 후 `cef4146b`, CSS px)

보스전(`등대 수호자 엔트 Lv.10`, ATB 다음 차례 토미, 적 HP 70%):

| 뷰포트 | ATB `(x,y,w×h)` | 수정 전 이름표 `(x,y)`·HP `y` | 수정 전 충돌(HTML) | 수정 후 이름표 `(x,y)`·HP `y` | 수정 후 충돌 | 비고 |
|---|---|---|---|---|---|---|
| 320×568 | 8, 95, 134.4×73 | 101.7, 106.2 / 129.1 | 3 (atb 854.3·139.5, regionLabel 1.55) | 101.7, **178.6** / **201.6** | **0** | labelDy +120, ATB 하단 아래 |
| 360×674 | 8, 95, 148×73 | 123.4, 163.8 / 186.7 | 1 (atb 138.6) | 123.4, **190.9** / **213.8** | **0** | labelDy +90 |
| 360×730 | 8, 95, 148×73 | 123.4, 191.8 / 214.7 | 0 | 123.4, 191.8 / 214.7 | 0 | 좌표 동일(변경 없음) |
| 390×844 | 8, 95, 148×73 | 137.2, 175.5 / 198.4 | 0 | 137.2, 175.5 / 198.4 | 0 | 좌표 동일 |
| 844×390 | 8, 80, 148×73 | 341.5, 16.6 / 38.1 | 0 | 341.5, 16.6 / 38.1 | 0 | 좌표 동일 |

추가(전투 다수 적, `320×568` 이끼 슬라임×3): 수정 전 이름표 #1×(atb) HTML 1건 + 이름표끼리 Canvas 2건(34.1+44.5px²). 수정 후 labelDy `[30, 90, 210]`, 가로 후보로 #1 경유 → HTML 0·Canvas 0. `battle_multi2` 도 360×674 `[30,0]`·360×730 `[0,0]`·320×568 `[60,60]` 전부 0.

필드 `844×390` 대화 버튼(x 362.5→662, y 212, 119×44):

| 시나리오 | 수정 전 충돌 | 수정 후 |
|---|---|---|
| `field_spawn` / `field_matched` | 토미 이름표×버튼 353.6, HP×버튼 290 (2건) | 0 (`avoid-plate`) |
| `field_npc_below` | 토미 이름표×버튼 727.6, HP×버튼 290 (2건) | 0 (`avoid-plate`) |
| `field_npc_above` | 토미 이름표×버튼 353.6, HP×버튼 290, 리아 이름표×퀘스트 바 727.6 (3건) | 0 |
| `field_npc_right` | 토미 이름표×버튼 727.6, HP×버튼 290, 리아 이름표×버튼 339.5 (3건) | 0 |
| `field_between_monsters` | (좌표 의존 없음) | 0 |

### 0-A-2. Canvas ↔ HTML 겹침 검사 확대 — 9뷰포트 × 13시나리오 = 117 케이스, 충돌 0

- 검사 대상: Canvas **이름표(`NamePlate`)**: 토미·NPC·필드 몬스터/보스·전투 적·전투 동료 + **HP 바**(플레이어·적·동료) + 상호작용 POI 라벨(포털·던전·채집·상자·비석·여신상·등대·이벤트) ↔ 표시 중인 **HTML HUD·조작 버튼**: `#profile`, `#currency`, `#minimapWrap`, `#regionLabel`, `#autoHuntHud`, `#speedBtn`, `#fleeBtn`, `#atbWrap`, `#questChip`, `#idleRewardBtn`, `#interactBtn`, `#nav`(패널+버튼 6), 전투 스킬 버튼 5종(`#battleBtns > *`), `#toast`, `#fpsMeter`, `#regionBanner`, `#modal`, `#dialogue`, `#itemSheet`(표시 중인 것만).
- 시나리오(13/뷰포트): 필드 10 = `field_spawn`·`field_npc_below`·`field_npc_above`·`field_npc_right`·`field_on_monster`·`field_between_monsters`·`field_on_long_label`·`field_on_boss`·`field_near_boss`·`field_matched` / 전투 3 = `battle_boss`·`battle_multi3`·`battle_multi2`.
- 구현 보강: `hudWorldBoxes()` 에 `questChip`·`interactBtn` 추가(`battleBtns` 중복 제거 — `quickRight` 가 동일 박스), `layoutFieldLabels()` 가 HUD 박스 + 토미 이름표+HP 바 전체를 금지 영역으로 사용하고 상호작용 POI 라벨도 겹치면 같은 행 오프셋으로 비킴(360×730 `초원 약초 채집` 이 자동사냥 버튼 밑에 깔리던 것 해소).

| 뷰포트 | 시나리오 | HTML 충돌(`cef4146b`) | Canvas 충돌 | 콘솔/page 오류 | 모달·대화 열림 | 수정 전 `3fd5c432`(5뷰포트, 이름표+HP 기준) |
|---|---:|---:|---:|---:|---:|---|
| 320×568 | 13 | **0** | **0** | 0 | 0 | HTML 4 · Canvas 2 (battle_boss 3, multi3 1+2) |
| 360×674 | 13 | **0** | **0** | 0 | 0 | HTML 3 · Canvas 0 (field_between_monsters 2, battle_boss 1) |
| 360×730 | 13 | **0** | **0** | 0 | 0 | HTML 2 · Canvas 0 (field_between_monsters 2) |
| 360×740 | 13 | **0** | **0** | 0 | 0 | — |
| 390×720 | 13 | **0** | **0** | 0 | 0 | — |
| 390×844 | 13 | **0** | **0** | 0 | 0 | HTML 0 · Canvas 0 |
| 412×915 | 13 | **0** | **0** | 0 | 0 | — |
| 430×932 | 13 | **0** | **0** | 0 | 0 | — |
| 844×390 | 13 | **0** | **0** | 0 | 0 | HTML 12 · Canvas 0 (field_spawn/npc_*/matched) |
| **합계** | **117** | **0** | **0** | **0** | **0** | 65케이스: HTML 21 · Canvas 2 |

상세: `evidence-stage2-cef4146b/stage2-overlap-check.json`(수정 후) · `stage2-overlap-check-before.json`(수정 전).

### 0-A-3. P1 가방 하단 3버튼 — 9뷰포트 × 3상태 실측 (`cef4146b`)

상태: ① 빈 가방(장비 0) ② 107개 장비(QA 그랜트: 물약 2종 + 장비 25종 순환 107개, +0~+6) ③ 107개 장비 + 첫 아이템 선택(`#itemSheet .popcard` 열림).
측정: 3버튼(`#autoEquipBtn`, `#autoDecomposeBtn`, `#setToggle`)의 `bottom <= #modal.bottom`(잘림 0), `sameRow`(같은 y 한 줄), `elementFromPoint` 5점(중심·가로 1/4·3/4·위/아래 중앙) 모두 해당 버튼 반환.

| 뷰포트 | `.bag2` 높이 | `#bagGridWrap` scrollHeight/clientHeight (빈/107) | 3버튼 bottom vs 모달 bottom | 잘림 0 | 한 줄 | hit 5점 | 선택 상태 `#itemSheet` / `.popcard` | 3상태 판정 |
|---|---:|---|---|---|---|---|---|---|
| 320×568 | 415.8 | 277/265 · **1608/265** | 478 ≤ 486 | ✓ | ✓ | ✓ | 427 / popcard 표시 | PASS |
| 360×674 | 521.8 | 371/371 · **1761/371** | 584 ≤ 592 | ✓ | ✓ | ✓ | 533 / 표시 | PASS |
| 360×730 | 577.8 | 427/427 · **1761/427** | 640 ≤ 648 | ✓ | ✓ | ✓ | 589 / 표시 | PASS |
| 360×740 | 587.8 | 437/437 · **1761/437** | 650 ≤ 658 | ✓ | ✓ | ✓ | 599 / 표시 | PASS |
| 390×720 | 567.8 | 417/417 · **1783/417** | 630 ≤ 638 | ✓ | ✓ | ✓ | 579 / 표시 | PASS |
| 390×844 | 691.8 | 541/541 · **1783/541** | 754 ≤ 762 | ✓ | ✓ | ✓ | 703 / 표시 | PASS |
| 412×915 | 762.8 | 612/612 · **1880/612** | 825 ≤ 833 | ✓ | ✓ | ✓ | 774 / 표시 | PASS |
| 430×932 | 779.8 | 629/629 · **1959/629** | 842 ≤ 850 | ✓ | ✓ | ✓ | 791 / 표시 | PASS |
| 844×390 | 251.8 | 175/101 · **837/101** | 314 ≤ 322 | ✓ | ✓ | ✓ | 263 / 표시 | PASS |

- 수정 전(`3fd5c432`) 재현(핵심 3뷰포트): `360×674` 107개 `.bag2` 1912.4 · 버튼 bottom 1974.6 > 모달 592 · `inModal=false`·`hit=false` / `390×844` `.bag2` 1934.4 · 버튼 1996.7 > 762 / `844×390` 빈 가방도 388 > 322. 선택 상태에서는 `#itemSheet` 가 844 전체를 덮어 버튼이 가려짐.
- 실제 기능 동작(9뷰포트 모두 동일 결과, `stage2-bag-check.json` `functional`):
  - 빈 가방: `자동 장착` → 토스트 `이미 최상의 장비다`·세이브 변화 없음 / `잉여 일괄 분해` → 토스트 `분해할 잉여 장비(+0, 미장착)가 없다`·확인창 없음·세이브 변화 없음 / `세트 자세히` → `.setDetail` 표시(`세트: 활성 세트 없음 … 골드 30 · 정수 10`) ↔ 재클릭 시 닫힘.
  - 107개 장비: 목록 `scrollTop` 260→말단(`scrollHeight-clientHeight`) 이동, 마지막 셀 bottom ≤ 버튼 줄 top. `자동 장착` → 미리보기 다이얼로그(6행) → `교체 적용` → `equippedCount` 0→**6**, 아이템 107 유지. `잉여 일괄 분해`(골드 300,000) → 확인창 → 적용 → 아이템 **107→92**, 골드 **300,000→285,000**(-15,000), 정수 **10→308**, 패널 재렌더. `세트 자세히` → `.setDetail` 표시 상태에서도 3버튼 유지(목록만 줄어 내부 스크롤).
  - 아이템 선택 상태: `#itemSheetClose` 로 닫힘(`selected` 0, `style.bottom` 초기화) → 다시 선택 → **`세트 자세히` 클릭** → 상세 닫힘 + `.setDetail` 열림·버튼 라벨 `세트 접기` → 다시 선택 → **`자동 장착` 클릭** → 상세 닫힘 + 기존 흐름(이미 최적이면 토스트 후 가방 패널) → 다시 선택 → **`잉여 일괄 분해` 클릭** → 상세 닫힘 + `#bagConfirm` 확인창(적용/취소) 노출.
  - 세이브 무결성: 각 뷰포트 종료 시 `localStorage['sword-rune-qa-save-v1']` JSON 파싱 OK, `items` 107·`gold` 300,000·`equippedCount` 6 일치.

### 0-A-4. 빌드·테스트·1단계 타이틀 회귀 (`cef4146b`)

- `npx tsc --noEmit` → 0 오류 · `npm test` → **117/117 PASS**(7파일) · `npm run build` → **무경고**(vite 5.4.21, Node v22.24.0).
- 빌드 재현성: 같은 소스로 2회 빌드 → dist **171파일 SHA-256 전부 동일**. 산출물 `assets/index-Qsc8LMPE.js`(1,937.50 kB) · `assets/index-95Ug0ZHs.css`(228.86 kB) · `assets/skill-icons-D9b5vMjF.js`(1,339.95 kB).
- `verify_stage2.py` 9뷰포트(`evidence-stage2-cef4146b/stage2-check.json`): 전 뷰포트 타이틀 `모험 시작` 실클릭 입장·콘솔 오류 0·4xx 0·운영 origin 요청 0·가로 스크롤 0·필드 hit-test 11요소 전부 true·6탭/자동사냥 OFF→ON→OFF/도전/전투/도망 정상.
- 1단계 타이틀 로고 `#titleLogo` SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) **9/9 일치**.

| 뷰포트 | 로고 SHA-256 | `모험 시작` 중심 오차 | 콘솔 오류 | 4xx | 운영 origin | 가로 스크롤 |
|---|---|---:|---:|---:|---:|---:|
| 320×568 | 일치 | 0.0px | 0 | 0 | 0 | 320/320 |
| 360×674 | 일치 | 0.0px | 0 | 0 | 0 | 360/360 |
| 360×730 | 일치 | 0.0px | 0 | 0 | 0 | 360/360 |
| 360×740 | 일치 | 0.0px | 0 | 0 | 0 | 360/360 |
| 390×720 | 일치 | 0.0px | 0 | 0 | 0 | 390/390 |
| 390×844 | 일치 | 0.0px | 0 | 0 | 0 | 390/390 |
| 412×915 | 일치 | 0.0px | 0 | 0 | 0 | 412/412 |
| 430×932 | 일치 | 0.0px | 0 | 0 | 0 | 430/430 |
| 844×390 | 일치 | -191.7px(1단계 2열 타이틀 그대로) | 0 | 0 | 0 | 844/844 |

- PR #32(`2c390658`)·PR #34(`92886e1d`)·PR #35(`e12a3ee9`) head/merge 커밋은 푸시 전후 동일(무변경). 3단계 착수·병합·`gh-pages` 배포 없음.

### 0-A-5. 별도 회귀 이슈: `evictFarEnemyTextures` 간헐 오류 (이번 범위 코드 수정 없음, `e12a3ee9`에서도 동일 재현)

- **증상:** QA가 필드 이름표 겹침 실측 중 먼 지역으로 순간이동(QA 텔레포트 `window.__game.teleport`)할 때, 기존 `evictFarEnemyTextures` 경로에서 간헐적으로 `pageerror` 가 발생.
- **재현 범위:** 1단계 베이스 빌드 `e12a3ee9`(PR #35 최종 HEAD)에서도 동일 재현 — 2단계(stage2) 변경과 무관한 기존 결함. 일반 입장·필드 이동·전투·탭·도망 흐름과 이번 라운드 9뷰포트 117 시나리오(근접 지역만 사용)에서는 콘솔/page 오류 **0**.
- **이번 처리:** 범위 밖(기준 커밋 이전부터 존재)이므로 **코드 수정 금지** — 별도 회귀 이슈로 기록만 한다.
- **기록 위치:** 이 항목(§0-A-5) · `evidence-stage2-cef4146b/README.md` · PR #36 코멘트. (1차 HOLD 때도 `§4 알려진 차이 / 3단계 이관` 및 `evidence-stage2-8951ccda/STAGE2_HUD_NAV_EVIDENCE` 에 동일 취지로 기재됨.)

### 0-A-6. 고정 SHA `raw.githack.com` cold vs warm 캐시 분리 검증

측정 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/c447695f0811e7f216608999edc2bd899a5a5a3c/phase1/qa/stage2-cef4146b/index.html`
(패키지 `stage2-cef4146b`를 포함한 커밋 `c447695f0811e7f216608999edc2bd899a5a5a3c` 의 고정 SHA URL. 이후 이 문서·증거만 갱신하는 커밋에서는 패키지 트리가 동일.)
하네스: `external_cold_warm.py` — **cold** = 새 chromium 프로세스 + 새 브라우저 컨텍스트(캐시·저장소·서비스워커 없음) 최초 로드(githack 안내 페이지 "Open the page" 클릭 통과), **warm** = 같은 브라우저·같은 컨텍스트에서 새 탭으로 같은 URL 재방문(HTTP 캐시·저장소·최초 방문에서 등록된 `qa-sw.js` 서비스워커 공유). 두 결과는 합산하지 않고 따로 기록한다.

| 뷰포트 | cold 결과 | cold 콘솔 오류 / 4xx·5xx / 앱 실패 요청 / 운영 origin | `boss-forest-ent` HTTP 상태 (cold) | warm 결과 | warm 콘솔 오류 / 실패 요청 / 4xx·5xx | warm_after_sw_unregister(같은 캐시·SW 등록 해제) |
|---|---|---|---|---|---|---|
| 360×674 | **PASS** ready 14.4s, 타이틀·입장·필드·보스전·도전 정상, 로고 SHA 일치 | 0 / 0 / 0 / 0 | **200** `image/webp` (301→raw.githubusercontent 200, 앱 로더 3회 모두 200; 직접 fetch 200·59,940 B) | **FAIL** 42.2s 타임아웃, 타이틀 버튼 "다시 시도" | 12 / 12 / 0 | **PASS** 12.7s, 오류 0 |
| 390×844 | **PASS** ready 14.2s, 동일 흐름 정상 | 0 / 0 / 0 / 0 (실패 1건은 githack 안내 페이지 광고 스크립트 `…/undefined` net::ERR_BLOCKED_BY_ORB — 앱 에셋 아님) | **200** `image/webp` (동일) | **FAIL** 42.0s 타임아웃, "다시 시도" | 12 / 12 / 0 | **PASS** 11.8s, 오류 0 |
| 844×390 | **PASS** ready 13.3s, 동일 흐름 정상 | 0 / 0 / 0 / 0 | **200** `image/webp` (동일) | **FAIL** 42.0s 타임아웃, "다시 시도" | 12 / 12 / 0 | **PASS** 13.1s, 오류 0 |

- **cold(시크릿 컨텍스트) 요약:** 3/3 PASS. 콘솔 오류 0, 4xx/5xx 0, 앱 에셋 실패 0, 운영 origin(`tomi-peter.github.io`) 요청 **0**, 필드 6탭 라벨 정상, 보스전 ATB 진입, 숲 보스 텍스처(`boss-forest-ent`) 로드 정상(1차 HOLD 때 기록한 "cold 에서 `boss-forest-ent` 간헐 `net::ERR_FAILED`" 는 이번 cold 측정에서 **재현되지 않음**). `raw.githubusercontent` 로의 301 리다이렉트는 브라우저가 직접 따라갔고(11~13건) 모두 200. 비-githack 외부 요청은 Pretendard 폰트(jsDelivr CDN, 기존)와 githack 안내 페이지의 광고(carbonads/cloudflareinsights)뿐.
- **warm(재방문) 요약:** 3/3 FAIL — 브라우저 캐시는 데워져 있으나 **`qa-sw.js` 서비스워커가 제어하는 상태**의 재방문에서 4개 에셋 `assets/bg-field-hd-Ct_QzRuf.webp`, `assets/hero-knight-f-v3RRuPIz.webp`, `assets/comp-somi-Vx7LSxT-.webp`, `assets/obj-lighthouse-D8FZAzCZ.webp` 가 각 3회 재시도 = **12건 `net::ERR_FAILED`**(HTTP 응답 없음 → 4xx/5xx 0), 콘솔 오류 12, 화면은 "에셋 로딩에 실패했습니다 (4개). 네트워크를 확인한 뒤 다시 시도해 주세요." + 버튼 "다시 시도". 운영 origin 요청 0.
- **원인(분리 실측):** 기존 `phase1/public/qa-sw.js`(`IS_QA` 전용 서비스워커, base `e12a3ee`부터 존재·이번 변경 아님)의 fetch 핸들러가 `respondWith(fetch(e.request))` 로 immutable 자산을 가로챈다. raw.githack 이 CDN 캐시 미스 파일을 `raw.githubusercontent.com` 으로 301 리다이렉트하면, SW 가 받은 redirected 응답을 `<img>`(no-cors) 요청에 그대로 돌려주는데 브라우저가 이를 거부해 `net::ERR_FAILED` 가 된다. 같은 컨텍스트·같은 캐시 상태에서 **SW 등록만 해제**하면 3/3 PASS(오류 0), 리다이렉트가 없는 로컬 정적 서버(`127.0.0.1`)에서 SW 제어 상태 재방문도 PASS(1.5s·실패 0). 이전 커밋 고정 URL `788511ea70194771091ea8b5afeb02bc1410266d`(stage2-8951ccda)에서도 같은 4개 에셋·같은 오류로 **동일 재현**(단 `3fd5c432` URL은 SW 가 아직 제어하기 전에 재방문해 통과 — 타이밍 의존).
- **처리:** 최종 HOLD 3건·P1 범위 밖의 **기존 QA 서비스워커 × raw.githack 조합 문제**로, 이번 커밋에서 `qa-sw.js` 를 포함한 어떤 코드도 변경하지 않았다. (운영 `gh-pages` 는 동일 origin 이라 301 리다이렉트가 없어 해당 없음. QA 가 raw.githack 에서 재방문할 때는 "다시 시도" 전에 서비스워커를 해제하거나 시크릿 창으로 열면 된다.) 별도 이슈로 기록 필요.
- 상세 원시 JSON: `evidence-stage2-cef4146b/stage2-external-check.json` (`viewports.*.{cold,warm,warm_after_sw_unregister}` + `summary`).


## 0. ChatGPT 독립 QA HOLD(6항목) 보완 결과

| # | 항목 | 판정 | 근거(실측) |
|---|---|---|---|
| 1 | 토미·리아 이름표 승인 디자인 적용 | **PASS** | Phaser `NamePlate`(Container+Graphics+Text) — 승인 `.actor .name`: 11px/800 `#fff8ed`, bg `rgba(36,49,68,.851)`, padding 2px 6px, border 1px `rgba(183,162,117,.396)`, radius 4px, line-height 15.4px, nowrap. 캔버스 logical px(390+)↔CSS px FIT 스케일을 역산(k=scale.width/canvas.clientWidth)해 화면 CSS px 1:1. 토미 플레이트 CSS 실측 **33.7×21.41(320×568) / 32.46×21.40(360×674) / 32.46×21.40(360×730) / 34×21.40(390×844) / 34×21.40(844×390)** — 승인 실측 **36×21.39** (높이 일치 0.01px, 폭은 캔버스 폰트 글리프 폭 차이 −2~3px). 적용: 토미·NPC(리아, 숲지기 노아 등)·필드 몬스터/보스·전투 적·전투 동료·원격 플레이어. |
| 2 | 캐릭터·NPC·몬스터 이름표 겹침 방지 | **PASS** | `layoutFieldLabels()`(토미 고정 > NPC > 몬스터/보스, 기타 POI 라벨은 고정 장애물, 겹치면 ±(plate 높이+2) 행 오프셋). 실측: 5뷰포트 × 12 시나리오(이름표가 실제로 겹치는 좌표로 텔레포트) = 60 케이스 **충돌 0건**(`nameplate-check.json` `total_collisions: 0` × 5). 예) 360×674 npc_same_y: 토미 y 342.54, 리아 314.84(27.7px 위로 비켜남 > 21.4+2). 320×568: 토미 288.92 / 리아 261.84. 844×390: 토미 201 / 리아 173. |
| 3 | 필드·전투 HP 바 표시 조건·디자인 대조 | **PASS** | 아래 §0-3 표. 승인과 불일치였던 것은 **필드에서 플레이어 HP 바 미표시**(기존 `refreshBattleUi` 전투 전용 호출) 1건 → `drawHeroHpBar()` 로 분리해 필드 0.1s 틱·생성 시·전투에서 호출. 색·두께·테두리·위치·radius·폭은 승인 값 그대로. |
| 4 | 동일 조건 비교 캡처 | **PASS**(조건 정렬·차이 명시) | `browser/stage2-matched-{field,battle}-{320×568,360×674,360×730,390×844,844×390}.png` 10장 + evidence 사본. 정렬 조건과 남은 차이는 §0-4 표에 명시. |
| 5 | 고정 SHA 외부 URL 재검증 | **PASS** | §0-5 (별도 커밋 `stage2-external-check.json`) — 새 HEAD 고정 SHA raw.githack URL을 Playwright로 로딩, 콘솔 오류 0·4xx 0·운영 origin 0. githack 안내 페이지("Open the page") 처리 포함. |
| 6 | 1단계 타이틀 회귀 유지 | **PASS** | 로고 `#titleLogo` SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) 9/9 일치, 세로 8뷰포트 `모험 시작` 240×44 중심 오차 **0.0px**, 가로 844×390 타이틀은 1단계와 동일. |

### 0-3. HP 바 1:1 대조표 (승인 468b2222 `common-ui.css` 실측 vs 게임 구현)

| 항목 | 승인 실측(preview) | 게임 구현 | 판정 |
|---|---|---|---|
| 표시 조건 — 필드 플레이어 | `.actor.player .hp` 표시(58×5) | `drawHeroHpBar()` 필드 0.1s 틱·생성 시 표시(항상, 체력 0이면 트랙만) | 일치(이번 보완) |
| 표시 조건 — 전투 플레이어 | 표시 | `refreshBattleUi()` → `drawHeroHpBar()` | 일치 |
| 표시 조건 — 전투 적 | `.actor.enemy .hp` 표시 | `!f.dead && f.name.active` 일 때만 | 일치 |
| 표시 조건 — 전투 동료 | (시안에 동료 없음) | `!a.dead` 일 때 58×5 초록 | 게임 고유 |
| 표시 조건 — NPC(리아)·필드 몬스터 | ria HP 바 **없음**(health=false) | NPC·필드 몬스터 HP 바 없음 | 일치 |
| 플레이어 폭×높이 | 58×5px (`span` 68% = 39.44px) | 58×5px (CSS px 역산). 360×674 matched 캡처 `#39d28c` 실측 폭 38px(68%)·필드 full HP 56~58px, 높이 5행(중앙 3행 순색+AA) | 일치 |
| 적 폭×높이 | 94×5px (`span` 70% = 65.8px) | 94×5px. 360×674 matched 전투 `#f0715a` 실측 폭 63px(70%·둥근 모서리 AA 제외) | 일치 |
| 트랙 배경 | `#3b4a38` (rgb 59,74,56) | `0x3b4a38` (rgb 59,74,56) | 일치 |
| 플레이어 채움 | `#39d28c` (rgb 57,210,140) | `0x39d28c` — 캡처 픽셀 (57,210,140) 확인 | 일치 |
| 적 채움 | `#f0715a` (rgb 240,113,90) | `0xf0715a` — 캡처 픽셀 (240,113,90) 확인 | 일치 |
| 테두리 | 없음 | 없음(`lineStyle` 미사용) | 일치 |
| 모서리 | radius 3px(트랙/채움), overflow hidden | `fillRoundedRect(..., radius 3)` 동일 | 일치 |
| 위치 | 이름표 바로 아래 gap 2px, 가로 중앙 | `ny + nameplate.height + 2*k` (이름표 아래 2px·가로 중앙) — 360×674: 이름표 y 342.54+h21.4 → HP y 366(2px 뒤) | 일치 |
| 색·두께 변경(저체력 주황 등) | 단일 색 | 기존 저체력 주황 분기 제거(승인 단일 색) | 일치 |

### 0-4. 동일 조건 비교 캡처 (승인 시안 좌 vs 실제 게임 우)

공통: **동일 해상도/뷰포트**(320×568, 360×674, 360×730, 390×844, 844×390), 승인 픽스처와 같은 상태로 QA 그랜트(로직 변경 없음): 레벨 11·골드 1,619·정수 232·체력 물약 ×4·HP 68%·MP 68%·자동사냥 ON — 테스트 중 자동 이동/대화가 캡처를 가리지 않도록 그 순간만 `sceneUpdate` 고정(정지 프레임 캡처).

| 조건 | 승인 시안(픽스처) | 게임(정렬 후) | 일치/차이 |
|---|---|---|---|
| 캐릭터 | 토미 · 검사 Lv.11 | 토미 · 검사 Lv.11 | 일치 |
| 화폐 | 1,619 / 232 | 1,619 / 232 | 일치 |
| 전투력 | 3,519 (고정 목업 값) | 1,884 (실제 능력치 계산값) | 차이 — 게임 데이터(로직 변경 금지) |
| HUD HP/MP 바 | 82% / 68% | 68% / 68% (`clipPath inset 32.06%`) | HP 차이 — 시안은 HUD 82%·필드 액터 68%로 자체 불일치, 게임은 동일 체력비 단일 값(액터 HP 바 68% 일치) |
| 필드 액터 HP 바 | 토미 58×5 68% 초록 | 58×5 68% 초록 | 일치 |
| 자동사냥 | ON | ON | 일치 |
| 목표 바 | ◆ 마을의 리아와 이야기하기 | ◆ 마을의 리아와 이야기하기 | 일치 |
| 지역 라벨 | 새벽 초원 · Lv.1–10 | 새벽 마을 · Lv.1-10 | 문구 차이 — 실제 로컬 이름/게임 표기 |
| 몬스터 종류 | 등대 수호자 엔트 (meadow boss, `enemy/forestBoss.webp`) | 등대 수호자 엔트 (meadow boss, `boss-ent-b` 스프라이트) | 종류 일치 |
| 몬스터 레벨 | Lv.9 (고정) | Lv.10 (게임 스케일 규칙 `scaledMonsterLevel`: heroLv−1) | 차이 — 게임 밸런스 로직 |
| 적 HP 바 | 94×5 70% `#f0715a` | 94×5 70% `#f0715a` | 일치 |
| ATB | "보스전 · 공격 순서" / 토미 1 → 2 엔트 / 다음 차례 토미 | "보스전 — 등대 수호자 엔트" / 1 토미 → 2 엔트 / 다음 차례: 토미 | 구조 일치, 문구는 게임 데이터 |
| 스킬·물약·배속 | 기본공격 / 회전 베기 MP 8 / 룬 강타 MP 6 / 새벽의 빛 MP 12 / 물약 ×4 / 배속 ×1 | 동일(실제 equippedSkills·consumables) | 일치 |
| 카메라·배경 | 정적 목업(house/pine/well prop, hero 50%/54%, enemy 52%/32%) | 3D 월드 실제 카메라(전투 zoom 0.98·토미 중앙 하단, 엔트 위쪽) | 차이 — 게임 월드(승인에 없는 실제 배경·prop) |
| 게임 고유 요소 | (없음) | "리아와 대화하기" 버튼·보스 등장 배너(캡처 시 페이드 대기)·전투 토스트 | 게임 고유(승인 primary 패턴으로 배치) |

### 0-5. 고정 SHA 외부 URL 재검증 — PASS

- URL: `https://raw.githack.com/Tomi-Peter/sword-rune/788511ea70194771091ea8b5afeb02bc1410266d/phase1/qa/stage2-8951ccda/index.html` (최종 HEAD `788511ea`, 패키지 tree 는 `05c13a1b`와 동일 — 같은 tree/JSON을 최종 HEAD URL에서 재측정)
- Playwright headless Chromium 3뷰포트(360×674, 390×844, 844×390), githack 안내 페이지("Open the page") 처리 후 측정 — 결과 JSON: `evidence-stage2-8951ccda/stage2-external-check.json`:
  - ready(타이틀 `모험 시작`) 3/3, 로고 SHA-256 `3604a37f…d520`·111,868 B 3/3, 콘솔 오류 **0**, HTTP 4xx/5xx **0**, 운영 origin(`tomi-peter.github.io`) 요청 **0**, githack에서 받은 패키지 파일 117~118개.
  - 필드: HUD `8,6,344×83`·nav `8,610,344×58`(가로 `101,326,641×58`)·nav 라벨 `도전·캐릭터·가방·동료·퀘스트·설정`·토미 플레이트 35.2×23.2(360×674)/34×21.4(390×844·가로) → 입장·에셋 적용 정상.
  - 도전: `modal open challenge-modal` 제목 `도전`, modal `8,95,344×507`(390×844 `8,95,374×677`·가로 `101,95,641×225`), mhead 44, close 44×44, 카드 `시련의 탑·보스 러시·현상금·주간 레이드` 4장.
  - 전투: `in-battle`, ATB `8,95,148×73`(가로 `8,80,148×73`), 스킬 `기본공격·회전 베기·룬 강타·새벽의 빛·물약`, `다음 차례: 토미`; 미니맵 클릭 → `지도`.
  - 외부 도메인 요청은 앱 자체는 기존 Pretendard 폰트 CDN(`cdn.jsdelivr.net`)뿐이며, `cdn.carbonads.com`/`ad.doubleclick.net`은 raw.githack 안내 페이지의 광고 스크립트(앱 요청 아님).
  - 참고(원인 규명): raw.githack 캐시가 비어 있을 때 1개 자산(`assets/boss-forest-ent-*.webp`)이 raw.githubusercontent 로 301 되고, 전투 시작 시 그 자산을 지연 로딩하는 XHR 이 간헐 `net::ERR_FAILED`(3회)를 냈다. 동일 URL을 curl(200, 59,940 B)·`<img>` 태그(200)·fetch(200) 로는 정상 로드 → githack CDN 경유의 일시 현상이며 패키지/앱 결함 아님(로컬 서빙·gh-pages 동일 origin 에서는 404 0). 검증 시 브라우저 캐시만 미리 데운 뒤 재측정해 위 0-오류 결과를 얻었다. (`.`#modalHeadIcon` 은 숨김 상태로 src 대기 이미지.)

## 1. 무엇을 바꿨나 (소스 커밋 4개)

| 파일 | 변경 | 내용 |
|---|---|---|
| `phase1/index.html` | +68/−58 | `#shell.sr-ui`(승인 루트) 아래 승인 구조로 재구성: `header.hud`(`.profile`: `.portrait>.hero-clip>img#portrait`+`img.portrait-frame`, `.hero-name#heroName`, `.level#lvBadge`, `.bars>.bar>.fill#hpFill/#mpFill`, `.power#power`; `.currency`: `.money`×2 gold_coin/essence_gem + `#goldAmt/#essenceAmt`), `button.mini-map#minimapWrap>canvas#minimap`, `button.region#regionLabel`, `.quick-left`(`#autoHuntHud` `.round.navy.hud-auto` + 전투 전용 `#speedBtn`/`#fleeBtn` `.round.navy`), `.atb#atbWrap`(`b#atbLabel`+`.row#atbTrack`+`.next#atbNext`), `button.objective#questChip`, `.quick-right`(`#idleRewardBtn` `.round.navy.hud-idle` prop-chest-moon + `#battleBtns`), `#interactBtn`, `nav.nav#nav` 6탭 **도전·캐릭터·가방·동료·퀘스트·설정**(`모험` 제거, 캐릭터 아이콘=승인 `helmet_steel_round`), `section.modal#modal>(header.mhead#modalHead>img.head-icon+h2#modalTitle+button.close#modalClose>span)+(div.body#modalBody)`, `#dialogue`·`#itemSheet`를 `#shell` 안으로. |
| `phase1/src/design-common-ui.css` | +109 | 승인 규칙·`@media`는 값/조건 무변경. Stage 2 연결 블록: `#shell` 고정 오버레이, `.atb`/`.battle-only`/`#battleBtns` 전투 전환(가로 스킬 가로 배치), `#atbTrack` 내부 아이콘·배지, 스킬 `.round.skillBtn`(아이콘·`.nm`·`.mp-cost`·`.cd`·`.queued`·`.noMp`), `#interactBtn` primary 패턴, dialog(`.modal-dialog`)·`.sheet` 위치, 공통 버튼·탭 44 hit/32 surface 패턴(`.bigBtn`/`.equipBtn`/`.sortBtn`/`.tabBtn`, danger·disabled·활성 탭 네이비+금테), 3단계 heroG3 가드. |
| `phase1/src/main.ts` | 다수 | ① HUD: 화폐 정적 마크업, `syncAutoHuntHud` `.hud-auto-state`/aria, 스킬 `.round` 마크업, `openIdleReward()`(기존 정산·토큰 중복 수령 방지), `showChallengePanel()`(승인 `challenge-modal` 4카드에 기존 엔드게임 버튼 핸들러 연결), nav 도전 탭·hideModal 활성 해제, `syncShellVars()`(`--modal-top/--atb-top`), 미니맵/지역→기존 지도. ② HOLD 보완: `NamePlate` 클래스 + `addNamePlate()`/`drawHpBar()`/`drawHeroHpBar()`/`cssK()`/`relayoutNamePlates()` — 승인 `.actor .name/.hp` 1:1, 토미·NPC·몬스터/보스·전투 적·동료·원격 라벨 적용. ③ `layoutFieldLabels()` 필드 이름표 겹침 방지(위치만 이동). ④ 필드 0.1s HP 바 틱. |
| `phase1/src/b-assets.ts` | +16 | `applyBAssetDom()`이 승인 `--nameplate`/`--nav-art` 토큰을 `.sr-ui` 루트에 주입. |
| `phase1/src/assets/nav-character-approved.webp` | 신규 30,026 B | 승인 468b2222 `bag-icon/helmet_steel_round.webp` **원본 바이트**(sha256 `8b5bdb996c147ff59f52472520766e023b5c6fa7837905e5a008566f50ecd348`). |
| `phase1/src/app-base.css` / `app.css` / `common-ui.css`(구) | +632/−1168 | 2단계 범위 중복 규칙 제거(옛 프로필·화폐·미니맵·지역·퀘스트칩·하단 nav·전투 HUD·모달 셸·버튼/탭/카운터, 옛 `.sr-ui` 프리미티브). stray `@` 제거로 vite build 무경고. bag2·heroG3·map·출석·patch 본문 규칙 보존. CSS 187.2→152.4 kB. |
| `phase1/src/character-g3.css` | +2/−2 | `.heroG3 .profile`→`.heroG3 .heroProfile` (승인 `.profile` 충돌 방지, `mapWrap region`→`regMap` 동반 정리). |

## 2. 빌드·테스트 (최종 소스 `8951ccda`)

- `npx tsc --noEmit` → **0 오류**
- `npm test` (vitest) → **117/117 PASS** (7 파일; 로직·데이터·밸런스·세이브·온라인·b-assets·패치노트)
- `npm run build` → **무경고 성공**. `dist/assets/index-*.css` 229.05 kB(gzip 42.26) / `index-*.js` 1,934.77 kB(gzip 513.43) / `skill-icons-*.js` 1,339.95 kB.
- **빌드 재현성:** 같은 소스로 `npm run build` 재실행 → dist 171파일 SHA-256 전부 동일.
- Node v22.24.0, vite 5.4.21, `PATCH_VERSION/QA_BUILD/BUILD_COMMIT` 미설정.

## 3. Playwright 실측 (실행 패키지 `phase1/qa/stage2-8951ccda/` 경로 `/qa/index.html`, 9뷰포트)

절차(모든 뷰포트): 타이틀 로드 → 로고/버튼 실측 → `모험 시작` **실클릭** → 진입 → 자동 모달 닫기 → 필드 실측 → 자동사냥/방치/6탭/지도/도전 실제 클릭 → 전투(실제 몬스터) → 배속·스킬큐·도망 → 콘솔/4xx/운영 origin 확인. 상세 JSON: `evidence-stage2-8951ccda/stage2-check.json`.

| 뷰포트 | 타이틀 로고/버튼 | 모달 `.modal`(x,y w×h) | `.mhead` | `.close`(44) / `span`(29) | `.atb` | `.nav` | `.mini-map` | 오류/4xx/운영origin | 가로스크롤 |
|---|---|---|---|---|---|---|---|---|---|
| 320×568 | 로고✓, off 0.0 | 7,95 306×401 | 15,103 290×44 | 255,103 / 262,110 | 8,95 134×73 | 6,504 308×58 | 235,47 76×76 | 0/0/0 | 320/320 |
| 360×674 | 로고✓, off 0.0 | 8,95 344×507 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,610 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 360×730 | 로고✓, off 0.0 | 8,95 344×563 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,666 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 360×740 | 로고✓, off 0.0 | 8,95 344×573 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,676 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 390×720 | 로고✓, off 0.0 | 8,95 374×553 | 16,103 358×44 | 324,103 / 332,110 | 8,95 148×73 | 8,656 374×58 | 305,47 76×76 | 0/0/0 | 390/390 |
| 390×844 | 로고✓, off 0.0 | 8,95 374×677 | 16,103 358×44 | 324,103 / 332,110 | 8,95 148×73 | 8,780 374×58 | 305,47 76×76 | 0/0/0 | 390/390 |
| 412×915 | 로고✓, off 0.0 | 8,95 396×748 | 16,103 380×44 | 346,103 / 354,110 | 8,95 148×73 | 8,851 396×58 | 327,47 76×76 | 0/0/0 | 412/412 |
| 430×932 | 로고✓, off 0.0 | 8,95 414×765 | 16,103 398×44 | 364,103 / 372,110 | 8,95 148×73 | 8,868 414×58 | 345,47 76×76 | 0/0/0 | 430/430 |
| 844×390 | 로고✓ (가로 2열 무변경) | 101,95 641×225 | 109,103 625×44 | 685,103 / 692,110 | 8,80 148×73 | 101,326 641×58 | 772,46 62×62 | 0/0/0 | 844/844 |

- **승인 시안 대비 rect 델타(같은 셀렉터, `delta` 섹션)**: `.hud/.profile/.portrait/.hero-clip/.hero-name/.profile-bars/.power/.currency/.mini-map/.region/.nav/.nav button/.nav button img/.quick-left/.quick-right/.round.hud-auto/.round.hud-idle/.objective/.atb` 9뷰포트 전부 **0.00px**; 모달 셸 `.modal/.mhead/.mhead h2/.close/.close span/.body`도 승인 `#bag` 기준 **0.00px**. 남는 차이는 실제 데이터 텍스트 길이(`.level` Lv.1 vs Lv.11, `.money` 30 vs 1,619, `.region` 새벽 마을 · Lv.1-10 vs 새벽 초원 · Lv.1–10 등)에서만.
- **hit-test**: 하단 6탭 9뷰포트 모두 중심·모서리 5점 hit, 53×44(320: 48.3×44, 가로 102.6×44). 자동사냥·방치 보상·미니맵(76, 가로 62, 원형 내부점)·지역·퀘스트 바·전투 배속/도망/기본공격/물약(44×44, `.round`) 중심+원형 내부 hit. 모달 `#modalClose` 44×44(span 29×29 금색 원) hit, 가방 `#bagCloseBtn` 44 hit.
- **실제 동작**: 자동사냥 OFF→ON→OFF(aria-pressed·.hud-auto-state·save.autoHunt), 방치 보상 <5분 토스트 → 2h 정산 다이얼로그 → 수령 30→807 → 재클릭 "5분부터 (현재 0분 누적)"·추가 지급 0, 도전 4카드 disabled 상태 동일·`일일` 실클릭→실제 `bountyDaily` 전투 시작, 6탭 열기/닫기·활성 해제, 미니맵→기존 `지도`(mapModal), 전투 배속 x2·기본공격 `.queued`·도망(확률 실패 포함 실제 핸들러).
- **이름표·HP 바 (HOLD)**: §0 표. `nameplate-check.json` 5뷰포트×12 시나리오 충돌 **0**, `hpbar-pixel-check.json` 픽셀 색·폭 실측.
- **1단계 회귀**: 로고 SHA-256 `3604a37f…d520`(111,868 B) 9/9, 세로 8뷰포트 `모험 시작` 240×44 중심 오차 **0.0px**, 가로 844×390 타이틀은 1단계와 동일(2열 레이아웃).

## 4. 판정 분리

- **PASS** — 디자인 일치(필드 HUD/전투 HUD/하단 메뉴/자동사냥·방치/모달·버튼·탭) / 실제 표시 에셋 / 이름표·HP 바 승인 1:1 / 이름표 겹침 0 / 기능·hit-test·회귀 117/117 / 빌드 재현성 / 1단계 회귀 / 동일 조건 비교 캡처 / 고정 SHA 외부 URL(§0-5).
- **NOT_TESTED** — 실기기·공개 `gh-pages` 배포, 전체 저장소 blob 기준 CI 클린 빌드, 3단계 본문 패널(범위 밖).
- **알려진 차이 / 3단계 이관**
  - 캐릭터(heroG3) 패널은 `character-g3.css`의 `#modal:has(.heroG3)` 기하(top 53.25px)를 **보존**(문서 보존 요구). 공통 셸 모달(도전·퀘스트·동료·설정·출석/정산·지도)은 `--modal-top 95px`(360×674).
  - 가방 패널은 bag2 자체 헤더(`bag2Head`/`bagX`)를 유지(3단계 보존).
  - 가로 844×390에서 퀘스트 본문(현재목표 카드+출석 배지)이 길어 탭이 본문 스크롤 아래에 접힘(스크롤로 접근 가능, 3단계 이관).
  - 가로 844×390 필드에서 상단 근처 NPC/몬스터 이름표는 기존 가시성 컬링(`screenY > 178`, 세로 HUD 기준·stage2 이전부터 존재)으로 숨겨질 수 있음(가까이 이동하면 표시 — `stage2-nameplate-npc-844x390.png`).
  - 필드 이름표 겹침 실측 중 먼 지역으로 순간이동(QA 텔레포트)할 때 기존 `evictFarEnemyTextures`(e12a3ee부터 존재, stage2 무변경)에서 간헐적 pageerror 가 난 사례가 있음(베이스 stage1 빌드 e12a3ee에서도 동일 재현 — stage2 무관·범위 밖). 일반 입장·전투·탭·도망 흐름의 9뷰포트 검증은 콘솔 오류 0.
  - 전투력·지역명·몬스터 레벨(Lv.10 vs 시안 9)·HUD HP 비율(68% vs 시안 82%)은 실제 게임 데이터/규칙, ATB 문구는 게임 데이터. 배경·카메라·prop 은 실제 3D 월드.
  - 승인 시안의 `.actor .hp` 는 플레이어 68%/HUD 82% 로 서로 다르고, 게임은 체력비 단일 값(68%) — 액터 HP 바 기준 일치.
  - 기본공격·스킬 아이콘은 게임 기존 아이콘, `#interactBtn`("리아와 대화하기")은 게임 고유 요소(승인 primary 패턴으로 퀘스트 바 위 배치).

## 5. 비교 캡처 (`browser/stage2-*.png`, evidence 사본 동일)

정규(승인 preview 좌 vs 실제 게임 우):
- `stage2-compare-field-360x674/360x730/390x844/844x390.png`, `stage2-compare-battle-360x674/390x844.png`, `stage2-compare-modal-challenge-360x674/390x844.png`, `stage2-compare-modal-quest-360x674/390x844.png`, `stage2-compare-modal-bag-shell-360x674.png`, `stage2-compare-title-360x674/390x844.png`

동일 조건(§0-4):
- `stage2-matched-field-{320x568,360x674,360x730,390x844,844x390}.png`, `stage2-matched-battle-{320x568,360x674,360x730,390x844,844x390}.png`

이름표 겹침 방지 동작:
- `stage2-nameplate-npc-{320x568,360x674,360x730,390x844,844x390}.png`, `stage2-nameplate-monster-{...5}.png`
